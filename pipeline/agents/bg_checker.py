#!/usr/bin/env python3
"""
Agent 3: 📋 背调专家 (Background Checker) — AI 升级版

Goal: 审查客户资质，A/B/C 三级分类，淘汰低质量线索
Uses: 网站质量扫描 + OpenAI LLM 综合评估
Input: leads.db 中 status='enriched' 的线索
Output: leads.db 中 grade 更新为 A/B/C

评估维度 (LLM 分析):
1. 网站专业度 (SSL, 产品目录, 多页面)
2. 进口经验 (是否有中国采购经验)
3. 公司活跃度 (LinkedIn, 近期更新)
4. 业务匹配度 (产品线是否匹配)
5. 联系人质量 (是否有决策人邮箱)
"""
import json, os, sys, time
from datetime import datetime
from urllib.parse import urlparse

PIPELINE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PIPELINE_DIR)

from db import get_db

# Fast pre-scan signals (no LLM needed)
IMPORT_SIGNALS = [
    'import', 'importer', 'importing', 'sourced from china', 'china sourcing',
    'overseas supplier', 'global sourcing', 'international procurement',
    'supply chain', 'logistics', 'freight forwarder', 'customs clearance',
    'container', 'shipping', 'FOB', 'CIF', 'EXW', 'bill of lading'
]


def quick_scan(domain, website):
    """Fast heuristic scan of website quality (pre-AI)."""
    quality = {
        'has_ssl': website.startswith('https://'),
        'has_products': False,
        'has_contact': False,
        'has_about': False,
        'import_signals': 0,
        'text_length': 0,
    }

    try:
        import urllib.request

        req = urllib.request.Request(website, headers={
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
        })
        with urllib.request.urlopen(req, timeout=8) as resp:
            text = resp.read().decode('utf-8', errors='ignore').lower()
            quality['text_length'] = len(text)

            product_sigs = ['product', 'products', 'catalog', 'category', 'shop', 'collection']
            if any(s in text for s in product_sigs):
                quality['has_products'] = True

            contact_sigs = ['contact', 'email', 'phone', 'address', 'location']
            if any(s in text for s in contact_sigs):
                quality['has_contact'] = True

            about_sigs = ['about us', 'our story', 'our company', 'who we are', 'established']
            if any(s in text for s in about_sigs):
                quality['has_about'] = True

            for signal in IMPORT_SIGNALS:
                if signal.lower() in text:
                    quality['import_signals'] += 1

    except:
        pass

    return quality


def ai_background_check(lead, quick_quality):
    """Use LLM for comprehensive background evaluation."""
    try:
        from ai_client import llm

        emails = json.loads(lead['emails']) if isinstance(lead['emails'], str) else (lead['emails'] or [])
        phones = json.loads(lead['phones']) if isinstance(lead['phones'], str) else (lead['phones'] or [])

        prompt = f"""Evaluate this company as a potential B2B customer for our products.

Company: {lead['company']}
Domain: {lead['domain']}
Country: {lead.get('country', 'Unknown')}
Product Line: {lead.get('product_line', 'Unknown')}

Website scan:
  SSL: {quick_quality.get('has_ssl', False)}
  Has product pages: {quick_quality.get('has_products', False)}
  Has contact page: {quick_quality.get('has_contact', False)}
  Has about page: {quick_quality.get('has_about', False)}
  Import signals: {quick_quality.get('import_signals', 0)}
  Page length: {quick_quality.get('text_length', 0)} chars

Contact data:
  Contact name: {lead.get('contact_name', 'N/A')}
  Contact title: {lead.get('contact_title', 'N/A')}
  Emails found: {len(emails)}
  Phones found: {len(phones)}
  Company size guess: {lead.get('company_size', 'unknown')}

Return a JSON object with:
- grade: "A", "B", or "C"
  A: High potential — professional site, good contact data, likely importer
  B: Medium potential — decent site, some contact data, worth following up
  C: Low potential — thin site, no contact data, likely not a real buyer
- score: 0-100 overall score
- is_real_company: true/false
- import_likelihood: 1-10 (how likely they import from China)
- strengths: array of 1-3 company strengths
- weaknesses: array of 1-3 concerns
- recommendation: one sentence action recommendation
- risk_flags: array of any red flags"""

        result = llm.json(
            system="You are a B2B due diligence expert. Evaluate companies for import potential. Be decisive — don't default to B. Output valid JSON only.",
            user=prompt,
            max_tokens=512,
            temperature=0.2,
        )
        return result

    except Exception as e:
        print(f"    ⚠️ AI background check failed: {e}", file=sys.stderr)
        return None


def grade_lead(lead, use_ai=True):
    """Grade a lead A/B/C with AI assistance."""
    score = lead['score'] or 30

    # Quick scan
    quality = quick_scan(lead['domain'], lead['website'])

    if use_ai:
        ai_result = ai_background_check(lead, quality)

        if ai_result:
            return {
                'grade': ai_result.get('grade', 'C'),
                'score': ai_result.get('score', score),
                'quality': quality,
                'ai_assessment': {
                    'import_likelihood': ai_result.get('import_likelihood', 5),
                    'is_real_company': ai_result.get('is_real_company', True),
                    'strengths': ai_result.get('strengths', []),
                    'weaknesses': ai_result.get('weaknesses', []),
                    'recommendation': ai_result.get('recommendation', ''),
                    'risk_flags': ai_result.get('risk_flags', []),
                }
            }

    # Fallback: heuristic scoring
    quality_score = 0
    if quality['has_ssl']: quality_score += 10
    if quality['has_products']: quality_score += 15
    if quality['has_contact']: quality_score += 10
    if quality['has_about']: quality_score += 10
    quality_score += min(quality['import_signals'] * 5, 25)
    score += quality_score

    emails = json.loads(lead['emails']) if isinstance(lead['emails'], str) else (lead['emails'] or [])
    if emails: score += 10
    if lead.get('contact_name'): score += 10
    if lead.get('contact_linkedin'): score += 5

    if score >= 70: grade = 'A'
    elif score >= 45: grade = 'B'
    else: grade = 'C'

    return {'grade': grade, 'score': score, 'quality': quality}


def check_all(limit=30, use_ai=True):
    """Background check for enriched leads."""
    with get_db() as conn:
        leads = conn.execute("""
            SELECT * FROM leads WHERE status='enriched' AND grade='C'
            ORDER BY score DESC LIMIT ?
        """, (limit,)).fetchall()

    if not leads:
        print("  ⚠️ No leads to background-check", file=sys.stderr)
        return []

    print(f"  📋 Checking {len(leads)} leads...", file=sys.stderr)
    results = []

    for i, lead in enumerate(leads):
        print(f"    [{i+1}/{len(leads)}] {lead['domain']}", file=sys.stderr)
        grading = grade_lead(lead, use_ai=use_ai)

        # Display AI assessment if available
        if grading.get('ai_assessment'):
            ai = grading['ai_assessment']
            print(f"      {'🟢' if grading['grade']=='A' else '🟡' if grading['grade']=='B' else '🔴'} {grading['grade']} | import:{ai['import_likelihood']}/10 | {ai.get('recommendation','')[:60]}", file=sys.stderr)

        # Save grade
        notes = lead.get('notes', '') or ''
        if grading.get('ai_assessment'):
            assessment_str = json.dumps(grading['ai_assessment'], ensure_ascii=False)
            notes = (notes + '\n' + assessment_str).strip()

        with get_db() as conn:
            conn.execute("""
                UPDATE leads SET grade=?, score=?, notes=?,
                last_action='bg_checked', last_action_at=?, updated_at=datetime('now')
                WHERE id=?
            """, (grading['grade'], grading['score'], notes,
                  datetime.now().isoformat(), lead['id']))

        results.append({**dict(lead), **grading})
        time.sleep(0.3)

    a_count = sum(1 for r in results if r['grade'] == 'A')
    b_count = sum(1 for r in results if r['grade'] == 'B')
    c_count = sum(1 for r in results if r['grade'] == 'C')

    # Archive C-grade leads
    with get_db() as conn:
        conn.execute("""
            UPDATE leads SET status='archived', updated_at=datetime('now')
            WHERE grade='C' AND status='enriched'
        """)

    if use_ai:
        try:
            from ai_client import llm
            print(f"  ✓ Graded: A={a_count} B={b_count} C={c_count} (archived) | 🤖 {llm.call_count} AI calls", file=sys.stderr)
            llm.reset_count()
        except:
            print(f"  ✓ Graded: A={a_count} B={b_count} C={c_count} (archived)", file=sys.stderr)
    else:
        print(f"  ✓ Graded: A={a_count} B={b_count} C={c_count} (archived)", file=sys.stderr)

    return results


# ── GOAL ──
GOAL = """
Goal: 审查客户资质，A/B/C 三级分类（AI 增强）
评估: LLM 综合分析网站质量 + 进口经验 + 联系人质量 + 业务匹配度
输出: A级(立即联系) / B级(本周联系) / C级(归档淘汰)
降级: AI 不可用时退回到启发式评分
KPI: A级准确率 ≥ 85%, C级淘汰率 ≥ 30%
"""
