// ==========================================
// Dashboard Routes — consolidated system metrics
// Single endpoint for the knowledge base / strategy pages
// ==========================================

import { json, error } from '../utils.js';

export async function handleDashboardRoutes(request, env, user, path, method) {
  if (path === '/api/dashboard' && method === 'GET') {
    return handleDashboard(request, env, user);
  }
  return null;
}

async function handleDashboard(request, env, user) {
  try {
    const tid = user.tenantId;

    // Run all queries in parallel
    const [totalScripts, totalDocs, totalLeads, totalFollowups, byScene, byCountry, recent, teamStats, totalCustomers] = await Promise.all([
      env.DB.prepare('SELECT COUNT(*) as n FROM scripts WHERE tenant_id = ?').bind(tid).first(),
      env.DB.prepare('SELECT COUNT(*) as n FROM knowledge_docs WHERE tenant_id = ?').bind(tid).first(),
      env.DB.prepare('SELECT COUNT(*) as n FROM pipeline_leads').first(),
      env.DB.prepare("SELECT COUNT(*) as n FROM followup_state WHERE tenant_id = ? AND status = 'active'").bind(tid).first(),
      env.DB.prepare('SELECT scene, COUNT(*) as n FROM scripts WHERE tenant_id = ? GROUP BY scene ORDER BY n DESC').bind(tid).all(),
      env.DB.prepare("SELECT country, COUNT(*) as n FROM scripts WHERE tenant_id = ? AND country IS NOT NULL AND country != '' GROUP BY country ORDER BY n DESC LIMIT 10").bind(tid).all(),
      env.DB.prepare("SELECT DATE(created_at) as day, COUNT(*) as n FROM scripts WHERE tenant_id = ? AND created_at >= DATE('now', '-7 days') GROUP BY day ORDER BY day").bind(tid).all(),
      env.DB.prepare('SELECT COUNT(DISTINCT user_id) as active_users, AVG(rating) as avg_rating, COUNT(DISTINCT country) as total_countries FROM scripts WHERE tenant_id = ?').bind(tid).all(),
      env.DB.prepare('SELECT COUNT(*) as n FROM customers WHERE tenant_id = ?').bind(tid).first(),
    ]);

    return json({
      totals: {
        scripts: totalScripts?.n || 0,
        documents: totalDocs?.n || 0,
        pipeline_leads: totalLeads?.n || 0,
        active_followups: totalFollowups?.n || 0,
        customers: totalCustomers?.n || 0,
      },
      breakdowns: {
        by_scene: byScene?.results || [],
        by_country: byCountry?.results || [],
        recent_activity: recent?.results || [],
      },
      team: teamStats?.results?.[0] || {},
    });
  } catch (e) {
    return error('DASHBOARD_ERROR', e.message, 500);
  }
}
