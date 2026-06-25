#!/usr/bin/env python3
"""
Agent 0: 🎪 管道总监 — 完整自进化版

协调所有 AI agent，集成质量守门、去重、漏斗追踪、A/B实验、反馈学习。

Usage:
  python3 orchestrator.py              # 完整 AI 流程 (draft)
  python3 orchestrator.py --auto       # 完整 + 自动发送
  python3 orchestrator.py --no-ai      # 传统模式
  python3 orchestrator.py --learn      # 分析回复更新策略
  python3 orchestrator.py --phase 1    # 单阶段
  python3 orchestrator.py --report     # 战报
  python3 orchestrator.py --experiment start   # 开始实验
  python3 orchestrator.py --experiment status  # 实验状态
"""
import json, os, sys, yaml, time
from datetime import datetime

PIPELINE_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, PIPELINE_DIR)

from db import (
    init_db, start_pipeline_run, finish_pipeline_run,
    get_today_stats, archive_cold_leads
)
from agents.lead_hunter import hunt_all
from agents.contact_finder import find_contacts
from agents.bg_checker import check_all
from agents.email_drafter import draft_all, PRODUCT_CREDS, DEFAULT_CREDS
from agents.email_sender import process_drafts, process_follow_ups
from agents.quality_guard import check_lead_quality, guard_batch
from agents.dedup_guard import filter_duplicates
from agents.company_registry import (
    init_company_registry, assign_canonical_ids, get_company_count
)
from agents.feedback_learner import (
    synthesize_and_update_strategies, get_strategy_context_for_agents,
    get_optimized_strategies
)
from agents.funnel_tracker import (
    init_experiment_store, snapshot_funnel, generate_funnel_report,
    pick_variant, start_experiment, update_experiment_metrics, get_active_experiment
)


def load_config():
    with open(os.path.join(PIPELINE_DIR, 'config.yaml')) as f:
        return yaml.safe_load(f)


def phase_1_discovery(products, use_ai=True):
    print("\n" + "="*60, file=sys.stderr)
    print(f"  🔍 PHASE 1: 线索猎手 [{'🤖 AI' if use_ai else '📋 Heuristic'} + 🛡️ Quality + 🔒 Dedup]", file=sys.stderr)
    print("="*60, file=sys.stderr)

    start = time.time()
    leads = hunt_all(products, use_ai=use_ai)

    if use_ai and leads:
        try:
            assign_canonical_ids(limit=len(leads))
            product_cred = PRODUCT_CREDS.get(products[0]['name'], DEFAULT_CREDS) if products else DEFAULT_CREDS
            leads_payload = [
                {'id': l.get('id'), 'domain': l.get('domain',''), 'company': l.get('company',''),
                  'country': l.get('country',''), 'emails': '[]', 'contact_name': ''} for l in leads
            ]
            passed, _ = guard_batch(leads_payload, product_cred, use_ai=True)
            passed_ids = {l['id'] for l in passed}
            leads = [l for l in leads if l.get('id') in passed_ids]
            unique, _ = filter_duplicates(
                [{'id': l.get('id'), 'domain': l.get('domain',''), 'company': l.get('company',''),
                  'country': l.get('country','')} for l in leads], use_ai=True
            )
            unique_ids = {l['id'] for l in unique}
            leads = [l for l in leads if l.get('id') in unique_ids]
            print(f"  🛡️ Quality: {len(passed)}/{len(leads_payload)} | 🔒 Dedup: {len(unique)} kept", file=sys.stderr)
        except Exception as e:
            print(f"  ⚠️ {e}", file=sys.stderr)

    print(f"  ⏱️  {time.time()-start:.0f}s | {len(leads)} leads", file=sys.stderr)
    return leads


def phase_2_enrich(use_ai=True):
    print("\n" + "="*60, file=sys.stderr)
    print(f"  🎯 PHASE 2: 决策人猎头 [{'🤖 AI' if use_ai else '📋 Regex'}]", file=sys.stderr)
    print("="*60, file=sys.stderr)
    start = time.time()
    enriched = find_contacts(limit=30, use_ai=use_ai)
    print(f"  ⏱️  {time.time()-start:.0f}s | {len(enriched)} enriched", file=sys.stderr)
    return enriched


def phase_3_background_check(use_ai=True):
    print("\n" + "="*60, file=sys.stderr)
    print(f"  📋 PHASE 3: 背调专家 [{'🤖 AI' if use_ai else '📋 Heuristic'}]", file=sys.stderr)
    print("="*60, file=sys.stderr)
    start = time.time()
    graded = check_all(limit=30, use_ai=use_ai)
    print(f"  ⏱️  {time.time()-start:.0f}s | {len(graded)} graded", file=sys.stderr)
    return graded


def phase_4_draft(config, use_ai=True):
    print("\n" + "="*60, file=sys.stderr)
    print(f"  ✍️  PHASE 4: 开发信写手 [{'🤖 AI' if use_ai else '📋 Template'}]", file=sys.stderr)
    print("="*60, file=sys.stderr)

    strategy_context = ""
    if use_ai:
        try:
            strategy_context = get_strategy_context_for_agents()
        except:
            pass

    contact_config = {
        'name': config.get('contact', {}).get('name', 'WeUp'),
        'whatsapp': config.get('contact', {}).get('phone', ''),
        'website': config.get('contact', {}).get('website', ''),
        'company_name': config.get('contact', {}).get('company_name', ''),
        'email_from': '',
    }

    start = time.time()
    drafted = draft_all(contact_config, limit=10, use_ai=use_ai,
                        strategy_context=strategy_context)
    print(f"  ⏱️  {time.time()-start:.0f}s | {len(drafted)} drafted", file=sys.stderr)
    return drafted


def phase_5_send(config, use_ai=True):
    email_config = config.get("email", {})
    print("\n" + "="*60, file=sys.stderr)
    print(f"  📤 PHASE 5: 邮件投递员 [{'🤖 AI' if use_ai else '📋 Standard'}]", file=sys.stderr)
    print("="*60, file=sys.stderr)

    start = time.time()
    sent, skipped = process_drafts(mode='auto', email_config=email_config,
                                   max_send=email_config.get('max_emails_per_day', 10),
                                   use_ai=use_ai)

    contact_config = {
        'name': config.get('contact', {}).get('name', ''),
        'website': config.get('contact', {}).get('website', ''),
        'email_from': ''
    }
    follow_ups = process_follow_ups(contact_config, email_config, use_ai=use_ai)

    print(f"  ⏱️  {time.time()-start:.0f}s | {len(sent)} new + {len(follow_ups)} follow-ups", file=sys.stderr)
    return sent, skipped


def generate_report(config):
    stats = get_today_stats()
    company_count = get_company_count()

    ai_status = "🤖 AI + 🛡️ Quality + 🔒 Dedup"
    if not config.get('pipeline', {}).get('use_ai', True):
        ai_status = "📋 Standard"

    report = f"""## 🎪 外贸客户开发管道 — 每日战报
**{datetime.now().strftime('%Y年%m月%d日')}** | {ai_status}

| 指标 | 数值 |
|------|------|
| 🔍 今日新线索 | {stats['discovered']} |
| 🎯 今日富化 | {stats['enriched']} |
| ✍️ 今日草稿 | {stats['drafted']} |
| 📤 今日发送 | {stats['sent']} |
| 📦 活跃客户池 | {stats['total_active']} |
| 🏢 去重公司数 | {company_count} |
| 💬 已回复客户 | {stats['total_replied']} |
"""

    from db import get_db
    with get_db() as conn:
        a_leads = conn.execute("""
            SELECT company, domain, country, product_line, contact_name, score
            FROM leads WHERE grade='A' AND status NOT IN ('archived')
            ORDER BY score DESC LIMIT 5
        """).fetchall()
        if a_leads:
            report += "\n### 🔥 A级客户 Top 5\n\n"
            for i, l in enumerate(a_leads, 1):
                report += f"{i}. **{l['company']}** ({l['country']}) — {l['product_line']} | {l['contact_name'] or '待联系'} | 评分 {l['score']}\n"

        replied_count = conn.execute(
            "SELECT COUNT(*) as n FROM feedback WHERE feedback_type IN ('replied','interested')"
        ).fetchone()['n']
        if replied_count > 0:
            report += f"\n### 💬 反馈统计\n\n累计 **{replied_count}** 条回复\n"
            recent = conn.execute("""
                SELECT f.reply_sentiment, f.feedback_type, l.company, l.domain, f.created_at
                FROM feedback f JOIN leads l ON f.lead_id = l.id
                ORDER BY f.created_at DESC LIMIT 3
            """).fetchall()
            for r in recent:
                emoji = '🟢' if r['reply_sentiment'] == 'positive' else '🟡' if r['reply_sentiment'] == 'neutral' else '🔴'
                report += f"- {emoji} **{r['company']}** ({r['domain']}) — {r['feedback_type']}\n"

        try:
            strats = get_optimized_strategies()
            if strats:
                report += "\n### 🧠 AI 策略洞察\n"
                t = strats.get('targeting', {}).get('data', {})
                if t.get('best_countries'):
                    report += f"- 最优市场: {', '.join(t['best_countries'][:3])}\n"
                if t.get('best_company_types'):
                    report += f"- 最优客户类型: {', '.join(t['best_company_types'][:3])}\n"
                e = strats.get('email_style', {}).get('data', {})
                if e.get('best_tone'):
                    report += f"- 最优邮件风格: {e['best_tone']}\n"
                if strats.get('summary'):
                    report += f"\n> {strats['summary'][:200]}\n"
        except:
            pass

        drafts = conn.execute("SELECT COUNT(*) as n FROM emails WHERE status='draft'").fetchone()
        if drafts['n'] > 0:
            report += f"\n⚠️ **{drafts['n']} 封草稿待审核** — `python3 orchestrator.py --auto`\n"

    report += "\n---\n*下次运行: 明天 09:00 | 管道总监自动调度*"

    try:
        funnel = generate_funnel_report()
        if funnel:
            report += "\n\n" + funnel
    except:
        pass

    return report


def run_full_pipeline(mode='draft', use_ai=True):
    banner = ["🤖 AI 增强", "🛡️ 质量守门", "🔒 去重"]
    print("\n🏭"*30, file=sys.stderr)
    print(f"  外贸客户开发管道 — {' | '.join(banner)}", file=sys.stderr)
    print("🏭"*30, file=sys.stderr)

    config = load_config()
    products = config.get('products', [])

    if mode == 'auto':
        config['pipeline']['mode'] = 'auto'

    init_db()
    init_company_registry()
    init_experiment_store()
    archive_cold_leads()

    run_id = start_pipeline_run(len(products))

    try:
        leads = phase_1_discovery(products, use_ai=use_ai)
        enriched = phase_2_enrich(use_ai=use_ai)
        graded = phase_3_background_check(use_ai=use_ai)
        drafted = phase_4_draft(config, use_ai=use_ai)
        sent, skipped = phase_5_send(config, use_ai=use_ai)

        stats = {
            'discovered': len(leads), 'enriched': len(enriched),
            'graded': len(graded), 'drafted': len(drafted), 'sent': len(sent)
        }
        finish_pipeline_run(run_id, stats)
        snapshot_funnel(run_id)

        if use_ai:
            try:
                print("\n" + "="*60, file=sys.stderr)
                print("  🧠 反馈学习: 分析回复 → 更新策略", file=sys.stderr)
                print("="*60, file=sys.stderr)
                synthesize_and_update_strategies()
            except Exception as e:
                print(f"  ⚠️ {e}", file=sys.stderr)

            try:
                exp = get_active_experiment()
                if exp:
                    update_experiment_metrics(exp['experiment_name'], exp.get('variant', 'a'), {
                        'sent': len(sent), 'replied': 0, 'bounced': 0, 'spam_reported': 0
                    })
            except:
                pass

        report = generate_report(config)
        report_dir = os.path.join(PIPELINE_DIR, 'reports')
        os.makedirs(report_dir, exist_ok=True)
        report_path = os.path.join(report_dir, f"{datetime.now().strftime('%Y-%m-%d')}.md")
        with open(report_path, 'w') as f:
            f.write(report)

        print("\n" + "="*60, file=sys.stderr)
        print(report, file=sys.stderr)
        print(f"\n📄 报告: {report_path}", file=sys.stderr)
        return report

    except Exception as e:
        print(f"\n❌ Pipeline error: {e}", file=sys.stderr)
        import traceback
        traceback.print_exc()
        raise


def main():
    import argparse
    parser = argparse.ArgumentParser(description='🎪 管道总监 — 自进化 AI 管道')
    parser.add_argument('--auto', action='store_true')
    parser.add_argument('--no-ai', action='store_true')
    parser.add_argument('--learn', action='store_true')
    parser.add_argument('--phase', type=int, choices=[1,2,3,4,5])
    parser.add_argument('--report', action='store_true')
    parser.add_argument('--experiment', choices=['start', 'status'])
    parser.add_argument('--experiment-name', default='default')
    args = parser.parse_args()

    use_ai = not args.no_ai

    if args.experiment:
        init_db()
        init_experiment_store()
        if args.experiment == 'start':
            variant = pick_variant()
            config = load_config()
            start_experiment(args.experiment_name, variant[1] if variant[0] else 'a', config)
            print(f"🧪 Experiment started: {args.experiment_name}")
        elif args.experiment == 'status':
            print(generate_funnel_report())
        return

    if args.learn:
        print("🧠 反馈学习模式", file=sys.stderr)
        init_db()
        result = synthesize_and_update_strategies()
        if result:
            print(json.dumps(result, ensure_ascii=False, indent=2))
        return

    if args.report:
        config = load_config()
        print(generate_report(config))
        return

    if args.phase:
        config = load_config()
        init_db()
        phases = {
            1: lambda: phase_1_discovery(config.get('products', []), use_ai),
            2: lambda: phase_2_enrich(use_ai),
            3: lambda: phase_3_background_check(use_ai),
            4: lambda: phase_4_draft(config, use_ai),
            5: lambda: phase_5_send(config, use_ai),
        }
        phases[args.phase]()
        return

    mode = 'auto' if args.auto else 'draft'
    report = run_full_pipeline(mode, use_ai=use_ai)
    print(report)


GOAL = """
Goal: 自进化 AI 管道 — 搜索/评估/富化/写邮件/发送/学习/优化
组件: Quality Guard + Dedup Guard + Company Registry + Funnel Tracker + Feedback Learner
模式: --auto / --no-ai / --learn / --report / --experiment
"""
GOAL = GOAL  # noqa

if __name__ == "__main__":
    main()
