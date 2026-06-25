#!/usr/bin/env python3
"""GKP CSV -> API JSON converter. Usage: python3 csv_to_import.py <file.csv>"""
import csv, json, sys, os

FIELD_MAP = {
    '产品名称': 'customer_company', '应用行业': 'industry_code',
    '国家': 'country', '类型': 'customer_type', '采购周期（天）': 'purpose',
    '场景': 'scene', '内容': 'generated_text', '标题': 'customer_msg',
    '回复率(%)': 'notes', '策略': 'notes', '渠道': 'channel',
    '天数': 'purpose', '异议类型': 'scene', '客户原话': 'customer_msg',
    '销冠回复': 'generated_text', '成功率(%)': 'notes',
    '客户国家': 'country', '客户类型': 'customer_type', '产品': 'product_keyword',
    '金额(USD)': 'notes', '关键动作': 'purpose', '是否成交': 'result',
    'country': 'country', 'customer_type': 'customer_type', 'scene': 'scene',
    'channel': 'channel', 'generated_text': 'generated_text',
}

def convert_csv(filepath):
    entries = []
    with open(filepath, 'r', encoding='utf-8') as f:
        for row in csv.DictReader(f):
            entry = {}
            for k, v in row.items():
                if not v or not k: continue
                api_k = FIELD_MAP.get(k.strip(), k.strip().lower())
                entry[api_k] = v.strip()
            entry.setdefault('scene', 'general')
            entry.setdefault('channel', 'email')
            if not entry.get('generated_text'):
                continue
            entries.append(entry)
    return entries

if __name__ == '__main__':
    all_entries = []
    for fp in sys.argv[1:]:
        if not os.path.exists(fp): continue
        e = convert_csv(fp)
        print(f"  {os.path.basename(fp)}: {len(e)} entries")
        all_entries.extend(e)
    out = json.dumps({"entries": all_entries}, ensure_ascii=False, indent=2)
    with open('import_batch.json', 'w') as f:
        f.write(out)
    print(f"\nTotal: {len(all_entries)} entries -> import_batch.json")
    print(f"Import: curl -X POST https://genban.ai/api/knowledge/batch-import -H 'Authorization: Bearer TOKEN' -H 'Content-Type: application/json' -d @import_batch.json")
