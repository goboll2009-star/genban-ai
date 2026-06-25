// User daily stats — engagement tracking
import { json, error } from '../utils.js';

export async function handleUserStatsRoutes(request, env, user, path, method) {
  if (path === '/api/user/stats' && method === 'GET') {
    return handleUserStats(request, env, user);
  }
  return null;
}

async function handleUserStats(request, env, user) {
  try {
    const today = new Date().toISOString().substring(0, 10);
    const tid = user.tenantId;
    const uid = user.id;

    const [todayCount, totalCount, hasOutcome] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) as n FROM scripts WHERE tenant_id = ? AND user_id = ? AND created_at >= ?")
        .bind(tid, uid, today).first(),
      env.DB.prepare("SELECT COUNT(*) as n FROM scripts WHERE tenant_id = ? AND user_id = ?")
        .bind(tid, uid).first(),
      env.DB.prepare("SELECT COUNT(*) as n FROM scripts WHERE tenant_id = ? AND user_id = ? AND usage_outcome IS NOT NULL")
        .bind(tid, uid).first(),
    ]);

    return json({
      today: todayCount?.n || 0,
      total: totalCount?.n || 0,
      tracked: hasOutcome?.n || 0,
      date: today,
    });
  } catch (e) {
    return error('STATS_ERROR', e.message, 500);
  }
}
