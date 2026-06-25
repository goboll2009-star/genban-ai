#!/usr/bin/env python3
"""
🛡️ 质量守门员 (Quality Guardian)

Goal: 在邮件发送前评估每条线索和邮件的质量，拦截低质量内容，防止被举报。
Uses: OpenAI/DeepSeek LLM 多维度评分

检查维度:
1. 产品匹配度 — 客户的业务是否真的和我们的产品相关
2. 公司真实性 — 是不是冒牌公司、个人博客、内容农场
3. 邮件垃圾风险 — 内容会不会被标记为垃圾邮件
4. 联系人质量 — 邮箱是否有效，收件人是否是决策者
"""
import json, os, sys, re
from datetime import datetime

PIPELINE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PIPELINE_DIR)

from db import get_db, record_quality_score

# ── Spam trigger words ──
SPAM_TRIGGERS = [
    'free', 'buy now', 'act now', 'limited time', 'exclusive deal',
    '100% free', 'guaranteed', 'no obligation', 'special promotion',
    'click here', 'click below', 'open now', 'urgent', 'don\'t delete',
    'dear friend', 'dear sir/madam', 'to whom it may concern',
    '!!!!!!!!', '$$$', '100% satisfied', 'risk free',
    'this is not spam', 'not spam', 'bulk email',
]

# ── Invalid/non-business TLDs ──
NON_BUSINESS_TLDS = {
    '.tk', '.ml', '.ga', '.cf', '.gq',  # Free domains, often spam
    '.xyz', '.top', '.club', '.online', '.site',  # Often spam farms
    '.blogspot.com', '.wordpress.com', '.wixsite.com',  # Free blogs
}


# ── Hard blacklist: registered domains that are never B2B customers ──
NOISE_REGISTERED_DOMAINS = {
    # Dictionary / translation / language reference
    "yuesha.com", "iciba.com", "hujiang.com", "ichacha.net",
    "tingclass.net", "koolearn.com", "zhuaniao.com", "bzxz.net",
    "eudic.net", "letmeenglish.com",
    # Job boards
    "indeed.com", "simplyhired.com", "bayt.com",
    # Movie/TV/entertainment
    "douban.com",
    # Messaging / social (not business buyers)
    "t.me", "telegram.org",
    # Sales engagement tools (not customers)
    "instantly.ai",
    # B2B directories / marketplaces / aggregators
    "exporthub.com", "metoree.com", "accio.com",
    # News / media / blogs
    "arstechnica.com",
    # Consulting (sales training, not product buyers)
    "switchgear.ca",
    # Market research / analyst firms (not customers)
    "intelmarketresearch.com", "24chemicalresearch.com",
    # Non-business tool sites
    "customcursor.net",
    # Software download portals (not customers)
    "7-zip.org", "win-rar.com", "winzip.com", "bandizip.com",
    # AI voice platforms (not customers)
    "bland.ai",
    # Job platforms
    "heyjobs.de",
}

# ── URL path patterns that indicate non-business pages ──
NOISE_URL_PATTERNS = [
    "/dict/", "/dict?", "/search?q=", "/word?w=", "/mdicts/",
    "/subject/",  # douban movie/book subjects
    "/plp/",      # accio product listing pages
    "/categories/",  # metoree directories
]

# ── Company name patterns that indicate noise ──
NOISE_COMPANY_PATTERNS = [
    "是什么意思", "的解释和发音", "搜索 词典", "英语词典",
    "Looking Season", "Switchgear Sales", "Switchgear Jobs",
    "Sales Engagement and Lead Intelligence",
    "欧路词典",
]


def ai_check_product_match(lead, product_cred):
    """LLM evaluates if this company actually needs our product."""
    try:
        from ai_client import llm

        prompt = f"""Evaluate if this company is a genuine potential customer for our product.

OUR PRODUCT:
  Product line: {lead.get('product_line', '')}
  Specialty: {product_cred.get('specialty', '')}
  Typical clients: {product_cred.get('clients', '')}

CUSTOMER:
  Company: {lead.get('company', '')}
  Domain: {lead.get('domain', '')}
  Country: {lead.get('country', '')}
  Contact: {lead.get('contact_name', 'N/A')}
  Contact title: {lead.get('contact_title', 'N/A')}

Return JSON:
{{
  "product_match_score": 0.0-1.0,
  "is_genuine_customer": true/false,
  "industry": "guessed industry",
  "buyer_persona": "distributor/importer/oem/agent/end_user/not_a_buyer",
  "relevance_reason": "one sentence why relevant or not",
  "red_flags": ["list any concerns"]
}}"""

        result = llm.json(
            system="You are a B2B product-customer matching expert. Be skeptical — flag companies that clearly don't need the product. Output valid JSON only.",
            user=prompt,
            max_tokens=384,
            temperature=0.1,
        )
        return result

    except Exception as e:
        print(f"    ⚠️ Product match check failed: {e}", file=sys.stderr)
        return {'product_match_score': 0.5, 'is_genuine_customer': True, 'red_flags': []}


def ai_check_spam_risk(subject, body, company, contact_name):
    """LLM evaluates spam risk of a draft email."""
    try:
        from ai_client import llm

        # Quick heuristic checks
        heuristic_flags = []
        lower_text = (subject + ' ' + body).lower()
        for trigger in SPAM_TRIGGERS:
            if trigger in lower_text:
                heuristic_flags.append(f'contains spam trigger: "{trigger}"')

        prompt = f"""Evaluate this B2B cold email for spam risk.

Subject: {subject}
Body (first 500 chars): {body[:500]}
Recipient company: {company}
Recipient name: {contact_name or 'unknown'}

Heuristic flags found: {json.dumps(heuristic_flags) if heuristic_flags else 'none'}

Return JSON:
{{
  "spam_score": 0.0-1.0 (1.0=very spammy),
  "is_sendable": true/false (false if score > 0.7),
  "subject_quality": 0.0-1.0,
  "personalization_score": 0.0-1.0,
  "issues": ["list specific problems"],
  "suggestions": ["how to fix"]
}}"""

        result = llm.json(
            system="You are an email deliverability expert. Evaluate cold B2B emails for spam risk. Be conservative — flag risky content. Output valid JSON only.",
            user=prompt,
            max_tokens=384,
            temperature=0.1,
        )
        return result

    except Exception as e:
        print(f"    ⚠️ Spam check failed: {e}", file=sys.stderr)
        return {'spam_score': 0.3, 'is_sendable': True, 'issues': []}


def check_lead_quality(lead, product_cred, use_ai=True):
    """Full quality check on a lead. Returns score 0-100 and pass/fail."""
    score = 0.0
    reasons = []
    domain = (lead.get('domain', '') or '').lower()


    # ── Hard blacklist check (registered domain exact match) ──
    parts = domain.split(".")
    if len(parts) >= 2:
        registered = ".".join(parts[-2:])
    else:
        registered = domain
    if registered in NOISE_REGISTERED_DOMAINS:
        return {
            "pass": False, "score": 0,
            "reason": f"Blacklisted domain: {registered}",
            "checks": {"domain_quality": 0.0}
        }

    # ── URL path pattern check ──
    website = (lead.get("website", "") or "").lower()
    for pat in NOISE_URL_PATTERNS:
        if pat in website:
            return {
                "pass": False, "score": 0,
                "reason": f"Noise URL path pattern: {pat}",
                "checks": {"domain_quality": 0.0}
            }
    # 1. Domain basic checks
    for tld in NON_BUSINESS_TLDS:
        if domain.endswith(tld):
            return {
                'pass': False, 'score': 0,
                'reason': f'Non-business domain TLD: {tld}',
                'checks': {'domain_quality': 0.0}
            }

    # 2. Check for dictionary/encyclopedia/blog sites
    edu_noise = ['dictionary', 'cambridge', 'merriam', 'collins', 'wikipedia',
                 'blogspot', 'wordpress', 'medium', 'quora', 'reddit']
    # Extended noise patterns for non-business sites
    extended_noise_domains = {
        'dictionary', 'dict.', 'translate', 'translator', 'thesaurus',
        'english', 'language', 'vocabulary', 'grammar',
        'market', 'research', 'report', 'statistics', 'forecast',
        'trends', 'analysis', 'insight', 'survey', 'size', 'share',
        'growth', 'revenue', 'outlook',
    }
    for pat in extended_noise_domains:
        if pat in domain:
            return {
                'pass': False, 'score': 0,
                'reason': f'Non-business content site pattern: {pat}',
                'checks': {'domain_quality': 0.0}
            }
    for n in edu_noise:
        if n in domain:
            return {
                'pass': False, 'score': 0,
                'reason': f'Not a business site: {n} in domain',
                'checks': {'domain_quality': 0.0}
            }

    score += 20  # Basic domain passed

    # 3. Email quality check
    emails = json.loads(lead.get('emails', '[]')) if isinstance(lead.get('emails', '[]'), str) else (lead.get('emails', []) or [])
    if not emails:
        reasons.append('No email found')
    else:
        # Filter noise emails
        noise_prefixes = ['info', 'noreply', 'no-reply', 'hello', 'admin', 'support', 'contact']
        business_emails = [e for e in emails if not any(n in e.split('@')[0].lower() for n in noise_prefixes)]
        if not business_emails:
            reasons.append('Only generic emails (info@, contact@, etc.)')
            score += 5
        else:
            score += 20

    # 4. Contact name check
    if lead.get('contact_name'):
        score += 15
    else:
        reasons.append('No decision maker name')

    # 5. Company name quality
    company = (lead.get('company', '') or '').lower()
    short_company_names = ['download', 'free', 'best', 'cheap', 'online', 'official']
    if any(company == n or company.startswith(n + ' ') for n in short_company_names):
        reasons.append(f'Generic/non-business company name: {lead.get("company", "")}')


    # ── Company name noise pattern check ──
    for pat in NOISE_COMPANY_PATTERNS:
        if pat.lower() in company:
            return {
                "pass": False, "score": 0,
                "reason": f"Noise company pattern: {pat}",
                "checks": {"domain_quality": 0.0}
            }
    # 6. AI product match (if enabled)
    if use_ai:
        ai_result = ai_check_product_match(lead, product_cred)
        match_score = ai_result.get('product_match_score', 0.5) * 30
        score += match_score

        if not ai_result.get('is_genuine_customer', True):
            reasons.append(f'Not a genuine customer: {ai_result.get("relevance_reason", "")}')
            score -= 20

        red_flags = ai_result.get('red_flags', [])
        for flag in red_flags:
            reasons.append(flag)
            score -= 5
    else:
        score += 15  # Default match score

    # 7. Country quality bonus
    high_value_countries = ['US', 'UK', 'Germany', 'France', 'Italy', 'Spain', 'Netherlands',
                            'Canada', 'Australia', 'UAE', 'Saudi Arabia', 'Japan', 'Korea']
    if lead.get('country', '') in high_value_countries:
        score += 10

    # ── 8. Learned rules from human review feedback ──
    learned = _apply_learned_rules(lead)
    score += learned.get('boost', 0)
    for reason in learned.get('reasons', []):
        reasons.append(reason)

    score = max(0, min(100, score))
    passed = score >= 35

    result = {
        'pass': passed,
        'score': score,
        'reason': '; '.join(reasons) if reasons else 'Quality check passed',
        'checks': {
            'domain_quality': 1.0 if domain and '.' in domain else 0.0,
            'email_quality': 1.0 if emails else 0.0,
            'contact_quality': 1.0 if lead.get('contact_name') else 0.0,
            'product_match': match_score / 30 if use_ai else 0.5,
        }
    }

    # Record to DB
    try:
        record_quality_score(lead['id'], None, 'lead_quality', score / 100, result['reason'])
    except:
        pass

    return result


# ── Learned rules from human review feedback ──
LEARNED_RULES = None
LEARNED_RULES_LOADED_AT = None

def _load_learned_rules():
    """Load quality rules learned from human reviews."""
    global LEARNED_RULES, LEARNED_RULES_LOADED_AT
    import json
    rules_path = os.path.join(PIPELINE_DIR, 'quality_rules.json')
    if not os.path.exists(rules_path):
        return {}
    try:
        mtime = os.path.getmtime(rules_path)
        if LEARNED_RULES is not None and LEARNED_RULES_LOADED_AT == mtime:
            return LEARNED_RULES
        with open(rules_path) as f:
            data = json.load(f)
        LEARNED_RULES = data.get('rules', {})
        LEARNED_RULES_LOADED_AT = mtime
        return LEARNED_RULES
    except Exception:
        return {}


def _apply_learned_rules(lead):
    """Apply human-reviewed rules to adjust lead quality score."""
    rules = _load_learned_rules()
    if not rules:
        return {'boost': 0, 'reasons': []}

    boost = 0
    reasons = []
    domain = (lead.get('domain', '') or '').lower()
    company = (lead.get('company', '') or '').lower()
    source_query = (lead.get('source_query', '') or '').lower()
    country = (lead.get('country', '') or '')

    # Parse email
    emails_raw = lead.get('emails', '[]')
    try:
        import json as _json
        emails_list = _json.loads(emails_raw) if isinstance(emails_raw, str) else (emails_raw or [])
        first_email = emails_list[0].lower() if emails_list else ''
    except Exception:
        first_email = ''

    for name, rule in rules.items():
        signal = rule.get('signal', 0)
        if abs(signal) < 10:
            continue

        matched = False

        if name.startswith('query_'):
            kw = rule.get('keyword', '')
            if kw and kw in source_query:
                matched = True
        elif name.startswith('domain_'):
            feat = rule.get('feature', '')
            if feat == 'b2b_platform' and any(k in domain for k in ['alibaba','made-in-china','aliexpress','dhgate','indiamart','tradeindia']):
                matched = True
            elif feat == 'cabletie_keyword' and any(k in domain for k in ['cableties','cable-tie','cable_tie','ziptie','zip-tie']):
                matched = True
            elif feat == 'distribution_keyword' and any(k in domain for k in ['distributor','wholesale','supply','electrical']):
                matched = True
            elif feat == 'china_domain' and domain.endswith(('.cn', '.com.cn')):
                matched = True
            elif feat == 'manufacturer_keyword' and any(k in domain for k in ['manufacturer','factory','mfg','made-in']):
                matched = True
        elif name.startswith('company_'):
            feat = rule.get('feature', '')
            if feat == 'claims_manufacturer' and any(k in company for k in ['manufacturer','factory','mfg']):
                matched = True
            elif feat == 'claims_distributor' and any(k in company for k in ['supplier','wholesale','distributor','importer']):
                matched = True
            elif feat == 'cabletie_mentioned' and any(k in company for k in ['cable tie','zip tie','nylon tie']):
                matched = True
            elif feat == 'china_location' and any(k in company for k in ['china','chinese','shenzhen','dongguan','yueqing','wenzhou','ningbo']):
                matched = True
        elif name.startswith('country_'):
            c = rule.get('country', '')
            if c and c.lower() == country.lower():
                matched = True
        elif name.startswith('email_'):
            feat = rule.get('feature', '')
            if feat == 'free_email' and first_email and any(first_email.endswith(d) for d in ['@gmail.com','@yahoo.com','@hotmail.com']):
                matched = True
            elif feat == 'generic_mailbox' and first_email and any(k in first_email.split('@')[0] for k in ['sales','info','contact','enquiry','online']):
                matched = True
            elif feat == 'purchasing_mailbox' and first_email and any(k in first_email.split('@')[0] for k in ['purchase','procurement','sourcing','buyer']):
                matched = True
            elif feat == 'executive_mailbox' and first_email and any(k in first_email.split('@')[0] for k in ['ceo','founder','owner','president','director']):
                matched = True

        if matched:
            delta = int(signal)
            boost += delta
            direction = "↑" if delta > 0 else "↓"
            reasons.append(f"Learned: {rule.get('keyword', rule.get('feature', rule.get('country', '')))} {direction}{abs(delta)}")

    return {'boost': boost, 'reasons': reasons}



def check_email_quality(lead, email_data, use_ai=True):
    """Check email quality before sending. Returns pass/fail and spam score."""
    subject = email_data.get('subject', '')
    body = email_data.get('body', '')
    score = 50  # Start neutral
    issues = []
    suggestions = []

    # 1. Heuristic spam checks
    lower_all = (subject + ' ' + body).lower()
    for trigger in SPAM_TRIGGERS:
        if trigger in lower_all:
            issues.append(f'Spam trigger: "{trigger}"')
            score -= 15

    # 2. Subject line checks
    if not subject:
        issues.append('Empty subject')
        score -= 30
    elif len(subject) > 80:
        issues.append(f'Subject too long ({len(subject)} chars)')
        score -= 5
    elif subject.isupper():
        issues.append('ALL CAPS subject')
        score -= 15
    elif subject.count('!') > 2:
        issues.append('Too many exclamation marks')
        score -= 10
    elif subject.count('$') > 0:
        issues.append('Money symbol in subject')
        score -= 10

    # 3. Body checks
    if not body:
        issues.append('Empty body')
        score -= 30
    elif len(body) < 50:
        issues.append(f'Body too short ({len(body)} chars)')
        score -= 10
    elif '<html>' in body.lower() and 'text/plain' not in body.lower():
        suggestions.append('Include plain text version for better deliverability')

    # 4. Generic greeting check
    generic_greetings = ['dear sir', 'dear madam', 'to whom', 'dear friend', 'hello there']
    if any(g in lower_all for g in generic_greetings):
        issues.append('Generic greeting — personalize')
        score -= 10

    # 5. URL shortener check
    url_shorteners = ['bit.ly', 'tinyurl', 'goo.gl', 'ow.ly', 't.co']
    if any(u in lower_all for u in url_shorteners):
        issues.append('URL shortener detected — use full URLs')
        score -= 15

    # 6. AI spam check (if enabled)
    if use_ai:
        ai_result = ai_check_spam_risk(
            subject, body,
            lead.get('company', ''), lead.get('contact_name', '')
        )
        spam_score = ai_result.get('spam_score', 0.3)
        # Convert AI spam_score (0-1) to our score deduction
        score -= spam_score * 40
        if not ai_result.get('is_sendable', True):
            issues.append('AI flagged as unsendable')
        for issue in ai_result.get('issues', []):
            issues.append(issue)
        for sug in ai_result.get('suggestions', []):
            suggestions.append(sug)

    score = max(0, min(100, score))
    passed = score >= 40

    result = {
        'pass': passed,
        'score': score,
        'issues': issues,
        'suggestions': suggestions,
        'is_spam_risk': score < 30,
    }

    # Record to DB
    try:
        record_quality_score(lead['id'], email_data.get('email_id'), 'spam_risk', (100 - score) / 100, '; '.join(issues))
    except:
        pass

    return result


def guard_batch(leads, product_cred, use_ai=True):
    """Batch quality check on multiple leads."""
    print(f"  🛡️ Quality checking {len(leads)} leads...", file=sys.stderr)
    passed, failed = [], []

    for lead in leads:
        result = check_lead_quality(lead, product_cred, use_ai=use_ai)
        lead['_quality'] = result

        if result['pass']:
            passed.append(lead)
        else:
            failed.append(lead)
            print(f"    ❌ {lead.get('domain','?')[:30]}: {result['reason'][:60]}", file=sys.stderr)

    print(f"  🛡️ Quality gate: {len(passed)} passed, {len(failed)} blocked", file=sys.stderr)
    return passed, failed


# ── GOAL ──
GOAL = """
Goal: 在邮件发送前拦截低质量线索和垃圾邮件内容
维度: 产品匹配度 + 公司真实性 + 垃圾风险 + 联系人质量
输出: 每条线索/邮件 pass/fail + 质量评分
KPI: 拦截率 > 40%, 垃圾举报率 < 0.1%
"""
