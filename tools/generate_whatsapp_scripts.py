#!/usr/bin/env python3
"""Generate WhatsApp-specific sales scripts and import to Genban.ai."""

import json, os, sys, time, urllib.request, urllib.error

API_BASE = 'https://genban.ai'
TOKEN = os.environ.get('GENBAN_TOKEN', '')
BATCH_SIZE = 100

PRODUCTS = [
    "Standard Nylon Cable Ties", "Heat-Stabilized Cable Ties",
    "UV-Resistant Cable Ties", "Flame-Retardant Cable Ties",
    "Stainless Steel Cable Ties (304)", "Stainless Steel Cable Ties (316)",
    "PEEK High-Temp Cable Ties", "Metal-Detectable Cable Ties",
    "Releasable Cable Ties", "Cable Glands", "Heat Shrink Tubing",
]

# (stage_name, scene, template)
STAGES = [
    ("First Contact", "first_contact",
     "Hi! I work at a manufacturer of {product}. Can I share our catalog?"),
    ("Follow-up 1", "follow_up_01",
     "Hi! Following up on my message about {product}. Do you currently source these? Factory-direct pricing available."),
    ("Follow-up 2", "follow_up_02",
     "Hi! Just checking in re: {product}. We supply major OEMs globally. Can I send you our specs?"),
    ("Post-Sample", "post_sample",
     "Hi! Have you tested the {product} samples we sent? I'd love your feedback!"),
    ("Price Quote", "rfq_response",
     "Hi! Re: your inquiry about {product}. Competitive pricing for volume orders. What's your target quantity?"),
    ("Closing", "order_confirmation",
     "Hi! Special on {product} this month. Volume discounts available. Shall I prepare a formal quotation?"),
]

TARGETS = [
    "Procurement Manager", "Engineering Manager", "CEO",
    "Purchasing Manager", "Operations Director",
]

def generate():
    entries = []
    for product in PRODUCTS:
        for stage_name, scene, template in STAGES:
            for target in TARGETS:
                text = template.format(product=product)
                if len(text) > 300:
                    text = text[:297] + "..."
                entries.append({
                    "generated_text": text,
                    "channel": "whatsapp",
                    "scene": scene,
                    "purpose": "develop",
                    "customer_msg": f"WA {stage_name} - {product[:20]} - {target}",
                    "customer_company": "", "country": "Global",
                    "customer_type": "distributor",
                    "product_keyword": product,
                })
    return entries

def upload_batch(entries, bn, total):
    url = f'{API_BASE}/api/knowledge/batch-import'
    h = {'Content-Type': 'application/json', 'Authorization': f'Bearer {TOKEN}'}
    d = json.dumps({'entries': entries, 'auto_contribute': False}).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data=d, headers=h, method='POST'), timeout=120) as r:
            result = json.loads(r.read())
            imp, fail = result.get('imported', 0), result.get('failed', 0)
            print(f'  Batch {bn}/{total}: +{imp} imported, {fail} failed')
            return imp, fail
    except Exception as e:
        print(f'  Batch {bn}/{total}: ERROR {e}')
        return 0, len(entries)

def main():
    dry_run = '--dry-run' in sys.argv
    if not TOKEN and not dry_run:
        print('GENBAN_TOKEN required'); sys.exit(1)

    entries = generate()
    print(f'Generated {len(entries)} WhatsApp scripts')

    if dry_run:
        for e in entries[:2]:
            print(f'\n[{e["scene"]}] {e["product_keyword"]}: {e["generated_text"][:100]}...')
        print(f'Total: {len(entries)} scripts ready')
        return

    total = len(entries)
    batches = (total + BATCH_SIZE - 1) // BATCH_SIZE
    total_imp = 0
    for i in range(0, total, BATCH_SIZE):
        batch = entries[i:i+BATCH_SIZE]
        bn = i // BATCH_SIZE + 1
        imp, fail = upload_batch(batch, bn, batches)
        total_imp += imp
        if bn < batches: time.sleep(1)
    print(f'\nImported {total_imp} / {total}')

if __name__ == '__main__':
    main()
