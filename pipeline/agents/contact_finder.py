#!/usr/bin/env python3
"""
Agent 2: 🎯 决策人猎头 (Contact Finder) — AI 升级版

Goal: 为 A/B 级线索找到关键决策人的姓名、职位、邮箱、LinkedIn
Uses: 网站抓取 + OpenAI LLM 智能分析 + 邮箱推断
Input: leads.db 中 status='new' 的线索
Output: leads.db 中 status='enriched' 的线索

策略 (LLM 驱动):
- 分析网站内容识别公司规模 → 决定目标角色
- 小公司(<50人): 找 Founder/CEO/Owner
- 中型公司(50-500人): 找 Purchasing Manager + Department Head
- 大公司(>500人): 找 Product Manager/Engineer 先
"""
import json, os, sys, time, re
from datetime import datetime
from urllib.parse import urlparse

PIPELINE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PIPELINE_DIR)

from db import get_db, update_lead_enrichment

# Regex patterns (fast pre-extraction before LLM analysis)
EMAIL_RE = re.compile(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}')
PHONE_RE = re.compile(r'\+?[\d\-\(\)\s\.]{8,20}')
NOISE_EMAILS = {'example','test','domain','sentry','github','w3.org','schema',
                'email','noreply','no-reply','hello','info','support','admin','contact'}

def _is_noise_email(email):
    prefix = email.split('@')[0].lower()
    return any(n in prefix for n in NOISE_EMAILS)


def _scrape_site(website, domain):
    """Scrape website for text content. Returns raw text from key pages."""
    texts = {}
    paths = ['', '/contact', '/about', '/about-us', '/team', '/company']
    try:
        import urllib.request
        from urllib.error import URLError

        for path in paths[:4]:  # Limit to 4 pages
            try:
                url = website.rstrip('/') + path
                req = urllib.request.Request(url, headers={
                    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
                })
                with urllib.request.urlopen(req, timeout=8) as resp:
                    text = resp.read().decode('utf-8', errors='ignore')
                    texts[path or '/'] = text[:8000]  # Limit per page
            except:
                continue
    except:
        pass
    return texts


def _fast_extract(texts):
    """Fast regex extraction before LLM analysis."""
    all_text = ' '.join(texts.values())
    emails = list(set(
        e for e in EMAIL_RE.findall(all_text)
        if not _is_noise_email(e)
    ))
    phones = list(set(p.strip() for p in PHONE_RE.findall(all_text)
                      if len(re.sub(r'[\s\-\(\)\.]', '', p)) > 7))[:5]
    return emails, phones


def ai_find_contacts(lead, scraped_texts, fast_emails, fast_phones):
    """Use LLM to analyze scraped content and identify decision makers."""
    try:
        from ai_client import llm

        # Prepare context for LLM
        page_snippets = []
        for path, text in scraped_texts.items():
            page_snippets.append(f"--- {path} ---\n{text[:1500]}")

        prompt = f"""Analyze this company website to find key decision-makers for B2B sales outreach.

Company: {lead['company']}
Domain: {lead['domain']}
Country: {lead.get('country', 'Unknown')}

Website content (key pages):
{chr(10).join(page_snippets[:3])}

Pre-extracted emails: {json.dumps(fast_emails[:5])}
Pre-extracted phones: {json.dumps(fast_phones[:3])}

Return a JSON object with:
- company_size_guess: "small" (<50), "medium" (50-500), or "large" (>500)
- industry: what industry they're in
- contacts: array of {{name, title, email, linkedin_hint, confidence (1-10), is_decision_maker (true/false)}}
  Prioritize: CEO/Founder for small, Purchasing Manager for medium, Product Manager for large companies
- best_contact: the single best person to email
- email_format: {{format: "first@domain" or "first.last@domain" etc, confidence: 1-10}}
- outreach_strategy: one sentence on how to approach this company
- overall_contact_quality: 1-10"""

        result = llm.json(
            system="You are a B2B sales intelligence analyst. Find decision-makers from website content. Output valid JSON only.",
            user=prompt,
            max_tokens=768,
            temperature=0.2,
        )
        return result

    except Exception as e:
        print(f"    ⚠️ AI contact finding failed: {e}", file=sys.stderr)
        return None


def search_contact_for_lead(lead, use_ai=True):
    """Search for contact information for one lead."""
    result = {
        'contact_name': '',
        'contact_title': '',
        'contact_linkedin': '',
        'emails': json.loads(lead['emails']) if isinstance(lead['emails'], str) else (lead['emails'] or []),
        'phones': json.loads(lead['phones']) if isinstance(lead['phones'], str) else (lead['phones'] or []),
        'score': lead['score'] or 30,
        'grade': 'C',
        'company_size': '',
        'industry': '',
    }

    domain = lead['domain']
    website = lead['website']

    # Step 1: Scrape website
    scraped = _scrape_site(website, domain)

    # Step 2: Fast regex extraction
    fast_emails, fast_phones = _fast_extract(scraped)

    # Merge fast results
    for e in fast_emails:
        if e not in result['emails']:
            result['emails'].append(e)
    for p in fast_phones:
        if p not in result['phones']:
            result['phones'].append(p)

    # Step 3: AI analysis (if enabled and we have content)
    if use_ai and scraped:
        ai_result = ai_find_contacts(lead, scraped, fast_emails, fast_phones)

        if ai_result:
            # Company info
            result['company_size'] = ai_result.get('company_size_guess', '')
            result['industry'] = ai_result.get('industry', '')

            # Primary contact
            contacts = ai_result.get('contacts', [])
            decision_makers = [c for c in contacts if c.get('is_decision_maker')]
            best = ai_result.get('best_contact', {})

            if best:
                result['contact_name'] = best.get('name', '')
                result['contact_title'] = best.get('title', '')
            elif decision_makers:
                dm = decision_makers[0]
                result['contact_name'] = dm.get('name', '')
                result['contact_title'] = dm.get('title', '')

            # AI-scored emails
            ai_emails = [c.get('email', '') for c in contacts if c.get('email')]
            for e in ai_emails:
                if e and e not in result['emails'] and not _is_noise_email(e):
                    result['emails'].append(e)

            # Store full AI analysis as notes
            result['_ai_analysis'] = {
                'company_size': result['company_size'],
                'industry': result['industry'],
                'contacts_found': len(contacts),
                'decision_makers': len(decision_makers),
                'quality': ai_result.get('overall_contact_quality', 5),
            }

    # Score the lead based on contact data quality
    if result['contact_name']:
        result['score'] += 20
    if result['contact_title']:
        result['score'] += 10
    if result['emails']:
        result['score'] += 15
    if result['phones']:
        result['score'] += 10
    if result['company_size']:
        result['score'] += 5

    # Grade
    if result['score'] >= 70:
        result['grade'] = 'A'
    elif result['score'] >= 45:
        result['grade'] = 'B'
    else:
        result['grade'] = 'C'

    return result


def find_contacts(limit=20, use_ai=True):
    """Find contacts for new leads."""
    with get_db() as conn:
        leads = conn.execute("""
            SELECT * FROM leads WHERE status='new' 
            ORDER BY score DESC, discovered_at DESC LIMIT ?
        """, (limit,)).fetchall()

    if not leads:
        print("  ⚠️ No new leads to enrich", file=sys.stderr)
        return []

    print(f"  🎯 Enriching {len(leads)} leads...", file=sys.stderr)
    enriched = []

    for i, lead in enumerate(leads):
        print(f"    [{i+1}/{len(leads)}] {lead['domain']}", file=sys.stderr)
        contact = search_contact_for_lead(lead, use_ai=use_ai)
        update_lead_enrichment(lead['id'], contact)

        # If AI found company info, display it
        if contact.get('_ai_analysis'):
            ai = contact['_ai_analysis']
            print(f"      🏢 {ai.get('company_size','?')} | 👤 {ai.get('decision_makers',0)} DMs | ⭐ {ai.get('quality','?')}/10", file=sys.stderr)

        enriched.append({**dict(lead), **contact})
        time.sleep(0.5)

    a_count = sum(1 for e in enriched if e.get('grade') == 'A')
    b_count = sum(1 for e in enriched if e.get('grade') == 'B')

    if use_ai:
        try:
            from ai_client import llm
            print(f"  ✓ Enriched: A={a_count} B={b_count} C={len(enriched)-a_count-b_count} | 🤖 {llm.call_count} AI calls", file=sys.stderr)
            llm.reset_count()
        except:
            print(f"  ✓ Enriched: A={a_count} B={b_count} C={len(enriched)-a_count-b_count}", file=sys.stderr)
    else:
        print(f"  ✓ Enriched: A={a_count} B={b_count} C={len(enriched)-a_count-b_count}", file=sys.stderr)

    return enriched


# ── GOAL ──
GOAL = """
Goal: 为每条新线索找到关键决策人（AI 增强）
输入: leads.db (status=new)
输出: leads.db (status=enriched, contact_name/email/phone/linkedin)
策略: 网站抓取 → LLM 分析 → 角色匹配 → 邮箱推断
降级: AI 不可用时退回到基础正则提取
KPI: 富化率 ≥ 60%, 决策人准确率 ≥ 70%
"""
