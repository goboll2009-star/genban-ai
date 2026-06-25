#!/usr/bin/env python3
"""
🔍 客户匹配度人工评审工具

列出未评级的 A/B 级 lead，供人工审核打分。
评分通过命令行或对话方式录入，存入 match_rating / match_reason / rated_at。

Usage:
  python3 review_leads.py              # 列出所有未评 lead
  python3 review_leads.py --all        # 列出所有 lead（含已评）
  python3 review_leads.py --rate ID perfect "理由"
"""
import sys, os
from datetime import datetime

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from db import init_db, get_db

RATINGS = {
    "perfect": "🟢 完美匹配 — 核心目标客户",
    "good":    "🟡 还不错 — 可以开发",
    "maybe":   "🟠 不确定 — 需要更多信息",
    "bad":     "🔴 不行 — 不相关或竞品",
    "garbage": "💀 垃圾 — 完全无关，搜索噪音"
}

def list_unrated(show_all=False):
    init_db()
    with get_db() as conn:
        if show_all:
            leads = conn.execute("""
                SELECT id, company, country, website, source_query, grade, score,
                       emails, match_rating, match_reason, rated_at
                FROM leads WHERE product_line='Cable Ties MFG' AND grade IN ('A','B')
                ORDER BY match_rating IS NULL DESC, score DESC
            """).fetchall()
        else:
            leads = conn.execute("""
                SELECT id, company, country, website, source_query, grade, score,
                       emails, match_rating, match_reason, rated_at
                FROM leads WHERE product_line='Cable Ties MFG' AND grade IN ('A','B')
                  AND match_rating IS NULL
                ORDER BY score DESC
            """).fetchall()

    if not leads:
        print("✅ 所有 A/B 级 lead 已评审完毕")
        return

    print(f"\n{'='*90}")
    print(f"{'未评审' if not show_all else '全部'} A/B 级 Cable Ties 客户: {len(leads)} 个\n")

    for l in leads:
        l = dict(l)
        emails = l.get('emails', '[]')
        if isinstance(emails, str) and emails.startswith('['):
            import json
            try:
                emails = json.loads(emails)
                emails = emails[0] if emails else '无'
            except:
                pass
        elif isinstance(emails, list):
            emails = emails[0] if emails else '无'

        rating_str = ""
        if l.get('match_rating'):
            emoji = {"perfect":"🟢","good":"🟡","maybe":"🟠","bad":"🔴","garbage":"💀"}.get(l['match_rating'], '')
            rating_str = f" [{emoji} {l['match_rating']}] {l.get('match_reason','')[:40]}"

        print(f"ID={l['id']}  [{l['grade']}]  score={l['score']}{rating_str}")
        print(f"  公司: {l['company'][:60]}")
        print(f"  国家: {l['country']}  网站: {l['website']}")
        print(f"  搜索词: {l['source_query']}")
        print(f"  邮箱: {emails}")
        print()

    print(f"{'='*90}")
    print("评分: perfect=完美 good=还不错 maybe=不确定 bad=不行 garbage=垃圾")
    print("用法: python3 review_leads.py --rate <ID> <rating> \"理由\"")
    print(f"{'='*90}\n")


def rate_lead(lead_id, rating, reason=""):
    if rating not in RATINGS:
        print(f"❌ 无效评分: {rating}. 可选: {', '.join(RATINGS.keys())}")
        return

    init_db()
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    with get_db() as conn:
        lead = conn.execute("SELECT id, company FROM leads WHERE id=?", (lead_id,)).fetchone()
        if not lead:
            print(f"❌ Lead ID={lead_id} 不存在")
            return

        conn.execute("""
            UPDATE leads SET match_rating=?, match_reason=?, rated_at=?
            WHERE id=?
        """, (rating, reason, now, lead_id))
        conn.commit()

    print(f"✅ ID={lead_id} {lead['company'][:40]} → {RATINGS[rating]}")
    if reason:
        print(f"   理由: {reason}")


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="客户匹配度评审工具")
    parser.add_argument("--all", action="store_true", help="显示所有 lead（含已评）")
    parser.add_argument("--rate", nargs=2, metavar=("ID", "RATING"),
                        help="评分: ID rating (perfect/good/maybe/bad/garbage)")
    parser.add_argument("--reason", type=str, default="", help="评分理由")
    args = parser.parse_args()

    if args.rate:
        lid = int(args.rate[0])
        rating = args.rate[1]
        rate_lead(lid, rating, args.reason)
    else:
        list_unrated(show_all=args.all)
