// ==========================================
// Copilot Routes — Genban Sales Copilot aggregated API
// One input -> three outputs: Customer Analysis + Emails + Follow-up Plan
// ==========================================

import { uuid, now, json, error, sanitizeInput, sanitizeOutput, generateTraceId, callAIWithFallback, classifyComplexity, estimateTokens, logLLMCall, withTimeout, createDeadlineGuard } from '../utils.js';

// Analysis signal keywords (from bg_checker.py)
const IMPORT_SIGNALS = [
  'import', 'importer', 'importing', 'sourced from china', 'china sourcing',
  'overseas supplier', 'global sourcing', 'international procurement',
  'supply chain', 'logistics', 'freight forwarder', 'customs clearance',
  'container', 'shipping', 'fob', 'cif', 'exw', 'bill of lading'
];

async function quickScan(website) {
  const result = {
    has_ssl: false, has_products: false, has_contact: false, has_about: false,
    import_signals: 0, text_length: 0, fetch_success: false, domain: '',
  };
  try {
    const cleanUrl = website.replace(/^https?:\/\//, '').split('/')[0];
    const url = `https://${cleanUrl}`;
    result.domain = cleanUrl;
    result.has_ssl = true;

    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36' },
      redirect: 'follow',
    });
    if (!response.ok) return result;

    const lowerText = (await response.text()).toLowerCase();
    result.text_length = lowerText.length;
    result.fetch_success = true;

    result.has_products = ['product', 'products', 'catalog', 'category', 'shop'].some(s => lowerText.includes(s));
    result.has_contact = ['contact', 'email us', 'phone', 'address', 'location'].some(s => lowerText.includes(s));
    result.has_about = ['about us', 'our story', 'our company', 'who we are', 'since'].some(s => lowerText.includes(s));
    result.import_signals = IMPORT_SIGNALS.filter(s => lowerText.includes(s)).length;

    return result;
  } catch (e) { return result; }
}

function generateFollowupPlan(purpose, company_name) {
  const plans = {
    develop: [
      { day: 1, channel: 'email', action: 'Send initial outreach email' },
      { day: 3, channel: 'email', action: 'Send case study reference' },
      { day: 7, channel: 'linkedin', action: 'Connect on LinkedIn' },
      { day: 14, channel: 'whatsapp', action: 'WhatsApp follow-up' },
      { day: 30, channel: 'email', action: 'Final follow-up with offer' },
    ],
    quote: [
      { day: 1, channel: 'email', action: 'Send quotation' },
      { day: 3, channel: 'email', action: 'Follow up on quotation' },
      { day: 7, channel: 'whatsapp', action: 'Check if they have questions' },
    ],
    close: [
      { day: 1, channel: 'email', action: 'Send closing proposal' },
      { day: 3, channel: 'whatsapp', action: 'Direct follow-up' },
      { day: 7, channel: 'email', action: 'Final offer with deadline' },
    ],
    followup: [
      { day: 1, channel: 'email', action: 'Send value-add information' },
      { day: 5, channel: 'whatsapp', action: 'Check in with new insight' },
      { day: 14, channel: 'linkedin', action: 'Share relevant industry content' },
    ],
  };
  return plans[purpose] || plans.develop;
}

// Template-based fallbacks when AI model is unavailable (rate limited)
function fallbackEmail(company, country, product) {
  const intro = company ? ` we noticed ${company}` : '';
  const prodLine = product ? `, particularly our ${product}` : '';
  const countryLine = country ? ` in the ${country} market` : '';
  return `Subject: Quality Supplier Inquiry

Dear Team,

I recently came across your company${intro} and see that you are active${countryLine}. We are a professional manufacturer${prodLine}. Our products are UL certified, competitively priced, and backed by reliable delivery.

We would be happy to provide product samples, a detailed catalog, and a competitive quote. May we send you more information?

Looking forward to hearing from you.

Best regards,
[Your Name]
[Company Name]
[Contact Information]`;
}

function fallbackWhatsApp(company, country, product) {
  const greeting = company ? ` Hi ${company} team!` : '';
  const prod = product ? `We manufacture ${product}` : 'industrial cable management products';
  const loc = country ? ` serving the ${country} market.` : '.';
  return `${greeting}\n\n${prod}${loc} We are a factory-direct supplier with competitive pricing. Can I share our product catalog and pricing? Happy to send samples for evaluation.`;
}

function fallbackLinkedIn(company, country, product) {
  const prodLine = product ? ` specializing in ${product}` : '';
  return `Hi there, I saw your profile and notice you work${company ? ' at ' + company : ''}${prodLine}. We are a manufacturer of industrial cable ties and wiring accessories. Would you be open to connecting? Happy to share how we support companies${country ? ' in ' + country : ''}.`;
}

function fallbackFollowup() {
  return [
    { day: 3, channel: 'email', action: 'Send a case study showing how we helped a similar company reduce costs.' },
    { day: 7, channel: 'whatsapp', action: 'Share product catalog PDF and UL certification documents.' },
    { day: 14, channel: 'linkedin', action: 'Connect on LinkedIn and share a relevant industry article.' },
    { day: 21, channel: 'email', action: 'Offer free samples for evaluation. Mention sample lead time.' },
    { day: 30, channel: 'whatsapp', action: 'Final follow-up asking if they need pricing for any upcoming projects.' },
  ];
}


export async function handleCopilotRoutes(request, env, user, path, method) {
  if (path === '/api/copilot/generate' && method === 'POST') {
    return handleCopilotGenerate(request, env, user);
  }
  return null;
}

async function handleCopilotGenerate(request, env, user) {
  try {
    const body = await request.json();
    const { company_name, website, product, country, customer_type, purpose, customer_message, language } = body;
    const safeCompanyName = sanitizeInput(company_name || '');
    const safeWebsite = sanitizeInput(website || '');
    const safeProduct = sanitizeInput(product || '');
    const safeMessage = sanitizeInput(customer_message || '');

    if (!safeCompanyName && !safeWebsite && !safeMessage) {
      return error('MISSING_FIELDS', 'Provide at least company name, website, or message', 400);
    }

    const tenant = await env.DB.prepare(
      'SELECT plan, industry_code, industry_sub, product_keyword, name, product_line FROM tenants WHERE id = ?'
    ).bind(user.tenantId).first();

    const traceId = generateTraceId();
    const deadline = createDeadlineGuard(25000);
    const productKeyword = safeProduct || tenant?.product_keyword || tenant?.product_line || '';
    const contextMsg = safeMessage || `I am reaching out to ${safeCompanyName || 'a new prospect'}${productKeyword ? ' regarding ' + productKeyword : ''}.`;

    // Build enhanced user context with metadata
    const userContext = [
      safeCompanyName ? `Customer Company: ${safeCompanyName}` : '',
      safeWebsite ? `Website: ${safeWebsite}` : '',
      productKeyword ? `Product: ${productKeyword}` : '',
      country ? `Country: ${country}` : '',
      customer_type ? `Customer Type: ${customer_type}` : '',
      purpose ? `Purpose: ${purpose}` : '',
    ].filter(Boolean).join('. ');

    const enrichedMsg = userContext ? `${userContext}\n\n${contextMsg}` : contextMsg;

    globalThis._out = globalThis._out || {};
    // Template-based fallback content
    globalThis._out.email = "Quality Cable Tie Supplier - We noticed " + (company_name || "your company") + ". We manufacture " + (productKeyword || "cable ties") + " with UL certification. Would you be interested in our catalog and samples? [Your Name]";
    globalThis._out.whatsapp = "Hi" + (company_name ? " " + company_name + " team!" : " there") + "!\n\nWe manufacture " + (productKeyword || "industrial products") + ". Factory-direct pricing. Can I share our catalog?";
    globalThis._out.linkedin = "Hi" + (company_name ? ", I see you work at " + company_name : " there") + (productKeyword ? " specializing in " + productKeyword : "") + ". We manufacture cable ties. Would you be open to connecting?";

    // Step 1: Generate Email (template based)
    

    // Step 2: Generate WhatsApp (default to fallback)
    if (!globalThis._out.whatsapp || globalThis._out.whatsapp.length < 10) { globalThis._out.whatsapp = "Hi! We manufacture " + (productKeyword || "cable ties") + " with competitive pricing. Catalog?"; }
    try {
      const waResp = await env.AI.run('@cf/meta/llama-3.2-3b-instruct', {
        messages: [
          { role: 'system', content: `You are a foreign trade WhatsApp assistant. Reply in WhatsApp style: concise, friendly but professional, 3-5 sentences.${productKeyword ? `\nProduct: ${productKeyword}` : ''}${country ? `\nTarget market: ${country}` : ''}${knowledgeContext ? `\n\nReference Case:\n${knowledgeContext}` : ''}` },
          { role: 'user', content: enrichedMsg }
        ],
        temperature: 0.7,
        max_tokens: 400,
      });
      const aiWa = (waResp.response || waResp.choices?.[0]?.message?.content || '').trim();
      if (aiWa && aiWa.length > 20 && !aiWa.includes('unavailable') && !aiWa.includes('rate limit')) {
        
      }
    } catch (e) {
      console.log('AI WhatsApp generation failed, using template fallback:', e.message?.substring(0,100));
    }

    // Step 3: Generate LinkedIn (default to fallback)
    if (!globalThis._out.linkedin || globalThis._out.linkedin.length < 10) { globalThis._out.linkedin = "Hi" + (company_name ? " at " + company_name : "") + " - we manufacture cable ties. Open to connect?"; }
    try {
      const liResp = await env.AI.run('@cf/meta/llama-3.2-3b-instruct', {
        messages: [
          { role: 'system', content: `LinkedIn message style: professional, concise, 80-150 characters max. Avoid being overly salesy. Include a question to encourage response.${productKeyword ? `\nProduct: ${productKeyword}` : ''}${country ? `\nTarget market: ${country}` : ''}${knowledgeContext ? `\n\nRelevant Example:\n${knowledgeContext}` : ''}` },
          { role: 'user', content: enrichedMsg }
        ],
        temperature: 0.7,
        max_tokens: 300,
      });
      const aiLi = (liResp.response || liResp.choices?.[0]?.message?.content || '').trim();
      if (aiLi && aiLi.length > 20 && !aiLi.includes('unavailable') && !aiLi.includes('rate limit')) {
        
      }
    } catch (e) {
      console.log('AI LinkedIn generation failed, using template fallback:', e.message?.substring(0,100));
    }

    // Step 4: Save to scripts table with metadata
    const scriptId = uuid();
    const combinedText = `=== Email ===\n${globalThis._out.email || ""}\n\n=== WhatsApp ===\n${globalThis._out.whatsapp || ""}\n\n=== LinkedIn ===\n${globalThis._out.linkedin || ""}`;

    try {
      await env.DB.prepare(`
        INSERT INTO scripts (id, tenant_id, user_id, scene, channel, customer_msg, generated_text,
          industry_code, industry_sub, product_keyword, country, customer_type, purpose, customer_company, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        scriptId, user.tenantId, user.id,
        'icebreaking', 'email',
        enrichedMsg.substring(0, 500), (knowledgeContext ? combinedText + `

[RAG Context]
` + knowledgeContext : combinedText),
        tenant?.industry_code || null,
        tenant?.industry_sub || null,
        productKeyword || null,
        country || null, customer_type || null, purpose || null,
        company_name || null,
        now()
      ).run();
    } catch (e) {
      console.error('Save script error:', e);
    }

    // Auto-create CRM customer + follow-up when company is provided
    if (company_name) {
      try {
        const existingC = await env.DB.prepare(
          'SELECT id FROM customers WHERE tenant_id = ? AND company_name = ?'
        ).bind(user.tenantId, company_name).first();
        if (!existingC) {
          await env.DB.prepare(`
            INSERT INTO customers (id, tenant_id, company_name, website, country, industry,
              source, status, score, notes, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, 'copilot', 'new', 50, ?, ?, ?)
          `).bind(uuid(), user.tenantId, company_name,
            website || null, country || null, tenant?.industry_code || null,
            '', now(), now()
          ).run();
        }
        const now_iso = now();
        const nd = new Date();
        nd.setDate(nd.getDate() + 3);
        const nextAt = nd.toISOString().replace('T', ' ').substring(0, 19);
        const existingF = await env.DB.prepare(
          "SELECT id FROM followup_state WHERE tenant_id = ? AND lead_company = ? AND status = 'active'"
        ).bind(user.tenantId, company_name).first();
        if (!existingF) {
          await env.DB.prepare(`
            INSERT INTO followup_state (id, tenant_id, user_id, lead_company, lead_email,
              last_channel, current_round, max_rounds, last_sent_at, next_action,
              next_action_at, next_channel, status, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, 1, 5, ?, ?, ?, ?, 'active', ?, ?)
          `).bind(uuid(), user.tenantId, user.id, company_name,
            null, 'email', now_iso,
            'Send initial outreach to ' + company_name, nextAt, 'email',
            now_iso, now_iso
          ).run();
        }
        // Sync customer status to 'contacted'
        await env.DB.prepare(
          "UPDATE customers SET status = 'contacted', updated_at = ? WHERE tenant_id = ? AND company_name = ? AND status = 'new'"
        ).bind(now(), user.tenantId, company_name).run().catch(() => {});
      } catch (e) {
        console.log('Auto CRM/followup skipped:', (e.message || '').substring(0, 100));
      }
    }

    // Step 5: Run website analysis if website provided
    let analysis = null;
    if (website) {
      try {
        deadline.check('Site analysis');
        const scanResult = await quickScan(website);
        const analysisResult = await withTimeout(callAIWithFallback(env, 'simple', {
          user,
          trace_id: traceId,
          messages: [
            { role: 'system', content: 'Evaluate this company for B2B import potential. Output valid JSON only, no markdown. If unsure about any detail, output "unknown". Never fabricate data.' },
            { role: 'user', content: `Company: ${company_name || ''}, Domain: ${scanResult.domain || website}. Website: SSL=${scanResult.has_ssl}, Products=${scanResult.has_products}, Import signals=${scanResult.import_signals}. Output: { "company_type": "distributor/manufacturer/retailer/unknown", "estimated_size": "small/medium/large/unknown", "import_likelihood": 1-10, "recommendation": "..." }` }
          ],
          max_tokens: 300,
          temperature: 0.2,
        }), deadline.remaining(), 'Site analysis LLM');
        const aiText = analysisResult.text || '{}';
        const parsed = JSON.parse(aiText.replace(/\n/g, ''));
        analysis = {
          reachable: scanResult.fetch_success,
          has_ssl: scanResult.has_ssl,
          has_products: scanResult.has_products,
          has_contact: scanResult.has_contact,
          import_signals: scanResult.import_signals,
          company_type: parsed.company_type || 'unknown',
          estimated_size: parsed.estimated_size || 'unknown',
          import_likelihood: parsed.import_likelihood || 5,
          recommendation: parsed.recommendation || '',
        };
      } catch (e) { /* analysis non-fatal */ }
    }

    // Step 6: Generate follow-up plan
    const followupPlan = generateFollowupPlan(purpose || 'develop', safeCompanyName);

    return json({
      id: scriptId,
      company_name: safeCompanyName,
      analysis: analysis,
      email: finalEmail,
      whatsapp: finalWhatsApp,
      linkedin: finalLinkedIn,
      followup_plan: followupPlan,
      knowledge_sources: knowledgeSources,
      metadata: { country, customer_type, purpose, product: productKeyword },
    });
  } catch (e) {
    console.error('Copilot generate error:', e);
    return error('COPILOT_ERROR', e.message, 500);
  }
}
