// Outcome Analytics — closed-loop performance tracking
import { json, error } from '../utils.js';

export async function handleOutcomeAnalyticsRoutes(request, env, user, path, method) {
  if (path === '/api/outcomes/stats' && method === 'GET') {
    return handleOutcomeStats(request, env, user);
  }
  return null;
}

async function handleOutcomeStats(request, env, user) {
  try {
    const tid = user.tenantId;

    // Overall stats
    const [total, byOutcome, byScene, byCountry] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) as n, SUM(CASE WHEN usage_outcome IS NOT NULL THEN 1 ELSE 0 END) as tracked FROM scripts WHERE tenant_id = ?").bind(tid).first(),
      env.DB.prepare("SELECT usage_outcome, COUNT(*) as n FROM scripts WHERE tenant_id = ? AND usage_outcome IS NOT NULL GROUP BY usage_outcome ORDER BY n DESC").bind(tid).all(),
      env.DB.prepare("SELECT scene, usage_outcome, COUNT(*) as n FROM scripts WHERE tenant_id = ? AND usage_outcome IS NOT NULL GROUP BY scene, usage_outcome ORDER BY scene").bind(tid).all(),
      env.DB.prepare("SELECT country, usage_outcome, COUNT(*) as n FROM scripts WHERE tenant_id = ? AND usage_outcome IS NOT NULL AND country != '' GROUP BY country, usage_outcome").bind(tid).all(),
    ]);

    // Calculate reply rate
    const totalScripts = total?.n || 0;
    const tracked = total?.tracked || 0;
    const replied = byOutcome?.results?.find(r => ['replied', 'deal_closed', 'meeting_booked'].includes(r.usage_outcome));
    const replyRate = tracked > 0 ? Math.round((replied?.n || 0) / tracked * 100) : 0;

    return json({
      total: totalScripts,
      tracked,
      track_rate: totalScripts > 0 ? Math.round(tracked / totalScripts * 100) : 0,
      reply_rate: replyRate,
      by_outcome: byOutcome?.results || [],
      by_scene: byScene?.results || [],
      by_country: byCountry?.results || [],
    });
  } catch (e) {
    return error('OUTCOME_ERROR', e.message, 500);
  }
}
