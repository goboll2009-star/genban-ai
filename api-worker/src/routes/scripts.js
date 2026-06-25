// ==========================================
// Script Routes — AI 话术生成 + 团队话术流 + 使用效果追踪
// ==========================================

import { uuid, now, json, error, t, detectLang, getSceneLabels, getChannelLabels, sanitizeInput, generateTraceId, getLanguageName, callAIWithFallback, classifyComplexity, estimateTokens, logLLMCall } from '../utils.js';
import industries from '../industries.json' with { type: 'json' };

// Scene and channel prompts by language
const SCENE_PROMPTS = {
  icebreaking: {
    zh: '你正在与一位潜在客户进行初次接触。你需要建立良好的第一印象，破冰并了解客户需求。语气要友好、专业但不过于激进。',
    en: 'You are making initial contact with a potential client. Build a good first impression, break the ice, and understand their needs. Be friendly, professional but not too aggressive.',
    es: 'Estás haciendo contacto inicial con un cliente potencial. Crea una buena primera impresión, rompe el hielo y comprende sus necesidades. Sé amable, profesional pero no demasiado agresivo.',
    fr: 'Vous établissez un premier contact avec un client potentiel. Créez une bonne première impression, brisez la glace et comprenez ses besoins. Soyez amical, professionnel mais pas trop agressif.',
    ar: 'أنت تتواصل لأول مرة مع عميل محتمل. قم ببناء انطباع أول جيد، واكسر الجليد، وافهم احتياجاتهم. كن ودودًا ومحترفًا ولكن ليس عدوانيًا للغاية.',
    ru: 'Вы устанавливаете первый контакт с потенциальным клиентом. Создайте хорошее первое впечатление, начните разговор и поймите их потребности. Будьте дружелюбны, профессиональны, но не слишком настойчивы.',
    pt: 'Você está fazendo contato inicial com um cliente potencial. Crie uma boa primeira impressão, quebre o gelo e entenda as necessidades deles. Seja amigável, profissional, mas não muito agressivo.',
    de: 'Sie nehmen Erstkontakt mit einem potenziellen Kunden auf. Hinterlassen Sie einen guten ersten Eindruck, brechen Sie das Eis und verstehen Sie deren Bedürfnisse. Seien Sie freundlich, professionell, aber nicht zu aggressiv.',
    ja: 'あなたは潜在的な顧客と初めて接触しています。良い第一印象を与え、アイスブレイクし、ニーズを理解してください。友好的でプロフェッショナル、しかし過度に攻撃的にならないように。',
    ko: '잠재 고객과 첫 접촉을 하고 있습니다. 좋은 첫인상을 남기고, 아이스브레이킹하며, 그들의 필요를 이해하세요. 친근하고 전문적이되 지나치게 공격적이지 않게 하세요.',
  },
  followup: {
    zh: '你在跟进一位已经有过初步接触的客户。你需要推动对话向前发展，提醒客户之前的沟通内容，并引导下一步行动。保持专业和耐心。',
    en: 'You are following up with a client you have already contacted. Push the conversation forward, reference previous communication, and guide toward the next step. Stay professional and patient.',
  },
  quotation: {
    zh: '客户已经对你的产品表现出兴趣，现在你需要发送报价或讨论价格。保持透明，突出产品价值，不要急于降价。展示专业性。',
    en: 'The client has shown interest in your product. Now send a quotation or discuss pricing. Be transparent, highlight product value, don\'t rush to lower prices. Show professionalism.',
  },
  objection: {
    zh: '客户对你的报价或产品提出了异议。你需要专业地处理这些反对意见。理解客户的担忧，提供合理的解释，在必要时提供替代方案。',
    en: 'The client has raised objections to your quotation or product. Handle these objections professionally. Understand their concerns, provide reasonable explanations, offer alternatives if needed.',
  },
  closing: {
    zh: '对话已经成熟，现在是推动成交的时机。总结已讨论的内容，强调产品的价值，给出明确的下一步行动建议。保持自信但不施压。',
    en: 'The conversation is mature, it\'s time to push for closing. Summarize what has been discussed, emphasize product value, and give clear next-step suggestions. Stay confident but not pushy.',
  },
};

const CHANNEL_INSTRUCTIONS = {
  wechat: {
    zh: '使用微信风格：短句、自然、可以适当使用emoji。每条消息控制在3-5句话。',
    en: 'WeChat style: short sentences, natural tone, emojis are appropriate. Keep each message 3-5 sentences.',
  },
  whatsapp: {
    zh: '使用WhatsApp风格：简洁直接，友好但专业。适当使用emoji。控制在3-5句话。',
    en: 'WhatsApp style: concise and direct, friendly but professional. Emojis appropriate. Keep 3-5 sentences.',
  },
  email: {
    zh: '使用正式邮件格式：包含主题行、称呼、正文、签名。结构清晰，段落分明。150-300字。',
    en: 'Formal email format: include subject line, salutation, body, and signature. Clear structure with proper paragraphs. 150-300 words.',
  },
  phone: {
    zh: '电话话术风格：口语化、有节奏感、标注停顿和语调变化。使用【】标注动作提示。200-400字。',
    en: 'Phone script style: conversational, rhythmic, mark pauses and tone changes. Use [brackets] for action cues. 200-400 words.',
  },
  linkedin: {
    zh: 'LinkedIn风格：专业、简洁、有行动引导。避免过于销售化。控制在80-150字。',
    en: 'LinkedIn style: professional, concise, with call-to-action. Avoid being overly salesy. Keep 80-150 words.',
  },
};

// Language-dependent daily limits
const DAILY_LIMITS = { free: 20, pro: 999, team: 999, enterprise: 999 };
const MAX_BONUS_PER_DAY = 10;
const FREE_MAX_SEATS = 3;

function getChannelInstruction(channel, lang) {
  const ci = CHANNEL_INSTRUCTIONS[channel];
  if (!ci) return '';
  return ci[lang] || ci['en'] || '';
}

function getScenePrompt(scene, lang) {
  const sp = SCENE_PROMPTS[scene];
  if (!sp) return '';
  return sp[lang] || sp['en'] || sp['zh'] || '';
}

// ==========================================
// Main route handler
// ==========================================
export async function handleScriptRoutes(request, env, user, path, method) {
  // POST /api/scripts/generate
  if (path === '/api/scripts/generate' && method === 'POST') {
    return handleGenerate(request, env, user);
  }

  // GET /api/scripts/history
  if (path === '/api/scripts/history' && method === 'GET') {
    return handleHistory(request, env, user);
  }

  // GET /api/scripts/team-feed
  if (path === '/api/scripts/team-feed' && method === 'GET') {
    return handleTeamFeed(request, env, user);
  }

  // GET /api/scripts/templates
  if (path === '/api/scripts/templates' && method === 'GET') {
    return handleTemplates(request, env, user);
  }

  // GET /api/scripts/industries
  if (path === '/api/scripts/industries' && method === 'GET') {
    return handleIndustries(request, env, user);
  }

  // POST /api/scripts/:id/outcome
  const outcomeMatch = path.match(/^\/api\/scripts\/([^\/]+)\/outcome$/);
  if (outcomeMatch && method === 'POST') {
    return handleOutcome(request, env, user, outcomeMatch[1]);
  }

  // POST /api/scripts/:id/reuse
  const reuseMatch = path.match(/^\/api\/scripts\/([^\/]+)\/reuse$/);
  if (reuseMatch && method === 'POST') {
    return handleReuse(request, env, user, reuseMatch[1]);
  }

  // POST /api/scripts/:id/rate
  const rateMatch = path.match(/^\/api\/scripts\/([^\/]+)\/rate$/);
  if (rateMatch && method === 'POST') {
    return handleRate(request, env, user, rateMatch[1]);
  }

  // POST /api/scripts/:id/favorite
  const favMatch = path.match(/^\/api\/scripts\/([^\/]+)\/favorite$/);
  if (favMatch && method === 'POST') {
    return handleFavorite(request, env, user, favMatch[1]);
  }

  // POST /api/scripts/:id/share
  const shareMatch = path.match(/^\/api\/scripts\/([^\/]+)\/share$/);
  if (shareMatch && method === 'POST') {
    return handleShare(request, env, user, shareMatch[1]);
  }

  return null;
}

// ==========================================
// GET /api/scripts/industries — Return industry categories
// ==========================================
function handleIndustries(request, env, user) {
  return json(industries);
}

// ==========================================
// GET /api/tenant/stats — Daily usage + contribution stats
// ==========================================
export async function handleTenantStats(request, env, user) {
  try {
    const today = now().substring(0, 10);
    const tenant = await env.DB.prepare(
      'SELECT plan, max_seats FROM tenants WHERE id = ?'
    ).bind(user.tenantId).first();

    // Get or create daily usage record
    let usage = await env.DB.prepare(
      'SELECT * FROM daily_usage WHERE tenant_id = ? AND usage_date = ?'
    ).bind(user.tenantId, today).first();

    if (!usage) {
      const baseLimit = DAILY_LIMITS[tenant?.plan] || 20;
      await env.DB.prepare(
        'INSERT INTO daily_usage (id, tenant_id, usage_date, daily_limit) VALUES (?, ?, ?, ?)'
      ).bind(uuid(), user.tenantId, today, baseLimit).run();
      usage = { scripts_generated: 0, bonus_earned: 0, daily_limit: baseLimit };
    }

    // Count team members
    const membersResult = await env.DB.prepare(
      'SELECT COUNT(*) as count FROM users WHERE tenant_id = ? AND status = ?'
    ).bind(user.tenantId, 'active').first();

    // Count contributed scripts
    const contribResult = await env.DB.prepare(
      'SELECT COUNT(*) as count FROM scripts WHERE tenant_id = ? AND contributed_to_library = 1'
    ).bind(user.tenantId).first();

    // Today's bonus breakdown
    const bonusLog = await env.DB.prepare(
      'SELECT action, bonus_tokens FROM contribution_log WHERE tenant_id = ? AND created_at >= ? ORDER BY created_at DESC'
    ).bind(user.tenantId, today + 'T00:00:00').all();

    const effectiveLimit = (usage.daily_limit || 20) + (usage.bonus_earned || 0);
    const remaining = Math.max(0, effectiveLimit - (usage.scripts_generated || 0));

    return json({
      scripts_generated: usage.scripts_generated || 0,
      bonus_earned: usage.bonus_earned || 0,
      daily_limit: usage.daily_limit || 20,
      effective_limit: effectiveLimit,
      remaining,
      team_members: membersResult?.count || 1,
      max_seats: tenant?.max_seats || FREE_MAX_SEATS,
      contributed_to_library: contribResult?.count || 0,
      plan: tenant?.plan || 'free',
      bonus_log: bonusLog?.results || [],
      can_generate: remaining > 0 || (tenant?.plan && tenant.plan !== 'free'),
    });
  } catch (e) {
    console.error('Stats error:', e);
    return error('STATS_FAILED', 'Failed to fetch stats', 500);
  }
}

// ==========================================
// POST /api/scripts/generate — Core RAG Pipeline (enhanced)
// ==========================================
async function handleGenerate(request, env, user) {
  const lang = detectLang(request);
  try {
    const body = await request.json();
    const { scene, channel, customer_message, context_history, language, country, customer_type, purpose, customer_company } = body;

    if (!scene || !channel || !customer_message) {
      return error('MISSING_FIELDS', 'scene, channel, and customer_message are required', 400);
    }

    // === Usage limit check ===
    const today = now().substring(0, 10);
    const tenant = await env.DB.prepare(
      'SELECT plan, industry_code, industry_sub, product_keyword, name, product_line FROM tenants WHERE id = ?'
    ).bind(user.tenantId).first();

    if (tenant?.plan === 'free') {
      let usage = await env.DB.prepare(
        'SELECT * FROM daily_usage WHERE tenant_id = ? AND usage_date = ?'
      ).bind(user.tenantId, today).first();

      if (!usage) {
        await env.DB.prepare(
          'INSERT INTO daily_usage (id, tenant_id, usage_date, daily_limit) VALUES (?, ?, ?, ?)'
        ).bind(uuid(), user.tenantId, today, DAILY_LIMITS.free).run();
        usage = { scripts_generated: 0, bonus_earned: 0, daily_limit: DAILY_LIMITS.free };
      }

      const effectiveLimit = (usage.daily_limit || DAILY_LIMITS.free) + (usage.bonus_earned || 0);
      if ((usage.scripts_generated || 0) >= effectiveLimit) {
        const stats = await getStats(env, user.tenantId, today);
        return json({
          error: 'DAILY_LIMIT_REACHED',
          message: '今日话术生成次数已用完。通过标记话术效果可获取额外额度，升级 Pro 无限量。',
          stats,
        }, 429);
      }
    }

    // Step 1: Search enterprise knowledge base (RAG) — with quality-weighted scoring
    // Fix 4.1: High-scoring scripts get boosted weight
    // Fix 4.2: Low-scoring scripts (<3) get filtered out
    let knowledgeContext = '';
    let knowledgeSources = [];

    try {
      const embeddingResult = await env.AI.run('@cf/baai/bge-base-en-v1.5', {
        text: customer_message,
      });
      const queryVector = embeddingResult.data[0];

      const vectorResults = await env.VECTORIZE_INDEX.query(queryVector, {
        topK: 5,
        namespace: `tenant_${user.tenantId}`,
        returnMetadata: true,
      });

      if (vectorResults.matches && vectorResults.matches.length > 0) {
        const vectorIds = vectorResults.matches.map(m => m.id);
        const placeholders = vectorIds.map(() => '?').join(',');
        const { results: chunks } = await env.DB.prepare(`
          SELECT kv.chunk_text, kv.doc_id, kv.chunk_index, kd.quality_score, kd.usage_count
          FROM knowledge_vectors kv
          JOIN knowledge_docs kd ON kv.doc_id = kd.id
          WHERE kv.id IN (${placeholders}) AND kv.tenant_id = ?
        `).bind(...vectorIds, user.tenantId).all();

        if (chunks && chunks.length > 0) {
          // Filter out low-quality chunks (4.2: negative suppression)
          // Enrich chunks with quality_score from industry_library if available
          let filteredChunks = chunks;
          if (chunks[0].quality_score !== undefined) {
            filteredChunks = chunks.filter(c => c.quality_score === null || c.quality_score >= 3);
            // Sort by quality_score descending (4.1: boost high-scoring)
            filteredChunks.sort((a, b) => (b.quality_score || 5) - (a.quality_score || 5));
          }

          knowledgeContext = filteredChunks.map((c, i) =>
            `[知识片段 ${i + 1}]\n${c.chunk_text}`
          ).join('\n\n');

          const docIds = [...new Set(filteredChunks.map(c => c.doc_id))];
          const docPlaceholders = docIds.map(() => '?').join(',');
          const { results: docs } = await env.DB.prepare(`
            SELECT id, filename FROM knowledge_docs
            WHERE id IN (${docPlaceholders}) AND tenant_id = ?
          `).bind(...docIds, user.tenantId).all();

          knowledgeSources = filteredChunks.map(c => {
            const doc = docs?.find(d => d.id === c.doc_id);
            return {
              doc_name: doc?.filename || 'Unknown',
              quality_score: c.quality_score || null,
              chunk_preview: c.chunk_text.substring(0, 120) + '...',
            };
          });
        }
      }
    } catch (e) {
      console.error('RAG search error:', e);
    }

    // Step 1.5: Get few-shot examples from industry_library (high-scoring)
    let fewShotContext = '';
    try {
      // Coverage check (4.8): log if this scene has fewer than 50 entries
      try {
        const { results: sceneCount } = await env.DB.prepare(
          'SELECT COUNT(*) as cnt FROM industry_library WHERE scene = ?'
        ).bind(scene).all();
        const count = sceneCount?.[0]?.cnt || 0;
        if (count < 50 && count > 0) {
          console.log('Scene coverage low: ' + scene + ' has ' + count + ' entries');
        }
      } catch (ce) { /* non-critical */ }
      
      const { results: topScripts } = await env.DB.prepare(
        `SELECT script_text, scene, channel, quality_score, usage_outcome
          FROM industry_library
          WHERE scene = ? AND (industry_code = ? OR industry_code IS NULL)
          ORDER BY quality_score DESC LIMIT 2`
      ).bind(scene, tenant?.industry_code || '').all();
      if (topScripts && topScripts.length > 0) {
        fewShotContext = '\n\n## High-Performing Examples\nHere are examples of successful scripts for similar scenarios. Study their style and adapt:\n' +
          topScripts.map((ex, i) =>
            'Example ' + (i+1) + ' (score: ' + (ex.quality_score || 0).toFixed(1) + '):\n' +
            (ex.script_text || '').substring(0, 400)
          ).join('\n\n');
      }
    // 4.9: Retrieve failure case as "what to avoid" signal
    try {
      const { results: failCases } = await env.DB.prepare(
        "SELECT script_text, usage_outcome FROM industry_library WHERE scene = ? AND usage_outcome IN ('lost_deal','no_response','bad') AND quality_score < 3 ORDER BY quality_score ASC LIMIT 1"
      ).bind(scene).all();
      if (failCases && failCases.length > 0) {
        fewShotContext += '\n\n## ⚠️ What to Avoid\nLearn from this low-performing example (outcome: ' + (failCases[0].usage_outcome || 'unknown') + '):\n' + failCases[0].script_text.substring(0, 300);
      }
    } catch (fe) { /* non-critical */ }
    } catch (e) {
      console.error('Few-shot retrieval error:', e);
    }

    // Generate trace ID for this request
    const traceId = generateTraceId();
    console.log('[' + traceId + '] Script generation: scene=' + scene + ' channel=' + channel);

    // Step 2: Build system prompt with industry + product context
    const responseLang = language || lang;
    const scenePrompt = getScenePrompt(scene, responseLang);
    const channelInstruction = getChannelInstruction(channel, responseLang);

    let systemPrompt = `You are a professional sales representative for ${tenant?.name || 'a company'}.`;

    // Industry context
    if (tenant?.industry_sub) {
      const industryName = getIndustryName(tenant.industry_code, tenant.industry_sub);
      if (industryName) systemPrompt += `\nIndustry: ${industryName}.`;
    } else if (tenant?.industry) {
      systemPrompt += ` Industry: ${tenant.industry}.`;
    }

    // Core product keyword — the anchor for script precision
    const productKeyword = tenant?.product_keyword || tenant?.product_line;
    if (productKeyword) {
      systemPrompt += `\nCore Product: ${productKeyword}. Every message should subtly reference or relate to this product.`;
    }

    systemPrompt += `\n\n${scenePrompt}`;
    systemPrompt += `\n\n${channelInstruction}`;

    if (knowledgeContext) {
      systemPrompt += `\n\n## Enterprise Sales Knowledge\nUse the following knowledge from your company's sales database to inform your response:\n\n${knowledgeContext}`;
      systemPrompt += `\n\nImportant: Use the above knowledge to match your company's proven sales style and successful case patterns.`;
    }

    // Add quality constraints
    systemPrompt += `\n\n## Quality Rules (CRITICAL)\n- Never fabricate specific product data or pricing. Use general value statements.\n- If you don't have exact specifications, say "contact us for detailed specs" rather than guessing.\n- If you don't know something, say "I don't have that information" — never make up data.\n- Keep the response focused on the script/text only — no meta commentary or explanations.\n- Match the expected length for the channel: Email 150-250 words, WhatsApp 3-5 sentences, LinkedIn 80-150 characters.\n- Do NOT include placeholders like [Your Name] that the user didn't provide — leave them as [Your Name].`;
    
        systemPrompt += `\n\nReply in ${getLanguageName(responseLang)}.`;

    // Step 3: Build messages
    const messages = [
      { role: 'system', content: systemPrompt },
    ];

    if (context_history && Array.isArray(context_history)) {
      for (const msg of context_history.slice(-6)) {
        messages.push({ role: msg.role, content: msg.content });
      }
    }

    messages.push({ role: 'user', content: customer_message });

    // Step 4: Call LLM
    let generatedText = '';
    let modelUsed = 'unknown';
    try {
      const routeName = classifyComplexity(customer_message);
      const modelResult = await callAIWithFallback(env, routeName, {
        user,
        trace_id: traceId,
        messages,
        max_tokens: 800,
        temperature: 0.7,
      });
      generatedText = modelResult.text;
      modelUsed = modelResult.model_used;
      console.log(`[${traceId}] Script generated via ${modelUsed} (fallback=${modelResult.fallback_used})`);
    } catch (e) {
      console.error('LLM error:', e);
      return error('AI_ERROR', 'AI generation failed, please try again', 500);
    }

    // Step 5: Save with industry tags + product keyword
    const scriptId = uuid();
    await env.DB.prepare(`
      INSERT INTO scripts (id, tenant_id, user_id, scene, channel, customer_msg, generated_text,
        industry_code, industry_sub, product_keyword, country, customer_type, purpose, customer_company, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      scriptId, user.tenantId, user.id, scene, channel, customer_message, generatedText,
      tenant?.industry_code || null,
      tenant?.industry_sub || null,
      tenant?.product_keyword || tenant?.product_line || null,
      country || null, customer_type || null, purpose || null, customer_company || null,
      now()
    ).run();

    // Increment daily usage
    if (tenant?.plan === 'free') {
      await env.DB.prepare(
        'UPDATE daily_usage SET scripts_generated = scripts_generated + 1 WHERE tenant_id = ? AND usage_date = ?'
      ).bind(user.tenantId, today).run();
    }

    // Return stats along with the script
    const stats = tenant?.plan === 'free' ? await getStats(env, user.tenantId, today) : null;

    return json({
      id: scriptId,
      generated_text: generatedText,
      scene,
      channel,
      trace_id: traceId,
      knowledge_sources: knowledgeSources,
      stats,
    });
  } catch (e) {
    console.error('Generate error:', e);
    return error('GENERATE_FAILED', t(detectLang(request), 'server_error'), 500);
  }
}

// ==========================================
// GET /api/scripts/history — Personal + Team optional
// ==========================================
async function handleHistory(request, env, user) {
  const url = new URL(request.url);
  const page = parseInt(url.searchParams.get('page')) || 1;
  const pageSize = parseInt(url.searchParams.get('page_size')) || 20;
  const scene = url.searchParams.get('scene');
  const isFavorite = url.searchParams.get('is_favorite');
  const isTeam = url.searchParams.get('is_team') === '1';
  const offset = (page - 1) * pageSize;

  try {
    let whereClause, params;
    if (isTeam) {
      // Team view: all scripts in the tenant, visible to all members
      whereClause = 'WHERE s.tenant_id = ?';
      params = [user.tenantId];
    } else {
      whereClause = 'WHERE s.tenant_id = ? AND s.user_id = ?';
      params = [user.tenantId, user.id];
    }

    if (scene) {
      whereClause += ' AND s.scene = ?';
      params.push(scene);
    }
    if (isFavorite === '1') {
      whereClause += ' AND s.is_favorite = 1';
    }

    const countResult = await env.DB.prepare(
      `SELECT COUNT(*) as total FROM scripts s ${whereClause}`
    ).bind(...params).first();

    const { results } = await env.DB.prepare(`
      SELECT s.id, s.scene, s.channel, s.customer_msg, s.generated_text, s.edited_text,
             s.rating, s.is_favorite, s.is_shared, s.usage_outcome, s.reused_count,
             s.industry_code, s.industry_sub, s.product_keyword, s.contributed_to_library,
             s.created_at,
             u.name as user_name
      FROM scripts s
      LEFT JOIN users u ON s.user_id = u.id
      ${whereClause}
      ORDER BY s.created_at DESC
      LIMIT ? OFFSET ?
    `).bind(...params, pageSize, offset).all();

    return json({
      data: results,
      total: countResult?.total || 0,
      page,
      page_size: pageSize,
    });
  } catch (e) {
    console.error('History error:', e);
    return error('QUERY_FAILED', 'Failed to fetch history', 500);
  }
}

// ==========================================
// GET /api/scripts/team-feed — Team script timeline
// ==========================================
async function handleTeamFeed(request, env, user) {
  const url = new URL(request.url);
  const page = parseInt(url.searchParams.get('page')) || 1;
  const pageSize = parseInt(url.searchParams.get('page_size')) || 30;
  const offset = (page - 1) * pageSize;

  try {
    // Count team members first
    const membersResult = await env.DB.prepare(
      'SELECT COUNT(*) as count FROM users WHERE tenant_id = ? AND status = ?'
    ).bind(user.tenantId, 'active').first();

    const countResult = await env.DB.prepare(
      'SELECT COUNT(*) as total FROM scripts WHERE tenant_id = ?'
    ).bind(user.tenantId).first();

    const { results } = await env.DB.prepare(`
      SELECT s.id, s.scene, s.channel, s.customer_msg, s.generated_text,
             s.rating, s.is_favorite, s.usage_outcome, s.reused_count,
             s.product_keyword, s.created_at,
             u.name as user_name
      FROM scripts s
      LEFT JOIN users u ON s.user_id = u.id
      WHERE s.tenant_id = ?
      ORDER BY s.created_at DESC
      LIMIT ? OFFSET ?
    `).bind(user.tenantId, pageSize, offset).all();

    return json({
      data: results,
      total: countResult?.total || 0,
      team_members: membersResult?.count || 0,
      page,
      page_size: pageSize,
    });
  } catch (e) {
    console.error('Team feed error:', e);
    return error('FEED_FAILED', 'Failed to fetch team feed', 500);
  }
}

// ==========================================
// POST /api/scripts/:id/outcome — Mark usage result
// ==========================================
async function handleOutcome(request, env, user, scriptId) {
  try {
    const body = await request.json();
    const { usage_outcome } = body;
    const validOutcomes = ['replied', 'meeting_booked', 'deal_closed', 'no_response', 'sent', 'bad'];

    if (!validOutcomes.includes(usage_outcome)) {
      return error('INVALID_OUTCOME', `Outcome must be one of: ${validOutcomes.join(', ')}`, 400);
    }

    // Update script outcome
    await env.DB.prepare(
      'UPDATE scripts SET usage_outcome = ?, outcome_at = ? WHERE id = ? AND tenant_id = ?'
    ).bind(usage_outcome, now(), scriptId, user.tenantId).run();

    // Award bonus tokens for positive outcomes
    let bonus = 0;
    if (usage_outcome === 'deal_closed') bonus = 5;
    else if (usage_outcome === 'meeting_booked') bonus = 3;
    else if (usage_outcome === 'replied') bonus = 2;

    if (bonus > 0) {
      const today = now().substring(0, 10);
      const tenant = await env.DB.prepare(
        'SELECT plan FROM tenants WHERE id = ?'
      ).bind(user.tenantId).first();

      if (tenant?.plan === 'free') {
        // Check today's bonus cap
        await env.DB.prepare(
          'INSERT INTO daily_usage (id, tenant_id, usage_date, daily_limit) VALUES (?, ?, ?, ?) ON CONFLICT(tenant_id, usage_date) DO NOTHING'
        ).bind(uuid(), user.tenantId, today, DAILY_LIMITS.free).run();

        const usage = await env.DB.prepare(
          'SELECT bonus_earned FROM daily_usage WHERE tenant_id = ? AND usage_date = ?'
        ).bind(user.tenantId, today).first();

        const currentBonus = usage?.bonus_earned || 0;
        const actualBonus = Math.min(bonus, MAX_BONUS_PER_DAY - currentBonus);

        if (actualBonus > 0) {
          await env.DB.prepare(
            'UPDATE daily_usage SET bonus_earned = bonus_earned + ? WHERE tenant_id = ? AND usage_date = ?'
          ).bind(actualBonus, user.tenantId, today).run();

          // Log contribution
          await env.DB.prepare(
            'INSERT INTO contribution_log (id, tenant_id, user_id, script_id, action, bonus_tokens) VALUES (?, ?, ?, ?, ?, ?)'
          ).bind(uuid(), user.tenantId, user.id, scriptId, `outcome_${usage_outcome}`, actualBonus).run();
        }
      }
    }

    // Check if script qualifies for industry library
    await checkAndContributeToLibrary(env, scriptId, user.tenantId);

    const stats = await getStats(env, user.tenantId, now().substring(0, 10));

    return json({ success: true, usage_outcome, bonus, stats });
  } catch (e) {
    console.error('Outcome error:', e);
    return error('OUTCOME_FAILED', 'Failed to mark outcome', 500);
  }
}

// ==========================================
// POST /api/scripts/:id/reuse — Reuse teammate's script
// ==========================================
async function handleReuse(request, env, user, scriptId) {
  try {
    // Verify the script belongs to the same tenant
    const script = await env.DB.prepare(
      'SELECT * FROM scripts WHERE id = ? AND tenant_id = ?'
    ).bind(scriptId, user.tenantId).first();

    if (!script) {
      return error('NOT_FOUND', 'Script not found', 404);
    }

    // Increment reuse count
    await env.DB.prepare(
      'UPDATE scripts SET reused_count = reused_count + 1, last_reused_at = ? WHERE id = ?'
    ).bind(now(), scriptId).run();

    // Award bonus to the original creator
    const today = now().substring(0, 10);
    const tenant = await env.DB.prepare(
      'SELECT plan FROM tenants WHERE id = ?'
    ).bind(user.tenantId).first();

    if (tenant?.plan === 'free' && script.user_id !== user.id) {
      await env.DB.prepare(
        'INSERT INTO daily_usage (id, tenant_id, usage_date, daily_limit) VALUES (?, ?, ?, ?) ON CONFLICT(tenant_id, usage_date) DO NOTHING'
      ).bind(uuid(), user.tenantId, today, DAILY_LIMITS.free).run();

      const usage = await env.DB.prepare(
        'SELECT bonus_earned FROM daily_usage WHERE tenant_id = ? AND usage_date = ?'
      ).bind(user.tenantId, today).first();

      const currentBonus = usage?.bonus_earned || 0;
      if (currentBonus < MAX_BONUS_PER_DAY) {
        await env.DB.prepare(
          'UPDATE daily_usage SET bonus_earned = bonus_earned + 1 WHERE tenant_id = ? AND usage_date = ?'
        ).bind(user.tenantId, today).run();

        await env.DB.prepare(
          'INSERT INTO contribution_log (id, tenant_id, user_id, script_id, action, bonus_tokens) VALUES (?, ?, ?, ?, ?, ?)'
        ).bind(uuid(), user.tenantId, script.user_id, scriptId, 'reused_by_teammate', 1).run();
      }
    }

    // Check library qualification (reuse count may have triggered it)
    await checkAndContributeToLibrary(env, scriptId, user.tenantId);

    return json({
      success: true,
      script: {
        id: script.id,
        scene: script.scene,
        channel: script.channel,
        customer_msg: script.customer_msg,
        generated_text: script.generated_text,
        product_keyword: script.product_keyword,
      },
    });
  } catch (e) {
    console.error('Reuse error:', e);
    return error('REUSE_FAILED', 'Failed to reuse script', 500);
  }
}

// ==========================================
// Check and contribute script to industry library
// ==========================================
async function checkAndContributeToLibrary(env, scriptId, tenantId) {
  try {
    const script = await env.DB.prepare(
      'SELECT * FROM scripts WHERE id = ? AND tenant_id = ?'
    ).bind(scriptId, tenantId).first();

    if (!script) return;
    if (script.contributed_to_library) return;

    // Qualification: positive outcome + reused >= 2 times OR deal_closed
    const shouldContribute =
      script.usage_outcome === 'deal_closed' ||
      (['replied', 'meeting_booked'].includes(script.usage_outcome) && (script.reused_count || 0) >= 2);

    if (!shouldContribute) return;

    // Insert into library
    await env.DB.prepare(`
      INSERT INTO industry_library (id, industry_code, industry_sub, product_keyword, scene, channel, script_text, usage_outcome, source_tenant_id, quality_score, included_count, country, customer_type, purpose)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      uuid(),
      script.industry_code || 'unknown',
      script.industry_sub || 'unknown',
      script.product_keyword,
      script.scene,
      script.channel,
      script.generated_text,
      script.usage_outcome,
      script.tenant_id,
      script.usage_outcome === 'deal_closed' ? 5.0 : (script.reused_count || 0) * 0.5 + 1.0,
      script.country || null, script.customer_type || null, script.purpose || null,
      1
    ).run();

    // Mark as contributed
    await env.DB.prepare(
      'UPDATE scripts SET contributed_to_library = 1 WHERE id = ?'
    ).bind(scriptId).run();
  } catch (e) {
    console.error('Library contribution error:', e);
    // Non-critical, don't fail the request
  }
}

// ==========================================
// GET /api/scripts/templates
// ==========================================
async function handleTemplates(request, env, user) {
  const lang = detectLang(request);
  const sceneLabels = getSceneLabels(lang);
  const channelLabels = getChannelLabels(lang);

  const scenes = Object.entries(sceneLabels).map(([value, label]) => ({ value, label }));
  const channels = Object.entries(channelLabels).map(([value, label]) => ({ value, label }));

  return json({ scenes, channels });
}

// ==========================================
// POST /api/scripts/:id/rate
// ==========================================
async function handleRate(request, env, user, scriptId) {
  try {
    const body = await request.json();
    const { rating } = body;
    if (!rating || rating < 1 || rating > 5) {
      return error('INVALID_RATING', 'Rating must be 1-5', 400);
    }
    const result = await env.DB.prepare(
      'UPDATE scripts SET rating = ? WHERE id = ? AND tenant_id = ?'
    ).bind(rating, scriptId, user.tenantId).run();
    if (result.changes === 0) return error('NOT_FOUND', 'Script not found', 404);
    return json({ success: true, rating });
  } catch (e) {
    return error('RATE_FAILED', 'Failed to rate script', 500);
  }
}

// ==========================================
// POST /api/scripts/:id/favorite
// ==========================================
async function handleFavorite(request, env, user, scriptId) {
  try {
    const body = await request.json();
    const { is_favorite } = body;
    const result = await env.DB.prepare(
      'UPDATE scripts SET is_favorite = ? WHERE id = ? AND tenant_id = ?'
    ).bind(is_favorite ? 1 : 0, scriptId, user.tenantId).run();
    if (result.changes === 0) return error('NOT_FOUND', 'Script not found', 404);
    return json({ success: true, is_favorite: !!is_favorite });
  } catch (e) {
    return error('FAVORITE_FAILED', 'Failed to update favorite', 500);
  }
}

// ==========================================
// POST /api/scripts/:id/share
// ==========================================
async function handleShare(request, env, user, scriptId) {
  try {
    const result = await env.DB.prepare(
      'UPDATE scripts SET is_shared = 1 WHERE id = ? AND tenant_id = ?'
    ).bind(scriptId, user.tenantId).run();
    if (result.changes === 0) return error('NOT_FOUND', 'Script not found', 404);
    return json({ success: true, is_shared: true });
  } catch (e) {
    return error('SHARE_FAILED', 'Failed to share script', 500);
  }
}

// ==========================================
// Helpers
// ==========================================
function getLanguageName(code) {
  const names = {
    zh: 'Chinese (中文)', en: 'English', es: 'Spanish (Español)',
    fr: 'French (Français)', ar: 'Arabic (العربية)', ru: 'Russian (Русский)',
    pt: 'Portuguese (Português)', de: 'German (Deutsch)',
    ja: 'Japanese (日本語)', ko: 'Korean (한국어)',
    hi: 'Hindi (हिन्दी)', th: 'Thai (ไทย)', vi: 'Vietnamese (Tiếng Việt)',
    id: 'Indonesian (Bahasa Indonesia)', tr: 'Turkish (Türkçe)',
  };
  return names[code] || code;
}

function getIndustryName(code, sub) {
  if (!code || !sub) return null;
  const cat = industries.categories.find(c => c.code === code);
  if (!cat) return null;
  const subCat = cat.subs.find(s => s.code === sub);
  if (!subCat) return cat.name_zh;
  return `${cat.name_zh} - ${subCat.name_zh}`;
}

async function getStats(env, tenantId, todayStr) {
  const usage = await env.DB.prepare(
    'SELECT * FROM daily_usage WHERE tenant_id = ? AND usage_date = ?'
  ).bind(tenantId, todayStr).first();

  const effectiveLimit = (usage?.daily_limit || 20) + (usage?.bonus_earned || 0);
  return {
    scripts_generated: usage?.scripts_generated || 0,
    bonus_earned: usage?.bonus_earned || 0,
    daily_limit: usage?.daily_limit || 20,
    effective_limit: effectiveLimit,
    remaining: Math.max(0, effectiveLimit - (usage?.scripts_generated || 0)),
  };
}
