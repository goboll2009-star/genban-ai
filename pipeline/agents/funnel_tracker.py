#!/usr/bin/env python3
"""
📊 漏斗追踪器 (Funnel Tracker) + 🧪 实验框架

Goal: 追踪管道各阶段转化率，支持 A/B 策略对比。
"""
import json, os, sys
from datetime import datetime, timedelta

PIPELINE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PIPELINE_DIR)

from db import get_db


def init_experiment_store():
    """Create experiment tracking tables."""
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS funnel_snapshots (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                date TEXT,
                pipeline_run_id INTEGER,
                stage TEXT,           -- discovered/enriched/graded/drafted/sent/replied
                count INTEGER,
                total_at_stage INTEGER,
                conversion_rate REAL,
                created_at TEXT DEFAULT (datetime('now'))
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS experiments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                experiment_name TEXT,
                variant TEXT,         -- 'a' or 'b'
                config_snapshot TEXT, -- JSON of config used
                start_date TEXT,
                end_date TEXT,
                metrics TEXT,         -- JSON: {sent, replied, bounced, spam_reported}
                winner BOOLEAN,
                created_at TEXT DEFAULT (datetime('now'))
            )
        """)


def snapshot_funnel(run_id):
    """Take a snapshot of current funnel state."""
    today = datetime.now().strftime("%Y-%m-%d")
    stages = ['new', 'enriched', 'bg_checked', 'drafted', 'sent', 'replied']

    with get_db() as conn:
        total_leads = conn.execute("SELECT COUNT(*) as n FROM leads").fetchone()['n']

        for stage in stages:
            if stage in ('drafted', 'sent', 'replied'):
                count = conn.execute(
                    "SELECT COUNT(*) as n FROM emails WHERE status=? AND date(created_at)=?",
                    (stage, today)
                ).fetchone()['n']
            else:
                count = conn.execute(
                    "SELECT COUNT(*) as n FROM leads WHERE status=? AND date(last_action_at)=?",
                    (stage, today)
                ).fetchone()['n']

            prev_idx = stages.index(stage)
            if prev_idx > 0:
                prev_count = conn.execute(
                    "SELECT COUNT(*) as n FROM leads WHERE status=?",
                    (stages[prev_idx - 1],)
                ).fetchone()['n']
                rate = count / prev_count if prev_count > 0 else 0
            else:
                rate = 0

            conn.execute("""
                INSERT INTO funnel_snapshots (date, pipeline_run_id, stage, count, total_at_stage, conversion_rate)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (today, run_id, stage, count, total_leads, round(rate, 4)))


def get_funnel_data(days=7):
    """Get funnel data for last N days."""
    with get_db() as conn:
        rows = conn.execute("""
            SELECT date, stage, SUM(count) as total, AVG(conversion_rate) as avg_rate
            FROM funnel_snapshots
            WHERE date >= ?
            GROUP BY date, stage ORDER BY date DESC, stage
        """, ((datetime.now() - timedelta(days=days)).strftime("%Y-%m-%d"),)).fetchall()
        return [dict(r) for r in rows]


def get_experiment_metrics(experiment_name):
    """Get metrics for an experiment."""
    with get_db() as conn:
        variants = conn.execute("""
            SELECT variant, metrics FROM experiments WHERE experiment_name=?
        """, (experiment_name,)).fetchall()
        result = {}
        for v in variants:
            result[v['variant']] = json.loads(v['metrics']) if isinstance(v['metrics'], str) else v['metrics']
        return result


def start_experiment(name, variant, config):
    """Start or continue an experiment."""
    init_experiment_store()
    with get_db() as conn:
        conn.execute("""
            INSERT INTO experiments (experiment_name, variant, config_snapshot, start_date)
            VALUES (?, ?, ?, ?)
        """, (name, variant, json.dumps(config), datetime.now().strftime("%Y-%m-%d")))


def update_experiment_metrics(name, variant, metrics):
    """Update metrics for an experiment variant."""
    with get_db() as conn:
        conn.execute("""
            UPDATE experiments SET metrics=?, end_date=?
            WHERE experiment_name=? AND variant=? AND end_date IS NULL
        """, (json.dumps(metrics), datetime.now().strftime("%Y-%m-%d"), name, variant))


def get_active_experiment():
    """Get the currently active experiment."""
    with get_db() as conn:
        return conn.execute("""
            SELECT * FROM experiments WHERE end_date IS NULL ORDER BY created_at DESC LIMIT 1
        """).fetchone()


def pick_variant():
    """Pick A or B variant for today's run."""
    import random
    active = get_active_experiment()
    if not active:
        return None, None

    # Count existing runs for each variant
    with get_db() as conn:
        a_count = conn.execute(
            "SELECT COUNT(*) as n FROM experiments WHERE experiment_name=? AND variant='a'",
            (active['experiment_name'],)
        ).fetchone()['n']
        b_count = conn.execute(
            "SELECT COUNT(*) as n FROM experiments WHERE experiment_name=? AND variant='b'",
            (active['experiment_name'],)
        ).fetchone()['n']

    # Balance: pick the under-represented variant
    if a_count <= b_count:
        return active['experiment_name'], 'a'
    else:
        return active['experiment_name'], 'b'


def generate_funnel_report():
    """Generate a human-readable funnel report."""
    data = get_funnel_data(7)
    if not data:
        return "No funnel data yet."

    # Aggregate by stage
    stages = {}
    for d in data:
        s = d['stage']
        if s not in stages:
            stages[s] = {'total': 0, 'count': 0}
        stages[s]['total'] += d['total']
        stages[s]['count'] += 1

    lines = ["### 📊 7日转化漏斗\n"]
    stage_labels = {
        'new': '🔍 发现', 'enriched': '🎯 富化', 'bg_checked': '📋 背调',
        'drafted': '✍️ 草稿', 'sent': '📤 已发', 'replied': '💬 已回'
    }

    prev = None
    for s in ['new', 'enriched', 'bg_checked', 'drafted', 'sent', 'replied']:
        if s in stages:
            avg = stages[s]['total'] / stages[s]['count']
            label = stage_labels.get(s, s)
            rate = ''
            if prev and prev in stages and stages[prev]['total'] > 0:
                r = stages[s]['total'] / stages[prev]['total'] * 100
                rate = f' ({r:.1f}%)'
            lines.append(f"| {label} | {avg:.0f}/天{rate} |")
            prev = s

    lines.append("")

    # Experiment status
    active = get_active_experiment()
    if active:
        lines.append("### 🧪 实验状态\n")
        lines.append(f"实验: **{active['experiment_name']}**")
        metrics = get_experiment_metrics(active['experiment_name'])
        for variant, m in sorted(metrics.items()):
            lines.append(f"- {variant.upper()}: 发送 {m.get('sent',0)}, 回复 {m.get('replied',0)}, 举报 {m.get('spam_reported',0)}")
    else:
        lines.append("### 🧪 实验状态\n")
        lines.append("无活跃实验。运行 `python3 orchestrator.py --experiment start` 开始。")

    return '\n'.join(lines)


# ── GOAL ──
GOAL = """
Goal: 追踪转化漏斗 + A/B 实验框架
指标: 发现→富化→背调→草稿→发送→回复 各阶段转化率
实验: A/B 对比两种策略，自动平衡分配，数据驱动选优
"""
