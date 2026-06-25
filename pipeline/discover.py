#!/usr/bin/env python3
"""
Lead Discovery Module — Uses DuckDuckGo to find overseas B2B customers.
Fast, no blocking, no stealth browser needed.

Strategy: 5:3:2 split — Agent > Distributor > End-user
"""
import json, os, sys, time, random, re
from datetime import datetime
from urllib.parse import urlparse

# Config paths
PIPELINE_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, PIPELINE_DIR)

try:
    from ddgs import DDGS
    HAS_DDGS = True
except ImportError:
    HAS_DDGS = False

from db import insert_lead, lead_exists, init_db

# ============================================================
# Noise filtering — skip these domains
# ============================================================
NOISE_TLDS = {'.cn','.com.cn','.net.cn','.org.cn','.gov.cn',
              '.jp','.kr','.tw','.hk','.vn','.th','.id','.my','.ph','.sg'}

NOISE_DOMAINS = {
    'google','youtube','facebook','wikipedia','amazon','ebay','linkedin',
    'instagram','reddit','twitter','pinterest','quora','yelp','github',
    'baidu','zhihu','csdn','sina','sohu','163','qq','tencent','aliyun',
    'runoob','jianshu','juejin','segmentfault','huaweicloud','iciba',
    'alibaba','made-in-china','globalsources','tradekey','ec21','ecplaza',
    'exportersindia','tradeindia','indiamart','go4worldbusiness',
    'globalspec','dial4trade','globallinker','machineryoffers','indusonline',
    'dictionary','cambridge','merriam-webster','collinsdictionary',
    'energy.gov','unesco','blogspot','wordpress','tumblr','weebly',
    'wixsite','strikingly','medium','substack',
}

AI_NOISE = ['neural network','attention mechanism','language model','deep learning',
            'gpt model','llm','bert model','nlp','machine learning','pytorch','tensorflow']

def is_noise_domain(domain):
    d = domain.lower().replace('www.', '')
    for nd in NOISE_DOMAINS:
        if nd in d:
            return True
    for tld in NOISE_TLDS:
        if d.endswith(tld):
            return True
    return False

def is_noise_content(title, body):
    combined = (title + " " + body).lower()
    for kw in AI_NOISE:
        if kw in combined:
            return True
    return False

def extract_domain(url):
    try:
        parsed = urlparse(url)
        return parsed.netloc.lower().replace('www.', '')
    except:
        return ''

def guess_country(domain):
    tld_map = {
        '.co.uk': 'UK', '.uk': 'UK', '.de': 'Germany', '.fr': 'France',
        '.it': 'Italy', '.es': 'Spain', '.nl': 'Netherlands', '.be': 'Belgium',
        '.se': 'Sweden', '.no': 'Norway', '.dk': 'Denmark', '.fi': 'Finland',
        '.pl': 'Poland', '.cz': 'Czech', '.at': 'Austria', '.ch': 'Switzerland',
        '.com.au': 'Australia', '.co.nz': 'New Zealand',
        '.ca': 'Canada', '.com.mx': 'Mexico', '.br': 'Brazil',
        '.ae': 'UAE', '.sa': 'Saudi Arabia', '.qa': 'Qatar', '.kw': 'Kuwait',
        '.za': 'South Africa', '.ng': 'Nigeria', '.ke': 'Kenya',
        '.in': 'India', '.pk': 'Pakistan', '.sg': 'Singapore',
    }
    for tld, country in tld_map.items():
        if domain.endswith(tld):
            return country
    return 'US'  # default for .com

def guess_type(domain, title, body):
    combined = (title + " " + body).lower()
    if any(w in combined for w in ['agent', 'representative', 'agency', 'commission']):
        return 'Agent'
    if any(w in combined for w in ['distributor', 'wholesale', 'wholesaler']):
        return 'Distributor'
    if any(w in combined for w in ['importer', 'import', 'trader', 'trading']):
        return 'Importer'
    if any(w in combined for w in ['oem', 'manufacturer', 'factory']):
        return 'OEM'
    return 'Unknown'

def build_queries(product_keywords, max_per_product=6):
    """Build search queries with 5:3:2 split (Agent:Distributor:End-user)."""
    queries = []
    suffixes_dist = ['supplier', 'manufacturer', 'distributor', 'wholesaler', 'importer']
    suffixes_agent = ['sales agent', 'representative', 'commission agent']
    
    for kw in product_keywords[:3]:  # Use top 3 keywords
        qk = f'"{kw}"'
        
        # Agent queries (50%)
        for s in suffixes_agent:
            queries.append(f'{qk} {s}')
            if len(queries) >= max_per_product: return queries
        
        # Distributor queries (30%)
        for s in suffixes_dist:
            queries.append(f'{qk} {s}')
            if len(queries) >= max_per_product: return queries
        
        # End-user / application queries (20%)
        queries.append(f'{qk} industrial supplier')
        if len(queries) >= max_per_product: return queries
    
    return queries[:max_per_product]

def search_ddg(query, max_results=10):
    """Search DuckDuckGo and return filtered results."""
    if not HAS_DDGS:
        print("  ⚠️ ddgs not installed. Run: pip3 install ddgs", file=sys.stderr)
        return []
    
    results = []
    try:
        with DDGS() as ddgs:
            for r in ddgs.text(query, max_results=max_results, region="us-en"):
                href = r.get("href", "")
                domain = extract_domain(href)
                if not domain or is_noise_domain(domain):
                    continue
                title = r.get("title", "")
                body = r.get("body", "")
                if is_noise_content(title, body):
                    continue
                results.append({
                    "title": title,
                    "url": href,
                    "domain": domain,
                    "body": body
                })
    except Exception as e:
        print(f"  DDG error: {e}", file=sys.stderr)
        # Retry once after delay
        time.sleep(3)
        try:
            with DDGS() as ddgs:
                for r in ddgs.text(query, max_results=max_results, region="us-en"):
                    href = r.get("href", "")
                    domain = extract_domain(href)
                    if not domain or is_noise_domain(domain):
                        continue
                    title = r.get("title", "")
                    body = r.get("body", "")
                    if is_noise_content(title, body):
                        continue
                    results.append({
                        "title": title, "url": href, "domain": domain, "body": body
                    })
        except Exception as e2:
            print(f"  DDG retry failed: {e2}", file=sys.stderr)
    
    return results

def discover_for_product(product_name, product_keywords, max_leads=10):
    """Discover leads for one product line."""
    queries = build_queries(product_keywords, max_per_product=6)
    all_leads = []
    
    print(f"\n[{product_name}] Searching {len(queries)} queries...", file=sys.stderr)
    
    for q in queries[:4]:  # Limit queries per run
        print(f"  → {q[:70]}", file=sys.stderr)
        results = search_ddg(q, max_results=8)
        
        for r in results:
            domain = r['domain']
            if lead_exists(domain, product_name):
                continue
            
            lead = {
                'company': r['title'][:100] if r['title'] else domain,
                'website': r['url'],
                'domain': domain,
                'country': guess_country(domain),
                'product_line': product_name,
                'source_query': q,
                'source_engine': 'ddg',
                'discovered_at': datetime.now().isoformat(),
                'emails': [], 'phones': [],
                'grade': 'C',
                'score': 30,  # Base score, enriched later
                'type': guess_type(domain, r['title'], r['body']),
            }
            
            lead_id = insert_lead(lead)
            if lead_id:
                lead['id'] = lead_id
                all_leads.append(lead)
            
            if len(all_leads) >= max_leads:
                break
        
        if len(all_leads) >= max_leads:
            break
        time.sleep(random.uniform(1.5, 3))
    
    print(f"  ✓ {len(all_leads)} new leads", file=sys.stderr)
    return all_leads

def discover_all(products_config, max_per_product=8):
    """Discover leads for all configured products."""
    init_db()
    all_leads = []
    
    for p in products_config:
        leads = discover_for_product(p['name'], p['keywords'], max_per_product)
        all_leads.extend(leads)
    
    print(f"\nTotal: {len(all_leads)} new leads across {len(products_config)} products", file=sys.stderr)
    return all_leads

if __name__ == "__main__":
    # Quick test
    test_products = [
        {"name": "Test", "keywords": ["cable ties", "zip ties"]}
    ]
    leads = discover_all(test_products, max_per_product=3)
    print(json.dumps(leads, indent=2, ensure_ascii=False))
