// ==========================================
// Executive Routes — AI 销售总监 (Phase 7)
// Natural language Q&A for business owners
// ==========================================

import { uuid, now, json, error } from '../utils.js';

const SCHEMA_CONTEXT = `Available database tables and key columns for generating SQL:

1. scripts: id, tenant_id, user_id, scene, channel, customer_msg, generated_text, industry_code, industry_sub, product_keyword, country, customer_type, purpose, customer_company, rating, usage_outcome, created_at
   - scene values: 'analysis', 'icebreaking', 'followup', 'quotation', 'closing', 'nurturing'
   - channel values: 'email', 'whatsapp', 'linkedin', 'phone', 'wechat'
   - rating: 1-5 rating from user
   - usage_outcome: 'replied', 'converted', 'lost', 'pending'
   
2. users: id, tenant_id, name, email, role, status, created_at
   - role: 'admin', 'manager', 'member'

3. quotations: id, tenant_id, user_id, customer_company, customer_country, product_name, quantity, unit_price, total_price, currency, incoterm, profit_margin, status, created_at
   - status: 'draft', 'sent', 'accepted', 'rejected'

4. followup_state: id, tenant_id, lead_email, lead_company, current_stage, status, next_action_at, created_at

5. pipeline_leads: id, company, domain, country, grade, score, status, created_at

6. products: id, tenant_id, name, sku, unit_cost, packaging_cost, moq

Always use tenant_id filter. Use DATE(created_at) for date grouping. Use COUNT(*) for counts, AVG(rating) for averages.`;

export async function handleExecutiveRoutes(request, env, user, path, method) {
  // POST /api/executive/ask — Natural language question
  if (path === '/api/executive/ask' && method === 'POST') {
    return handleAsk(request, env, user);
  }
  // GET /api/executive/health — Business health report
  if (path === '/api/executive/health' && method === 'GET') {
    return handleHealth(request, env, user);
  }
  // POST /api/executive/recommend — AI business recommendations
  if (path === '/api/executive/recommend' && method === 'POST') {
    return handleRecommend(request, env, user);
  }
  return null;
}

async function handleAsk(request, env, user) {
  try {
    const body = await request.json();
    const { question } = body;

    if (!question || question.trim().length < 3) {
      return error('MISSING_QUESTION', 'Please provide a question', 400);
    }

    // Get tenant context
    const tenant = await env.DB.prepare(
      'SELECT name, industry_code, industry_sub, product_keyword FROM tenants WHERE id = ?'
    ).bind(user.tenantId).first();

    // Step 1: LLM analyzes the question and generates SQL
    const analysisPrompt = `You are a B2B sales analytics assistant for ${tenant?.name || 'a company'}${tenant?.industry_sub ? ' in ' + tenant.industry_sub : ''}.
    
User question: "${question}"

${SCHEMA_CONTEXT}

Generate a SQLite query to answer this question for tenant_id = '${user.tenantId}'.
Return valid JSON ONLY (no markdown):
{
  "sql_query": "the SQL query string",
  "explanation": "what this query does in plain language"
}`;

    const analysisResp = await env.AI.run('@cf/meta/llama-3.2-3b-instruct', {
      messages: [
        { role: 'system', content: 'You generate SQL queries for business analytics. Output valid JSON only.' },
        { role: 'user', content: analysisPrompt }
      ],
      temperature: 0.1,
      max_tokens: 512,
    });

    let analysisText = analysisResp.response || analysisResp.choices?.[0]?.message?.content || '{}';
    analysisText = analysisText.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    let sqlData = { sql_query: '', explanation: '' };
    try { sqlData = JSON.parse(analysisText); } catch (e) {
      // Fallback: use a default query
      sqlData = {
        sql_query: `SELECT scene, COUNT(*) as count FROM scripts WHERE tenant_id = '${user.tenantId}' GROUP BY scene ORDER BY count DESC LIMIT 10`,
        explanation: 'Showing script counts by scene type'
      };
    }

    if (!sqlData.sql_query) {
      sqlData.sql_query = `SELECT scene, COUNT(*) as count FROM scripts WHERE tenant_id = '${user.tenantId}' GROUP BY scene ORDER BY count DESC LIMIT 10`;
    }

    // Step 2: Execute the SQL
    let queryResult = null;
    let queryError = null;
    try {
      // Basic SQL injection protection: only allow SELECT queries
      if (!/^\s*SELECT\b/i.test(sqlData.sql_query.trim())) {
        throw new Error('Only SELECT queries are allowed');
      }
      const { results } = await env.DB.prepare(sqlData.sql_query).all();
      queryResult = results || [];
    } catch (e) {
      queryError = e.message;
      // Fallback: return basic stats
      const { results } = await env.DB.prepare(
        `SELECT scene, COUNT(*) as count FROM scripts WHERE tenant_id = ? GROUP BY scene ORDER BY count DESC LIMIT 10`
      ).bind(user.tenantId).all();
      queryResult = results || [];
    }

    // Step 3: LLM generates the final answer
    const resultStr = JSON.stringify(queryResult).substring(0, 2000);
    const answerPrompt = `Given this question: "${question}"

And this data from the database: ${resultStr}

Generate a clear, insightful business answer in Chinese. Keep it 3-5 sentences. Include specific numbers when available.
Format as JSON (no markdown):
{
  "answer": "your analysis in Chinese",
  "key_insight": "one sentence key takeaway",
  "confidence": "high|medium|low",
  "next_question_hint": "a suggested follow-up question"
}`;

    const answerResp = await env.AI.run('@cf/meta/llama-3.2-3b-instruct', {
      messages: [
        { role: 'system', content: 'You are a B2B sales analytics expert. Answer in Chinese. Be concise and data-driven.' },
        { role: 'user', content: answerPrompt }
      ],
      temperature: 0.3,
      max_tokens: 512,
    });

    let answerText = answerResp.response || answerResp.choices?.[0]?.message?.content || '{}';
    answerText = answerText.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    let answerData = { answer: '', key_insight: '', confidence: 'medium', next_question_hint: '' };
    try { answerData = JSON.parse(answerText); } catch (e) {
      answerData = { answer: answerText.substring(0, 500), key_insight: '', confidence: 'low', next_question_hint: '' };
    }

    return json({
      question,
      sql_used: sqlData.sql_query,
      explanation: sqlData.explanation,
      data: queryResult,
      answer: answerData.answer || answerText.substring(0, 500),
      key_insight: answerData.key_insight,
      confidence: answerData.confidence,
      next_question_hint: answerData.next_question_hint,
      tenant: tenant?.name || '',
    });
  } catch (e) {
    return error('EXECUTIVE_ERROR', e.message, 500);
  }
}

async function handleRecommend(request, env, user) {
  try {
    const tid = user.tenantId;

    // Get current metrics
    const [scriptsData, usersData, quotesData, recentWeek] = await Promise.all([
      env.DB.prepare("SELECT scene, COUNT(*) as n, AVG(rating) as avg_r FROM scripts WHERE tenant_id = ? GROUP BY scene ORDER BY n DESC").bind(tid).all(),
      env.DB.prepare("SELECT COUNT(*) as total, SUM(CASE WHEN created_at >= DATE('now', '-7 days') THEN 1 ELSE 0 END) as active FROM users WHERE tenant_id = ? AND status = 'active'").bind(tid).first(),
      env.DB.prepare("SELECT COUNT(*) as total, SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) as won FROM quotations WHERE tenant_id = ?").bind(tid).first(),
      env.DB.prepare("SELECT DATE(created_at) as day, COUNT(*) as n FROM scripts WHERE tenant_id = ? AND created_at >= DATE('now', '-14 days') GROUP BY day ORDER BY day").bind(tid).all(),
    ]);

    const scripts = scriptsData?.results || [];
    const weekData = recentWeek?.results || [];
    const week1 = weekData.slice(-7).reduce((s, d) => s + (d.n || 0), 0);
    const week2 = weekData.slice(-14, -7).reduce((s, d) => s + (d.n || 0), 0);
    const trend = week1 > week2 ? 'up' : week1 < week2 ? 'down' : 'stable';

    const context = {
      total_scripts: scripts.reduce((s, r) => s + (r.n || 0), 0),
      scenes: scripts.map(r => r.scene + ':' + (r.n || 0)).join(', '),
      team_members: usersData?.total || 0,
      active_members: usersData?.active || 0,
      quotes_total: quotesData?.total || 0,
      quotes_won: quotesData?.won || 0,
      activity_trend: trend,
      weekly_avg: Math.round(week1 / 7),
    };

    const prompt = `As a B2B sales coach, analyze this company's data and give 3 actionable recommendations.

Data: ${JSON.stringify(context, null, 2)}

Return valid JSON ONLY (no markdown):
{
  "summary": "one sentence overall assessment in Chinese",
  "recommendations": [
    {
      "priority": "high|medium|low",
      "action": "specific action in Chinese",
      "expected_impact": "what would happen if done",
      "difficulty": "easy|medium|hard"
    }
  ],
  "focus_area": "the single most important thing to work on"
}`;

    const aiResp = await env.AI.run('@cf/meta/llama-3.2-3b-instruct', {
      messages: [
        { role: 'system', content: 'You are a B2B sales coach. Give actionable data-driven advice. Output JSON only.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.3,
      max_tokens: 512,
    });

    let text = aiResp.response || aiResp.choices?.[0]?.message?.content || '{}';
    text = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    let result = { summary: '', recommendations: [], focus_area: '' };
    try { result = JSON.parse(text); } catch (e) {
      result.summary = 'Based on your data analysis, recommendations are being generated.';
    }

    return json({
      context,
      ...result,
    });
  } catch (e) {
    return error('RECOMMEND_ERROR', e.message, 500);
  }
}

async function handleHealth(request, env, user) {
  try {
    const tid = user.tenantId;

    const [activeUsers, totalScripts, avgRating, totalCountries, recentScripts, quoteStats] = await Promise.all([
      env.DB.prepare("SELECT COUNT(DISTINCT user_id) as n FROM scripts WHERE tenant_id = ? AND created_at >= DATE('now', '-30 days')").bind(tid).first(),
      env.DB.prepare('SELECT COUNT(*) as n FROM scripts WHERE tenant_id = ?').bind(tid).first(),
      env.DB.prepare("SELECT AVG(rating) as avg_r FROM scripts WHERE tenant_id = ? AND rating > 0").bind(tid).first(),
      env.DB.prepare("SELECT COUNT(DISTINCT country) as n FROM scripts WHERE tenant_id = ? AND country IS NOT NULL AND country != ''").bind(tid).first(),
      env.DB.prepare("SELECT DATE(created_at) as day, COUNT(*) as n FROM scripts WHERE tenant_id = ? AND created_at >= DATE('now', '-14 days') GROUP BY day ORDER BY day").bind(tid).all(),
      env.DB.prepare("SELECT status, COUNT(*) as n FROM quotations WHERE tenant_id = ? GROUP BY status").bind(tid).all(),
    ]);

    // Detect trends
    const recent = recentScripts?.results || [];
    const trend = recent.length >= 7 ? 
      (recent.slice(-7).reduce((s, d) => s + (d.n || 0), 0) / 7) :
      0;

    const alerts = [];
    if (!recent.length) alerts.push('No script activity in 14 days');
    if ((totalScripts?.n || 0) === 0) alerts.push('No scripts have been created yet');
    if ((avgRating?.avg_r || 3) < 3) alerts.push('Average script quality rating needs improvement');

    return json({
      status: alerts.length === 0 ? 'healthy' : 'attention_needed',
      metrics: {
        active_users_last_30d: activeUsers?.n || 0,
        total_scripts: totalScripts?.n || 0,
        avg_rating: avgRating?.avg_r ? Math.round(avgRating.avg_r * 10) / 10 : 0,
        countries_covered: totalCountries?.n || 0,
        weekly_activity_rate: Math.round(trend),
        recent_days: recent,
      },
      quotations: {
        by_status: quoteStats?.results || [],
      },
      alerts,
      generated_at: now(),
    });
  } catch (e) {
    return error('HEALTH_ERROR', e.message, 500);
  }
}
