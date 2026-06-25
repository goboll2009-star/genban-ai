#!/usr/bin/env python3
"""
⏰ 定时发送调度器 (Send Scheduler)

独立于管道主流程，每 30 分钟运行一次：
  1. 扫描所有 draft 状态的邮件
  2. 检查客户当地时间是否在 8-10AM 或 4-6PM
  3. 检查预热上限 + 24h 同域名限制 + 黑名单
  4. 符合条件的立即发送

配合 launchd 使用，实现无人值守的自动定时发送。

Usage:
  python3 send_scheduler.py           # 单次检查并发送
  python3 send_scheduler.py --status  # 仅查看待发状态，不实际发送
  python3 send_scheduler.py --force   # 忽略时区限制，立即发送
"""
import json, os, sys, yaml, time
from datetime import datetime

PIPELINE_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, PIPELINE_DIR)

from db import init_db, get_db, mark_email_sent, schedule_follow_up
from agents.timezone_scheduler import is_business_hours, get_best_send_time
from agents.email_sender import (
    get_warmup_limit, get_today_sent_count,
    is_domain_sent_today, is_email_blocked, send_email
)


def load_config():
    with open(os.path.join(PIPELINE_DIR, 'config.yaml')) as f:
        return yaml.safe_load(f)


def get_ready_drafts(force=False):
    """Get all drafts and classify by sendability."""
    with get_db() as conn:
        drafts = conn.execute("""
            SELECT e.*, l.company, l.domain, l.country, l.product_line, l.contact_name
            FROM emails e JOIN leads l ON e.lead_id = l.id
            WHERE e.status='draft' AND l.product_line = 'Cable Ties MFG' AND l.grade IN ('A', 'B')
            ORDER BY e.created_at ASC
        """).fetchall()

    ready, waiting, blocked = [], [], []

    for d in drafts:
        d = dict(d)
        country = d['country'] or 'US'

        # Check blocklist
        if is_email_blocked(d['email_to']):
            d['_reason'] = 'blocked (spam/bounce)'
            blocked.append(d)
            continue

        # Check domain rate limit
        if not force and is_domain_sent_today(d['domain']):
            d['_reason'] = 'domain already sent today'
            waiting.append(d)
            continue

        # Check timezone
        tz = get_best_send_time(country)
        d['_tz'] = tz

        if force or tz['can_send_now']:
            ready.append(d)
        else:
            d['_reason'] = f"local {tz['local_time']}, next window in ~{tz.get('minutes_to_next', 60)}min"
            waiting.append(d)

    return ready, waiting, blocked


def send_ready_emails(config, force=False):
    """Send all emails that are ready now, respecting warmup limits."""
    warmup_limit = get_warmup_limit()
    today_sent = get_today_sent_count()
    remaining = max(0, warmup_limit - today_sent)

    if remaining <= 0:
        print(f"⏸️  Warmup limit reached: {today_sent}/{warmup_limit} today")
        return 0, 0

    ready, waiting, blocked = get_ready_drafts(force=force)

    if force:
        print(f"⚡ FORCE MODE — bypassing timezone checks")
    print(f"📊 Status: {len(ready)} ready, {len(waiting)} waiting, {len(blocked)} blocked")
    print(f"📊 Warmup: {today_sent}/{warmup_limit} today → can send {remaining}")

    if not ready:
        # Show next available windows
        if waiting:
            soonest = min(waiting, key=lambda d: d['_tz'].get('minutes_to_next', 999))
            print(f"⏰ Next send window: ~{soonest['_tz'].get('minutes_to_next', '?')}min for {soonest['company'][:30]} ({soonest['country']})")
        return 0, len(waiting)

    email_config = config.get('email', {})
    sent_count = 0

    for d in ready:
        if sent_count >= remaining:
            break

        print(f"📤 {d['company'][:35]} ({d['country']}) → {d['email_to']}")
        ok, info = send_email(d, email_config)

        if ok:
            mark_email_sent(d['id'])
            for days, seq in [(5,1), (12,2), (25,3)]:
                schedule_follow_up(d['lead_id'], d['id'], days, seq)
            sent_count += 1
            time.sleep(1)
        else:
            print(f"  ❌ {info}")

    print(f"✅ Sent {sent_count}/{len(ready)} ready emails")
    return sent_count, len(waiting)


def main():
    import argparse
    parser = argparse.ArgumentParser(description='⏰ 定时发送调度器')
    parser.add_argument('--status', action='store_true', help='仅查看状态')
    parser.add_argument('--force', action='store_true', help='忽略时区限制，立即发送')
    args = parser.parse_args()

    init_db()
    config = load_config()

    if args.status:
        ready, waiting, blocked = get_ready_drafts()
        print(f"📊 Drafts: {len(ready)} ready | {len(waiting)} waiting | {len(blocked)} blocked")
        print()

        if ready:
            print("🟢 Ready to send now:")
            for d in ready:
                print(f"  {d['company'][:40]} ({d['country']}) → {d['email_to']} | local {d['_tz']['local_time']}")

        if waiting:
            print(f"\n🟡 Waiting ({len(waiting)}):")
            for d in waiting[:5]:
                print(f"  {d['company'][:40]} ({d['country']}) — {d.get('_reason', '?')}")

        if blocked:
            print(f"\n🚫 Blocked ({len(blocked)}):")
            for d in blocked:
                print(f"  {d['company'][:40]} — {d.get('_reason', '?')}")
        return

    sent, waiting = send_ready_emails(config, force=args.force)


if __name__ == "__main__":
    main()
