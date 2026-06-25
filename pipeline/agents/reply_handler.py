#!/usr/bin/env python3
"""
📬 回复处理器 (Reply Handler)

Goal: 自动接收并处理客户回复邮件，激活反馈闭环。
三种输入方式:
  1. 手动粘贴回复内容 (python3 reply_handler.py --text "...")
  2. 从文件读取 (python3 reply_handler.py --file reply.txt)
  3. HTTP API 端点 (部署到 Cloudflare Worker 后自动接收)

处理流程:
  接收回复 → 匹配原始邮件 → 调用 Feedback Learner 分析
  → 更新 leads/emails 状态 → 更新策略 profile
"""
import json, os, sys, re
from datetime import datetime

PIPELINE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PIPELINE_DIR)

from db import get_db, init_db
from agents.feedback_learner import process_reply, synthesize_and_update_strategies


def find_original_email(reply_from, reply_subject, reply_body):
    """Match a reply to the original sent email."""
    with get_db() as conn:
        # Strategy 1: Match by sender email
        matches = conn.execute("""
            SELECT e.*, l.company, l.domain, l.country, l.product_line, l.contact_name
            FROM emails e
            JOIN leads l ON e.lead_id = l.id
            WHERE e.status='sent'
            ORDER BY e.sent_at DESC
        """).fetchall()

        best_match = None
        best_score = 0

        clean_subject = re.sub(r'^(Re:|Fwd:|FW:)\s*', '', reply_subject, flags=re.IGNORECASE).strip()

        for m in matches:
            score = 0
            # Exact email match
            if m['email_to'].lower() == reply_from.lower():
                score += 50
            # Subject match
            elif clean_subject.lower() in (m['subject'] or '').lower() or (m['subject'] or '').lower() in clean_subject.lower():
                score += 30
            # Domain match
            elif reply_from.split('@')[-1] == m['email_to'].split('@')[-1]:
                score += 20

            if score > best_score:
                best_score = score
                best_match = m

        # Strategy 2: If no match found, try fuzzy subject match across all recent emails
        if not best_match or best_score < 20:
            recent = conn.execute("""
                SELECT e.*, l.company, l.domain, l.country, l.product_line, l.contact_name
                FROM emails e JOIN leads l ON e.lead_id = l.id
                WHERE e.status='sent' AND e.sent_at > datetime('now', '-30 days')
                ORDER BY e.sent_at DESC LIMIT 50
            """).fetchall()

            for m in recent:
                if clean_subject and m['subject']:
                    # Check if any significant words overlap
                    subj_words = set(clean_subject.lower().split())
                    orig_words = set(m['subject'].lower().split())
                    overlap = subj_words & orig_words
                    if len(overlap) >= 2:
                        score = len(overlap) * 15
                        if score > best_score:
                            best_score = score
                            best_match = m

        return best_match, best_score


def handle_reply(reply_from, reply_subject, reply_body, use_ai=True):
    """Process an incoming reply: match → analyze → learn."""
    init_db()

    print(f"  📬 Processing reply from {reply_from}", file=sys.stderr)

    # Match to original
    match, score = find_original_email(reply_from, reply_subject, reply_body)
    if not match:
        print(f"  ⚠️ Could not match reply to any sent email", file=sys.stderr)
        return None

    print(f"  ✅ Matched to: {match['company'][:40]} (score: {score})", file=sys.stderr)

    # Process via feedback learner
    result = process_reply(
        lead_id=match['lead_id'],
        email_id=match['id'],
        reply_text=reply_body,
        original_subject=match['subject'],
        original_body=match['body'],
        company=match['company'],
        country=match.get('country', ''),
        contact_name=match.get('contact_name', ''),
        product_line=match.get('product_line', ''),
    )

    # Update strategies based on this new feedback
    if use_ai:
        try:
            synthesize_and_update_strategies()
        except Exception as e:
            print(f"  ⚠️ Strategy update: {e}", file=sys.stderr)

    return result


def check_replies_from_json(json_file):
    """Batch process replies from a JSON file."""
    with open(json_file) as f:
        replies = json.load(f)

    results = []
    for r in replies:
        result = handle_reply(
            r.get('from', ''),
            r.get('subject', ''),
            r.get('body', ''),
        )
        if result:
            results.append(result)

    return results


def main():
    import argparse
    parser = argparse.ArgumentParser(description='📬 回复处理器')
    parser.add_argument('--text', help='直接粘贴回复内容')
    parser.add_argument('--from', dest='from_addr', help='回复人邮箱', default='unknown@unknown.com')
    parser.add_argument('--subject', help='回复主题', default='Re: ')
    parser.add_argument('--file', help='从文件读取回复')
    parser.add_argument('--json', help='批量处理 JSON 文件')
    parser.add_argument('--no-ai', action='store_true', help='关闭 AI')
    args = parser.parse_args()

    use_ai = not args.no_ai

    if args.json:
        results = check_replies_from_json(args.json)
        print(json.dumps(results, ensure_ascii=False, indent=2, default=str))
        return

    if args.file:
        with open(args.file) as f:
            body = f.read()
    elif args.text:
        body = args.text
    else:
        print("Usage: python3 reply_handler.py --text 'reply content' --from 'sender@email.com'")
        return

    result = handle_reply(args.from_addr, args.subject, body, use_ai=use_ai)
    if result:
        print(json.dumps(result, ensure_ascii=False, indent=2, default=str))


if __name__ == "__main__":
    main()
