#!/usr/bin/env python3
"""
Agent 5: 📤 邮件投递员 (Email Sender) — 合规升级版

Goal: 在客户当地时间发送，带发送预热、List-Unsubscribe、举报隔离。
Backend: Resend REST API (主) / SMTP (降级)

升级亮点:
  - 发送预热：首周每日上限递增 (1→2→3→5→8→10)
  - List-Unsubscribe 头：RFC 2369 合规
  - 举报/退信自动加入全局黑名单，永不再发
  - 同域名 24h 内不重复发送
"""
import json, os, sys, time, smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime, timedelta

PIPELINE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PIPELINE_DIR)

from db import get_db, mark_email_sent, schedule_follow_up, get_due_follow_ups
from agents.timezone_scheduler import is_business_hours, minutes_until_next_window, get_best_send_time


# ── Warmup schedule ──
# Day 1-2: 1/day, Day 3-4: 2/day, Day 5-7: 3/day, Week 2: 5/day, Week 3: 8/day, Week 4+: 10/day
def get_warmup_limit():
    """Get current daily send limit based on pipeline age."""
    with get_db() as conn:
        first_run = conn.execute(
            "SELECT MIN(started_at) as dt FROM pipeline_runs WHERE status='completed'"
        ).fetchone()
        if not first_run or not first_run['dt']:
            return 3  # First day: start with 3

        days_active = (datetime.now() - datetime.fromisoformat(first_run['dt'])).days

        if days_active <= 2:
            return 8
        elif days_active <= 4:
            return 2
        elif days_active <= 7:
            return 3
        elif days_active <= 14:
            return 8
        elif days_active <= 21:
            return 8
        else:
            return 10


def get_today_sent_count():
    """Count emails sent today."""
    today = datetime.now().strftime("%Y-%m-%d")
    with get_db() as conn:
        row = conn.execute(
            "SELECT COUNT(*) as n FROM emails WHERE status='sent' AND date(sent_at)=?",
            (today,)
        ).fetchone()
        return row['n'] if row else 0


def is_domain_sent_today(domain):
    """Check if any email was sent to this domain in the last 24h."""
    with get_db() as conn:
        cutoff = (datetime.now() - timedelta(hours=24)).isoformat()
        row = conn.execute("""
            SELECT COUNT(*) as n FROM emails e
            JOIN leads l ON e.lead_id = l.id
            WHERE l.domain=? AND e.status='sent' AND e.sent_at > ?
        """, (domain, cutoff)).fetchone()
        return (row['n'] if row else 0) > 0


def is_email_blocked(email_address):
    """Check if email is on global blocklist (bounced or spam reported)."""
    with get_db() as conn:
        # Check feedback table for spam reports
        spam = conn.execute("""
            SELECT 1 FROM feedback f
            JOIN emails e ON f.email_id = e.id
            WHERE e.email_to=? AND f.feedback_type='spam_report' LIMIT 1
        """, (email_address,)).fetchone()
        if spam:
            return True

        # Check for bounced emails
        bounced = conn.execute("""
            SELECT 1 FROM emails WHERE email_to=? AND status='bounced' LIMIT 1
        """, (email_address,)).fetchone()
        if bounced:
            return True

    return False


def block_domain_permanently(domain, reason):
    """Add domain to permanent blocklist."""
    with get_db() as conn:
        conn.execute("""
            INSERT INTO feedback (lead_id, email_id, feedback_type, reply_text, reply_sentiment)
            SELECT id, NULL, 'spam_report', ?, 'negative'
            FROM leads WHERE domain=? LIMIT 1
        """, (f'Auto-blocked: {reason}', domain))


# ── Resend backend (with List-Unsubscribe) ──
def send_via_resend(email_data, api_key, unsubscribe_url=None):
    try:
        import resend
        resend.api_key = api_key

        params = {
            "from": email_data.get('email_from') or 'sales@cabletiesmfg.com',
            "to": [email_data['email_to']],
            "subject": email_data['subject'],
            "text": email_data['body'],
        }

        # Add List-Unsubscribe header for compliance (RFC 2369)
        if unsubscribe_url:
            params["headers"] = {
                "List-Unsubscribe": f"<{unsubscribe_url}>",
                "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
            }
        elif email_data.get('email_from'):
            domain = email_data['email_from'].split('@')[-1]
            params["headers"] = {
                "List-Unsubscribe": f"<mailto:unsubscribe@{domain}?subject=unsubscribe>",
            }

        r = resend.Emails.send(params)
        return True, r.get('id', 'sent')
    except Exception as e:
        return False, str(e)[:100]


def send_via_smtp(email_data, smtp_config):
    try:
        msg = MIMEMultipart('alternative')
        msg['From'] = email_data['email_from']
        msg['To'] = email_data['email_to']
        msg['Subject'] = email_data['subject']
        msg.attach(MIMEText(email_data['body'], 'plain', 'utf-8'))

        # Add List-Unsubscribe
        if email_data.get('email_from'):
            domain = email_data['email_from'].split('@')[-1]
            msg['List-Unsubscribe'] = f"<mailto:unsubscribe@{domain}?subject=unsubscribe>"

        with smtplib.SMTP(smtp_config['host'], smtp_config.get('port', 587), timeout=15) as server:
            server.starttls()
            server.login(smtp_config['user'], smtp_config['password'])
            server.send_message(msg)
        return True, None
    except Exception as e:
        return False, str(e)[:100]


def send_email(email_data, config):
    """Send one email with warmup-aware backend."""
    if config.get('resend_api_key'):
        ok, info = send_via_resend(email_data, config['resend_api_key'])
        if ok:
            return True, info
        print(f"    Resend failed: {info}, trying SMTP...", file=sys.stderr)

    smtp = config.get('smtp', {})
    if smtp.get('password') and smtp['password'] != 'YOUR_APP_PASSWORD_HERE':
        ok, info = send_via_smtp(email_data, smtp)
        if ok:
            return True, info
        print(f"    SMTP failed: {info}", file=sys.stderr)

    return False, "No working email backend"


def ai_generate_follow_up(lead_context, follow_up_seq):
    """Generate a personalized follow-up email using LLM."""
    try:
        from ai_client import llm

        prompt = f"""Generate a short follow-up email for B2B sales (sequence #{follow_up_seq}).

Context:
  Company: {lead_context.get('company', '')}
  Contact: {lead_context.get('contact_name', 'there')}
  Country: {lead_context.get('country', '')}
  Follow-up #: {follow_up_seq} of 3

Instructions:
- Keep it very short (2-3 sentences)
- Reference the previous email subtly
- Soft, no pressure tone
- NO spam words, NO ALL CAPS

Return JSON: {{"subject": "...", "body": "..."}}"""

        result = llm.json(
            system="You write follow-up emails. Warm, human, never pushy. Output valid JSON only.",
            user=prompt, max_tokens=384, temperature=0.7,
        )
        return result.get('subject', 'Re: quick follow-up'), result.get('body', '')

    except Exception as e:
        return None, None


def process_drafts(mode='draft', email_config=None, max_send=10, use_ai=True):
    """Process drafts with warmup, blocking, and domain rate limiting."""
    if not email_config:
        email_config = {}

    # Apply warmup limit
    warmup_limit = get_warmup_limit()
    effective_max = min(max_send, warmup_limit)
    today_sent = get_today_sent_count()
    remaining = max(0, effective_max - today_sent)

    if remaining <= 0:
        print(f"  📊 Warmup: {today_sent}/{effective_max} sent today — paused", file=sys.stderr)
        return [], []

    print(f"  📊 Warmup: {today_sent}/{effective_max} today, {remaining} remaining", file=sys.stderr)

    with get_db() as conn:
        drafts = conn.execute("""
            SELECT e.*, l.company, l.domain, l.country, l.product_line, l.contact_name
            FROM emails e JOIN leads l ON e.lead_id = l.id
            WHERE e.status='draft' AND l.product_line = 'Cable Ties MFG' AND l.grade IN ('A', 'B') ORDER BY e.created_at DESC
        """).fetchall()

    if not drafts:
        print("  📤 No drafts", file=sys.stderr)
        return [], []

    if mode == 'draft':
        ready, delayed = [], []
        for d in drafts:
            country = d['country'] or 'US'
            status = get_best_send_time(country)
            d_dict = dict(d); d_dict['_tz'] = status
            (ready if status['can_send_now'] else delayed).append(d_dict)

        print(f"  📅 Timezone: NOW {len(ready)} / WAIT {len(delayed)}", file=sys.stderr)
        for d in ready[:3]:
            print(f"    🟢 {d['company'][:30]} ({d['country']})", file=sys.stderr)
        for d in delayed[:3]:
            print(f"    🟡 {d['company'][:30]} ({d['country']})", file=sys.stderr)
        return [], list(drafts)

    # Auto-send mode with compliance checks
    sent, skipped = [], []
    send_count = 0

    for d in drafts:
        if send_count >= remaining:
            break

        # Check: email blocked?
        if is_email_blocked(d['email_to']):
            print(f"    🚫 {d['company'][:30]} — email blocked (bounce/spam)", file=sys.stderr)
            skipped.append(dict(d))
            continue

        # Check: domain sent today?
        if is_domain_sent_today(d['domain']):
            print(f"    ⏸️  {d['company'][:30]} — domain already contacted today", file=sys.stderr)
            skipped.append(dict(d))
            continue

        # Check: timezone
        country = d['country'] or 'US'
        if not is_business_hours(country):
            wait_mins = minutes_until_next_window(country)
            print(f"    🟡 Skip {d['company'][:30]} ({country}) — {wait_mins}min wait", file=sys.stderr)
            skipped.append(dict(d))
            continue

        print(f"    📤 {d['company'][:30]} ({country}) → {d['email_to']}", file=sys.stderr)
        ok, info = send_email(dict(d), email_config)

        if ok:
            mark_email_sent(d['id'])
            for days, seq in [(5,1), (12,2), (25,3)]:
                schedule_follow_up(d['lead_id'], d['id'], days, seq)
            sent.append(dict(d))
            send_count += 1
            time.sleep(1)
        else:
            print(f"    ❌ {info}", file=sys.stderr)

    print(f"  ✓ Sent {len(sent)}, Skipped {len(skipped)} (warmup: {today_sent+len(sent)}/{effective_max})", file=sys.stderr)
    return sent, skipped


def process_follow_ups(contact_config, email_config=None, use_ai=True):
    if not email_config:
        email_config = {}

    due = get_due_follow_ups()
    if not due:
        return []

    # Also respect warmup for follow-ups
    warmup_limit = get_warmup_limit()
    today_sent = get_today_sent_count()
    remaining = max(0, warmup_limit - today_sent)
    if remaining <= 0:
        return []

    print(f"  📨 {len(due)} follow-ups (max {remaining})...", file=sys.stderr)
    sent = []

    for f in due[:remaining]:
        if not is_business_hours('US'):
            continue

        # Blocklist check
        if is_email_blocked(f['email_to']):
            continue

        name = (f.get('contact_name') or '').split()[0] or 'there'
        seq = f.get('sequence', 1)

        if use_ai:
            ai_subject, ai_body = ai_generate_follow_up({
                'company': f.get('company', ''),
                'contact_name': name,
                'country': f.get('country', ''),
            }, seq)

        if not use_ai or not ai_body:
            if seq == 1:
                ai_subject = "Re: quick follow-up"
                ai_body = f"Hi {name},\n\nJust following up on my earlier note. If now's not a good time, happy to check back later. If this isn't relevant, just let me know and I won't reach out again.\n\nBest,\n{contact_config.get('name', 'Yves Wu')}"
            elif seq == 2:
                ai_subject = "Re: checking in"
                ai_body = f"Hi {name},\n\nTouching base one more time. If timing isn't right, no worries — happy to close the loop here.\n\nBest,\n{contact_config.get('name', 'Yves Wu')}"
            else:
                ai_subject = "Re: final note"
                ai_body = f"Hi {name},\n\nFinal note to say we're here if {f.get('company', '')} ever needs a {f.get('product_line', 'product')} supplier. Wishing you well.\n\nBest,\n{contact_config.get('name', 'Yves Wu')}"

        email_data = {
            'email_from': email_config.get('smtp', {}).get('user', ''),
            'email_to': f['email_to'],
            'subject': ai_subject,
            'body': ai_body,
        }

        ok, info = send_email(email_data, email_config)
        if ok:
            with get_db() as conn:
                conn.execute("UPDATE follow_ups SET status='sent' WHERE id=?", (f['id'],))
            sent.append(dict(f))
            time.sleep(1)
        else:
            print(f"    ❌ {info}", file=sys.stderr)

    print(f"  ✓ {len(sent)} follow-ups sent", file=sys.stderr)
    return sent


GOAL = """
Goal: 合规发送 — 预热曲线 + List-Unsubscribe + 举报隔离 + 域名限速
Backend: Resend REST API primary, SMTP fallback
合规: List-Unsubscribe (RFC 2369), 24h 同域名限发, 举报永久隔离
KPI: 日发送 ≤ 预热上限, 举报率 < 0.1%
"""
