#!/usr/bin/env python3
"""
🧠 模式学习器 — 从人工评审中反推客户质量规则

当积累 ≥20 条标注后，自动分析：
  1. 搜索词模式 — 哪些 source_query 命中完美客户 vs 垃圾
  2. 域名模式 — 哪些域名特征对应好/坏客户
  3. 国家模式 — 哪些国家的客户匹配度高
  4. 公司名关键词 — company 名称中的信号词
  5. 邮箱模式 — 邮箱特征与匹配度的关系

输出：
  - 终端报告：规则摘要
  - JSON 规则文件：供 quality_guard.py 读取
  - 自动更新的评分规则

Usage:
  python3 learn_patterns.py              # 分析并输出报告
  python3 learn_patterns.py --apply      # 分析并写入 quality_guard.py 规则
  python3 learn_patterns.py --status     # 查看标注进度
"""
import sys, os, json, re
from collections import Counter, defaultdict
from datetime import datetime

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from db import init_db, get_db

MIN_SAMPLES = 10  # 最少标注数才做分析

RULES_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'quality_rules.json')

# ── 分类 ──
GOOD = {"perfect", "good"}
BAD = {"bad", "garbage"}

# ── 域名特征检测 ──
def domain_features(domain):
    if not domain:
        return []
    features = []
    domain_lower = domain.lower()

    if any(kw in domain_lower for kw in ['alibaba', 'made-in-china', 'aliexpress', 'dhgate', 'indiamart', 'tradeindia']):
        features.append('b2b_platform')
    if any(kw in domain_lower for kw in ['cableties', 'cable-tie', 'cable_tie', 'ziptie', 'zip-tie']):
        features.append('cabletie_keyword')
    if any(kw in domain_lower for kw in ['distributor', 'wholesale', 'supply', 'electrical']):
        features.append('distribution_keyword')
    if domain_lower.endswith(('.cn', '.com.cn')):
        features.append('china_domain')
    if any(kw in domain_lower for kw in ['manufacturer', 'factory', 'mfg', 'made-in']):
        features.append('manufacturer_keyword')

    return features


def company_features(company):
    if not company:
        return []
    features = []
    cl = company.lower()

    if any(kw in cl for kw in ['manufacturer', 'factory', 'mfg']):
        features.append('claims_manufacturer')
    if any(kw in cl for kw in ['supplier', 'wholesale', 'distributor', 'importer', 'exporter']):
        features.append('claims_distributor')
    if any(kw in cl for kw in ['cable tie', 'zip tie', 'nylon tie']):
        features.append('cabletie_mentioned')
    if any(kw in cl for kw in ['china', 'chinese', 'shenzhen', 'dongguan', 'yueqing', 'wenzhou', 'ningbo']):
        features.append('china_location')
    if any(kw in cl for kw in ['alibaba', 'ali express', 'aliexpress']):
        features.append('alibaba_mention')

    return features


def email_features(email):
    if not email:
        return []
    features = []
    el = email.lower()

    if el.endswith('@gmail.com') or el.endswith('@yahoo.com') or el.endswith('@hotmail.com'):
        features.append('free_email')
    elif el.endswith('@go4worldbusiness.com'):
        features.append('b2b_platform_email')
    if any(kw in el for kw in ['sales', 'info', 'contact', 'enquiry', 'online']):
        features.append('generic_mailbox')
    if any(kw in el for kw in ['purchase', 'procurement', 'sourcing', 'buyer']):
        features.append('purchasing_mailbox')
    if any(kw in el for kw in ['ceo', 'founder', 'owner', 'president', 'director']):
        features.append('executive_mailbox')

    return features


def analyze():
    init_db()
    with get_db() as conn:
        rated = conn.execute("""
            SELECT id, company, country, website, domain, source_query,
                   emails, grade, score, match_rating, match_reason
            FROM leads WHERE product_line='Cable Ties MFG' AND match_rating IS NOT NULL
        """).fetchall()

    total = conn.execute("""
            SELECT COUNT(*) FROM leads WHERE product_line='Cable Ties MFG' AND grade IN ('A','B')
    """).fetchone()[0]

    unrated = conn.execute("""
            SELECT COUNT(*) FROM leads WHERE product_line='Cable Ties MFG'
          AND grade IN ('A','B') AND match_rating IS NULL
    """).fetchone()[0]

    print(f"\n{'='*60}")
    print(f"📊 标注进度: {len(rated)}/{total} ({unrated} 待评)")
    print(f"{'='*60}")

    if len(rated) < MIN_SAMPLES:
        print(f"\n⚠️ 标注不足，至少需要 {MIN_SAMPLES} 条才能做模式分析")
        print(f"   当前: {len(rated)} 条，还需 {MIN_SAMPLES - len(rated)} 条")
        return

    rated = [dict(r) for r in rated]
    good_leads = [r for r in rated if r['match_rating'] in GOOD]
    bad_leads = [r for r in rated if r['match_rating'] in BAD]
    maybe_leads = [r for r in rated if r['match_rating'] == 'maybe']

    print(f"\n  完美/好: {len(good_leads)}  不确定: {len(maybe_leads)}  差/垃圾: {len(bad_leads)}")

    # ── 1. 搜索词分析 ──
    print(f"\n{'─'*60}")
    print("🔍 搜索词模式")
    print(f"{'─'*60}")

    good_queries = Counter(r['source_query'] for r in good_leads if r['source_query'])
    bad_queries = Counter(r['source_query'] for r in bad_leads if r['source_query'])

    # 搜索词关键词分析
    query_keywords = ['distributor', 'wholesale', 'importer', 'agent', 'representative',
                      'manufacturer', 'supplier', 'OEM', 'buyer', 'contractor', 'dealer',
                      'sales agent', 'looking for']

    print("\n搜索词关键词命中率:")
    print(f"{'关键词':<25} {'好客户命中':>10} {'坏客户命中':>10} {'信号强度':>10}")
    print("-" * 57)

    rules = {}

    for kw in query_keywords:
        g_count = sum(1 for r in good_leads if r['source_query'] and kw in r['source_query'].lower())
        b_count = sum(1 for r in bad_leads if r['source_query'] and kw in r['source_query'].lower())
        g_rate = g_count / len(good_leads) * 100 if good_leads else 0
        b_rate = b_count / len(bad_leads) * 100 if bad_leads else 0
        signal = g_rate - b_rate

        icon = "🟢" if signal > 20 else "🔴" if signal < -20 else "⚪"
        print(f"{icon} {kw:<23} {g_count:>3}/{len(good_leads):<6} {b_count:>3}/{len(bad_leads):<6} {signal:>+8.0f}%")

        if abs(signal) > 15:
            rules[f"query_{kw}"] = {
                "keyword": kw,
                "good_hit_rate": round(g_rate, 1),
                "bad_hit_rate": round(b_rate, 1),
                "signal": round(signal, 1),
                "action": "boost" if signal > 0 else "penalize"
            }

    # ── 2. 域名特征分析 ──
    print(f"\n{'─'*60}")
    print("🌐 域名特征")
    print(f"{'─'*60}")

    all_domain_feats = set()
    for r in good_leads + bad_leads:
        all_domain_feats.update(domain_features(r.get('domain', '')))

    print(f"\n{'特征':<25} {'好客户':>8} {'坏客户':>8} {'信号':>8}")
    print("-" * 53)

    for feat in sorted(all_domain_feats):
        g_count = sum(1 for r in good_leads if feat in domain_features(r.get('domain', '')))
        b_count = sum(1 for r in bad_leads if feat in domain_features(r.get('domain', '')))
        g_pct = g_count / len(good_leads) * 100 if good_leads else 0
        b_pct = b_count / len(bad_leads) * 100 if bad_leads else 0
        signal = g_pct - b_pct

        icon = "🟢" if signal > 15 else "🔴" if signal < -15 else "⚪"
        print(f"{icon} {feat:<23} {g_pct:>6.0f}%  {b_pct:>6.0f}%  {signal:>+6.0f}%")

        if abs(signal) > 10:
            rules[f"domain_{feat}"] = {
                "feature": feat,
                "good_pct": round(g_pct, 1),
                "bad_pct": round(b_pct, 1),
                "signal": round(signal, 1),
                "action": "boost" if signal > 0 else "penalize"
            }

    # ── 3. 国家分析 ──
    print(f"\n{'─'*60}")
    print("🌍 国家/地区")
    print(f"{'─'*60}")

    good_countries = Counter(r.get('country', '?') for r in good_leads)
    bad_countries = Counter(r.get('country', '?') for r in bad_leads)
    all_countries = set(list(good_countries.keys()) + list(bad_countries.keys()))

    print(f"\n{'国家':<20} {'好':>5} {'坏':>5} {'净得分':>8}")
    print("-" * 42)

    for country in sorted(all_countries):
        g = good_countries.get(country, 0)
        b = bad_countries.get(country, 0)
        net = g - b
        icon = "🟢" if net > 1 else "🔴" if net < 0 else "⚪"
        print(f"{icon} {country:<18} {g:>5} {b:>5} {net:>+8}")

        if abs(net) >= 2:
            rules[f"country_{country}"] = {
                "country": country,
                "good_count": g,
                "bad_count": b,
                "net": net,
                "action": "boost" if net > 0 else "penalize"
            }

    # ── 4. 公司名特征 ──
    print(f"\n{'─'*60}")
    print("🏢 公司名特征")
    print(f"{'─'*60}")

    all_comp_feats = set()
    for r in good_leads + bad_leads:
        all_comp_feats.update(company_features(r.get('company', '')))

    if all_comp_feats:
        print(f"\n{'特征':<25} {'好客户':>8} {'坏客户':>8} {'信号':>8}")
        print("-" * 53)

        for feat in sorted(all_comp_feats):
            g_count = sum(1 for r in good_leads if feat in company_features(r.get('company', '')))
            b_count = sum(1 for r in bad_leads if feat in company_features(r.get('company', '')))
            g_pct = g_count / len(good_leads) * 100 if good_leads else 0
            b_pct = b_count / len(bad_leads) * 100 if bad_leads else 0
            signal = g_pct - b_pct

            icon = "🟢" if signal > 15 else "🔴" if signal < -15 else "⚪"
            print(f"{icon} {feat:<23} {g_pct:>6.0f}%  {b_pct:>6.0f}%  {signal:>+6.0f}%")

            if abs(signal) > 10:
                rules[f"company_{feat}"] = {
                    "feature": feat,
                    "good_pct": round(g_pct, 1),
                    "bad_pct": round(b_pct, 1),
                    "signal": round(signal, 1),
                    "action": "boost" if signal > 0 else "penalize"
                }

    # ── 邮箱特征 ──
    print(f"\n{'─'*60}")
    print("📧 邮箱特征")
    print(f"{'─'*60}")

    # Parse emails for analysis
    def get_first_email(emails_str):
        if not emails_str:
            return None
        try:
            if isinstance(emails_str, str) and emails_str.startswith('['):
                parsed = json.loads(emails_str)
                return parsed[0] if parsed else None
        except:
            pass
        if isinstance(emails_str, list) and emails_str:
            return emails_str[0]
        if isinstance(emails_str, str) and '@' in emails_str:
            return emails_str
        return None

    all_email_feats = set()
    for r in good_leads + bad_leads:
        email = r.get('emails')
        first = get_first_email(email)
        if first:
            all_email_feats.update(email_features(first))

    if all_email_feats:
        print(f"\n{'特征':<25} {'好客户':>8} {'坏客户':>8} {'信号':>8}")
        print("-" * 53)

        for feat in sorted(all_email_feats):
            g_count = sum(1 for r in good_leads if feat in email_features(get_first_email(r.get('emails')) or ''))
            b_count = sum(1 for r in bad_leads if feat in email_features(get_first_email(r.get('emails')) or ''))
            g_pct = g_count / len(good_leads) * 100 if good_leads else 0
            b_pct = b_count / len(bad_leads) * 100 if bad_leads else 0
            signal = g_pct - b_pct

            icon = "🟢" if signal > 15 else "🔴" if signal < -15 else "⚪"
            print(f"{icon} {feat:<23} {g_pct:>6.0f}%  {b_pct:>6.0f}%  {signal:>+6.0f}%")

            if abs(signal) > 10:
                rules[f"email_{feat}"] = {
                    "feature": feat,
                    "good_pct": round(g_pct, 1),
                    "bad_pct": round(b_pct, 1),
                    "signal": round(signal, 1),
                    "action": "boost" if signal > 0 else "penalize"
                }

    # ── 输出规则 ──
    print(f"\n{'='*60}")
    print(f"📋 学到的规则 ({len(rules)} 条)")
    print(f"{'='*60}")

    boost_rules = {k: v for k, v in rules.items() if v['action'] == 'boost'}
    penalize_rules = {k: v for k, v in rules.items() if v['action'] == 'penalize'}

    if boost_rules:
        print(f"\n🟢 加分规则 ({len(boost_rules)} 条):")
        for name, rule in sorted(boost_rules.items(), key=lambda x: -abs(x[1]['signal'])):
            print(f"  +{abs(rule['signal']):.0f}  {rule.get('keyword', rule.get('feature', rule.get('country', name)))}")

    if penalize_rules:
        print(f"\n🔴 扣分规则 ({len(penalize_rules)} 条):")
        for name, rule in sorted(penalize_rules.items(), key=lambda x: -abs(x[1]['signal'])):
            print(f"  -{abs(rule['signal']):.0f}  {rule.get('keyword', rule.get('feature', rule.get('country', name)))}")

    # 保存规则
    output = {
        "generated_at": datetime.now().isoformat(),
        "sample_size": len(rated),
        "good_count": len(good_leads),
        "bad_count": len(bad_leads),
        "rules": rules
    }

    with open(RULES_FILE, 'w') as f:
        json.dump(output, f, ensure_ascii=False, indent=2)

    print(f"\n💾 规则已保存到 {RULES_FILE}")

    # 返回 rules 供 apply 使用
    return rules


def apply_rules():
    """将学到的规则写入 quality_guard.py"""
    if not os.path.exists(RULES_FILE):
        print("❌ 尚未生成规则文件，请先运行 python3 learn_patterns.py")
        return

    with open(RULES_FILE) as f:
        data = json.load(f)

    rules = data.get('rules', {})
    if not rules:
        print("❌ 规则为空")
        return

    # 生成规则代码片段
    boost_rules = []
    penalize_rules = []

    for name, rule in rules.items():
        if rule['action'] == 'boost':
            if name.startswith('query_'):
                boost_rules.append(f'        ("source_query_contains", "{rule["keyword"]}", +{abs(rule["signal"]):.0f}),')
            elif name.startswith('domain_'):
                boost_rules.append(f'        ("domain_has", "{rule["feature"]}", +{abs(rule["signal"]):.0f}),')
            elif name.startswith('company_'):
                boost_rules.append(f'        ("company_has", "{rule["feature"]}", +{abs(rule["signal"]):.0f}),')
            elif name.startswith('country_'):
                boost_rules.append(f'        ("country_is", "{rule["country"]}", +{abs(rule["signal"]):.0f}),')
            elif name.startswith('email_'):
                boost_rules.append(f'        ("email_has", "{rule["feature"]}", +{abs(rule["signal"]):.0f}),')
        else:
            if name.startswith('query_'):
                penalize_rules.append(f'        ("source_query_contains", "{rule["keyword"]}", -{abs(rule["signal"]):.0f}),')
            elif name.startswith('domain_'):
                penalize_rules.append(f'        ("domain_has", "{rule["feature"]}", -{abs(rule["signal"]):.0f}),')
            elif name.startswith('company_'):
                penalize_rules.append(f'        ("company_has", "{rule["feature"]}", -{abs(rule["signal"]):.0f}),')
            elif name.startswith('country_'):
                penalize_rules.append(f'        ("country_is", "{rule["country"]}", -{abs(rule["signal"]):.0f}),')
            elif name.startswith('email_'):
                penalize_rules.append(f'        ("email_has", "{rule["feature"]}", -{abs(rule["signal"]):.0f}),')

    print(f"\n📋 生成的评分规则 ({len(boost_rules)} 加分, {len(penalize_rules)} 扣分):\n")

    if boost_rules:
        print("# 加分规则")
        for r in boost_rules:
            print(r)

    if penalize_rules:
        print("\n# 扣分规则")
        for r in penalize_rules:
            print(r)

    print(f"\n💡 以上规则已保存到 {RULES_FILE}")
    print("   quality_guard.py 下次运行时会自动读取这些规则")


def status():
    init_db()
    with get_db() as conn:
        total = conn.execute("""
            SELECT COUNT(*) FROM leads WHERE product_line='Cable Ties MFG' AND grade IN ('A','B')
        """).fetchone()[0]
        rated = conn.execute("""
            SELECT COUNT(*) FROM leads WHERE product_line='Cable Ties MFG'
              AND grade IN ('A','B') AND match_rating IS NOT NULL
        """).fetchone()[0]

        by_rating = conn.execute("""
            SELECT match_rating, COUNT(*) as n
            FROM leads WHERE product_line='Cable Ties MFG' AND match_rating IS NOT NULL
            GROUP BY match_rating ORDER BY n DESC
        """).fetchall()

    print(f"\n📊 标注进度: {rated}/{total}")
    print(f"   还需 {max(0, MIN_SAMPLES - rated)} 条才能做模式分析\n")
    for r in by_rating:
        label = {"perfect":"🟢完美","good":"🟡好","maybe":"🟠不确定","bad":"🔴差","garbage":"💀垃圾"}.get(r[0], r[0])
        print(f"  {label}: {r[1]} 条")
    print()


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="模式学习器")
    parser.add_argument("--apply", action="store_true", help="应用规则到 quality_guard.py")
    parser.add_argument("--status", action="store_true", help="查看标注进度")
    args = parser.parse_args()

    if args.status:
        status()
    elif args.apply:
        apply_rules()
    else:
        analyze()
