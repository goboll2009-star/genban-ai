#!/usr/bin/env python3
"""Generate fastener (紧固件) industry sales scripts for Genban.ai."""
import json, os, sys, time, urllib.request, urllib.error

API_BASE = 'https://genban.ai'
TOKEN = os.environ.get('GENBAN_TOKEN', '')
BATCH_SIZE = 20

PRODUCTS = [
    "Hex Bolts (Grade 8.8/10.9)", "Nuts (DIN/ISO)", "Flat Washers",
    "Self-Tapping Screws", "Machine Screws", "Studs & Threaded Rods",
    "Expansion Anchors", "Blind Rivets", "Cotter Pins", "Lock Washers",
]
STAGES = {  
    "first_contact": "Hi {t}! We manufacture {p}. Can I share our catalog?",
    "follow_up_01": "Hi {t}! Following up on {p}. Factory-direct pricing available.",
    "follow_up_02": "Hi {t}! Checking in re: {p}. We supply hardware distributors globally.",
    "rfq_response": "Hi {t}! Re: your inquiry about {p}. Volume pricing available.",
}
TARGETS = ["Procurement Manager", "Engineering Manager", "CEO", "Purchasing Manager"]

entries = []
for p in PRODUCTS:
    for scene, template in STAGES.items():
        ch = ["email", "whatsapp", "linkedin"][hash(p+scene) % 3]
        for t in TARGETS:
            entries.append({
                "generated_text": template.format(p=p, t=t)[:300],
                "channel": ch, "scene": scene, "purpose": "develop",
                "customer_msg": f"Fastener: {p[:20]} {scene[:12]}",
                "customer_company": "", "country": "Global",
                "customer_type": "distributor", "product_keyword": p,
            })

print(f"Generated {len(entries)} fastener scripts", flush=True)

if '--dry-run' in sys.argv:
    for e in entries[:2]:
        print(f"  [{e['scene']}] {e['product_keyword'][:30]}: {e['generated_text'][:80]}...")
    sys.exit(0)

if not TOKEN:
    print("GENBAN_TOKEN required"); sys.exit(1)

total = len(entries)
batches = (total + BATCH_SIZE - 1) // BATCH_SIZE
total_imp = 0
for i in range(0, total, BATCH_SIZE):
    batch = entries[i:i+BATCH_SIZE]
    bn = i // BATCH_SIZE + 1
    url = f'{API_BASE}/api/knowledge/batch-import'
    d = json.dumps({'entries': batch, 'auto_contribute': False}).encode()
    h = {'Content-Type': 'application/json', 'Authorization': f'Bearer {TOKEN}'}
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data=d, headers=h, method='POST'), timeout=120) as r:
            res = json.loads(r.read()); imp = res.get('imported', 0)
            total_imp += imp; print(f'  Batch {bn}/{batches}: +{imp}', flush=True)
    except Exception as e:
        print(f'  Batch {bn}/{batches}: ERROR {e}', flush=True)
    time.sleep(1)
print(f'Imported {total_imp}/{total} fastener scripts', flush=True)
