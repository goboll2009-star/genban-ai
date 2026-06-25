#!/usr/bin/env python3
"""
Pipeline → D1 SaaS Sync Script
Starts the sync between Pipeline's local leads.db and Genban's D1 SaaS database.

Usage:
  python3 sync_to_saas.py              # Dry-run: show what would be synced
  python3 sync_to_saas.py --sync       # Actually sync to SaaS API
  python3 sync_to_saas.py --full       # Full sync (all leads, not just new)
"""
import json, os, sys, time, yaml, sqlite3
from datetime import datetime

PIPELINE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(PIPELINE_DIR, "leads.db")

# Load config for API key and product info
CONFIG_PATH = os.path.join(PIPELINE_DIR, "config.yaml")
with open(CONFIG_PATH) as f:
    config = yaml.safe_load(f)

API_BASE = "https://genban.ai"  # Production
# API_BASE = "http://localhost:8787"  # Dev override

SYNC_MARKER_TABLE = """
CREATE TABLE IF NOT EXISTS sync_state (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_id INTEGER UNIQUE NOT NULL,
    synced_at TEXT NOT NULL,
    sync_type TEXT DEFAULT 'lead',
    d1_id TEXT
);
"""

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_sync_state():
    conn = get_db()
    conn.execute(SYNC_MARKER_TABLE)
    conn.commit()
    conn.close()

def get_unsynced_leads():
    conn = get_db()
    rows = conn.execute("""
        SELECT l.* FROM leads l
        LEFT JOIN sync_state s ON l.id = s.lead_id
        WHERE s.lead_id IS NULL
          AND l.emails IS NOT NULL
          AND l.emails != '[]'
        ORDER BY l.discovered_at DESC
        LIMIT 50
    """).fetchall()
    conn.close()
    return rows

def get_all_leads():
    conn = get_db()
    rows = conn.execute("""
        SELECT * FROM leads
        WHERE emails IS NOT NULL AND emails != '[]'
        ORDER BY discovered_at DESC
        LIMIT 200
    """).fetchall()
    conn.close()
    return rows

def get_lead_emails(lead_id):
    conn = get_db()
    rows = conn.execute("""
        SELECT * FROM emails
        WHERE lead_id = ?
        ORDER BY created_at DESC
    """, (lead_id,)).fetchall()
    conn.close()
    return rows

def format_lead_for_sync(lead):
    """Format a lead row into the sync payload."""
    return {
        "source_lead_id": lead["id"],
        "company": lead["company"],
        "website": lead["website"],
        "domain": lead["domain"],
        "country": lead["country"] or "",
        "product_line": lead["product_line"] or "",
        "source_query": lead["source_query"] or "",
        "grade": lead["grade"] or "C",
        "score": lead["score"] or 0,
        "status": lead["status"] or "new",
        "contact_name": lead["contact_name"] or "",
        "contact_title": lead["contact_title"] or "",
        "contact_linkedin": lead["contact_linkedin"] or "",
        "emails": json.loads(lead["emails"] or "[]"),
        "phones": json.loads(lead["phones"] or "[]"),
        "discovered_at": lead["discovered_at"] or "",
        "last_action": lead["last_action"] or "",
        "last_action_at": lead["last_action_at"] or "",
        "notes": lead["notes"] or "",
    }

def mark_synced(lead_id, d1_id=None):
    conn = get_db()
    conn.execute(
        "INSERT OR REPLACE INTO sync_state (lead_id, synced_at, sync_type, d1_id) VALUES (?, ?, 'lead', ?)",
        (lead_id, datetime.now().isoformat(), d1_id or 'pending')
    )
    conn.commit()
    conn.close()

def sync_to_api(leads):
    """Send leads to the Genban SaaS API."""
    results = {"success": [], "failed": []}
    
    for lead in leads:
        payload = format_lead_for_sync(lead)
        try:
            import urllib.request, urllib.error
            req = urllib.request.Request(
                f"{API_BASE}/api/pipeline/sync-lead",
                data=json.dumps(payload).encode(),
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer pipeline-sync",
                },
                method="POST",
            )
            resp = urllib.request.urlopen(req, timeout=10)
            body = json.loads(resp.read().decode())
            results["success"].append({
                "lead_id": lead["id"],
                "company": lead["company"],
                "d1_id": body.get("id", "ok"),
            })
            mark_synced(lead["id"], body.get("id"))
            print(f"  ✓ {lead['company'] or lead['domain']} -> synced as {body.get('id', 'ok')}")
        except urllib.error.HTTPError as e:
            error_body = e.read().decode()
            results["failed"].append({
                "lead_id": lead["id"],
                "company": lead["company"],
                "error": f"HTTP {e.code}: {error_body[:200]}",
            })
            print(f"  ✗ {lead['company'] or lead['domain']} -> HTTP {e.code}")
        except Exception as e:
            results["failed"].append({
                "lead_id": lead["id"],
                "company": lead["company"],
                "error": str(e)[:200],
            })
            print(f"  ✗ {lead['company'] or lead['domain']} -> {str(e)[:80]}")
            time.sleep(1)  # Rate limit
    
    return results

def print_lead_preview(lead):
    """Print a one-line preview of a lead."""
    emails = json.loads(lead["emails"] or "[]")
    email_str = ", ".join(emails[:2])
    if len(emails) > 2:
        email_str += f" +{len(emails)-2} more"
    print(f"  {lead['id']:>4} | {lead['company'] or lead['domain']:<30} | {lead['country'] or '??':<10} | {lead['grade'] or '?':<4} | {email_str:<30} | {lead['status']}")

def main():
    init_sync_state()
    
    do_sync = "--sync" in sys.argv or "--full" in sys.argv
    full_sync = "--full" in sys.argv
    
    if full_sync:
        leads = get_all_leads()
        print(f"Pipeline Sync — FULL MODE ({len(leads)} leads)")
    else:
        leads = get_unsynced_leads()
        print(f"Pipeline Sync — INCREMENTAL ({len(leads)} new leads)")
    
    if not leads:
        print("Nothing to sync.")
        return
    
    print(f"\n{'ID':>4} | {'Company/Domain':<30} | {'Country':<10} | {'Gr':<4} | {'Emails':<30} | Status")
    print("-" * 90)
    for lead in leads:
        print_lead_preview(lead)
    
    if do_sync:
        print(f"\nSyncing {len(leads)} leads to {API_BASE}...")
        result = sync_to_api(leads)
    
    # Also trigger follow-up check for each synced lead
    for item in result.get('success', []):
        if item.get('d1_id'):
            try:
                import urllib.request
                payload = json.dumps({'email': item.get('company', ''), 'company': item.get('company', '')}).encode()
                req = urllib.request.Request(
                    f"{API_BASE}/api/followup/check",
                    data=payload,
                    headers={'Content-Type': 'application/json', 'Authorization': 'Bearer pipeline-sync'},
                    method='POST',
                )
                urllib.request.urlopen(req, timeout=5)
            except:
                pass
        print(f"\nSync complete: {len(result['success'])} success, {len(result['failed'])} failed")
    else:
        print(f"\nDry-run mode. Use --sync to actually sync.")
        print(f"  python3 sync_to_saas.py --sync")

if __name__ == "__main__":
    main()
