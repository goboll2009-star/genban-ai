#!/usr/bin/env python3
"""
🧠 反馈学习器 (Feedback Learner)

Goal: 分析客户回复，反向优化客户方向和邮件策略，实现管道自进化。
Uses: OpenAI/DeepSeek LLM 分析回复内容 + 策略调整

学习闭环:
  发送邮件 → 收到回复 → 分析回复质量 → 提取成功因素
  → 更新 targeting/email_style/timing/industries 策略
  → 下次管道运行时自动应用优化后的策略
"""
import json, os, sys, time
from datetime import datetime

PIPELINE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PIPELINE_DIR)

from db import get_db, record_feedback, get_positive_feedback, get_strategy_profile, update_strategy_profile


def ai_analyze_reply(reply_text, original_subject, original_body, company, country, contact_name, product_line):
    """LLM deeply analyzes a reply to extract learnings."""
    try:
        from ai_client import llm

        prompt = f"""Analyze this B2B cold email reply to extract actionable learnings.

ORIGINAL EMAIL:
  Subject: {original_subject}
  Body (first 300 chars): {(original_body or '')[:300]}
  To: {contact_name or 'unknown'} at {company} ({country})
  Product: {product_line}

REPLY RECEIVED:
  {reply_text[:1000]}

Return JSON:
{{
  "sentiment": "positive/neutral/negative",
  "interest_level": "high/medium/low/none",
  "reply_type": "interested/inquiry/rejection/not_relevant/out_of_office/auto_reply/spam_complaint",
  "key_signals": ["what signals indicate interest or disinterest"],
  "buyer_stage": "awareness/consideration/decision/not_a_buyer",
  "what_worked": ["what aspects of the original email likely triggered this reply"],
  "what_to_improve": ["what could be done better next time"],
  "should_follow_up": true/false,
  "follow_up_strategy": "if should follow up, one sentence strategy",
  "industry_insight": "what this tells us about targeting this industry",
  "template_adjustment": "how to adjust email templates for similar companies",
  "targeting_adjustment": "should we target more or fewer companies like this one?",
  "quality_score": 0-10 rating of this lead/customer quality
}}"""

        result = llm.json(
            system="You are a B2B sales strategist analyzing cold email replies. Extract precise, actionable learnings. Output valid JSON only.",
            user=prompt,
            max_tokens=512,
            temperature=0.2,
        )
        return result

    except Exception as e:
        print(f"    ⚠️ Reply analysis failed: {e}", file=sys.stderr)
        return {
            'sentiment': 'neutral',
            'interest_level': 'low',
            'reply_type': 'unknown',
            'key_signals': [],
            'what_worked': [],
            'what_to_improve': [],
            'should_follow_up': False,
            'quality_score': 3,
        }


def ai_derive_strategy_updates(all_feedback):
    """LLM synthesizes all feedback into strategy updates."""
    try:
        from ai_client import llm

        feedback_summary = []
        for f in all_feedback[:15]:
            feedback_summary.append({
                'company': f.get('company', ''),
                'country': f.get('country', ''),
                'product': f.get('product_line', ''),
                'sentiment': f.get('reply_sentiment', ''),
                'type': f.get('feedback_type', ''),
                'what_worked': f.get('what_worked', ''),
            })

        prompt = f"""Synthesize B2B cold email feedback into actionable strategy updates.

Recent feedback ({len(feedback_summary)} replies):
{json.dumps(feedback_summary, ensure_ascii=False, indent=2)}

Return JSON with strategy updates for each dimension:
{{
  "targeting": {{
    "best_countries": ["countries with highest reply rates"],
    "best_industries": ["industries that engage most"],
    "best_company_types": ["distributor/importer/oem/agent"],
    "avoid_patterns": ["patterns to avoid"],
    "confidence": 0.0-1.0
  }},
  "email_style": {{
    "best_subject_patterns": ["what subject lines work"],
    "best_opening_style": "casual/formal/direct",
    "best_length": "short/medium/long",
    "best_tone": "friendly/professional/bold",
    "confidence": 0.0-1.0
  }},
  "timing": {{
    "best_send_times": ["best times observed"],
    "best_follow_up_gap": "days",
    "confidence": 0.0-1.0
  }},
  "overall_summary": "one paragraph synthesis of learnings"
}}"""

        result = llm.json(
            system="You are a B2B growth strategist. Synthesize sales feedback into precise, data-driven strategy adjustments. Output valid JSON only.",
            user=prompt,
            max_tokens=768,
            temperature=0.3,
        )
        return result

    except Exception as e:
        print(f"    ⚠️ Strategy derivation failed: {e}", file=sys.stderr)
        return {}


def process_reply(lead_id, email_id, reply_text, original_subject, original_body,
                  company, country, contact_name, product_line):
    """Process a single reply: analyze, record, learn."""
    print(f"  🧠 Analyzing reply from {company[:30]}...", file=sys.stderr)

    # AI analysis
    analysis = ai_analyze_reply(
        reply_text, original_subject, original_body,
        company, country, contact_name, product_line
    )

    # Determine feedback type
    fb_type = 'replied'
    sentiment = analysis.get('sentiment', 'neutral')
    if analysis.get('reply_type') == 'spam_complaint':
        fb_type = 'spam_report'
        sentiment = 'negative'
    elif analysis.get('interest_level') in ('high', 'medium'):
        fb_type = 'interested'

    # Record to DB
    record_feedback(
        lead_id=lead_id,
        email_id=email_id,
        feedback_type=fb_type,
        reply_text=reply_text,
        reply_sentiment=sentiment,
        what_worked=json.dumps(analysis.get('what_worked', []), ensure_ascii=False),
        learnings={
            'key_signals': analysis.get('key_signals', []),
            'buyer_stage': analysis.get('buyer_stage', ''),
            'what_to_improve': analysis.get('what_to_improve', []),
            'template_adjustment': analysis.get('template_adjustment', ''),
            'targeting_adjustment': analysis.get('targeting_adjustment', ''),
            'quality_score': analysis.get('quality_score', 5),
        }
    )

    # Update lead status
    with get_db() as conn:
        conn.execute("""
            UPDATE leads SET status=?, last_action='reply_received',
            last_action_at=?, updated_at=datetime('now')
            WHERE id=?
        """, ('replied', datetime.now().isoformat(), lead_id))
        conn.execute("""
            UPDATE emails SET status=?, replied_at=datetime('now') WHERE id=?
        """, ('replied', email_id))

    print(f"    {'🟢' if sentiment == 'positive' else '🟡' if sentiment == 'neutral' else '🔴'} {sentiment} | {analysis.get('interest_level','?')} interest | score: {analysis.get('quality_score','?')}/10", file=sys.stderr)

    return analysis


def synthesize_and_update_strategies():
    """Synthesize all positive feedback and update strategy profiles."""
    feedback = get_positive_feedback(limit=30)
    if not feedback:
        print("  📊 No feedback to learn from yet", file=sys.stderr)
        return None

    fb_list = [dict(f) for f in feedback]
    print(f"  📊 Analyzing {len(fb_list)} positive replies...", file=sys.stderr)

    strategies = ai_derive_strategy_updates(fb_list)
    if not strategies:
        return None

    # Update each strategy dimension
    for key in ['targeting', 'email_style', 'timing']:
        if key in strategies:
            profile = strategies[key]
            confidence = profile.pop('confidence', 0.5)
            update_strategy_profile(
                profile_key=key,
                profile_data=profile,
                confidence_delta=confidence - 0.5,
            )

    # Store overall summary
    if 'overall_summary' in strategies:
        update_strategy_profile(
            profile_key='overall_summary',
            profile_data={'summary': strategies['overall_summary']},
            confidence_delta=0.1,
        )

    print(f"  📊 Strategies updated: targeting, email_style, timing", file=sys.stderr)
    return strategies


def get_optimized_strategies():
    """Get current optimized strategies for use in pipeline."""
    strategies = {}
    for key in ['targeting', 'email_style', 'timing']:
        profile = get_strategy_profile(key)
        if profile:
            strategies[key] = {
                'data': profile['profile_data'],
                'confidence': profile['confidence'],
                'samples': profile['sample_count'],
            }

    summary = get_strategy_profile('overall_summary')
    if summary:
        strategies['summary'] = summary.get('profile_data', {}).get('summary', '')

    return strategies


def get_strategy_context_for_agents():
    """Get a compact strategy context string for use in agent prompts."""
    strats = get_optimized_strategies()
    if not strats:
        return "No learned strategies yet."

    lines = []
    targeting = strats.get('targeting', {})
    if targeting.get('data'):
        d = targeting['data']
        if d.get('best_countries'):
            lines.append(f"Best countries: {', '.join(d['best_countries'][:5])}")
        if d.get('best_industries'):
            lines.append(f"Best industries: {', '.join(d['best_industries'][:5])}")
        if d.get('best_company_types'):
            lines.append(f"Best types: {', '.join(d['best_company_types'][:3])}")
        if d.get('avoid_patterns'):
            lines.append(f"Avoid: {', '.join(d['avoid_patterns'][:3])}")

    email_style = strats.get('email_style', {})
    if email_style.get('data'):
        d = email_style['data']
        if d.get('best_subject_patterns'):
            lines.append(f"Best subjects: {', '.join(d['best_subject_patterns'][:3])}")
        if d.get('best_tone'):
            lines.append(f"Best tone: {d['best_tone']}")
        if d.get('best_opening_style'):
            lines.append(f"Best opening: {d['best_opening_style']}")

    if strats.get('summary'):
        lines.append(f"Summary: {strats['summary'][:200]}")

    return '\n'.join(lines) if lines else "No learned strategies yet."


# ── GOAL ──
GOAL = """
Goal: 分析客户回复 → 提取成功因素 → 自动调整策略 → 管道自进化
输入: 客户回复文本 + 原始邮件上下文
输出: 更新 targeting/email_style/timing 策略 profile
闭环: 每次有回复自动分析，每次管道运行自动应用优化策略
KPI: 回复率持续提升 → 目标 > 10%
"""
