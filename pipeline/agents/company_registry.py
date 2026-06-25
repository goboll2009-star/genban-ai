#!/usr/bin/env python3
"""
🏢 公司注册表 (Company Registry)

Goal: 公司级去重 — 将不同域名/不同写法归到同一 canonical_company_id。
策略: 规则匹配 → 域名根匹配 → LLM 聚类 → 人工确认候选

三层匹配:
  L1: 精确域名匹配 (same root domain)
  L2: 公司名模糊匹配 (去除 Inc/Ltd/LLC 后相似度)
  L3: LLM 语义聚类 (判断是否同一家公司)
"""
import json, os, sys, re
from datetime import datetime
from collections import defaultdict

PIPELINE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PIPELINE_DIR)

from db import get_db


def init_company_registry():
    """Ensure canonical_company_id column exists and company_registry table exists."""
    with get_db() as conn:
        # Add canonical_company_id to leads if not exists
        try:
            conn.execute("ALTER TABLE leads ADD COLUMN canonical_company_id TEXT")
        except:
            pass  # Column already exists

        # Create company_registry table
        conn.execute("""
            CREATE TABLE IF NOT EXISTS company_registry (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                canonical_name TEXT,
                root_domain TEXT,
                aliases TEXT,          -- JSON array of known aliases
                domains TEXT,          -- JSON array of known domains
                linkedin_url TEXT,
                country TEXT,
                confidence REAL DEFAULT 0.5,
                created_at TEXT DEFAULT (datetime('now')),
                updated_at TEXT DEFAULT (datetime('now'))
            )
        """)
        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_cr_root_domain ON company_registry(root_domain)
        """)
        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_leads_canonical ON leads(canonical_company_id)
        """)


def normalize_name(name):
    """Normalize company name for matching."""
    if not name:
        return ''
    name = name.lower().strip()
    # Remove legal suffixes
    for suffix in [
        ' inc', ' llc', ' ltd', ' co', ' corp', ' corporation',
        ' limited', ' pte', ' gmbh', ' sarl', ' bv', ' plc',
        ' ab', ' oy', ' as', ' ag', ' kg', ' spa', ' srl',
        ' llp', ' lp', ' inc.', ' llc.', ' ltd.', ' co.', ' corp.',
    ]:
        name = name.replace(suffix, '')
    # Remove punctuation
    name = re.sub(r'[^\w\s]', '', name)
    # Normalize whitespace
    name = ' '.join(name.split())
    return name.strip()


def extract_root_domain(domain):
    """Extract root domain for matching (strip subdomains and country TLDs)."""
    if not domain:
        return ''
    d = domain.lower().replace('www.', '').replace('shop.', '').replace('store.', '').replace('mail.', '')
    # For .co.uk, .com.au etc, keep one level up
    parts = d.split('.')
    if len(parts) >= 2:
        if parts[-2] in ('co', 'com', 'org', 'net', 'gov', 'edu') and len(parts) >= 3:
            return '.'.join(parts[-3:])
        return '.'.join(parts[-2:])
    return d


def find_or_create_canonical(company_name, domain, use_ai=True):
    """
    Find existing canonical company ID or create new one.
    Returns (canonical_id, is_new).
    """
    root = extract_root_domain(domain)
    norm = normalize_name(company_name)

    with get_db() as conn:
        # L1: Exact root domain match
        existing = conn.execute("""
            SELECT id, canonical_name, domains FROM company_registry
            WHERE root_domain=?
        """, (root,)).fetchone()

        if existing:
            # Update domains list
            domains = json.loads(existing['domains']) if isinstance(existing['domains'], str) else (existing['domains'] or [])
            if domain not in domains:
                domains.append(domain)
                conn.execute("UPDATE company_registry SET domains=?, updated_at=? WHERE id=?",
                            (json.dumps(domains), datetime.now().isoformat(), existing['id']))
            return existing['id'], False

        # L2: Normalized name match
        if norm and len(norm) > 3:
            all_registry = conn.execute("SELECT id, canonical_name FROM company_registry").fetchall()
            for r in all_registry:
                r_norm = normalize_name(r['canonical_name'])
                if r_norm and len(r_norm) > 3:
                    if r_norm == norm or r_norm in norm or norm in r_norm:
                        # Update aliases and domains
                        aliases = json.loads(existing['domains']) if False else []
                        conn.execute("UPDATE company_registry SET domains=json_insert(domains, '$[#]', ?), updated_at=? WHERE id=?",
                                    (domain, datetime.now().isoformat(), r['id']))
                        return r['id'], False

        # L3: LLM clustering (if AI enabled and we have candidates)
        if use_ai:
            candidates = conn.execute("""
                SELECT id, canonical_name, domains FROM company_registry LIMIT 200
            """).fetchall()
            if candidates:
                ai_id = ai_find_match(company_name, domain, norm,
                                      [(c['id'], c['canonical_name']) for c in candidates])
                if ai_id:
                    conn.execute("UPDATE company_registry SET domains=json_insert(domains, '$[#]', ?), updated_at=? WHERE id=?",
                                (domain, datetime.now().isoformat(), ai_id))
                    return ai_id, False

        # Create new entry
        cur = conn.execute("""
            INSERT INTO company_registry (canonical_name, root_domain, aliases, domains, country)
            VALUES (?, ?, ?, ?, ?)
        """, (company_name[:200], root, json.dumps([company_name]), json.dumps([domain]), ''))
        return cur.lastrowid, True


def ai_find_match(company_name, domain, norm_name, candidates):
    """Use LLM to check if company matches any existing registry entry."""
    if len(candidates) > 50:
        candidates = candidates[:50]  # Limit for prompt size

    try:
        from ai_client import llm

        prompt = f"""Determine if this company matches any existing entries.

NEW: {company_name} (domain: {domain})

EXISTING:
{json.dumps([{'id': c[0], 'name': c[1]} for c in candidates[:30]], ensure_ascii=False)}

Return JSON:
{{"match_id": <id if match else null>, "confidence": 0.0-1.0, "reason": "..."}}"""

        result = llm.json(
            system="You match company names. Only match if same legal entity. Different subsidiaries = no match. Output valid JSON only.",
            user=prompt, max_tokens=256, temperature=0.1,
        )
        if result.get('confidence', 0) > 0.7:
            return result['match_id']
    except:
        pass
    return None


def assign_canonical_ids(limit=50):
    """Batch assign canonical_company_id to leads that don't have one."""
    with get_db() as conn:
        leads = conn.execute("""
            SELECT id, company, domain FROM leads
            WHERE canonical_company_id IS NULL AND company IS NOT NULL AND company != ''
            LIMIT ?
        """, (limit,)).fetchall()

    if not leads:
        return 0

    count = 0
    for lead in leads:
        cid, is_new = find_or_create_canonical(lead['company'], lead['domain'])
        with get_db() as conn:
            conn.execute("UPDATE leads SET canonical_company_id=? WHERE id=?", (str(cid), lead['id']))
        count += 1
        if is_new:
            print(f"    🆕 New company: {lead['company'][:40]}", file=sys.stderr)

    print(f"  🏢 Assigned canonical IDs: {count} leads", file=sys.stderr)
    return count


def is_company_contacted_today(canonical_id):
    """Check if any lead from this company was contacted in the last 24h."""
    with get_db() as conn:
        cutoff = (datetime.now() - __import__('datetime').timedelta(hours=24)).isoformat()
        row = conn.execute("""
            SELECT COUNT(*) as n FROM leads l
            JOIN emails e ON l.id = e.lead_id
            WHERE l.canonical_company_id=? AND e.status='sent' AND e.sent_at > ?
        """, (str(canonical_id), cutoff)).fetchone()
        return (row['n'] if row else 0) > 0


def get_company_count():
    """Get total unique companies in registry."""
    with get_db() as conn:
        row = conn.execute("SELECT COUNT(*) as n FROM company_registry").fetchone()
        return row['n'] if row else 0


# ── GOAL ──
GOAL = """
Goal: 公司级去重 — 同一公司多域名归为一个 canonical_company_id
三层: 域名根匹配 → 公司名模糊匹配 → LLM 聚类
集成: 邮件发送前检查 24h 内同公司不重发
"""
