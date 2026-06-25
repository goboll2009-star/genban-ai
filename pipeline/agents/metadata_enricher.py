#!/usr/bin/env python3
"""
Metadata Enricher — fills in missing country, customer_type, purpose fields
for imported scripts using LLM analysis of the script text content.
"""
import json, os, sys, time
from datetime import datetime

PIPELINE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PIPELINE_DIR)
from db import get_db

def get_unenriched_scripts(limit=100):
    with get_db() as conn:
        rows = conn.execute("""
            SELECT id, company, domain, emails, product_line, grade, status
            FROM leads
            WHERE (grade IS NULL OR grade = '')
            LIMIT ?
        """, (limit,)).fetchall()
    return rows

def enrich_script(lead):
    """Use LLM to detect country, customer_type, purpose from script text."""
    try:
        from ai_client import llm
        prompt = f"""Analyze this B2B sales lead and output metadata in JSON format ONLY.

Company: {lead['company'] or 'Unknown'}
Domain: {lead.get('domain', 'Unknown')}
Product: {lead.get('product_line', 'Unknown')}
Status: {lead['status']}

Output valid JSON ONLY (no explanation):
{{
  "grade": "A/B/C",
  "score": 0-100,
  "import_likelihood": 1-10,
  "recommendation": "one sentence action"
}}"""

        result = llm.json(
            system="You are a B2B sales lead enricher. Output valid JSON only.",
            user=prompt,
            max_tokens=300,
            temperature=0.2,
        )
        return result
    except Exception as e:
        print(f"  ⚠️ Enrichment failed: {e}", file=sys.stderr)
        return None

def run(limit=100):
    leads = get_unenriched_scripts(limit)
    if not leads:
        print("No leads to enrich", file=sys.stderr)
        return []
    
    print(f"Enriching {len(leads)} leads...", file=sys.stderr)
    results = []
    
    for lead in leads:
        result = enrich_script(lead)
        if result:
            grade = result.get('grade', 'C')
            score = result.get('score', 30)
            with get_db() as conn:
                conn.execute(
                    "UPDATE leads SET grade=?, score=?, updated_at=datetime('now') WHERE id=?",
                    (grade, score, lead['id'])
                )
            results.append({'id': lead['id'], 'company': lead['company'], 'grade': grade, 'score': score})
        time.sleep(0.3)
    
    print(f"Enriched {len(results)} leads", file=sys.stderr)
    return results

if __name__ == '__main__':
    import sys
    limit = int(sys.argv[1]) if len(sys.argv) > 1 else 100
    run(limit)
