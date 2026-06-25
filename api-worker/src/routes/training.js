// ==========================================
// Training Routes — AI 销冠训练系统 (MVP)
// ==========================================
// Minimal MVP: single-session, AI customer simulation + simple feedback
// No 4-dimension scoring, no progress tracking — one LLM call for evaluation

import { uuid, now, json, error, detectLang } from '../utils.js';

// Training scenarios
const SCENARIOS = {
  price_negotiation: {
    zh: { name: '价格谈判', desc: '模拟客户对价格提出异议，练习价格谈判技巧' },
    en: { name: 'Price Negotiation', desc: 'Practice handling price objections from customers' },
  },
  cold_outreach: {
    zh: { name: '冷启动破冰', desc: '模拟与从未接触过的潜在客户进行首次沟通' },
    en: { name: 'Cold Outreach', desc: 'Practice first contact with a cold prospect' },
  },
  objection_handling: {
    zh: { name: '异议处理', desc: '模拟客户对产品质量、交期等提出质疑' },
    en: { name: 'Objection Handling', desc: 'Practice handling quality/delivery objections' },
  },
  closing: {
    zh: { name: '逼单成交', desc: '模拟推进成交，客户犹豫不决的场景' },
    en: { name: 'Closing', desc: 'Practice pushing for deal closure with hesitant customers' },
  },
  followup: {
    zh: { name: '跟进唤醒', desc: '模拟跟进沉默客户，重新激活兴趣' },
    en: { name: 'Follow-up', desc: 'Practice re-engaging silent prospects' },
  },
};

// Customer personas
const PERSONAS = ['价格敏感', '质量导向', '犹豫不决', '专业买手', '友好合作'];
const PERSONAS_EN = ['price_sensitive', 'quality_focused', 'indecisive', 'professional_buyer', 'friendly'];

function pickRandom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

export async function handleTrainingRoutes(request, env, user, path, method) {
  // POST /api/training/start
  if (path === '/api/training/start' && method === 'POST') {
    return handleStart(request, env, user);
  }

  // POST /api/training/:sessionId/respond
  const respondMatch = path.match(/^\/api\/training\/([^\/]+)\/respond$/);
  if (respondMatch && method === 'POST') {
    return handleRespond(request, env, user, respondMatch[1]);
  }

  // GET /api/training/:sessionId/result
  const resultMatch = path.match(/^\/api\/training\/([^\/]+)\/result$/);
  if (resultMatch && method === 'GET') {
    return handleResult(request, env, user, resultMatch[1]);
  }

  // GET /api/training/scenarios
  if (path === '/api/training/scenarios' && method === 'GET') {
    return handleScenarios(request);
  }

  return null;
}

// POST /api/training/start
async function handleStart(request, env, user) {
  const lang = detectLang(request);
  try {
    const body = await request.json();
    const { scenario } = body;

    if (!scenario || !SCENARIOS[scenario]) {
      return error('INVALID_SCENARIO', 'Invalid training scenario', 400);
    }

    const persona = lang === 'zh' ? pickRandom(PERSONAS) : pickRandom(PERSONAS_EN);
    const scenarioInfo = SCENARIOS[scenario][lang] || SCENARIOS[scenario]['en'];

    // Try to enrich with enterprise knowledge
    let knowledgeContext = '';
    try {
      const embeddingResult = await env.AI.run('@cf/baai/bge-base-en-v1.5', {
        text: scenarioInfo.desc,
      });
      const queryVector = embeddingResult.data[0];
      const vectorResults = await env.VECTORIZE_INDEX.query(queryVector, {
        topK: 2,
        namespace: `tenant_${user.tenantId}`,
        returnMetadata: false,
      });
      if (vectorResults.matches?.length > 0) {
        const vectorIds = vectorResults.matches.map(m => m.id);
        const placeholders = vectorIds.map(() => '?').join(',');
        const { results: chunks } = await env.DB.prepare(`
          SELECT chunk_text FROM knowledge_vectors
          WHERE id IN (${placeholders}) AND tenant_id = ?
        `).bind(...vectorIds, user.tenantId).all();
        if (chunks?.length) {
          knowledgeContext = chunks.map(c => c.chunk_text).join('\n');
        }
      }
    } catch (e) { /* ignore */ }

    // Build prompt for AI to generate first customer message
    const systemPrompt = lang === 'zh' ? `
你是一个模拟客户，扮演的角色是：${persona}。
场景：${scenarioInfo.name} — ${scenarioInfo.desc}

${knowledgeContext ? `参考以下企业真实对话风格：\n${knowledgeContext}\n` : ''}

请以客户身份发送第一条消息，开启对话。消息应该：
1. 符合"${persona}"的角色特征
2. 自然、真实，像真正的客户会说的话
3. 长度控制在1-3句话
4. 使用中文
5. 只输出客户的消息，不要加任何标注或说明
` : `
You are simulating a customer with persona: ${persona}.
Scenario: ${scenarioInfo.name} — ${scenarioInfo.desc}

${knowledgeContext ? `Reference the following enterprise conversation style:\n${knowledgeContext}\n` : ''}

Send the first message as the customer to start the conversation. The message should:
1. Match the "${persona}" persona
2. Feel natural and authentic
3. Keep it 1-3 sentences
4. Use ${lang === 'zh' ? 'Chinese' : 'English'}
5. Only output the customer message, no annotations
`;

    let firstMessage = '';
    try {
      const aiResp = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
        messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: '开始对话。' }],
        temperature: 0.85,
        max_tokens: 200,
      });
      firstMessage = aiResp.response || aiResp.choices?.[0]?.message?.content || 
        (lang === 'zh' ? '你好，我对你们的产品有些兴趣，能介绍一下吗？' : 'Hi, I\'m interested in your products. Can you tell me more?');
    } catch (e) {
      firstMessage = lang === 'zh' ? '你好，我对你们的产品有些兴趣，能介绍一下吗？' : 'Hi, I\'m interested in your products. Can you tell me more?';
    }

    // Save session to D1
    const sessionId = uuid();
    await env.DB.prepare(`
      INSERT INTO training_sessions (id, tenant_id, user_id, scenario, status, created_at)
      VALUES (?, ?, ?, ?, 'in_progress', ?)
    `).bind(sessionId, user.tenantId, user.id, scenario, now()).run();

    // Save first customer message
    const msgId = uuid();
    await env.DB.prepare(`
      INSERT INTO training_messages (id, session_id, role, content, created_at)
      VALUES (?, ?, 'customer', ?, ?)
    `).bind(msgId, sessionId, firstMessage, now()).run();

    return json({
      session_id: sessionId,
      scenario,
      persona,
      customer_first_message: firstMessage,
      messages: [{ role: 'customer', content: firstMessage }],
    });
  } catch (e) {
    console.error('Training start error:', e);
    return error('START_FAILED', 'Failed to start training session', 500);
  }
}

// POST /api/training/:sessionId/respond
async function handleRespond(request, env, user, sessionId) {
  try {
    const body = await request.json();
    const { message } = body;

    if (!message?.trim()) {
      return error('EMPTY_MESSAGE', 'Message is required', 400);
    }

    // Verify session ownership
    const session = await env.DB.prepare(`
      SELECT * FROM training_sessions WHERE id = ? AND tenant_id = ? AND user_id = ?
    `).bind(sessionId, user.tenantId, user.id).first();

    if (!session) return error('NOT_FOUND', 'Training session not found', 404);
    if (session.status !== 'in_progress') return error('SESSION_ENDED', 'This session has ended', 400);

    // Get conversation history
    const { results: history } = await env.DB.prepare(`
      SELECT role, content FROM training_messages
      WHERE session_id = ? ORDER BY created_at ASC
    `).bind(sessionId).all();

    // Save user message
    const userMsgId = uuid();
    await env.DB.prepare(`
      INSERT INTO training_messages (id, session_id, role, content, created_at)
      VALUES (?, ?, 'salesperson', ?, ?)
    `).bind(userMsgId, sessionId, message, now()).run();

    // Build LLM context for customer response
    const messages = [
      { role: 'system', content: `你是一个模拟客户。根据之前的对话继续回复。保持角色一致性。回复要自然、真实。控制在1-3句话。只输出客户的消息。` },
    ];
    for (const h of history) {
      messages.push({
        role: h.role === 'customer' ? 'assistant' : 'user',
        content: h.content,
      });
    }
    messages.push({ role: 'user', content: message });

    let customerResponse = '';
    try {
      const aiResp = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
        messages,
        temperature: 0.8,
        max_tokens: 200,
      });
      customerResponse = aiResp.response || aiResp.choices?.[0]?.message?.content || '好的，让我考虑一下。';
    } catch (e) {
      customerResponse = '好的，让我考虑一下。';
    }

    // Save customer response
    const custMsgId = uuid();
    await env.DB.prepare(`
      INSERT INTO training_messages (id, session_id, role, content, created_at)
      VALUES (?, ?, 'customer', ?, ?)
    `).bind(custMsgId, sessionId, customerResponse, now()).run();

    return json({
      session_id: sessionId,
      customer_response: customerResponse,
      message_count: history.length + 2,
      hint: history.length >= 8 ? '对话轮次足够，可以结束训练查看评分' : null,
    });
  } catch (e) {
    console.error('Training respond error:', e);
    return error('RESPOND_FAILED', 'Failed to process response', 500);
  }
}

// GET /api/training/:sessionId/result
async function handleResult(request, env, user, sessionId) {
  const lang = detectLang(request);
  try {
    const session = await env.DB.prepare(`
      SELECT * FROM training_sessions WHERE id = ? AND tenant_id = ? AND user_id = ?
    `).bind(sessionId, user.tenantId, user.id).first();

    if (!session) return error('NOT_FOUND', 'Training session not found', 404);

    // Get conversation
    const { results: messages } = await env.DB.prepare(`
      SELECT role, content FROM training_messages
      WHERE session_id = ? ORDER BY created_at ASC
    `).bind(sessionId).all();

    if (messages.length < 2) {
      return error('TOO_SHORT', 'Not enough conversation to evaluate', 400);
    }

    // Build 4-dimension evaluation prompt
    const conversationText = messages.map(m =>
      `${m.role === 'customer' ? '客户' : '业务员'}: ${m.content}`
    ).join('\n\n');

    const evalSystemPrompt = lang === 'zh' ? `你是一位资深的销售培训教练。请对以下业务员与客户的对话进行4维度精细评估：

对话记录：
${conversationText}

请从以下4个维度逐一评分（每项1-5星，1最差，5最佳）：

1. **回应速度** (score_speed)：业务员回复是否及时、主动、不拖沓？是否抓住了对话节奏？
2. **话术匹配度** (score_match)：话术是否精准匹配客户需求/情景？是否运用了产品知识和行业洞察？
3. **异议处理** (score_objection)：面对客户的质疑/犹豫/反对时，处理是否专业、有说服力？
4. **成交推进力** (score_closing)：是否有效推进了成交节奏？是否在合适时机提出下一步行动？

综合评分 (score_overall) 为4项的平均值（四舍五入到整数）。

另外给出：
- strengths: 做得好的地方（1-2点，50字以内）
- weaknesses: 需要改进的地方（1-2点，50字以内）
- suggestion: 一句话改进建议（30字以内）

请严格用JSON格式回复（不要加markdown代码块标记）：
{
  "score_speed": 4,
  "score_match": 3,
  "score_objection": 3,
  "score_closing": 4,
  "score_overall": 4,
  "strengths": "能够快速抓住客户需求点…",
  "weaknesses": "面对价格异议时缺少有力的价值论证…",
  "suggestion": "当客户提价格时，先确认价值再谈价格"
}
` : `You are a senior sales training coach. Evaluate the following salesperson-customer conversation across 4 dimensions:

Conversation:
${conversationText}

Evaluate across these 4 dimensions (each 1-5 stars, 5=best):

1. **Response Speed** (score_speed): Is the salesperson responsive and proactive? Do they control conversation pace?
2. **Script Matching** (score_match): How well does the script match customer needs? Is product knowledge applied?
3. **Objection Handling** (score_objection): Are objections handled professionally and persuasively?
4. **Closing Momentum** (score_closing): Is the conversation effectively moving toward a close? Are next steps proposed?

Overall score (score_overall) is the rounded average of the 4 dimensions.

Also provide:
- strengths: What was done well (1-2 points, under 100 chars)
- weaknesses: Areas to improve (1-2 points, under 100 chars)
- suggestion: One key improvement tip (under 60 chars)

Reply in strict JSON format (no markdown code fences):
{
  "score_speed": 4,
  "score_match": 3,
  "score_objection": 3,
  "score_closing": 4,
  "score_overall": 4,
  "strengths": "...",
  "weaknesses": "...",
  "suggestion": "..."
}
`;

    const defaultEval = {
      score_speed: 0, score_match: 0, score_objection: 0, score_closing: 0,
      score_overall: 0, strengths: '', weaknesses: '', suggestion: ''
    };
    let evaluation = defaultEval;
    try {
      const aiResp = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
        messages: [
          { role: 'system', content: evalSystemPrompt },
          { role: 'user', content: lang === 'zh' ? '请严格按照JSON格式输出评估结果。' : 'Output the evaluation strictly in JSON format.' }
        ],
        temperature: 0.35,
        max_tokens: 600,
      });
      const text = (aiResp.response || aiResp.choices?.[0]?.message?.content || '').trim();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        evaluation = { ...defaultEval, ...parsed };
        // Ensure integer scores
        ['score_speed', 'score_match', 'score_objection', 'score_closing', 'score_overall'].forEach(k => {
          if (typeof evaluation[k] === 'number') evaluation[k] = Math.round(evaluation[k]);
        });
        // Compute overall if missing
        if (!evaluation.score_overall && evaluation.score_speed) {
          const dims = [evaluation.score_speed, evaluation.score_match, evaluation.score_objection, evaluation.score_closing];
          evaluation.score_overall = Math.round(dims.reduce((a, b) => a + b, 0) / dims.length);
        }
      }
    } catch (e) {
      evaluation = { ...defaultEval, strengths: '对话完成', weaknesses: '评估暂时不可用', suggestion: '多练习，持续改进' };
    }

    // Update session with all 4 dimensions
    await env.DB.prepare(`
      UPDATE training_sessions
      SET status = 'completed',
          score_overall = ?,
          score_speed = ?,
          score_match = ?,
          score_objection = ?,
          score_closing = ?,
          feedback = ?,
          completed_at = ?
      WHERE id = ?
    `).bind(
      evaluation.score_overall,
      evaluation.score_speed,
      evaluation.score_match,
      evaluation.score_objection,
      evaluation.score_closing,
      JSON.stringify(evaluation),
      now(),
      sessionId
    ).run();

    return json({
      session_id: sessionId,
      scores: {
        overall: evaluation.score_overall,
        speed: evaluation.score_speed,
        match: evaluation.score_match,
        objection: evaluation.score_objection,
        closing: evaluation.score_closing,
      },
      strengths: evaluation.strengths,
      weaknesses: evaluation.weaknesses,
      suggestion: evaluation.suggestion,
      messages,
      completed: true,
    });
  } catch (e) {
    console.error('Training result error:', e);
    return error('RESULT_FAILED', 'Failed to evaluate training', 500);
  }
}

// GET /api/training/scenarios
async function handleScenarios(request) {
  const lang = detectLang(request);
  const scenarios = Object.entries(SCENARIOS).map(([key, val]) => {
    const info = val[lang] || val['en'] || val['zh'];
    return { value: key, label: info.name, description: info.desc };
  });
  return json({ scenarios });
}
