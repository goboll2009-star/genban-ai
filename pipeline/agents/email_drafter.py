#!/usr/bin/env python3
"""
Agent 4: ✍️ 开发信写手 (Email Drafter) — AI 升级版

Goal: 为 A/B 级客户生成个性化开发信（邮件 + WhatsApp）
Uses: OpenAI LLM 生成定制化内容 + 模板引擎降级
Input: leads.db 中 grade=A/B 且 status='enriched'/'bg_checked' 的线索
Output: leads.db emails 表中 status='draft' 的记录

升级亮点:
  - LLM 根据客户画像、公司类型、产品线生成定制邮件
  - 自动适配 Agent/Distributor/Importer/OEM 等不同语气
  - AI 失败时自动降级到模板填充
"""
import json, os, re, sys, time, random
from datetime import datetime

PIPELINE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PIPELINE_DIR)

from db import get_db, insert_email

# ── Product credentials (shared context for LLM) ──
PRODUCT_CREDS = {
    "Cable Ties MFG": {
        "cert": "ISO 9001:2015 certified",
        "capacity": "50 million pieces/month",
        "specialty": "nylon 6/6, stainless steel 304/316, UV-resistant cable ties",
        "clients": "electrical, automotive, solar industries across 30+ countries"
    },
    "CWEUP": {
        "cert": "ISO 9001 & UL certified",
        "capacity": "4 production lines, 20,000+ units/month",
        "specialty": "custom wire harness and cable assembly",
        "clients": "OEM supplier for European and North American industrial equipment brands"
    },
    "SmallNM": {
        "cert": "CE & ISO certified",
        "capacity": "lab to industrial scale, 100-4000 bar",
        "specialty": "high pressure homogenizers for food, pharma, biotech",
        "clients": "research labs and production facilities in 20+ countries"
    },
    "DEF Injector": {
        "cert": "IATF 16949 certified",
        "capacity": "50,000+ units annually",
        "specialty": "DEF/SCR injectors compatible with Bosch, Delphi, Denso",
        "clients": "aftermarket distributors in Europe, Middle East, South America"
    },
    "Switchgear MFG": {
        "cert": "ISO 9001, IEC 62271 certified",
        "capacity": "medium voltage up to 40.5kV",
        "specialty": "RMU, SF6 and solid-insulated switchgear",
        "clients": "utility and industrial projects across Middle East, Africa, SE Asia"
    },
    "Switches MFG": {
        "cert": "ISO 9001, UL, CE certified",
        "capacity": "1 million+ switches monthly",
        "specialty": "micro, limit, toggle switches for industrial OEMs",
        "clients": "major appliance and industrial control brands"
    },
    "HXH Connector": {
        "cert": "ISO 9001, MIL-DTL certified",
        "capacity": "custom solutions, prototype to mass production",
        "specialty": "circular, heavy-duty, MIL-spec connectors",
        "clients": "defense, railway, heavy equipment industries"
    },
    "Goboll": {
        "cert": "ISO 9001:2015 certified",
        "capacity": "50+ CNC machines, 5-axis capability",
        "specialty": "precision CNC machining, custom metal fabrication",
        "clients": "European machinery and automotive brands"
    }
}

DEFAULT_CREDS = {
    "cert": "ISO 9001 certified manufacturer",
    "capacity": "",
    "specialty": "specializing in industrial components for global B2B clients",
    "clients": "serving customers across Europe, Americas, and Asia"
}

# ── Legacy templates (fallback) ──
LEGACY_EMAILS = {
    "Agent": {
        "subject": "[Product] agency representation — [Company] looking for [Country] partner",
        "body": """Hi [Name],

We're [Company], a [cert] in China, looking for a commission-based sales agent for our [specialty] line in [Country].

Why partner with us:
— Factory-direct pricing — your clients get competitive rates, healthy commissions
— No inventory required — we handle production, shipping, after-sales
— Exclusive territory available for the right partner
— Marketing support: samples, catalogs, technical specs at no cost

If agency representation fits [TheirCompany]'s model, I'd welcome a conversation about territory and commission. If not, a referral would be much appreciated.

Best regards,
[YourName]
[YourCompany] | [WhatsApp]
[Website]"""
    },
    "Default": {
        "subject": "[Product] supply — [Company] introduction",
        "body": """Hi [Name],

I came across [TheirCompany] and thought there might be synergy. We're [Company], a [cert] specializing in [specialty].

[capacity] [clients].

If [product] sourcing is on your radar, I'd be happy to share our catalog. No rush — just wanted to introduce ourselves.

Best regards,
[YourName]
[YourCompany] | [WhatsApp]
[Website]"""
    }
}

LEGACY_WHATSAPP = {
    "Agent": "Hi [Name], [YourName] from [Company] in China. We manufacture [product] and are looking for a sales agent in [Country]. Your profile stood out — open to a quick chat?",
    "Default": "Hi [Name], this is [YourName] from [Company] — a [product] manufacturer in China. Saw [TheirCompany] and thought there might be a fit. Would a quick intro be useful?"
}


def guess_lead_type(lead):
    """Quick heuristic lead type guess."""
    company = (lead.get('company', '') + ' ' + lead.get('domain', '')).lower()
    if any(w in company for w in ['agent', 'representative', 'agency']):
        return 'Agent'
    if any(w in company for w in ['distributor', 'wholesale']):
        return 'Distributor'
    if any(w in company for w in ['import', 'trader', 'trading']):
        return 'Importer'
    if any(w in company for w in ['oem', 'brand', 'private label']):
        return 'OEM'
    return 'Unknown'


def ai_generate_email(lead, contact_config, product_cred, lead_type, strategy_context=""):
    """Use LLM to generate a personalized cold email."""
    try:
        from ai_client import llm

        emails = json.loads(lead['emails']) if isinstance(lead['emails'], str) else (lead['emails'] or [])
        contact_name = lead.get('contact_name', '') or 'there'
        company = contact_config.get('company_name', 'We')
        your_name = contact_config.get('name', '')
        whatsapp = contact_config.get('whatsapp', '')
        website = contact_config.get('website', '')

        # Parse notes for AI assessment context
        notes = lead.get('notes', '') or ''
        bg_context = ''
        try:
            if notes:
                ai_data = json.loads(notes) if notes.strip().startswith('{') else {}
                if ai_data.get('recommendation'):
                    bg_context = f"Background assessment: {ai_data.get('recommendation', '')}"
                if ai_data.get('import_likelihood'):
                    bg_context += f" Import likelihood: {ai_data.get('import_likelihood')}/10."
        except:
            pass

        prompt = f"""Generate a personalized cold outreach email for B2B sales.

ANTI-SPAM GUIDELINES — follow strictly:
- NO ALL CAPS, NO excessive punctuation (!!!), NO spam words (free, guaranteed, act now)
- Keep subject under 60 chars, natural and specific
- 3-4 short paragraphs, personal and conversational
- Include soft opt-out: "If this isn't relevant, just let me know"
- Plain text only, reference their specific company/industry
- Never sound like a template


RECIPIENT CONTEXT:

RECIPIENT CONTEXT:

LEARNED STRATEGIES (apply these):
{strategy_context}

  Company: {lead.get('company', lead.get('domain', ''))}
  Domain: {lead.get('domain', '')}
  Country: {lead.get('country', 'Unknown')}
  Contact name: {contact_name}
  Contact title: {lead.get('contact_title', 'Unknown')}
  Lead type: {lead_type}
  {bg_context}

OUR PRODUCT:
  Product: NYLON CABLE TIES and STAINLESS STEEL CABLE TIES (zip ties) — this is what you are selling. Never mention switches, connectors, machining, or any other product.
  Certifications: {product_cred.get('cert', 'ISO 9001')}
  Capacity: {product_cred.get('capacity', '')}
  Specialty: {product_cred.get('specialty', '')}
  Key clients: {product_cred.get('clients', '')}

SENDER:
  Name: {your_name}
  Company: {company}
  WhatsApp: {whatsapp}
  Website: {website}

CRITICAL: You are selling CABLE TIES only. The recipient's company may be in a different industry — find the cable tie angle (wire management, bundling, packaging, electrical installation, etc.). NEVER describe our product as switches, connectors, machining, or anything other than cable ties.

INSTRUCTIONS:
- Lead type is "{lead_type}" — adapt tone accordingly:
  * Agent: focus on partnership, commission, territory
  * Distributor: focus on supply reliability, pricing, catalog
  * Importer: focus on pricing advantage, delivery speed
  * OEM: focus on customization, confidentiality, R&D
  * Unknown: friendly introduction, soft ask
- Keep it personal and concise (3-4 short paragraphs)
- Don't sound like a template
- Include specific reference to their company/industry when possible
- Subject line should be 50 chars max, no ALL CAPS
- Sign off with {your_name}, {company}

Return JSON:
{{"subject": "...", "body": "..."}}"""

        result = llm.json(
            system="You are a B2B sales copywriter for a CABLE TIES manufacturer. You write genuine, personal cold emails that get replies. You ONLY sell nylon cable ties and stainless steel cable ties — never mention switches, connectors, machining, or any other product. Never use templates. Output valid JSON only.",
            user=prompt,
            max_tokens=768,
            temperature=0.7,
        )

        subject = result.get('subject', f'Cable ties supply — {company}')
        body = result.get('body', '')

        # Append signature if not included
        if your_name not in body[-80:]:
            body += f'\n\nBest regards,\n{your_name}\n{company}'
            if whatsapp:
                body += f' | {whatsapp}'
            if website:
                body += f'\n{website}'

        return subject.strip(), body.strip()

    except Exception as e:
        print(f"    ⚠️ AI email generation failed: {e}", file=sys.stderr)
        return None, None


def ai_generate_whatsapp(lead, contact_config, lead_type):
    """Use LLM to generate a WhatsApp first message."""
    try:
        from ai_client import llm

        contact_name = (lead.get('contact_name', '') or '').split()[0] or 'there'
        your_name = contact_config.get('name', '')
        company = contact_config.get('company_name', 'We')
        product = lead.get('product_line', 'this product')
        their_company = lead.get('company', lead.get('domain', ''))

        prompt = f"""Generate a short WhatsApp first-contact message for B2B outreach.

Context:
- Recipient: {contact_name} at {their_company} ({lead.get('country', '')})
- Lead type: {lead_type}
- Our product: {product}
- My name: {your_name}, from {company}

Rules:
- 2-3 sentences max
- Casual, human, never spammy
- Include my name and company
- Soft question to invite response (not "Are you interested?")
- No URLs, no catalogs
- Respect their time ("no rush", "no worries")

Return JSON: {{"message": "..."}}"""

        result = llm.json(
            system="You write genuine, human WhatsApp messages for B2B sales. Short, warm, never a template. Output valid JSON only.",
            user=prompt,
            max_tokens=256,
            temperature=0.8,
        )
        return result.get('message', f"Hi {contact_name}, {your_name} from {company}. We manufacture {product}. Quick intro if useful — no rush.")

    except Exception as e:
        print(f"    ⚠️ AI WhatsApp generation failed: {e}", file=sys.stderr)
        return None


def fill_legacy_template(template, lead, product_cred, contact_config):
    """Legacy template filling (fallback)."""
    name = lead.get('contact_name', '') or 'there'
    company = contact_config.get('company_name', 'We')

    replacements = {
        '[Name]': name,
        '[TheirCompany]': lead['company'] or lead['domain'],
        '[Company]': company,
        '[YourCompany]': company,
        '[YourName]': contact_config.get('name', ''),
        '[Country]': lead.get('country', 'your region'),
        '[product]': 'cable ties',
        '[cert]': product_cred.get('cert', 'ISO certified'),
        '[capacity]': product_cred.get('capacity', ''),
        '[specialty]': product_cred.get('specialty', 'industrial components'),
        '[clients]': product_cred.get('clients', 'customers worldwide'),
        '[X]': '10+',
        '[Website]': contact_config.get('website', ''),
        '[WhatsApp]': contact_config.get('whatsapp', ''),
    }

    body = template['body']
    subject = template['subject']
    for k, v in replacements.items():
        body = body.replace(k, v)
        subject = subject.replace(k, v)

    body = re.sub(r'\n—\s*\n', '\n', body)
    body = re.sub(r'\n{3,}', '\n\n', body)
    return subject.strip(), body.strip()


def draft_for_lead(lead, contact_config, use_ai=True, strategy_context=""):
    """Draft email + WhatsApp for one lead."""
    product_line = lead.get('product_line', '')
    product_cred = PRODUCT_CREDS.get(product_line, DEFAULT_CREDS)
    lead_type = guess_lead_type(lead)

    # Get email address
    emails = json.loads(lead['emails']) if isinstance(lead['emails'], str) else (lead['emails'] or [])
    email_to = emails[0] if emails else ''
    if not email_to:
        return None

    if use_ai:
        # AI generation
        subject, body = ai_generate_email(lead, contact_config, product_cred, lead_type, strategy_context)
        wa_msg = ai_generate_whatsapp(lead, contact_config, lead_type)

        # Fallback if AI failed
        if not body:
            tmpl = LEGACY_EMAILS.get(lead_type, LEGACY_EMAILS['Default'])
            subject, body = fill_legacy_template(tmpl, lead, product_cred, contact_config)
        if not wa_msg:
            wa_tmpl = LEGACY_WHATSAPP.get(lead_type, LEGACY_WHATSAPP['Default'])
            name = (lead.get('contact_name', '') or '').split()[0] or 'there'
            wa_msg = wa_tmpl.replace('[Name]', name).replace('[YourName]', contact_config.get('name', '')).replace('[Company]', contact_config.get('company_name', 'We')).replace('[product]', 'cable ties').replace('[TheirCompany]', lead.get('company', lead.get('domain', ''))).replace('[Country]', lead.get('country', 'your region'))
    else:
        tmpl = LEGACY_EMAILS.get(lead_type, LEGACY_EMAILS['Default'])
        subject, body = fill_legacy_template(tmpl, lead, product_cred, contact_config)
        wa_tmpl = LEGACY_WHATSAPP.get(lead_type, LEGACY_WHATSAPP['Default'])
        name = (lead.get('contact_name', '') or '').split()[0] or 'there'
        wa_msg = wa_tmpl.replace('[Name]', name).replace('[YourName]', contact_config.get('name', '')).replace('[Company]', contact_config.get('company_name', 'We')).replace('[product]', 'cable ties').replace('[TheirCompany]', lead.get('company', lead.get('domain', ''))).replace('[Country]', lead.get('country', 'your region'))

    email_from = contact_config.get('email_from', '')
    email_id = insert_email(lead['id'], email_to, email_from, subject, body, lead_type)

    return {
        'lead_id': lead['id'],
        'email_id': email_id,
        'email_to': email_to,
        'subject': subject,
        'body': body,
        'whatsapp': wa_msg,
        'type': lead_type,
        'ai_generated': use_ai,
    }


def draft_all(contact_config, limit=10, use_ai=True, strategy_context=""):
    """Draft emails for A/B grade leads."""
    with get_db() as conn:
        leads = conn.execute("""
            SELECT * FROM leads 
            WHERE product_line = 'Cable Ties MFG' AND grade IN ('A','B') AND status IN ('enriched','bg_checked') AND emails != '[]' AND emails != ''
            AND id NOT IN (SELECT lead_id FROM emails)
            ORDER BY grade='A' DESC, score DESC LIMIT ?
        """, (limit,)).fetchall()

    if not leads:
        print("  ⚠️ No leads ready for drafting", file=sys.stderr)
        return []

    ai_label = "🤖 AI" if use_ai else "📋 Template"
    print(f"  ✍️ Drafting for {len(leads)} leads [{ai_label}]...", file=sys.stderr)
    drafted = []

    for i, lead in enumerate(leads):
        print(f"    [{i+1}/{len(leads)}] {lead['company'][:40]}", file=sys.stderr)
        result = draft_for_lead(lead, contact_config, use_ai=use_ai, strategy_context=strategy_context)
        if result:
            drafted.append(result)

    if use_ai:
        try:
            from ai_client import llm
            print(f"  ✓ Drafted {len(drafted)} emails | 🤖 {llm.call_count} AI calls", file=sys.stderr)
            llm.reset_count()
        except:
            print(f"  ✓ Drafted {len(drafted)} emails", file=sys.stderr)
    else:
        print(f"  ✓ Drafted {len(drafted)} emails", file=sys.stderr)

    return drafted


# ── GOAL ──
GOAL = """
Goal: 为 Cable Ties MFG A/B 级客户生成个性化开发信（AI 增强）
策略: LLM 根据客户画像生成定制邮件 + WhatsApp，模板降级
输入: leads.db (grade=A/B, status=enriched/bg_checked)
输出: emails 表 (status=draft)
降级: AI 不可用时退回模板填充
KPI: 邮件个性化率 100%, 打开率 ≥ 25%
"""
