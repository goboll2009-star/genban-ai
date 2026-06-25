#!/usr/bin/env python3
"""
Agent 1: 🔍 线索猎手 (Lead Hunter) — AI 升级版

Goal: 每天从互联网搜索 20+ 新客户线索，AI 评估质量，去重入库
Uses: DuckDuckGo search + OpenAI LLM 智能评估
Strategy: 5:3:2 — Agent > Distributor > End-user

输入: config.yaml 中的产品线配置
输出: leads.db 中的 new 状态记录

升级亮点:
  - LLM 评估每条搜索结果 (is_real_company, company_type, quality_score)
  - LLM 动态生成搜索策略（根据结果反馈调整关键词）
  - AI 失败时自动退回启发式过滤
"""
import json, os, sys, time, random
from datetime import datetime
from urllib.parse import urlparse

PIPELINE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PIPELINE_DIR)

try:
    from ddgs import DDGS
    HAS_DDGS = True
except ImportError:
    HAS_DDGS = False

from db import init_db, insert_lead, lead_exists

# ── Legacy noise filters (fallback when AI disabled) ──
NOISE_TLDS = {'.cn','.com.cn','.net.cn','.org.cn','.gov.cn',
              '.jp','.kr','.tw','.hk','.vn','.th','.id','.my','.ph','.sg'}
NOISE_DOMAINS = {
    'google','youtube','facebook','wikipedia','amazon','ebay','linkedin',
    'instagram','reddit','twitter','pinterest','quora','yelp','github',
    'baidu','zhihu','csdn','sina','sohu','163','qq','tencent','aliyun',
    'alibaba','made-in-china','globalsources','tradekey','ec21','ecplaza',
    'exportersindia','tradeindia','indiamart','go4worldbusiness',
    'globalspec','dial4trade','globallinker','machineryoffers',
    'blogspot','wordpress','tumblr','weebly','wixsite','strikingly','medium',
    'dictionary','cambridge','merriam-webster','collinsdictionary',
}
AI_NOISE = ['neural network','attention mechanism','language model','deep learning',
            'gpt model','llm','bert model','nlp','pytorch','tensorflow']

def _domain(url):
    try: return urlparse(url).netloc.lower().replace('www.', '')
    except: return ''

def _legacy_noise_check(domain, title, body):
    """Fallback heuristic noise filter."""
    d = domain.lower()
    for nd in NOISE_DOMAINS:
        if nd in d: return True
    for tld in NOISE_TLDS:
        if d.endswith(tld): return True
    combined = (title + " " + body).lower()
    for kw in AI_NOISE:
        if kw in combined: return True
    return False

def _country(domain):
    m = {'.co.uk':'UK','.uk':'UK','.de':'Germany','.fr':'France',
         '.it':'Italy','.es':'Spain','.nl':'Netherlands','.se':'Sweden',
         '.no':'Norway','.dk':'Denmark','.fi':'Finland','.pl':'Poland',
         '.cz':'Czech','.at':'Austria','.ch':'Switzerland',
         '.com.au':'Australia','.co.nz':'New Zealand',
         '.ca':'Canada','.com.mx':'Mexico','.br':'Brazil',
         '.ae':'UAE','.sa':'Saudi Arabia','.qa':'Qatar','.kw':'Kuwait',
         '.za':'South Africa','.ng':'Nigeria','.ke':'Kenya',
         '.in':'India','.pk':'Pakistan'}
    for tld, c in m.items():
        if domain.endswith(tld): return c
    return 'US'

# ── AI-powered search query generation ──
def generate_ai_queries(product_name, product_keywords):
    """Use LLM to generate smart search queries based on the skill strategy."""
    try:
        from ai_client import llm

        prompt = f"""You are a B2B lead generation expert. Generate search queries for finding overseas customers.

Product: {product_name}
Keywords: {', '.join(product_keywords)}

Strategy (5:3:2 split):
- 50% Agent/Representative queries (most important - agents are light-asset, easy to close)
- 30% Distributor/Wholesaler/Importer queries
- 20% End-user / application chain queries

For each query, use English keywords only. No quotes around single words.
Return exactly 8-12 queries as a JSON array of strings.

Example for "cable ties":
["cable ties sales agent representative", "cable ties distributor USA", ...]"""

        result = llm.json(
            system="You are a B2B lead generation search strategist. Output valid JSON array only.",
            user=prompt,
            max_tokens=512,
            temperature=0.5,
        )

        if isinstance(result, list) and len(result) > 0:
            print(f"    🤖 AI generated {len(result)} queries", file=sys.stderr)
            return result[:10]
    except Exception as e:
        print(f"    ⚠️ AI query generation failed: {e}, using legacy queries", file=sys.stderr)

    # Legacy fallback
    AGENT_SUFFIXES = ['sales agent','representative','commission agent']
    DIST_SUFFIXES = ['supplier','manufacturer','distributor','wholesaler','importer','dealer']
    qs = []
    for kw in product_keywords[:2]:
        for s in AGENT_SUFFIXES[:1]: qs.append(f'{kw} {s}')
        for s in DIST_SUFFIXES[:2]: qs.append(f'{kw} {s}')
    return qs[:8]

# ── AI-powered lead evaluation ──
def ai_evaluate_lead(result, product_name):
    """Use LLM to evaluate if a search result is a valid B2B lead."""
    try:
        from ai_client import llm

        prompt = f"""Evaluate this search result as a potential B2B customer lead.

Product we sell: {product_name}

Search result:
  Title: {result.get('title', '')}
  URL: {result.get('url', '')}
  Domain: {result.get('domain', '')}
  Snippet: {result.get('body', '')[:300]}

Return a JSON object with:
- is_valid: true/false (is this a real overseas company, not a platform/directory/blog?)
- company_type: "agent"/"distributor"/"manufacturer"/"end_user"/"unknown"
- quality_score: 1-10 (how likely this is a genuine B2B customer)
- company_name: extracted company name (short, clean)
- country_guess: inferred country
- reason: one short sentence explaining the evaluation"""

        data = llm.json(
            system="You are a B2B lead qualification expert. Evaluate search results precisely. Output valid JSON only.",
            user=prompt,
            max_tokens=384,
            temperature=0.1,
        )

        return data

    except Exception as e:
        print(f"    ⚠️ AI evaluation failed: {e}, using heuristic", file=sys.stderr)
        # Fallback: basic heuristic
        d = result.get('domain', '')
        t = (result.get('title', '') + ' ' + result.get('body', '')).lower()
        is_noise = _legacy_noise_check(d, result.get('title', ''), result.get('body', ''))

        return {
            'is_valid': not is_noise,
            'company_type': 'unknown',
            'quality_score': 5 if not is_noise else 1,
            'company_name': result.get('title', '')[:80],
            'country_guess': _country(d),
            'reason': 'heuristic evaluation (AI unavailable)'
        }


def search_ddg(query, n=8):
    if not HAS_DDGS: return []
    results = []
    try:
        with DDGS() as ddgs:
            for r in ddgs.text(query, max_results=n, region="us-en"):
                d = _domain(r.get('href',''))
                if not d: continue
                results.append({
                    'title': r['title'], 'url': r['href'],
                    'domain': d, 'body': r.get('body','')
                })
    except Exception as e:
        print(f"  DDG: {e}", file=sys.stderr)
        time.sleep(3)
        try:
            with DDGS() as ddgs:
                for r in ddgs.text(query, max_results=n, region="us-en"):
                    d = _domain(r.get('href',''))
                    if not d: continue
                    results.append({
                        'title': r['title'], 'url': r['href'],
                        'domain': d, 'body': r.get('body','')
                    })
        except: pass
    return results


def hunt(product_name, product_keywords, budget=8, use_ai=True):
    """一个产品的猎头任务 — AI 增强版"""
    init_db()
    queries = generate_ai_queries(product_name, product_keywords) if use_ai else (
        [f'{kw} {s}' for kw in product_keywords[:2] for s in ['sales agent','supplier','distributor'][:2]]
    )
    bag = []
    print(f"\n  🔍 [{product_name}] {len(queries)} queries", file=sys.stderr)

    for q in queries:
        print(f"    → {q[:65]}", file=sys.stderr)
        raw_results = search_ddg(q)

        for r in raw_results:
            if lead_exists(r['domain'], product_name):
                continue

            if use_ai:
                # AI evaluation
                eval_result = ai_evaluate_lead(r, product_name)
                if not eval_result.get('is_valid', False):
                    continue

                company_name = eval_result.get('company_name', r['title'][:80])
                country = eval_result.get('country_guess', _country(r['domain']))
                score = eval_result.get('quality_score', 5) * 10  # Scale 1-10 → 10-100
                company_type = eval_result.get('company_type', 'unknown')
            else:
                # Legacy filtering
                if _legacy_noise_check(r['domain'], r['title'], r['body']):
                    continue
                company_name = r['title'][:100]
                country = _country(r['domain'])
                score = 30
                company_type = 'unknown'

            # Dedup check before inserting
            is_dup = False
            try:
                from agents.dedup_guard import check_lead
                is_dup, _ = check_lead({
                    'domain': r['domain'],
                    'company': company_name,
                    'country': country,
                }, use_ai=use_ai)
            except:
                pass

            if is_dup:
                continue

            lid = insert_lead({
                'company': company_name,
                'website': r['url'],
                'domain': r['domain'],
                'country': country,
                'product_line': product_name,
                'source_query': q,
                'source_engine': 'ddg',
                'discovered_at': datetime.now().isoformat(),
                'emails': [], 'phones': [],
                'grade': 'C',
                'score': score,
                'notes': json.dumps({'company_type': company_type}) if company_type != 'unknown' else '',
            })
            if lid:
                r['id'] = lid; r['product_line'] = product_name
                r['_ai_score'] = score
                r['_ai_type'] = company_type
                bag.append(r)

            if len(bag) >= budget: break
        if len(bag) >= budget: break
        time.sleep(random.uniform(1.5, 3))

    # Show quality breakdown
    if use_ai and bag:
        type_counts = {}
        for b in bag:
            t = b.get('_ai_type', 'unknown')
            type_counts[t] = type_counts.get(t, 0) + 1
        type_str = ' | '.join(f'{k}:{v}' for k, v in sorted(type_counts.items()))
        print(f"    ✓ {len(bag)} leads [{type_str}]", file=sys.stderr)
    else:
        print(f"    ✓ {len(bag)} leads", file=sys.stderr)
    return bag


def hunt_all(products_config, use_ai=True):
    """跑全部产品线"""
    init_db()
    total = []
    for p in products_config:
        leads = hunt(p['name'], p['keywords'], use_ai=use_ai)
        total.extend(leads)

    if use_ai:
        try:
            from ai_client import llm
            ai_calls = llm.call_count
            print(f"\n  🏆 线索猎手收工: {len(total)} new leads | 🤖 AI calls: {ai_calls}", file=sys.stderr)
            llm.reset_count()
        except:
            print(f"\n  🏆 线索猎手收工: {len(total)} new leads", file=sys.stderr)
    else:
        print(f"\n  🏆 线索猎手收工: {len(total)} new leads", file=sys.stderr)
    return total


# ── GOAL ──
GOAL = """
Goal: 每天从搜索引擎挖掘 20+ 海外B2B客户线索（AI 增强）
策略: 5:3:2 (代理商:分销商:采购意图) + LLM 智能评估
工具: DuckDuckGo + OpenAI gpt-4o-mini + 去重过滤
输出: leads.db (status=new, 含 AI 质量评分)
降级: AI 不可用时自动退回启发式过滤
KPI: 日产出 ≥ 20, AI 噪音率 < 15%
"""
