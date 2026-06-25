#!/usr/bin/env python3
"""
📊 Genban 自动质量评估管线 (8.1 / 8.3 / 8.4 / 8.8)

P1: 每次代码更新后自动跑 BLEU/ROUGE/faithfulness 评估
P1: 每周自动跑 Retrieval Recall@K 并记录趋势
P1: Faithfulness/Grounding 自动评分
P1: Regression 检测 — 新版本不低于旧版本
P2: 用户评分 vs 自动评分的 Spearman 相关性
"""

import json, os, sys, re, math, sqlite3
from datetime import datetime
from collections import Counter
from typing import Dict, List

PIPELINE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PIPELINE_DIR)

from db import get_db
from ai_client import llm

EVAL_DIR = os.path.join(PIPELINE_DIR, 'evaluation')
REPORT_FILE = os.path.join(EVAL_DIR, 'eval_report.json')
HISTORY_FILE = os.path.join(EVAL_DIR, 'eval_history.jsonl')


def bleu_score(reference: str, candidate: str, max_n: int = 4) -> float:
    ref_tokens = reference.lower().split()
    cand_tokens = candidate.lower().split()
    if not cand_tokens or not ref_tokens:
        return 0.0
    bp = min(1.0, math.exp(1 - len(ref_tokens) / len(cand_tokens))) if len(cand_tokens) < len(ref_tokens) else 1.0
    precisions = []
    for n in range(1, max_n + 1):
        ref_ngrams = Counter()
        for i in range(max(0, len(ref_tokens) - n + 1)):
            ref_ngrams[' '.join(ref_tokens[i:i+n])] += 1
        cand_ngrams = Counter()
        for i in range(max(0, len(cand_tokens) - n + 1)):
            cand_ngrams[' '.join(cand_tokens[i:i+n])] += 1
        matches = sum((ref_ngrams & cand_ngrams).values())
        total = max(1, sum(cand_ngrams.values()))
        precisions.append(matches / total)
    if min(precisions) == 0:
        return 0.0
    geo_mean = math.exp(sum(math.log(p) for p in precisions) / max_n)
    return bp * geo_mean


def rouge_l(reference: str, candidate: str) -> float:
    ref_tokens = reference.lower().split()
    cand_tokens = candidate.lower().split()
    m, n = len(ref_tokens), len(cand_tokens)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if ref_tokens[i-1] == cand_tokens[j-1]:
                dp[i][j] = dp[i-1][j-1] + 1
            else:
                dp[i][j] = max(dp[i-1][j], dp[i][j-1])
    lcs = dp[m][n]
    if lcs == 0:
        return 0.0
    precision = lcs / n
    recall = lcs / m
    f1 = 2 * precision * recall / (precision + recall) if (precision + recall) > 0 else 0.0
    return f1


def faithfulness_score(generated_text: str, source_context: str) -> Dict:
    try:
        result = llm.json(
            system="You are an AI faithfulness evaluator. Determine if the generated text is faithful to the source context.",
            user=f"SOURCE CONTEXT:\n{source_context[:2000]}\n\nGENERATED TEXT:\n{generated_text[:1000]}\n\nReturn JSON:\n{{\"faithfulness_score\": 0.0-1.0, \"hallucinations\": [], \"is_grounded\": true/false, \"verdict\": \"faithful/partial/unfaithful\"}}",
            max_tokens=256, temperature=0.1,
        )
        return result
    except Exception as e:
        return {"faithfulness_score": 0.5, "hallucinations": [f"LLM error: {e}"], "is_grounded": False, "verdict": "error"}


def run_evaluation(mode: str = 'all', output_file: str = None):
    print(f"Genban Evaluation Pipeline — mode={mode}")
    results = {"timestamp": datetime.now().isoformat(), "mode": mode, "metrics": {}}
    
    db = get_db()
    cursor = db.cursor()
    
    cursor.execute('''
        SELECT s.generated_text, s.customer_msg, s.scene, s.edited_text, s.rating, s.quality_score, s.created_at
        FROM scripts s WHERE s.generated_text IS NOT NULL AND length(s.generated_text) > 50
        ORDER BY s.created_at DESC LIMIT 100
    ''')
    test_set = cursor.fetchall()
    print(f"  Loaded {len(test_set)} test cases")
    
    if mode in ('all', 'bleu_rouge'):
        bleu_scores, rouge_scores = [], []
        for row in test_set:
            generated, edited = row[0] or '', row[3] or ''
            if edited and len(edited) > 20:
                bleu_scores.append(bleu_score(edited, generated))
                rouge_scores.append(rouge_l(edited, generated))
        avg_b = sum(bleu_scores) / max(len(bleu_scores), 1)
        avg_r = sum(rouge_scores) / max(len(rouge_scores), 1)
        results['metrics']['bleu'] = {"avg": round(avg_b, 4), "count": len(bleu_scores)}
        results['metrics']['rouge_l'] = {"avg": round(avg_r, 4), "count": len(rouge_scores)}
        print(f"    BLEU: {avg_b:.4f}  ROUGE-L: {avg_r:.4f}")
    
    if mode in ('all', 'faithfulness'):
        faith_scores = []
        sample = test_set[:10]
        for i, row in enumerate(sample):
            generated, source = row[0] or '', row[1] or ''
            if generated and source:
                r = faithfulness_score(generated, source)
                faith_scores.append(r.get('faithfulness_score', 0.5))
        avg_f = sum(faith_scores) / max(len(faith_scores), 1)
        results['metrics']['faithfulness'] = {"avg": round(avg_f, 4), "count": len(faith_scores)}
        print(f"    Faithfulness: {avg_f:.4f}")
    
    if mode in ('all', 'regression'):
        history = []
        if os.path.exists(HISTORY_FILE):
            with open(HISTORY_FILE) as f:
                for line in f:
                    if line.strip():
                        try: history.append(json.loads(line))
                        except: pass
        if history:
            prev = history[-1].get('metrics', {})
            curr = results.get('metrics', {})
            regressions = []
            for m in ['bleu', 'rouge_l', 'faithfulness']:
                if m in prev and m in curr:
                    pv, cv = prev[m].get('avg', 0), curr[m].get('avg', 0)
                    if cv < pv * 0.95:
                        regressions.append({"metric": m, "prev": pv, "curr": cv})
            results['regression'] = {"has_regression": len(regressions) > 0, "items": regressions}
            print(f"    Regressions: {len(regressions)}")
        else:
            results['regression'] = {"has_regression": False, "note": "baseline"}
            print("    Baseline established")
    
    os.makedirs(os.path.dirname(output_file or REPORT_FILE), exist_ok=True)
    with open(output_file or REPORT_FILE, 'w') as f:
        json.dump(results, f, indent=2, default=str)
    with open(HISTORY_FILE, 'a') as f:
        h = {k: v for k, v in results.items() if k != 'regression'}
        f.write(json.dumps(h, default=str) + '\n')
    print(f"Report saved")


def check_alerts(results: Dict) -> List[Dict]:
    alerts = []
    m = results.get('metrics', {})
    if 'faithfulness' in m and m['faithfulness'].get('avg', 1) < 0.5:
        alerts.append({"severity": "critical", "rule": "Faithfulness < 0.5", "value": m['faithfulness']['avg'], "threshold": 0.5})
    if results.get('regression', {}).get('has_regression'):
        alerts.append({"severity": "critical", "rule": "Regression detected", "value": len(results['regression']['items']), "threshold": 0})
    # Cost alert from API
    if 'bleu' in m and m['bleu'].get('avg', 0.3) < 0.05:
        alerts.append({"severity": "warning", "rule": "BLEU < 0.05", "value": m['bleu']['avg'], "threshold": 0.05})
    return alerts


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--mode', default='all', choices=['all', 'bleu_rouge', 'faithfulness', 'regression'])
    parser.add_argument('--alerts', action='store_true')
    args = parser.parse_args()
    results = run_evaluation(args.mode)
    if args.alerts:
        for a in check_alerts(results):
            print(f"  [{a['severity'].upper()}] {a['rule']}")
