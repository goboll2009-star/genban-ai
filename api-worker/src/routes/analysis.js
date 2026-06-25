// ==========================================
// Analysis Routes — 客户分析 (Company Background Check)
// Extraction of bg_checker.py core logic into synchronous Workers API
import { sanitizeInput, sanitizeOutput } from '../utils.js';
// ==========================================

import { uuid, now, json, error, generateTraceId, callAIWithFallback, classifyComplexity, logLLMCall, withTimeout } from '../utils.js';

const IMPORT_SIGNALS = [
  'import', 'importer', 'importing', 'sourced from china', 'china sourcing',
  'overseas supplier', 'global sourcing', 'international procurement',
  'supply chain', 'logistics', 'freight forwarder', 'customs clearance',
  'container', 'shipping', 'fob', 'cif', 'exw', 'bill of lading'
];

export async function handleAnalysisRoutes(request, env, user, path, method) {
  // POST /api/analysis/company — Analyze a company by website URL
  if (path === '/api/analysis/company' && method === 'POST') {
    return handleCompanyAnalysis(request, env, user);
  }
  // POST /api/analysis/deep — Deep analysis with strategy card (Phase 3)
  if (path === '/api/analysis/deep' && method === 'POST') {
    return handleDeepAnalysis(request, env, user);
  }
  return null;
}

async function quickScan(website, env) {
  website = sanitizeInput(website);
  const result = {
    has_ssl: website.startsWith('https://'),
    has_products: false,
    has_contact: false,
    has_about: false,
    import_signals: 0,
    text_length: 0,
    fetch_success: false,
    domain: '',
  };

  try {
    const url = website.startsWith('http') ? website : `https://${website}`;
    result.domain = new URL(url).hostname;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml',
      },
      redirect: 'follow',
    });

    if (!response.ok) {
      // Try with http:// fallback
      if (website.startsWith('https://')) {
        return await quickScan(website.replace('https://', 'http://'), env);
      }
      return result;
    }

    const text = await response.text();
    const lowerText = sanitizeInput(text.toLowerCase());
    result.text_length = text.length;
    result.fetch_success = true;

    const productSigs = ['product', 'products', 'catalog', 'category', 'shop', 'collection', 'goods', 'solutions'];
    result.has_products = productSigs.some(s => lowerText.includes(s));

    const contactSigs = ['contact', 'email us', 'phone', 'address', 'location', 'get in touch'];
    result.has_contact = contactSigs.some(s => lowerText.includes(s));

    const aboutSigs = ['about us', 'our story', 'our company', 'who we are', 'established', 'since', 'about'];
    result.has_about = aboutSigs.some(s => lowerText.includes(s));

    result.import_signals = IMPORT_SIGNALS.filter(s => lowerText.includes(s)).length;

    return result;
  } catch (e) {
    return result;
  }
}


// Enhanced multi-page website scanning (scans homepage + key subpages)
async function deepScan(website, env) {
  website = sanitizeInput(website);
  const result = {
    has_ssl: false, has_products: false, has_contact: false, has_about: false,
    import_signals: 0, text_length: 0, fetch_success: false, domain: '', pages_scanned: 0,
  };

  try {
    const base = website.startsWith('http') ? website : 'https://' + website;
    result.domain = new URL(base).hostname;
    result.has_ssl = base.startsWith('https://');

    const paths = ['/', '/about', '/about-us', '/contact', '/products', '/product'];
    let allText = '';
    let pageCount = 0;

    for (const path of paths) {
      try {
        const url = paths.length === 1 ? base : base.replace(/\/$/, '') + path;
        const abortController = new AbortController();
        const timeoutId = setTimeout(() => abortController.abort(), 10000); // 10s per page (3.7)
        const response = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36' },
          redirect: 'follow',
          signal: abortController.signal,
        });
        clearTimeout(timeoutId);
        if (!response.ok) continue;
        const text = await response.text();
        allText += text.slice(0, 3000) + ' ';
        pageCount++;
      } catch (pe) { continue; }
    }

    if (!allText) return result;

    const lowerText = sanitizeInput(allText.toLowerCase());
    result.text_length = allText.length;
    result.fetch_success = pageCount > 0;
    result.pages_scanned = pageCount;

    const productSigs = ['product', 'products', 'catalog', 'category', 'shop', 'collection', 'goods', 'solutions'];
    result.has_products = productSigs.some(s => lowerText.includes(s));

    const contactSigs = ['contact', 'email us', 'phone', 'address', 'location', 'get in touch'];
    result.has_contact = contactSigs.some(s => lowerText.includes(s));

    const aboutSigs = ['about us', 'our story', 'our company', 'who we are', 'established', 'since', 'about'];
    result.has_about = aboutSigs.some(s => lowerText.includes(s));

    result.import_signals = ['import', 'importer', 'sourced from china', 'china sourcing', 'global sourcing',
      'international procurement', 'supply chain', 'logistics', 'container', 'shipping',
      'fob', 'cif', 'exw'
    ].filter(s => lowerText.includes(s)).length;

    return result;
  } catch (e) { return result; }
}


async function llmAnalyze(companyName, website, scanResult, env) {
  try {
    const prompt = `你是一个专业的外贸销售专家。请评估以下公司作为B2B客户的潜力和开发价值。
评估维度：
1. 公司规模与行业定位
2. 产品线与市场定位
3. 采购能力与进口经验
4. 与中国供应商的合作潜力
5. 推荐开发策略

Company: ${companyName || 'Unknown'}
Domain: ${scanResult.domain || website}
网站扫描结果:
  SSL证书: ${scanResult.has_ssl}
  产品页面: ${scanResult.has_products}
  联系方式: ${scanResult.has_contact}
  关于我们: ${scanResult.has_about}
  进口信号: ${scanResult.import_signals}
  页面长度: ${scanResult.text_length} 字符
  可访问性: ${scanResult.fetch_success}

输出JSON格式（不要markdown）:
{
  "company_type": "distributor|manufacturer|retailer|brand|unknown",
  "estimated_size": "small|medium|large|unknown",
  "has_china_sourcing": true|false,
  "import_likelihood": 1-10,
  "is_real_company": true|false,
  "market_position": "one sentence describing their market position",
  "strengths": ["strength1", "strength2"],
  "weaknesses": ["weakness1", "weakness2"],
  "recommendation": "one sentence action recommendation",
  "risk_flags": ["flag1"]
}`;

    const deepTraceId = generateTraceId();
    const deepRoute = classifyComplexity(prompt);
    const deepResult = await callAIWithFallback(env, deepRoute, {
      user: null,
      trace_id: deepTraceId,
      messages: [
        { role: 'system', content: 'You are a B2B due diligence expert evaluating companies for import potential. Be concise and decisive. Output valid JSON only, no markdown formatting. If unsure, say "unknown". Never fabricate data.' },
        { role: 'user', content: prompt }
      ],
      max_tokens: 512,
      temperature: 0.2,
    });

    let text = deepResult.text || '{}';
    // Strip markdown code fences if present
    if (text) { text = sanitizeOutput(text); }
      text = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    return JSON.parse(text);
  } catch (e) {
    console.error('LLM analysis error:', e);
    return null;
  }
}

function computeHeuristicGrade(scanResult) {
  let score = 30;

  if (scanResult.has_ssl) score += 10;
  if (scanResult.has_products) score += 15;
  if (scanResult.has_contact) score += 10;
  if (scanResult.has_about) score += 10;
  score += Math.min(scanResult.import_signals * 5, 25);
  if (scanResult.text_length > 1000) score += 5;
  if (scanResult.text_length > 5000) score += 5;

  let grade = 'C';
  if (score >= 65) grade = 'A';
  else if (score >= 40) grade = 'B';

  return { grade, score };
}



// ==========================================
// Contact Finder — scrape and extract emails/contacts from company website
// Mirrors pipeline/agents/contact_finder.py strategy
// ==========================================

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_RE = /\+?[\d\-\(\)\s\.]{8,20}/g;
const NOISE_EMAILS = ['example', 'test', 'domain', 'sentry', 'github', 'w3.org', 'schema',
  'email', 'noreply', 'no-reply', 'hello', 'info', 'support', 'admin', 'contact'];

function isNoiseEmail(email) {
  const prefix = email.split('@')[0].toLowerCase();
  return NOISE_EMAILS.some(n => prefix.includes(n));
}

async function scrapePage(url, path) {
  try {
    const fullUrl = url.endsWith('/') ? url.slice(0, -1) + path : url + path;
    const resp = await fetch(fullUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36' },
      redirect: 'follow',
    });
    if (!resp.ok) return '';
    return await resp.text();
  } catch (e) {
    return '';
  }
}

async function findContacts(website, env) {
  const result = { emails: [], phones: [], pages_checked: 0, contacts: [], best_contact: null };

  try {
    const url = website.startsWith('http') ? website : `https://${website}`;
    const paths = ['', '/contact', '/about', '/about-us', '/team', '/company'];
    const texts = {};

    const scrapePromises = paths.slice(0, 4).map(async (path) => {
      const text = await scrapePage(url, path);
      if (text) {
        texts[path || '/'] = text.slice(0, 6000);
        result.pages_checked++;
      }
    });
    await Promise.all(scrapePromises);

    if (result.pages_checked === 0) return result;

    const allText = Object.values(texts).join(' ');

    const rawEmails = [...new Set(Array.from(allText.matchAll(EMAIL_RE), m => m[0].toLowerCase()))];
    result.emails = rawEmails.filter(e => !isNoiseEmail(e)).slice(0, 8);

    const rawPhones = [...new Set(Array.from(allText.matchAll(PHONE_RE), m => m[0].trim()))];
    result.phones = rawPhones.filter(p => p.replace(/[\s\-\(\)\.]/g, '').length > 7).slice(0, 3);

    if (env.AI) {
      try {
        const pageSnippets = Object.entries(texts).slice(0, 3)
          .map(([path, text]) => `--- ${path} ---\n${text.slice(0, 1500)}`).join('\n');

        const prompt = `Analyze this company website to find key decision-makers for B2B sales outreach.

Website: ${website}
Pages found: ${Object.keys(texts).join(', ')}
Emails found: ${JSON.stringify(result.emails)}

Website content:
${pageSnippets}

Return valid JSON ONLY (no markdown):
{
  "company_size": "small|medium|large",
  "contacts": [
    {
      "name": "person name or empty string if unknown",
      "title": "job title or empty",
      "email": "email or empty",
      "is_decision_maker": true/false,
      "confidence": 1-10
    }
  ],
  "best_contact": {"name": "", "title": "", "email": ""},
  "email_format": "first.last@domain or first@domain etc",
  "outreach_strategy": "one sentence approach"
}`;

        const aiResp = await env.AI.run('@cf/meta/llama-3.2-3b-instruct', {
          messages: [
            { role: 'system', content: 'You are a B2B sales intelligence analyst. Find decision-makers from website content. Output valid JSON only. Never fabricate contact details — if not found, output empty lists.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.2,
          max_tokens: 512,
        });

        let text = aiResp.response || aiResp.choices?.[0]?.message?.content || '{}';
        if (text) { text = sanitizeOutput(text); }
      text = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
        const parsed = JSON.parse(text);

        if (parsed.contacts) result.contacts = parsed.contacts;
        if (parsed.best_contact) result.best_contact = parsed.best_contact;
        if (parsed.email_format) result.email_format = parsed.email_format;
        if (parsed.outreach_strategy) result.outreach_strategy = parsed.outreach_strategy;
        if (parsed.company_size) result.company_size = parsed.company_size;

        for (const c of parsed.contacts || []) {
          if (c.email && !result.emails.includes(c.email.toLowerCase()) && !isNoiseEmail(c.email)) {
            result.emails.push(c.email.toLowerCase());
          }
        }
      } catch (aiErr) {}
    }
  } catch (e) {}

  return result;
}


async function handleCompanyAnalysis(request, env, user) {
  try {
    const body = await request.json();
    const { website, company_name } = body;

    if (!website) {
      return error('MISSING_FIELDS', 'Website URL is required', 400);
    }

    const cleanUrl = website.trim().replace(/^https?:\/\//, '').split('/')[0];
    // === CACHE CHECK: 7-day cache by domain (RATE_LIMITS KV) ===
    if (env.RATE_LIMITS) {
      const cacheKey = `analysis_cache:${cleanUrl}`;
      try {
        const cached = await env.RATE_LIMITS.get(cacheKey);
        if (cached) {
          const parsed = JSON.parse(cached);
          const age = Date.now() - (parsed.cached_at || 0);
          if (age < 7 * 24 * 60 * 60 * 1000) {
            return json({...parsed.data, _cached: true});
          }
        }
      } catch (cacheErr) {
        // Non-fatal: proceed without cache on error
      }
    }



    // Step 1: Quick scan the website
    const scanResult = await deepScan(cleanUrl, env);

    // Step 2: LLM analysis
    const llmResult = await llmAnalyze(company_name || '', cleanUrl, scanResult, env);

    // Step 3: Compute grade (use AI if available, fallback to heuristic)
    let grade, score, aiAssessment;
    if (llmResult && llmResult.is_real_company !== false) {
      const importScore = (llmResult.import_likelihood || 5) * 10;
      const sizeBonus = llmResult.estimated_size === 'large' ? 20 : llmResult.estimated_size === 'medium' ? 10 : 0;
      const typeBonus = llmResult.company_type === 'distributor' ? 15 : llmResult.company_type === 'manufacturer' ? 10 : 0;
      score = Math.min(importScore + sizeBonus + typeBonus, 100);
      grade = score >= 70 ? 'A' : score >= 45 ? 'B' : 'C';
      aiAssessment = {
        company_type: llmResult.company_type,
        estimated_size: llmResult.estimated_size,
        import_likelihood: llmResult.import_likelihood,
        market_position: llmResult.market_position,
        strengths: llmResult.strengths || [],
        weaknesses: llmResult.weaknesses || [],
        recommendation: llmResult.recommendation,
        risk_flags: llmResult.risk_flags || [],
      };
    } else {
      const heuristic = computeHeuristicGrade(scanResult);
      grade = heuristic.grade;
      score = heuristic.score;
      aiAssessment = null;
    }

    // Step 4: Save analysis to scripts table for future training data
    try {
      const analysisId = uuid();
      const scriptText = JSON.stringify({
        company_name: company_name || '',
        domain: cleanUrl,
        scan_result: scanResult,
        ai_assessment: aiAssessment || {},
        grade, score,
      }, null, 2);

      await env.DB.prepare(`
        INSERT INTO scripts (id, tenant_id, user_id, scene, channel, customer_msg, generated_text,
          industry_code, industry_sub, product_keyword, country, customer_type, purpose, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        analysisId, user.tenantId, user.id,
        'analysis', 'email',
        `Company analysis: ${company_name || cleanUrl}`,
        scriptText,
        null, null, null, null, null, null,
        now()
      ).run();
    } catch (dbErr) {
      // Non-fatal: analysis result is returned even if save fails
    }

    // Step 3.5: Contact finder — scrape contacts/emails in parallel
    let contactInfo = null;
    try {
      contactInfo = await findContacts(cleanUrl, env);
    } catch (ce) {
      // Non-fatal
    }

    // === CACHE STORE: save to KV for 7 days ===
    const responseData = {
      company_name: company_name || '',
      domain: cleanUrl,
      grade,
      score,
      website_scan: {
        reachable: scanResult.fetch_success,
        has_ssl: scanResult.has_ssl,
        has_products: scanResult.has_products,
        has_contact: scanResult.has_contact,
        has_about: scanResult.has_about,
        import_signals: scanResult.import_signals,
        text_length: scanResult.text_length,
      },
      ai_assessment: aiAssessment,
      contacts: contactInfo ? {
        emails: contactInfo.emails,
        phones: contactInfo.phones,
        contacts_found: contactInfo.contacts?.length || 0,
        decision_makers: (contactInfo.contacts || []).filter(c => c.is_decision_maker).length,
        best_contact: contactInfo.best_contact,
        email_format: contactInfo.email_format,
        outreach_strategy: contactInfo.outreach_strategy,
        pages_checked: contactInfo.pages_checked,
      } : null,
    };

    if (env.RATE_LIMITS) {
      try {
        const cacheKey = `analysis_cache:${cleanUrl}`;
        await env.RATE_LIMITS.put(cacheKey, JSON.stringify({
          cached_at: Date.now(),
          data: responseData,
        }), { expirationTtl: 604800 });
      } catch (cacheErr) {
        // Non-fatal
      }
    }

    return json({...responseData, _cached: false});

  } catch (e) {
    console.error('Analysis error:', e);
    return error('ANALYSIS_ERROR', e.message, 500);
  }
}

// ==========================================
// Phase 3: Deep Analysis — Strategy Card Generator
// ==========================================

async function generateDeepStrategy(params, env) {
  const { company_name, website, domain, scanResult, llmResult, contactInfo } = params;
  
  try {
    const contactsSummary = contactInfo ? 
      `Emails found: ${(contactInfo.emails || []).join(', ')}
Contacts identified: ${(contactInfo.contacts || []).length}
Best contact: ${JSON.stringify(contactInfo.best_contact || {})}` : 'No contacts found';

    const llmSummary = llmResult ? JSON.stringify({
      company_type: llmResult.company_type,
      estimated_size: llmResult.estimated_size,
      import_likelihood: llmResult.import_likelihood,
      market_position: llmResult.market_position,
      strengths: llmResult.strengths,
      weaknesses: llmResult.weaknesses,
      recommendation: llmResult.recommendation,
    }, null, 2) : 'No LLM data';

    const scanSummary = `SSL: ${scanResult.has_ssl} | Products: ${scanResult.has_products} | Contact: ${scanResult.has_contact} | About: ${scanResult.has_about} | Import signals: ${scanResult.import_signals}`;

    const prompt = `You are a B2B sales strategist. Analyze this company and generate a complete outreach strategy card.

COMPANY: ${company_name || domain || website}
DOMAIN: ${domain || website}
WEBSITE SCAN: ${scanSummary}
LLM ANALYSIS: ${llmSummary}
CONTACTS: ${contactsSummary}

Generate a comprehensive strategy. Return valid JSON ONLY (no markdown):
{
  "company_profile": {
    "verified_name": "best guess at company name",
    "likely_industry": "industry category",
    "country": "country",
    "company_type": "distributor|manufacturer|retailer|brand|oem|unknown",
    "estimated_size": "small|medium|large",
    "sourcing_readiness": "1-10 score on how ready/active they are in international sourcing"
  },
  "import_analysis": {
    "import_likelihood": "1-10",
    "import_signals_detected": ["signal1", "signal2"],
    "likely_sourcing_status": "already sourcing from china|actively looking|exploring options|not currently importing|unknown",
    "estimated_first_order_value_usd": "estimated value"
  },
  "contact_strategy": {
    "best_channel": "email|linkedin|phone|whatsapp",
    "best_contact_role": "CEO|Purchasing Manager|Technical Director etc",
    "email_format_hint": "first.last@domain or first@domain",
    "connection_approach": "one-sentence approach for first contact",
    "personalization_hook": "what unique angle to use in first message"
  },
  "outreach_plan": {
    "tone": "professional|consultative|direct|technical",
    "key_value_propositions": ["value1", "value2", "value3"],
    "recommended_products": ["product suggestions"],
    "potential_objections": ["objection1", "objection2"],
    "follow_up_cadence": "suggested follow-up schedule"
  },
  "risk_assessment": {
    "overall_risk": "low|medium|high",
    "red_flags": ["flag1"],
    "green_flags": ["flag2"],
    "credit_concern": "any payment risk indicators"
  },
  "strategy_summary": "one paragraph actionable strategy"
}`;

    const aiResp = await env.AI.run('@cf/meta/llama-3.2-3b-instruct', {
      messages: [
        { role: 'system', content: 'You are a B2B sales strategist for Chinese manufacturers exporting industrial products. Output valid JSON only. Never fabricate company details or market data.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.3,
      max_tokens: 768,
    });

    let text = aiResp.response || aiResp.choices?.[0]?.message?.content || '{}';
    if (text) { text = sanitizeOutput(text); }
      text = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    return JSON.parse(text);
  } catch (e) {
    console.error('Strategy generation error:', e);
    return {
      strategy_summary: `Unable to generate full strategy. Basic recommendation: ${llmResult?.recommendation || 'Research company further.'}`,
      company_profile: { sourcing_readiness: 5 },
    };
  }
}

async function handleDeepAnalysis(request, env, user) {
  try {
    const body = await request.json();
    const { website, company_name } = body;

    if (!website) {
      return error('MISSING_FIELDS', 'Website URL is required', 400);
    }

    const cleanUrl = website.trim().replace(/^https?:\/\//, '').split('/')[0];

    // Run all analysis in parallel
    const [scanResult, llmResult, contactInfo] = await Promise.all([
      deepScan(cleanUrl, env).catch(() => ({
        has_ssl: false, has_products: false, has_contact: false, has_about: false,
        import_signals: 0, text_length: 0, fetch_success: false, domain: cleanUrl,
      })),
      llmAnalyze(company_name || '', cleanUrl, {
        has_ssl: false, has_products: false, has_contact: false, has_about: false,
        import_signals: 0, text_length: 0, fetch_success: false, domain: cleanUrl,
      }, env).catch(() => null),
      findContacts(cleanUrl, env).catch(() => ({
        emails: [], phones: [], pages_checked: 0, contacts: [], best_contact: null,
      })),
    ]);

    // Compute grade
    let grade, score, aiAssessment;
    if (llmResult && llmResult.is_real_company !== false) {
      const importScore = (llmResult.import_likelihood || 5) * 10;
      const sizeBonus = llmResult.estimated_size === 'large' ? 20 : llmResult.estimated_size === 'medium' ? 10 : 0;
      const typeBonus = llmResult.company_type === 'distributor' ? 15 : llmResult.company_type === 'manufacturer' ? 10 : 0;
      score = Math.min(importScore + sizeBonus + typeBonus, 100);
      grade = score >= 70 ? 'A' : score >= 45 ? 'B' : 'C';
      aiAssessment = {
        company_type: llmResult.company_type,
        estimated_size: llmResult.estimated_size,
        import_likelihood: llmResult.import_likelihood,
        market_position: llmResult.market_position,
        strengths: llmResult.strengths || [],
        weaknesses: llmResult.weaknesses || [],
        recommendation: llmResult.recommendation,
        risk_flags: llmResult.risk_flags || [],
      };
    } else {
      const heuristic = computeHeuristicGrade(scanResult);
      grade = heuristic.grade;
      score = heuristic.score;
      aiAssessment = null;
    }

    // Generate strategy card
    const strategy = await generateDeepStrategy({
      company_name, website, domain: cleanUrl,
      scanResult, llmResult, contactInfo,
    }, env);

    return json({
      company_name: company_name || '',
      domain: cleanUrl,
      grade,
      score,
      website_scan: {
        reachable: scanResult.fetch_success,
        has_ssl: scanResult.has_ssl,
        has_products: scanResult.has_products,
        has_contact: scanResult.has_contact,
        has_about: scanResult.has_about,
        import_signals: scanResult.import_signals,
        text_length: scanResult.text_length,
      },
      ai_assessment: aiAssessment,
      contacts: contactInfo ? {
        emails: contactInfo.emails,
        phones: contactInfo.phones,
        contacts_found: contactInfo.contacts?.length || 0,
        decision_makers: (contactInfo.contacts || []).filter(c => c.is_decision_maker).length,
        best_contact: contactInfo.best_contact,
        email_format: contactInfo.email_format,
        pages_checked: contactInfo.pages_checked,
      } : null,
      strategy,
      _cached: false,
    });
  } catch (e) {
    console.error('Deep analysis error:', e);
    return error('DEEP_ANALYSIS_ERROR', e.message, 500);
  }
}
