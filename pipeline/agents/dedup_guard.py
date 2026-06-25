#!/usr/bin/env python3
"""
🔒 去重卫士 (Dedup Guardian)

Goal: 防止重复开发同一客户。三层防护：
1. 精确匹配 — domain+product hash (已有)
2. 模糊匹配 — 公司名相似度、根域名相同
3. AI 语义匹配 — LLM 判断两条记录是否是同一家公司
4. 黑名单 — 退信/被举报/90天内已联系过的域名自动拦截
"""
import json, os, sys, re
from datetime import datetime

PIPELINE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PIPELINE_DIR)

from db import (
    get_db, is_domain_blocked, is_recently_contacted,
    get_duplicate_candidates, get_all_contacted_domains, get_all_contacted_companies
)


def normalize_company(name):
    """Normalize company name for comparison."""
    if not name:
        return ''
    # Lowercase, remove punctuation, trim
    name = re.sub(r'[^\w\s]', '', name.lower())
    # Remove common suffixes
    for suffix in [' inc', ' llc', ' ltd', ' co', ' corp', ' limited', ' pte', ' gmbh', ' sarl', ' bv', ' plc']:
        name = name.replace(suffix, '')
    # Remove common prefixes
    name = name.strip()
    # Take first meaningful part
    words = name.split()
    if len(words) > 3:
        name = ' '.join(words[:3])
    return name


def ai_is_duplicate(lead, candidates):
    """Use LLM to check if this lead is a duplicate of existing leads."""
    if not candidates or len(candidates) < 1:
        return False, None

    try:
        from ai_client import llm

        prompt = f"""Determine if this new lead is a duplicate of an existing lead.

NEW LEAD:
  Company: {lead.get('company', '')}
  Domain: {lead.get('domain', '')}
  Country: {lead.get('country', '')}

EXISTING LEADS (check for duplicates):
{json.dumps([{'company': c['company'], 'domain': c['domain'], 'status': c['status']} for c in candidates[:5]], ensure_ascii=False)}

Return JSON:
{{
  "is_duplicate": true/false,
  "duplicate_of": "company name of the duplicate, or null",
  "confidence": 0.0-1.0,
  "reason": "one short sentence"
}}"""

        result = llm.json(
            system="You detect duplicate B2B company records. Be conservative — only flag if confident. Same company with different domain = duplicate. Different divisions of conglomerate = not duplicate. Output valid JSON only.",
            user=prompt,
            max_tokens=256,
            temperature=0.1,
        )
        return result.get('is_duplicate', False), result

    except Exception as e:
        # Fallback: simple name/domain matching
        for c in candidates:
            if normalize_company(lead.get('company', '')) == normalize_company(c.get('company', '')):
                return True, {'duplicate_of': c['company'], 'confidence': 0.8, 'reason': 'name match'}
        return False, None


def check_lead(lead, use_ai=True):
    """
    Full dedup check on a lead. Returns (is_duplicate, reason_dict).
    Checks: blocked, recently contacted, exact domain, fuzzy name, AI semantic.
    """
    domain = (lead.get('domain', '') or '').lower().strip()
    company = lead.get('company', '') or ''

    # Layer 1: Blocked domains (spam reports, bounces)
    is_blocked, block_reason = is_domain_blocked(domain)
    if is_blocked:
        return True, {'layer': 'blocklist', 'reason': f'Domain blocked: {block_reason}'}

    # Layer 2: Company-level 24h check
    try:
        from agents.company_registry import init_company_registry
        init_company_registry()
        cid_row = __import__('db').get_db().__enter__().execute(
            "SELECT canonical_company_id FROM leads WHERE domain=? LIMIT 1", (domain,)
        ).fetchone()
        if cid_row and cid_row['canonical_company_id']:
            from agents.company_registry import is_company_contacted_today
            if is_company_contacted_today(cid_row['canonical_company_id']):
                return True, {'layer': 'company_24h', 'reason': 'Same company contacted in last 24h'}
    except:
        pass

    # Layer 2b: Recently contacted (90 days)
    if is_recently_contacted(domain, days=90):
        return True, {'layer': 'recently_contacted', 'reason': f'Contacted within 90 days'}

    # Layer 3: Exact duplicate candidates
    candidates = get_duplicate_candidates(company, domain)
    if not candidates:
        return False, {'layer': 'clean', 'reason': 'No duplicates found'}

    # Layer 4: Fuzzy name matching
    norm_new = normalize_company(company)
    for c in candidates:
        norm_existing = normalize_company(c['company'])
        if norm_new and norm_existing and len(norm_new) > 3:
            if norm_new == norm_existing:
                return True, {
                    'layer': 'fuzzy_name',
                    'reason': f'Company name match: {c["company"]}',
                    'duplicate_id': c['id'],
                    'duplicate_status': c['status'],
                }
            if norm_new in norm_existing or norm_existing in norm_new:
                return True, {
                    'layer': 'fuzzy_name_partial',
                    'reason': f'Partial name match: {c["company"]}',
                    'duplicate_id': c['id'],
                }

    # Layer 5: AI semantic (if enabled)
    if use_ai and candidates:
        is_dup, ai_result = ai_is_duplicate(lead, candidates)
        if is_dup and ai_result:
            return True, {
                'layer': 'ai_semantic',
                'reason': ai_result.get('reason', 'AI detected duplicate'),
                'confidence': ai_result.get('confidence', 0.5),
                'duplicate_of': ai_result.get('duplicate_of', ''),
            }

    return False, {'layer': 'clean', 'reason': 'Passed all checks'}


def filter_duplicates(leads, use_ai=True):
    """Filter out duplicate leads from a batch."""
    unique, dupes = [], []
    contacted_domains = get_all_contacted_domains()

    print(f"  🔒 Dedup checking {len(leads)} leads (against {len(contacted_domains)} known)...", file=sys.stderr)

    for lead in leads:
        domain = (lead.get('domain', '') or '').lower().strip()

        # Quick domain-level check in contacted set
        if domain in contacted_domains:
            dupes.append(lead)
            print(f"    🔄 DUPE: {domain[:30]} — already in pipeline", file=sys.stderr)
            continue

        # Full check
        is_dup, info = check_lead(lead, use_ai=use_ai)
        if is_dup:
            dupes.append(lead)
            print(f"    🔄 DUPE: {domain[:30]} — {info.get('reason', '')[:60]}", file=sys.stderr)

            # Mark as duplicate in DB
            try:
                with get_db() as conn:
                    conn.execute("""
                        UPDATE leads SET status='archived', 
                        notes='Auto-dedup: ' || ?, updated_at=datetime('now')
                        WHERE id=?
                    """, (info.get('reason', 'duplicate'), lead.get('id')))
            except:
                pass
        else:
            unique.append(lead)

    print(f"  🔒 Dedup: {len(unique)} unique, {len(dupes)} blocked", file=sys.stderr)
    return unique, dupes


# ── GOAL ──
GOAL = """
Goal: 5 层防护防止重复开发同一客户
L1: 黑名单(退信/举报) → L2: 90天冷却期 → L3: 精确域名匹配
→ L4: 公司名模糊匹配 → L5: AI语义判断
KPI: 重复率 < 5%
"""
