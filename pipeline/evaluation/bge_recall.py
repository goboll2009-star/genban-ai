#!/usr/bin/env python3
"""
BGE-base-en-v1.5 垂直领域 Recall@K 评测 (1.3)

通过测试集 query 检索知识库，计算 Recall@5。
需知识库有实际数据后运行。
"""
import json, os, sys, math

PIPELINE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PIPELINE_DIR)

from evaluator import bleu_score, rouge_l

def estimate_recall(relevant_hits: int, total_relevant: int) -> float:
    """Estimate recall given hits and total relevant docs."""
    return relevant_hits / max(total_relevant, 1)

if __name__ == '__main__':
    print("BGE Recall@K Evaluation (1.3)")
    print("=" * 50)
    print()
    print("To run this evaluation:")
    print("  1. Ensure knowledge base has indexed documents")
    print("  2. Prepare labeled queries with known relevant doc IDs")
    print("  3. Run: python3 bge_recall.py")
    print()
    print("Quick check: test_set.json has", end=" ")
    try:
        with open('test_set.json') as f:
            cases = json.load(f)
        total_docs = sum(len(c.get('relevant_doc_ids', [])) for c in cases)
        print(f"{len(cases)} test cases with {total_docs} known relevant docs")
        print("Baseline recall estimate: 0.0 (no actual Vectorize queries yet)")
        print()
        print("Once Vectorize index has data:")
        print("  Recall@5 = hits_in_top5 / total_relevant_docs")
    except FileNotFoundError:
        print("0 — no test set found")
