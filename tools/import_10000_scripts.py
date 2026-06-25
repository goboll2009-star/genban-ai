#!/usr/bin/env python3
"""Import 10,000 B2B sales scripts into Genban.ai knowledge base.

Parses sales_scripts/10000_english_sales_scripts.txt, 
formats for the batch-import API, and uploads in batches.

Usage:
  python3 tools/import_10000_scripts.py
  python3 tools/import_10000_scripts.py --dry-run
  python3 tools/import_10000_scripts.py --batch-size=200
"""

import json
import os
import re
import sys
import time
import urllib.request
import urllib.error

API_BASE = 'https://genban.ai'
TOKEN = os.environ.get('GENBAN_TOKEN', '')
SCRIPTS_FILE = os.path.expanduser(
    '~/Documents/Cable Ties/sales_scripts/10000_english_sales_scripts.txt')
BATCH_SIZE = 200  # entries per API call

# Channel mapping: script format → KB format
CHANNEL_MAP = {
    'Cold Email': 'email',
    'Follow-up Email': 'email',
    'Referral Email': 'email',
    'Email/Phone/Live': 'multi_channel',
    'LinkedIn Connection Request': 'linkedin',
    'LinkedIn InMail': 'linkedin',
    'WhatsApp': 'whatsapp',
    'Phone Call': 'phone',
    'Trade Show / Face-to-Face': 'trade_show',
}

# Stage mapping: script format → KB scene
STAGE_MAP = {
    'First Contact': 'first_contact',
    'First Follow-up': 'follow_up_01',
    'Second Follow-up': 'follow_up_02',
    'Post-Sample': 'post_sample',
    'RFQ Response': 'rfq_response',
    'Price Negotiation': 'price_negotiation',
    'Objection Handling': 'objection_handling',
    'Order Confirmation': 'order_confirmation',
    'Post-Sale': 'post_sale',
    'Cross-sell': 'cross_sell',
}

# Customer type by target
TARGET_MAP = {
    'Procurement Manager': 'distributor',
    'Engineering Manager': 'oem',
    'CEO': 'end_user',
    'Purchasing Manager': 'distributor',
    'Operations Director': 'oem',
    'Supply Chain Manager': 'distributor',
    'Plant Manager': 'oem',
    'Quality Manager': 'oem',
    'Product Manager': 'brand',
    'Sales Manager': 'distributor',
}

def parse_scripts(filepath):
    """Parse the 10,000 sales scripts text file into structured entries."""
    with open(filepath, 'r') as f:
        content = f.read()

    # Split by script markers
    blocks = re.split(r'={10,}\s*Script\s*#\d+\s*={10,}', content)
    entries = []
    errors = 0

    for block in blocks:
        block = block.strip()
        if not block:
            continue

        # Extract header line: Channel: X | Stage: Y
        header_match = re.match(
            r'Channel:\s*(.+?)\s*\|\s*Stage:\s*(.+?)\s*'
            r'(?:\n|\r\n?)', block)
        if not header_match:
            errors += 1
            continue
        raw_channel = header_match.group(1).strip()
        raw_stage = header_match.group(2).strip()

        # Extract product/industry/target line
        second_line_match = re.search(
            r'Product:\s*(.+?)\s*\|\s*Industry:\s*(.+?)\s*\|\s*Target:\s*(.+?)\s*'
            r'(?:\n|\r\n?)', block)
        product = ''
        industry = ''
        target = ''
        if second_line_match:
            product = second_line_match.group(1).strip()
            industry = second_line_match.group(2).strip()
            target = second_line_match.group(3).strip()

        # Extract body (everything after --- line)
        body_match = re.search(r'-{40,}\s*\n(.+)', block, re.DOTALL)
        if not body_match:
            errors += 1
            continue
        body = body_match.group(1).strip()

        # Map to KB format
        channel = CHANNEL_MAP.get(raw_channel, 'email')
        scene = STAGE_MAP.get(raw_stage, 'follow_up')
        customer_type = TARGET_MAP.get(target, 'distributor')

        # Determine country from industry/target heuristics
        country = 'Global'

        # Generate purpose from stage
        purpose_map = {
            'first_contact': 'develop',
            'follow_up_01': 'followup',
            'follow_up_02': 'followup',
            'post_sample': 'followup',
            'rfq_response': 'quote',
            'price_negotiation': 'quote',
            'objection_handling': 'develop',
            'order_confirmation': 'followup',
            'post_sale': 'followup',
            'cross_sell': 'develop',
        }
        purpose = purpose_map.get(scene, 'develop')

        entry = {
            'generated_text': body[:5000],  # Cap at 5000 chars
            'channel': channel,
            'scene': scene,
            'customer_msg': f'{raw_channel} → {raw_stage} ({industry})',
            'customer_company': '',
            'country': country,
            'customer_type': customer_type,
            'purpose': purpose,
            'product_keyword': product,
        }
        entries.append(entry)

    return entries, errors

def upload_batch(batch, batch_num, total_batches):
    """Upload a batch of entries to the knowledge base API."""
    url = f'{API_BASE}/api/knowledge/batch-import'
    headers = {
        'Content-Type': 'application/json',
        'Authorization': f'Bearer {TOKEN}',
    }
    data = json.dumps({
        'entries': batch,
        'auto_contribute': False,
    }).encode('utf-8')

    req = urllib.request.Request(url, data=data, headers=headers, method='POST')
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            result = json.loads(resp.read())
            imported = result.get('imported', 0)
            failed = result.get('failed', 0)
            print(f'  Batch {batch_num}/{total_batches}: ✅ {imported} imported, {failed} failed')
            return imported, failed
    except urllib.error.HTTPError as e:
        body = e.read().decode('utf-8')[:200]
        print(f'  Batch {batch_num}/{total_batches}: ❌ HTTP {e.code} - {body}')
        return 0, len(batch)
    except Exception as e:
        print(f'  Batch {batch_num}/{total_batches}: ❌ {e}')
        return 0, len(batch)

def main():
    dry_run = '--dry-run' in sys.argv
    global BATCH_SIZE
    for arg in sys.argv:
        if arg.startswith('--batch-size='):
            BATCH_SIZE = int(arg.split('=')[1])

    if not TOKEN and not dry_run:
        print('❌ GENBAN_TOKEN environment variable required')
        print('Usage: GENBAN_TOKEN=xxx python3 tools/import_10000_scripts.py')
        sys.exit(1)

    if not os.path.exists(SCRIPTS_FILE):
        print(f'❌ Scripts file not found: {SCRIPTS_FILE}')
        sys.exit(1)

    print(f'📖 Reading {SCRIPTS_FILE}...')
    entries, errors = parse_scripts(SCRIPTS_FILE)
    print(f'📊 Parsed {len(entries)} entries ({errors} parse errors)')

    if dry_run:
        print('\n🔍 DRY RUN - showing sample entries:')
        for i in range(min(3, len(entries))):
            e = entries[i]
            print(f'\n  Entry {i+1}:')
            print(f'    Channel: {e["channel"]}')
            print(f'    Scene: {e["scene"]}')
            print(f'    Purpose: {e["purpose"]}')
            print(f'    Product: {e["product_keyword"]}')
            print(f'    Customer Type: {e["customer_type"]}')
            print(f'    Text length: {len(e["generated_text"])} chars')
            print(f'    Preview: {e["generated_text"][:100]}...')
        print(f'\nTotal: {len(entries)} entries ready for import')
        return

    # Upload in batches
    total_batches = (len(entries) + BATCH_SIZE - 1) // BATCH_SIZE
    total_imported = 0
    total_failed = 0

    print(f'\n🚀 Importing {len(entries)} entries in {total_batches} batches...')
    for i in range(0, len(entries), BATCH_SIZE):
        batch = entries[i:i + BATCH_SIZE]
        batch_num = i // BATCH_SIZE + 1

        imported, failed = upload_batch(batch, batch_num, total_batches)
        total_imported += imported
        total_failed += failed

        # Rate limit: wait 1 second between batches
        if batch_num < total_batches:
            time.sleep(1)

    print(f'\n✅ Import complete!')
    print(f'  Total entries: {len(entries)}')
    print(f'  Imported: {total_imported}')
    print(f'  Failed: {total_failed}')

if __name__ == '__main__':
    main()
