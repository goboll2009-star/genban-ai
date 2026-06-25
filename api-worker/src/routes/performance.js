// ==========================================
// Performance Routes — 团队绩效 API (Phase 6)
// Per-user analytics based on scripts table data
// ==========================================

import { json, error } from '../utils.js';

export async function handlePerformanceRoutes(request, env, user, path, method) {
  if (path === '/api/team/performance' && method === 'GET') {
    return handleTeamPerformance(request, env, user);
  }
  // POST /api/team/coach — AI 业务经理：团队绩效分析与教练建议
  if (path === '/api/team/coach' && method === 'POST') {
    return handleTeamCoach(request, env, user);
  }
  return null;
}

async function handleTeamPerformance(request, env, user) {
  try {
    const { results: members } = await env.DB.prepare(`
      SELECT u.id, u.name, u.email, u.role,
        COUNT(s.id) as total_scripts,
        AVG(s.rating) as avg_rating,
        SUM(CASE WHEN s.rating >= 4 THEN 1 ELSE 0 END) as highly_rated,
        COUNT(DISTINCT s.country) as countries_covered,
        MAX(s.created_at) as last_activity
      FROM users u
      LEFT JOIN scripts s ON u.id = s.user_id AND s.tenant_id = u.tenant_id
      WHERE u.tenant_id = ?
      GROUP BY u.id
      ORDER BY total_scripts DESC
    `).bind(user.tenantId).all();

    const { results: teamStats } = await env.DB.prepare(`
      SELECT 
        COUNT(DISTINCT user_id) as active_users,
        COUNT(*) as total_scripts,
        AVG(rating) as team_avg_rating,
        COUNT(DISTINCT country) as total_countries,
        COUNT(DISTINCT scene) as total_scenes,
        COUNT(DISTINCT DATE(created_at)) as active_days
      FROM scripts WHERE tenant_id = ?
    `).bind(user.tenantId).all();

    return json({
      team: teamStats[0] || {},
      members: members || [],
    });
  } catch (e) {
    return error('PERFORMANCE_ERROR', e.message, 500);
  }
}


async function handleTeamCoach(request, env, user) {
  try {
    const { results: members } = await env.DB.prepare(`
      SELECT u.id, u.name, u.email, u.role,
        COUNT(s.id) as total_scripts, AVG(s.rating) as avg_rating,
        SUM(CASE WHEN s.rating >= 4 THEN 1 ELSE 0 END) as highly_rated,
        COUNT(DISTINCT s.country) as countries_covered,
        MAX(s.created_at) as last_activity
      FROM users u LEFT JOIN scripts s ON u.id = s.user_id AND s.tenant_id = u.tenant_id
      WHERE u.tenant_id = ? GROUP BY u.id ORDER BY total_scripts DESC
    `).bind(user.tenantId).all();

    const { results } = await env.DB.prepare(`
      SELECT COUNT(DISTINCT user_id) as active_users, COUNT(*) as total_scripts,
        AVG(rating) as team_avg_rating, COUNT(DISTINCT country) as total_countries
      FROM scripts WHERE tenant_id = ?
    `).bind(user.tenantId).all();
    const teamStats = results?.[0] || {};

    const context = JSON.stringify({ team: teamStats, members: (members||[]).slice(0,5) });
    const prompt = `You are a B2B sales team coach. Analyze this data and give actionable coaching advice in Chinese.

Data: ${context}

Return valid JSON (no markdown):
{
  "team_summary": "Chinese team assessment",
  "strengths": ["strength1"],
  "weaknesses": ["weakness1"],
  "action_items": ["action1", "action2"],
  "focus_area": "most important area to improve"
}`;

    const aiResp = await env.AI.run('@cf/meta/llama-3.2-3b-instruct', {
      messages: [
        { role: 'system', content: 'You are a B2B sales coach. Output JSON only.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.3, max_tokens: 512,
    });

    let text = aiResp.response || aiResp.choices?.[0]?.message?.content || '{}';
    text = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    const result = JSON.parse(text);

    return json({
      team: teamStats,
      members: (members||[]).map(m => ({
        name: m.name || m.email, scripts: m.total_scripts,
        avg_rating: m.avg_rating ? Math.round(m.avg_rating * 10) / 10 : 0,
      })),
      coaching: result,
    });
  } catch (e) {
    return error('COACH_ERROR', e.message, 500);
  }
}
