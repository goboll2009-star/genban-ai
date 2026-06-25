// ==========================================
// Chat Routes — WhatsApp 跟单助手
// Multi-tier fallback: AI → Library → Templates
// ==========================================

import { uuid, now, json, error } from '../utils.js';
// ── Detect language from message content ──
function detectMessageLang(message) {
  if (!message) return null;
  // Japanese (Hiragana + Katakana) — must check BEFORE Chinese CJK
  // because Japanese uses Kanji which overlaps the CJK range
  if (/[぀-ゟ゠-ヿ]/.test(message)) return "ja";
  // Chinese (CJK) — only CJK chars without kana
  if (/[一-鿿]/.test(message)) return "zh";
  // Korean (Hangul)
  if (/[가-힯]/.test(message)) return "ko";
  // Arabic
  if (/[؀-ۿ]/.test(message)) return "ar";
  // Cyrillic (Russian, etc.)
  if (/[Ѐ-ӿ]/.test(message)) return "ru";
  // Thai
  if (/[฀-๿]/.test(message)) return "th";
  // Devanagari (Hindi, etc.)
  if (/[ऀ-ॿ]/.test(message)) return "hi";
  // Latin-script languages (English, Spanish, French, etc.) — return null
  return null;
}

const LANG_NAMES = {
  ja: "Japanese", ko: "Korean", ar: "Arabic", ru: "Russian",
  th: "Thai", hi: "Hindi", es: "Spanish", fr: "French",
  pt: "Portuguese", de: "German", vi: "Vietnamese", id: "Indonesian",
  tr: "Turkish", it: "Italian", nl: "Dutch", pl: "Polish",
};


// ── AI System Prompts ──
const SYSTEM_PROMPTS = {
  zh: `你是外贸 WhatsApp 跟单助手。生成专业、自然、有说服力的回复。
规则：
1. WhatsApp 风格：简洁直接，友好但专业，3-5 句
2. 判断客户意图（询盘/报价/样品/交期/砍价/付款/OEM/物流/逼单/自报家门/通用）
3. 比价时强调品质，要样品时引导下一步，问交期给专业说明
4. 只返回回复文本`,

  en: `You are a foreign trade WhatsApp assistant. Generate professional, natural replies.
Rules:
1. WhatsApp style: concise, friendly but professional, 3-5 sentences
2. Detect intent (inquiry/quotation/sample/lead time/negotiation/payment/OEM/logistics/closing/intro/general)
3. Price comparison → emphasize quality. Samples → guide next step. Lead time → professional explanation
4. Return only reply text`,
};

// ── Tier 3: Keyword-based smart templates ──
const INTENT_TEMPLATES = {
  inquiry: {
    zh: "感谢您的询盘！关于{product}，我可以为您提供详细的产品信息和报价。请问您需要什么规格？MOQ 和交期我可以根据您的需求来确认。",
    en: "Thank you for your inquiry about {product}! I'd be happy to provide detailed specs and pricing. What specifications are you looking for? I can confirm MOQ and lead time based on your requirements."
  },
  quotation: {
    zh: "关于{product}的报价，以下是我们的参考价格：根据数量和规格不同，价格有所浮动。我们可以根据您的具体需求提供最优方案。质量方面我们严格把控，每一批都有质检报告。",
    en: "Regarding {product} pricing: our prices vary by quantity and specs. We can offer the best solution based on your needs. We strictly control quality with inspection reports for every batch."
  },
  sample: {
    zh: "我们可以安排样品！请告诉我您需要的具体规格、数量和收货地址。样品通常 3-5 个工作日可以发出。我们也支持到付快递。",
    en: "We can arrange samples! Please let me know your required specs, quantity and shipping address. Samples typically ship within 3-5 business days. We also support freight collect."
  },
  lead_time: {
    zh: "关于交期：常规订单的生产周期是{lead_days}天。如果有紧急需求，我们可以协调加急处理。请确认您的数量和具体要求，我给精确时间。",
    en: "Regarding lead time: our standard production cycle is {lead_days} days. For urgent orders, we can coordinate expedited processing. Please confirm your quantity and specs for an accurate timeline."
  },
  negotiation: {
    zh: "理解您对价格的关注。我们的产品在{product}领域，品质和售后都有保障。如果您能确认订单量，我可以向公司申请更优惠的价格。",
    en: "I understand your price concern. Our {product} comes with guaranteed quality and after-sales support. If you can confirm order volume, I can request a better price from management."
  },
  payment: {
    zh: "我们支持多种付款方式：T/T、L/C、PayPal 等。常规订单 30% 定金，70% 发货前。长期合作客户可以协商更灵活的付款条件。",
    en: "We accept multiple payment methods: T/T, L/C, PayPal etc. Standard terms: 30% deposit, 70% before shipment. Flexible terms available for long-term partners."
  },
  oem: {
    zh: "我们完全支持 OEM/ODM 定制！请提供您的 logo 文件、包装要求和具体规格。我们有专业团队配合，确保定制效果符合您的期望。",
    en: "We fully support OEM/ODM customization! Please share your logo files, packaging requirements and specs. Our dedicated team will ensure the results meet your expectations."
  },
  logistics: {
    zh: "关于物流：我们合作的货运代理覆盖海运、空运和快递。可以根据您的需求推荐最合适的运输方式。我们也支持客户指定货代。",
    en: "Regarding logistics: our freight partners cover sea, air and express shipping. We can recommend the best option for your needs. We also support customer-nominated forwarders."
  },
  closing: {
    zh: "很高兴和您沟通！如果您对{product}满意，我们可以推进订单流程。您方便确认数量吗？我马上准备 PI 和具体交期。",
    en: "Great discussing with you! If you're happy with {product}, we can move forward with the order. Could you confirm the quantity? I'll prepare the PI and delivery schedule right away."
  },
  intro: {
    zh: "您好！我是{company}的{product}供应商。我们有多年生产和出口经验，产品远销全球。请问有什么可以帮您的？",
    en: "Hello! I'm a {product} supplier from {company}. We have years of manufacturing and export experience, serving clients worldwide. How can I help you?"
  },
  general: {
    zh: "感谢您的消息！关于{product}，我很乐意为您提供帮助。请问您想了解哪方面的信息？",
    en: "Thank you for your message! I'm happy to help with {product}. What specific information are you looking for?"
  }
};

// ── Intent detection ──
function detectIntent(msg) {
  const m = (msg || '').toLowerCase();
  if (/\b(price|quote|quotation|报价|how much|cost|pricing)\b/.test(m)) return 'quotation';
  if (/\b(sample|样品|test|试用)\b/.test(m)) return 'sample';
  if (/\b(lead time|delivery|交期|urgent|how long|when)\b/.test(m)) return 'lead_time';
  if (/\b(expensive|cheap|discount|negotiate|砍价|太贵|便宜|lower)\b/.test(m)) return 'negotiation';
  if (/\b(payment|pay|tt|lc|paypal|付款|定金)\b/.test(m)) return 'payment';
  if (/\b(oem|odm|custom|logo|brand|贴牌|定制)\b/.test(m)) return 'oem';
  if (/\b(shipping|freight|logistics|delivery|物流|快递|海运)\b/.test(m)) return 'logistics';
  if (/\b(order|buy|ready|confirm|下单|确认|go ahead)\b/.test(m)) return 'closing';
  if (/\b(inquiry|enquiry|catalog|brochure|询盘|了解|interested|tell me|介绍)\b/.test(m)) return 'inquiry';
  if (/\b(hello|hi|hey|你好|who|introduce|公司|who are)\b/.test(m)) return 'intro';
  return 'general';
}

// ── Simple text similarity (Jaccard-like word overlap) ──
function wordSimilarity(a, b) {
  const wordsA = new Set((a || '').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, ' ').split(/\s+/).filter(w => w.length > 1));
  const wordsB = new Set((b || '').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, ' ').split(/\s+/).filter(w => w.length > 1));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  let intersection = 0;
  for (const w of wordsA) { if (wordsB.has(w)) intersection++; }
  return intersection / Math.max(wordsA.size, wordsB.size);
}

// ── Tier 2: Search library for similar customer messages ──
async function searchLibrary(env, user, message) {
  try {
    const { results } = await env.DB.prepare(
      `SELECT script_text, tag, customer_msg, use_count
       FROM script_library
       WHERE tenant_id = ? AND customer_msg != ''
       ORDER BY use_count DESC
       LIMIT 100`
    ).bind(user.tenantId).all();

    if (!results || results.length === 0) return null;

    // Score by similarity to customer message
    const scored = results.map(r => ({
      text: r.script_text,
      tag: r.tag,
      score: wordSimilarity(message, r.customer_msg) * (1 + Math.log(1 + (r.use_count || 0)) * 0.3)
    }));

    scored.sort((a, b) => b.score - a.score);
    if (scored[0] && scored[0].score > 0.15) {
      return { reply: scored[0].text, tag: scored[0].tag, source: 'library_match' };
    }
  } catch (e) {
    console.error('Library search error:', e);
  }
  return null;
}

// ── Main handler ──
async function handleChat(request, env, user) {
  let body;
  try { body = await request.json(); } catch { return error('INVALID_JSON', 'Invalid request body', 400); }

  const { message, user_context } = body;
  if (!message || !message.trim()) return error('MISSING_FIELDS', 'message is required', 400);

  // Detect language from message content
  const msgLang = detectMessageLang(message);
  // Script detected → use it. Latin scripts → en (AI infers exact language from content).
  const lang = msgLang || 'en';

  // Parse user context for company/product
  let company = '', product = 'your product';
  if (user_context) {
    const cm = user_context.match(/Company:\s*([^.;]+)/);
    if (cm) company = cm[1].trim();
    const pm = user_context.match(/Product:\s*([^.;]+)/);
    if (pm) product = pm[1].trim();
  }

  const intent = detectIntent(message);
  const leadDays = '15-25';

  // ═══ Tier 1: AI ═══
  try {
    const basePrompt = SYSTEM_PROMPTS[lang] || SYSTEM_PROMPTS.en;
    let systemMsg = basePrompt;
    // Script-detected non-zh/en (ja, ko, ar, ru, th, hi): name the language explicitly
    if (msgLang && msgLang !== 'zh' && msgLang !== 'en') {
      const langName = LANG_NAMES[msgLang] || "the customer's language";
      systemMsg += '\n\nIMPORTANT: The customer is writing in ' + langName + '. You MUST reply in ' + langName + '.';
    } else if (!msgLang) {
      // Latin-script (es, fr, pt, etc.): let the AI infer and match
      systemMsg += "\n\nIMPORTANT: Reply in the same language as the customer's message.";
    }
    if (user_context) systemMsg += '\n\n产品/公司信息：\n' + user_context;

    const messages = [{ role: 'system', content: systemMsg }, { role: 'user', content: message }];
    if (body.variant > 0) {
      messages.push({ role: 'system', content: 'Generate a different style reply, avoid repeating previous responses.' });
    }

    const AI_MODELS = [
      '@cf/meta/llama-3.2-3b-instruct',
      '@cf/meta/llama-3.1-8b-instruct',
      '@cf/mistral/mistral-7b-instruct-v0.1',
    ];

    let aiReply = null, usedModel = null;
    for (const m of AI_MODELS) {
      try {
        const result = await env.AI.run(m, {
          messages,
          temperature: Math.min(0.7 + (body.variant || 0) * 0.1, 1.2),
          max_tokens: 600,
        });
        const reply = (result.response || result).trim();
        if (reply && reply.length > 10) { aiReply = reply; usedModel = m; break; }
      } catch (e) { console.error('Model ' + m + ' failed:', e.message || e); }
    }

    if (aiReply) return json({ reply: aiReply, model: usedModel, intent });
  } catch (aiErr) {
    console.error('AI unavailable, falling back:', aiErr.message || aiErr);
  }

  // ═══ Tier 2: Library Match ═══
  try {
    const libMatch = await searchLibrary(env, user, message);
    if (libMatch) return json({ reply: libMatch.reply, model: 'library', intent, matched_tag: libMatch.tag });
  } catch (e) { /* continue */ }

  // ═══ Tier 3: Smart Template ═══
  const templates = INTENT_TEMPLATES[intent] || INTENT_TEMPLATES['general'];
  let templateReply = (templates[lang] || templates['en'])
    .replace(/\{product\}/g, product)
    .replace(/\{company\}/g, company || 'our company')
    .replace(/\{lead_days\}/g, leadDays);

  return json({
    reply: templateReply,
    model: 'template',
    intent,
    note: 'AI temporarily unavailable — using smart template'
  });
}

// ── Library CRUD ──
async function handleGetLibrary(request, env, user) {
  try {
    const { results } = await env.DB.prepare(
      `SELECT id, script_text, tag, customer_msg, use_count, created_at
       FROM script_library WHERE tenant_id = ? AND user_id = ?
       ORDER BY created_at DESC LIMIT 200`
    ).bind(user.tenantId, user.userId).all();

    return json({ library: (results || []).map(r => ({
      id: r.id, text: r.script_text, tag: r.tag || '通用',
      customer: r.customer_msg || '', useCount: r.use_count || 0, time: r.created_at,
    }))});
  } catch (e) { console.error('Get library:', e); return json({ library: [] }); }
}

async function handlePostLibrary(request, env, user) {
  try {
    const body = await request.json();
    const { text, tag, customer } = body;
    if (!text?.trim()) return error('MISSING_FIELDS', 'text is required', 400);

    const id = uuid();
    await env.DB.prepare(
      `INSERT INTO script_library (id, tenant_id, user_id, script_text, tag, customer_msg, use_count, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`
    ).bind(id, user.tenantId, user.userId, text, tag || '通用', customer || '', now(), now()).run();

    return json({ id, text, tag: tag || '通用', customer: customer || '', useCount: 1, time: now() }, 201);
  } catch (e) { console.error('Save library:', e); return error('LIBRARY_ERROR', 'Failed to save', 500); }
}

export async function handleChatRoutes(request, env, user, path, method) {
  if (path === '/api/chat' && method === 'POST') return handleChat(request, env, user);
  if (path === '/api/library' && method === 'GET') return handleGetLibrary(request, env, user);
  if (path === '/api/library' && method === 'POST') return handlePostLibrary(request, env, user);
  return null;
}
