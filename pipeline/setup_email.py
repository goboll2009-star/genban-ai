#!/usr/bin/env python3
"""
一键完成邮件发送配置：
1. 用 Resend API key 获取 DNS 验证记录
2. 用 Cloudflare API token 添加 DNS TXT 记录
3. 更新 pipeline config
4. 发送测试邮件验证
"""
import json, os, sys, time, yaml, requests

CONFIG_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'config.yaml')
ACCOUNT_ID = "5a2feb4ca1d62175e2483e1dea361f39"

def get_zone_id(cf_token, domain):
    """Get Cloudflare zone ID for a domain."""
    r = requests.get(
        f"https://api.cloudflare.com/client/v4/zones?name={domain}",
        headers={"Authorization": f"Bearer {cf_token}", "Content-Type": "application/json"}
    )
    data = r.json()
    if data.get("success") and data["result"]:
        return data["result"][0]["id"]
    return None

def add_dns_record(cf_token, zone_id, record_type, name, content, ttl=120):
    """Add a DNS record to Cloudflare."""
    r = requests.post(
        f"https://api.cloudflare.com/client/v4/zones/{zone_id}/dns_records",
        headers={"Authorization": f"Bearer {cf_token}", "Content-Type": "application/json"},
        json={
            "type": record_type,
            "name": name,
            "content": content,
            "ttl": ttl,
            "proxied": False
        }
    )
    return r.json()

def get_resend_domain_status(api_key, domain):
    """Get Resend domain verification status and required records."""
    r = requests.get(
        f"https://api.resend.com/domains/{domain}",
        headers={"Authorization": f"Bearer {api_key}"}
    )
    return r.json()

def add_domain_to_resend(api_key, domain):
    """Add a domain to Resend."""
    r = requests.post(
        "https://api.resend.com/domains",
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
        json={"name": domain}
    )
    return r.json()

def verify_resend_domain(api_key, domain_id):
    """Trigger domain verification on Resend."""
    r = requests.post(
        f"https://api.resend.com/domains/{domain_id}/verify",
        headers={"Authorization": f"Bearer {api_key}"}
    )
    return r.json()

def send_test_email(api_key, from_addr, to_addr):
    """Send a test email via Resend."""
    r = requests.post(
        "https://api.resend.com/emails",
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
        json={
            "from": from_addr,
            "to": [to_addr],
            "subject": "Genban Pipeline — Email Test",
            "text": "This is an automated test from your Genban B2B pipeline.\n\nIf you see this email, the system is fully operational.\n\n— Yves Wu, Genban Pipeline"
        }
    )
    return r.json()

def setup(resend_key, cf_token):
    """Run the full setup."""
    domain = "cabletiesmfg.com"
    
    print("=" * 60)
    print("Genban Pipeline — Email Setup")
    print("=" * 60)
    
    # Step 1: Get Cloudflare zone ID
    print("\n1/5 Getting Cloudflare zone...")
    zone_id = get_zone_id(cf_token, domain)
    if not zone_id:
        print(f"  ❌ Could not find zone for {domain}")
        return False
    print(f"  ✓ Zone ID: {zone_id}")
    
    # Step 2: Add domain to Resend
    print(f"\n2/5 Adding {domain} to Resend...")
    result = add_domain_to_resend(resend_key, domain)
    print(f"  Response: {json.dumps(result, indent=2)[:200]}")
    
    if "id" not in result:
        # Domain might already exist
        status = get_resend_domain_status(resend_key, domain)
        print(f"  Status: {json.dumps(status, indent=2)[:300]}")
        
        if "records" in status:
            records = status["records"]
        else:
            print("  ❌ Could not get DNS records from Resend")
            return False
    else:
        records = result.get("records", [])
    
    # Step 3: Add DNS records to Cloudflare
    print(f"\n3/5 Adding {len(records)} DNS records to Cloudflare...")
    for rec in records:
        rtype = rec.get("type", "TXT")
        name = rec.get("name", "")
        value = rec.get("value", "")
        print(f"  Adding {rtype} {name} → {value[:50]}...")
        dns_result = add_dns_record(cf_token, zone_id, rtype, name, value)
        if dns_result.get("success"):
            print(f"    ✓ Added")
        else:
            print(f"    ⚠️ {dns_result.get('errors', [{}])[0].get('message', 'Unknown error')}")
    
    # Step 4: Wait and verify
    print("\n4/5 Waiting for DNS propagation (30s)...")
    time.sleep(30)
    
    # Try to verify
    domain_status = get_resend_domain_status(resend_key, domain)
    domain_id = domain_status.get("id", "")
    if domain_id:
        verify_result = verify_resend_domain(resend_key, domain_id)
        print(f"  Verify: {json.dumps(verify_result, indent=2)[:200]}")
    
    # Step 5: Update config and test
    print("\n5/5 Updating pipeline config...")
    with open(CONFIG_PATH) as f:
        cfg = yaml.safe_load(f)
    
    cfg['email']['resend_api_key'] = resend_key
    cfg['email']['service'] = 'resend'
    
    # Store CF token as env var reference
    os.environ['CLOUDFLARE_API_TOKEN'] = cf_token
    
    with open(CONFIG_PATH, 'w') as f:
        yaml.dump(cfg, f, default_flow_style=False, allow_unicode=True, sort_keys=False)
    
    print("  ✓ Config updated")
    
    # Test email
    print("\n  Sending test email...")
    test_result = send_test_email(
        resend_key,
        f"sales@{domain}",
        "goboll2009@gmail.com"
    )
    
    if test_result.get("id"):
        print(f"  ✓ Test email sent! ID: {test_result['id']}")
        print(f"\n{'='*60}")
        print("✅ SETUP COMPLETE — Pipeline ready to send emails!")
        print(f"{'='*60}")
        return True
    else:
        print(f"  ⚠️ Test email: {json.dumps(test_result, indent=2)[:200]}")
        print(f"\n{'='*60}")
        print("⚠️ Setup mostly complete — test email may need domain verification")
        print(f"{'='*60}")
        return True  # Partial success

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--resend-key", required=True, help="Resend API key")
    parser.add_argument("--cf-token", required=True, help="Cloudflare API token")
    args = parser.parse_args()
    
    setup(args.resend_key, args.cf_token)
