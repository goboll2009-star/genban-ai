// ==========================================
// Strategy Routes — 策略分析 API
// Aggregated analytics from scripts table for the optimization panel
// ==========================================

import { json, error } from '../utils.js';

export async function handleStrategyRoutes(request, env, user, path, method) {
  if (path === '/api/strategy/overview' && method === 'GET') {
    return handleOverview(request, env, user);
  }
  return null;
}

async function handleOverview(request, env, user) {
  try {
    const tid = user.tenantId;

    // Total scripts
    const totalResult = await env.DB.prepare(
      'SELECT COUNT(*) as n FROM scripts WHERE tenant_id = ?'
    ).bind(tid).first();

    // By scene
    const { results: byScene } = await env.DB.prepare(
      'SELECT scene, COUNT(*) as n, AVG(rating) as avg_rating FROM scripts WHERE tenant_id = ? AND rating > 0 GROUP BY scene ORDER BY n DESC'
    ).bind(tid).all();

    // By channel
    const { results: byChannel } = await env.DB.prepare(
      'SELECT channel, COUNT(*) as n FROM scripts WHERE tenant_id = ? GROUP BY channel ORDER BY n DESC'
    ).bind(tid).all();

    // By country
    const { results: byCountry } = await env.DB.prepare(
      'SELECT country, COUNT(*) as n FROM scripts WHERE tenant_id = ? AND country IS NOT NULL AND country != \'\' GROUP BY country ORDER BY n DESC'
    ).bind(tid).all();

    // Average rating
    const ratingResult = await env.DB.prepare(
      'SELECT AVG(rating) as avg_r, COUNT(*) as rated_count FROM scripts WHERE tenant_id = ? AND rating > 0'
    ).bind(tid).first();

    // Recent activity (scripts per day, last 7 days)
    const { results: recent } = await env.DB.prepare(
      `SELECT DATE(created_at) as day, COUNT(*) as n FROM scripts 
       WHERE tenant_id = ? AND created_at >= DATE('now', '-7 days')
       GROUP BY day ORDER BY day`
    ).bind(tid).all();

    return json({
      total: totalResult?.n || 0,
      avg_rating: ratingResult?.avg_r ? Math.round(ratingResult.avg_r * 10) / 10 : null,
      rated_count: ratingResult?.rated_count || 0,
      by_scene: byScene || [],
      by_channel: byChannel || [],
      by_country: byCountry || [],
      recent_activity: recent || [],
    });
  } catch (e) {
    return error('STRATEGY_ERROR', e.message, 500);
  }
}
