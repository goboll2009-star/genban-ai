// ==========================================
// Growth Routes — AI 增长顾问 (Phase 3)
// 产品维度 / 客户维度 / 渠道维度分析
// ==========================================

import { json, error, detectLang, uuid, now } from '../utils.js';

export async function handleGrowthRoutes(request, env, user, path, method) {
  // Only admin and manager can access
  if (user.role !== 'admin' && user.role !== 'manager') {
    return error('FORBIDDEN', 'Only admins and managers can access growth insights', 403);
  }

  // GET /api/growth/overview — all 3 dimensions summary
  if (path === '/api/growth/overview' && method === 'GET') {
    return handleOverview(request, env, user);
  }

  // GET /api/growth/product — product dimension detail
  if (path === '/api/growth/product' && method === 'GET') {
    return handleProductInsights(request, env, user);
  }

  // GET /api/growth/customer — customer dimension detail
  if (path === '/api/growth/customer' && method === 'GET') {
    return handleCustomerInsights(request, env, user);
  }

  // GET /api/growth/channel — channel dimension detail
  if (path === '/api/growth/channel' && method === 'GET') {
    return handleChannelInsights(request, env, user);
  }

  // POST /api/growth/refresh — force regenerate insights
  if (path === '/api/growth/refresh' && method === 'POST') {
    return handleRefresh(request, env, user);
  }

  // GET /api/growth/insights — list stored insights
  if (path === '/api/growth/insights' && method === 'GET') {
    return handleListInsights(request, env, user);
  }

  return null;
}

// ==========================================
// GET /api/growth/overview
// ==========================================
async function handleOverview(request, env, user) {
  try {
    const tenantId = user.tenantId;

    const productData = await collectProductData(env, tenantId);
    const customerData = await collectCustomerData(env, tenantId);
    const channelData = await collectChannelData(env, tenantId);

    // Get latest stored insights
    const { results: insights } = await env.DB.prepare(`
      SELECT * FROM growth_insights
      WHERE tenant_id = ? AND insight_type = 'overview'
      ORDER BY generated_at DESC LIMIT 1
    `).bind(tenantId).all();

    const lang = detectLang(request);

    const summary = {
      product: {
        total_scripts: productData.totalScripts,
        top_scenes: productData.topScenes,
        avg_rating: productData.avgRating,
      },
      customer: {
        active_users: customerData.activeUsers,
        user_engagement: customerData.userEngagement,
        top_performers: customerData.topPerformers,
      },
      channel: {
        channel_breakdown: channelData.channelBreakdown,
        best_channel: channelData.bestChannel,
        growth_channel: channelData.growthChannel,
      },
      ai_summary: insights?.[0]?.description || null,
    };

    return json(summary);
  } catch (e) {
    console.error('Growth overview error:', e);
    return error('GROWTH_OVERVIEW_FAILED', 'Failed to load growth overview', 500);
  }
}

// ==========================================
// GET /api/growth/product — Product Analysis
// ==========================================
async function handleProductInsights(request, env, user) {
  const url = new URL(request.url);
  const period = url.searchParams.get('period') || '30d';
  const days = period === '7d' ? 7 : period === '90d' ? 90 : 30;

  try {
    const tenantId = user.tenantId;
    const data = await collectProductData(env, tenantId, days);

    // Build the data snapshot for AI analysis
    const promptContext = `
产品维度分析数据（最近 ${days} 天）：

- 总话术生成量：${data.totalScripts} 条
- 平均评分：${data.avgRating ? data.avgRating.toFixed(1) : 'N/A'}/5
- 场景分布：
${data.topScenes.map(s => `  - ${s.scene}: ${s.count}条 (${s.pct}%)`).join('\n')}
- 知识库文档：${data.totalDocs} 篇 (已就绪 ${data.readyDocs})
- 训练完成：${data.completedTrainings} 次，均分 ${data.trainingAvgScore ? data.trainingAvgScore.toFixed(1) : 'N/A'}
`;

    // Try AI analysis
    let aiAnalysis = null;
    try {
      const aiResp = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
        messages: [
          { role: 'system', content: `你是一个B2B销售增长顾问。基于以下产品维度的数据，给出3条可执行的增长建议。

数据：
${promptContext}

请用JSON格式回复（不要markdown标记）：
{
  "summary": "一句话总结产品表现（20字以内）",
  "insights": [
    {"title": "洞察标题", "description": "可执行的建议（50字以内）", "priority": 1},
    {"title": "洞察标题", "description": "可执行的建议（50字以内）", "priority": 2},
    {"title": "洞察标题", "description": "可执行的建议（50字以内）", "priority": 3}
  ]
}` },
          { role: 'user', content: '请分析产品数据并给出建议。' }
        ],
        temperature: 0.4,
        max_tokens: 500,
      });
      const text = (aiResp.response || aiResp.choices?.[0]?.message?.content || '').trim();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) aiAnalysis = JSON.parse(jsonMatch[0]);
    } catch (e) { /* ignore */ }

    return json({
      period: `${days}d`,
      data: {
        total_scripts: data.totalScripts,
        avg_rating: data.avgRating,
        scenes: data.topScenes,
        knowledge: { total: data.totalDocs, ready: data.readyDocs },
        training: { completed: data.completedTrainings, avg_score: data.trainingAvgScore },
      },
      ai_analysis: aiAnalysis,
    });
  } catch (e) {
    console.error('Product insights error:', e);
    return error('PRODUCT_INSIGHTS_FAILED', 'Failed to load product insights', 500);
  }
}

// ==========================================
// GET /api/growth/customer — Customer Analysis
// ==========================================
async function handleCustomerInsights(request, env, user) {
  const url = new URL(request.url);
  const period = url.searchParams.get('period') || '30d';

  try {
    const tenantId = user.tenantId;
    const data = await collectCustomerData(env, tenantId);

    const promptContext = `
客户维度分析数据：

- 活跃用户：${data.activeUsers} 人
- 用户参与详情：
${data.userEngagement.map(u => `  - ${u.name}: ${u.scripts}条话术, 评分${u.avgRating}, ${u.lastActive || '无活动'}`).join('\n')}
- 本周新增话术：${data.scriptsThisWeek}
- 训练活跃度：${data.trainingsThisWeek} 次
`;

    let aiAnalysis = null;
    try {
      const aiResp = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
        messages: [
          { role: 'system', content: `你是一个B2B销售团队教练。基于以下客户/团队维度的数据，给出3条可执行的建议。

数据：
${promptContext}

请用JSON格式回复：
{
  "summary": "团队状态一句话总结（20字以内）",
  "insights": [
    {"title": "洞察标题", "description": "可执行的建议（50字以内）", "priority": 1},
    {"title": "洞察标题", "description": "可执行的建议（50字以内）", "priority": 2},
    {"title": "洞察标题", "description": "可执行的建议（50字以内）", "priority": 3}
  ]
}` },
          { role: 'user', content: '请分析团队数据并给出建议。' }
        ],
        temperature: 0.4,
        max_tokens: 500,
      });
      const text = (aiResp.response || aiResp.choices?.[0]?.message?.content || '').trim();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) aiAnalysis = JSON.parse(jsonMatch[0]);
    } catch (e) { /* ignore */ }

    return json({
      data: {
        active_users: data.activeUsers,
        user_engagement: data.userEngagement,
        top_performers: data.topPerformers,
        scripts_this_week: data.scriptsThisWeek,
        trainings_this_week: data.trainingsThisWeek,
      },
      ai_analysis: aiAnalysis,
    });
  } catch (e) {
    console.error('Customer insights error:', e);
    return error('CUSTOMER_INSIGHTS_FAILED', 'Failed to load customer insights', 500);
  }
}

// ==========================================
// GET /api/growth/channel — Channel Analysis
// ==========================================
async function handleChannelInsights(request, env, user) {
  try {
    const tenantId = user.tenantId;
    const data = await collectChannelData(env, tenantId);

    const promptContext = `
渠道维度分析数据：

- 渠道分布：
${data.channelBreakdown.map(c => `  - ${c.channel}: ${c.count}条 (${c.pct}%), 平均评分${c.avgRating}`).join('\n')}
- 最优渠道：${data.bestChannel?.channel || 'N/A'} (${data.bestChannel?.count || 0}条)
- 增长渠道：${data.growthChannel?.channel || 'N/A'} (环比+${data.growthChannel?.growth || 0}%)
`;

    let aiAnalysis = null;
    try {
      const aiResp = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
        messages: [
          { role: 'system', content: `你是一个B2B渠道策略顾问。基于以下渠道维度的数据，给出3条可执行的建议。

数据：
${promptContext}

请用JSON格式回复：
{
  "summary": "渠道表现一句话总结（20字以内）",
  "insights": [
    {"title": "洞察标题", "description": "可执行的建议（50字以内）", "priority": 1},
    {"title": "洞察标题", "description": "可执行的建议（50字以内）", "priority": 2},
    {"title": "洞察标题", "description": "可执行的建议（50字以内）", "priority": 3}
  ]
}` },
          { role: 'user', content: '请分析渠道数据并给出建议。' }
        ],
        temperature: 0.4,
        max_tokens: 500,
      });
      const text = (aiResp.response || aiResp.choices?.[0]?.message?.content || '').trim();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) aiAnalysis = JSON.parse(jsonMatch[0]);
    } catch (e) { /* ignore */ }

    return json({
      data: {
        channel_breakdown: data.channelBreakdown,
        best_channel: data.bestChannel,
        growth_channel: data.growthChannel,
      },
      ai_analysis: aiAnalysis,
    });
  } catch (e) {
    console.error('Channel insights error:', e);
    return error('CHANNEL_INSIGHTS_FAILED', 'Failed to load channel insights', 500);
  }
}

// ==========================================
// POST /api/growth/refresh — Force regenerate + save
// ==========================================
async function handleRefresh(request, env, user) {
  try {
    const tenantId = user.tenantId;
    const body = await request.json().catch(() => ({}));
    const dimensions = body.dimensions || ['product', 'customer', 'channel'];

    let saved = 0;
    const results = {};

    for (const dim of dimensions) {
      let data, category;
      if (dim === 'product') {
        data = await collectProductData(env, tenantId);
        category = 'product';
      } else if (dim === 'customer') {
        data = await collectCustomerData(env, tenantId);
        category = 'customer';
      } else if (dim === 'channel') {
        data = await collectChannelData(env, tenantId);
        category = 'channel';
      } else continue;

      // Generate insight summary via LLM
      const summaryText = await generateInsightSummary(env, dim, data);

      // Save to growth_insights
      const insightId = uuid();
      await env.DB.prepare(`
        INSERT INTO growth_insights (id, tenant_id, insight_type, category, title, description, priority, data_snapshot)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        insightId, tenantId, dim, category,
        `${getDimLabel(dim)}分析`,
        summaryText,
        2,
        JSON.stringify(data)
      ).run();

      results[dim] = { id: insightId, summary: summaryText };
      saved++;
    }

    return json({ saved, results });
  } catch (e) {
    console.error('Growth refresh error:', e);
    return error('REFRESH_FAILED', 'Failed to refresh insights', 500);
  }
}

// ==========================================
// GET /api/growth/insights — List stored insights
// ==========================================
async function handleListInsights(request, env, user) {
  const url = new URL(request.url);
  const category = url.searchParams.get('category'); // product/customer/channel
  const limit = parseInt(url.searchParams.get('limit') || '10', 10);

  try {
    let query = 'SELECT * FROM growth_insights WHERE tenant_id = ?';
    const params = [user.tenantId];

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    query += ' ORDER BY generated_at DESC LIMIT ?';
    params.push(limit);

    const { results } = await env.DB.prepare(query).bind(...params).all();

    return json({
      insights: (results || []).map(r => ({
        id: r.id,
        type: r.insight_type,
        category: r.category,
        title: r.title,
        description: r.description,
        priority: r.priority,
        generated_at: r.generated_at,
      })),
    });
  } catch (e) {
    console.error('List insights error:', e);
    return error('LIST_INSIGHTS_FAILED', 'Failed to list insights', 500);
  }
}

// ==========================================
// Data Collectors
// ==========================================

async function collectProductData(env, tenantId, days = 30) {
  const since = new Date();
  since.setDate(since.getDate() - days);
  const sinceStr = since.toISOString().split('T')[0] + ' 00:00:00';

  // Total scripts in period
  const { totalScripts } = await env.DB.prepare(`
    SELECT COUNT(*) as totalScripts FROM scripts
    WHERE tenant_id = ? AND created_at >= ?
  `).bind(tenantId, sinceStr).first();

  // Avg rating
  const { avgRating } = await env.DB.prepare(`
    SELECT AVG(rating) as avgRating FROM scripts
    WHERE tenant_id = ? AND rating > 0 AND created_at >= ?
  `).bind(tenantId, sinceStr).first();

  // Scene breakdown
  const { results: topScenes } = await env.DB.prepare(`
    SELECT scene, COUNT(*) as count
    FROM scripts WHERE tenant_id = ? AND created_at >= ?
    GROUP BY scene ORDER BY count DESC
  `).bind(tenantId, sinceStr).all();

  const total = totalScripts || 1;
  const scenesWithPct = (topScenes || []).map(s => ({
    scene: s.scene,
    count: s.count,
    pct: Math.round(s.count / total * 100),
  }));

  // Knowledge docs
  const { totalDocs } = await env.DB.prepare(`
    SELECT COUNT(*) as totalDocs FROM knowledge_docs WHERE tenant_id = ?
  `).bind(tenantId).first();

  const { readyDocs } = await env.DB.prepare(`
    SELECT COUNT(*) as readyDocs FROM knowledge_docs WHERE tenant_id = ? AND status = 'ready'
  `).bind(tenantId).first();

  // Training stats
  const { completedTrainings } = await env.DB.prepare(`
    SELECT COUNT(*) as cnt FROM training_sessions
    WHERE tenant_id = ? AND status = 'completed' AND completed_at >= ?
  `).bind(tenantId, sinceStr).first();

  const { trainingAvgScore } = await env.DB.prepare(`
    SELECT AVG(score_overall) as avg FROM training_sessions
    WHERE tenant_id = ? AND status = 'completed' AND completed_at >= ?
  `).bind(tenantId, sinceStr).first();

  return {
    totalScripts: totalScripts || 0,
    avgRating: avgRating || 0,
    topScenes: scenesWithPct,
    totalDocs: totalDocs || 0,
    readyDocs: readyDocs || 0,
    completedTrainings: completedTrainings?.cnt || 0,
    trainingAvgScore: trainingAvgScore?.avg || 0,
  };
}

async function collectCustomerData(env, tenantId) {
  const weekStart = getWeekStart();
  const today = new Date().toISOString().split('T')[0] + ' 00:00:00';

  // Active users this week
  const { activeUsers } = await env.DB.prepare(`
    SELECT COUNT(DISTINCT user_id) as cnt FROM scripts
    WHERE tenant_id = ? AND created_at >= ?
  `).bind(tenantId, weekStart).first();

  // User engagement (this week)
  const { results: userEngagement } = await env.DB.prepare(`
    SELECT u.id, u.name, COUNT(s.id) as scripts, AVG(s.rating) as avg_rating, MAX(s.created_at) as last_active
    FROM users u LEFT JOIN scripts s ON u.id = s.user_id AND s.created_at >= ?
    WHERE u.tenant_id = ? AND u.status = 'active'
    GROUP BY u.id, u.name ORDER BY scripts DESC
  `).bind(weekStart, tenantId).all();

  // Scripts this week
  const { scriptsThisWeek } = await env.DB.prepare(`
    SELECT COUNT(*) as cnt FROM scripts WHERE tenant_id = ? AND created_at >= ?
  `).bind(tenantId, weekStart).first();

  // Trainings this week
  const { trainingsThisWeek } = await env.DB.prepare(`
    SELECT COUNT(*) as cnt FROM training_sessions WHERE tenant_id = ? AND created_at >= ?
  `).bind(tenantId, weekStart).first();

  // Top performers (all time)
  const { results: topPerformers } = await env.DB.prepare(`
    SELECT u.name, COUNT(s.id) as total, AVG(s.rating) as avg_rating
    FROM users u JOIN scripts s ON u.id = s.user_id
    WHERE u.tenant_id = ? AND u.status = 'active'
    GROUP BY u.name ORDER BY total DESC LIMIT 5
  `).bind(tenantId).all();

  return {
    activeUsers: activeUsers?.cnt || 0,
    userEngagement: (userEngagement || []).map(u => ({
      name: u.name,
      scripts: u.scripts || 0,
      avgRating: u.avg_rating ? Math.round(u.avg_rating * 10) / 10 : 0,
      lastActive: u.last_active || null,
    })),
    topPerformers: topPerformers || [],
    scriptsThisWeek: scriptsThisWeek?.cnt || 0,
    trainingsThisWeek: trainingsThisWeek?.cnt || 0,
  };
}

async function collectChannelData(env, tenantId) {
  const days30 = new Date();
  days30.setDate(days30.getDate() - 30);
  const sinceStr = days30.toISOString().split('T')[0] + ' 00:00:00';

  const { results: channelData } = await env.DB.prepare(`
    SELECT channel, COUNT(*) as count, AVG(rating) as avg_rating
    FROM scripts WHERE tenant_id = ? AND created_at >= ?
    GROUP BY channel ORDER BY count DESC
  `).bind(tenantId, sinceStr).all();

  const total = (channelData || []).reduce((s, c) => s + c.count, 0) || 1;

  const breakdown = (channelData || []).map(c => ({
    channel: c.channel,
    count: c.count,
    pct: Math.round(c.count / total * 100),
    avgRating: c.avg_rating ? Math.round(c.avg_rating * 10) / 10 : 0,
  }));

  // Best channel = highest count
  const bestChannel = breakdown[0] || null;

  // Growth channel = try to find one with momentum
  const days15 = new Date();
  days15.setDate(days15.getDate() - 15);
  const midStr = days15.toISOString().split('T')[0] + ' 00:00:00';

  const { results: recentChannels } = await env.DB.prepare(`
    SELECT channel, COUNT(*) as count
    FROM scripts WHERE tenant_id = ? AND created_at >= ?
    GROUP BY channel ORDER BY count DESC
  `).bind(tenantId, midStr).all();

  const recentMap = {};
  (recentChannels || []).forEach(c => { recentMap[c.channel] = c.count; });

  let growthChannel = null;
  let maxGrowth = -Infinity;
  for (const c of breakdown) {
    const oldAvg = (c.count - (recentMap[c.channel] || 0)) / (30 - 15); // rough
    const newAvg = (recentMap[c.channel] || 0) / 15;
    const growth = oldAvg > 0 ? Math.round((newAvg - oldAvg) / oldAvg * 100) : 0;
    if (growth > maxGrowth) {
      maxGrowth = growth;
      growthChannel = { channel: c.channel, count: recentMap[c.channel] || 0, growth };
    }
  }

  return {
    channelBreakdown: breakdown,
    bestChannel,
    growthChannel,
  };
}

// ==========================================
// Helpers
// ==========================================

async function generateInsightSummary(env, dimension, data) {
  try {
    const prompt = `基于以下${getDimLabel(dimension)}数据，生成一段50字以内的洞察总结：${JSON.stringify(data).substring(0, 500)}`;
    const aiResp = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,
      max_tokens: 100,
    });
    return (aiResp.response || aiResp.choices?.[0]?.message?.content || '暂无洞察').trim();
  } catch (e) {
    return '数据已更新，可查看详细分析';
  }
}

function getDimLabel(dim) {
  const map = { product: '产品维度', customer: '客户维度', channel: '渠道维度' };
  return map[dim] || dim;
}

function getWeekStart() {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(now.setDate(diff));
  return monday.toISOString().split('T')[0] + ' 00:00:00';
}
