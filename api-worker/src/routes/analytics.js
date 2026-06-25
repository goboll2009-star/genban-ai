// ==========================================
// Analytics Routes — AI 销售主管 (Phase 2 MVP)
// 团队仪表盘 + 日报
// ==========================================

import { json, error, detectLang } from '../utils.js';

export async function handleAnalyticsRoutes(request, env, user, path, method) {
  // Only admin and manager can access
  if (user.role !== 'admin' && user.role !== 'manager') {
    return error('FORBIDDEN', 'Only admins and managers can access analytics', 403);
  }

  // GET /api/analytics/dashboard
  if (path === '/api/analytics/dashboard' && method === 'GET') {
    return handleDashboard(request, env, user);
  }

  // GET /api/analytics/reports/daily
  if (path === '/api/analytics/reports/daily' && method === 'GET') {
    return handleDailyReport(request, env, user);
  }

  // GET /api/analytics/reports/weekly
  if (path === '/api/analytics/reports/weekly' && method === 'GET') {

  // GET /api/analytics/reports/history — pre-generated cron reports
  if (path === '/api/analytics/reports/history' && method === 'GET') {
    return handleReportHistory(request, env, user);
  }
    return handleWeeklyReport(request, env, user);
  }

  return null;
}

// GET /api/analytics/dashboard
async function handleDashboard(request, env, user) {
  const url = new URL(request.url);
  const period = url.searchParams.get('period') || 'this_week';

  try {
    const tenantId = user.tenantId;

    // Team members
    const { results: members } = await env.DB.prepare(`
      SELECT id, name, email, role, avatar_url, last_login_at
      FROM users WHERE tenant_id = ? AND status = 'active'
      ORDER BY name
    `).bind(tenantId).all();

    // Scripts this week
    const weekStart = getWeekStart();
    const { results: scriptsThisWeek } = await env.DB.prepare(`
      SELECT user_id, COUNT(*) as count, AVG(rating) as avg_rating
      FROM scripts WHERE tenant_id = ? AND created_at >= ?
      GROUP BY user_id
    `).bind(tenantId, weekStart).all();

    // Total scripts
    const { totalScripts } = await env.DB.prepare(`
      SELECT COUNT(*) as totalScripts FROM scripts WHERE tenant_id = ?
    `).bind(tenantId).first();

    // Knowledge docs
    const { totalDocs, readyDocs } = await env.DB.prepare(`
      SELECT 
        COUNT(*) as totalDocs,
        SUM(CASE WHEN status = 'ready' THEN 1 ELSE 0 END) as readyDocs
      FROM knowledge_docs WHERE tenant_id = ?
    `).bind(tenantId).first();

    // Training sessions this week
    const { trainingCount } = await env.DB.prepare(`
      SELECT COUNT(*) as trainingCount FROM training_sessions
      WHERE tenant_id = ? AND created_at >= ?
    `).bind(tenantId, weekStart).first();

    // Build member stats
    const memberStats = (members || []).map(m => {
      const scriptStat = (scriptsThisWeek || []).find(s => s.user_id === m.id);
      return {
        id: m.id,
        name: m.name,
        email: m.email,
        role: m.role,
        last_active: m.last_login_at,
        scripts_this_week: scriptStat?.count || 0,
        avg_rating: scriptStat?.avg_rating ? Math.round(scriptStat.avg_rating * 10) / 10 : 0,
      };
    });

    // Sort by scripts this week (desc)
    memberStats.sort((a, b) => b.scripts_this_week - a.scripts_this_week);

    return json({
      team: {
        total_members: members?.length || 0,
        total_scripts: totalScripts || 0,
        total_docs: totalDocs || 0,
        ready_docs: readyDocs || 0,
        training_sessions_this_week: trainingCount || 0,
      },
      members: memberStats,
      period,
    });
  } catch (e) {
    console.error('Dashboard error:', e);
    return error('DASHBOARD_FAILED', 'Failed to load dashboard', 500);
  }
}

// GET /api/analytics/reports/daily
async function handleDailyReport(request, env, user) {
  const today = new Date().toISOString().split('T')[0];

  try {
    const tenantId = user.tenantId;

    // Today's scripts
    const { todayScripts } = await env.DB.prepare(`
      SELECT COUNT(*) as todayScripts FROM scripts
      WHERE tenant_id = ? AND created_at >= ?
    `).bind(tenantId, today + ' 00:00:00').first();

    // Top scripts with ratings
    const { results: topScripts } = await env.DB.prepare(`
      SELECT s.scene, s.channel, s.generated_text, s.rating, u.name as user_name
      FROM scripts s JOIN users u ON s.user_id = u.id
      WHERE s.tenant_id = ? AND s.created_at >= ?
      ORDER BY s.rating DESC LIMIT 5
    `).bind(tenantId, today + ' 00:00:00').all();

    // Active users today
    const { activeUsers } = await env.DB.prepare(`
      SELECT COUNT(DISTINCT user_id) as activeUsers FROM scripts
      WHERE tenant_id = ? AND created_at >= ?
    `).bind(tenantId, today + ' 00:00:00').first();

    // Per-user breakdown
    const { results: userBreakdown } = await env.DB.prepare(`
      SELECT u.name, COUNT(*) as count, AVG(s.rating) as avg_rating
      FROM scripts s JOIN users u ON s.user_id = u.id
      WHERE s.tenant_id = ? AND s.created_at >= ?
      GROUP BY u.name ORDER BY count DESC
    `).bind(tenantId, today + ' 00:00:00').all();

    // Knowledge uploaded today
    const { newDocs } = await env.DB.prepare(`
      SELECT COUNT(*) as newDocs FROM knowledge_docs
      WHERE tenant_id = ? AND created_at >= ?
    `).bind(tenantId, today + ' 00:00:00').first();

    return json({
      date: today,
      summary: {
        total_scripts: todayScripts || 0,
        active_users: activeUsers || 0,
        new_knowledge: newDocs || 0,
        top_rated: (topScripts || []).map(s => ({
          user: s.user_name,
          scene: s.scene,
          channel: s.channel,
          rating: s.rating,
          preview: s.generated_text?.substring(0, 100) || '',
        })),
      },
      by_user: userBreakdown || [],
    });
  } catch (e) {
    console.error('Daily report error:', e);
    return error('REPORT_FAILED', 'Failed to generate report', 500);
  }
}

// GET /api/analytics/reports/weekly
async function handleWeeklyReport(request, env, user) {
  const weekStart = getWeekStart();

  try {
    const tenantId = user.tenantId;

    const { weekScripts } = await env.DB.prepare(`
      SELECT COUNT(*) as weekScripts FROM scripts
      WHERE tenant_id = ? AND created_at >= ?
    `).bind(tenantId, weekStart).first();

    const { activeUsers } = await env.DB.prepare(`
      SELECT COUNT(DISTINCT user_id) as activeUsers FROM scripts
      WHERE tenant_id = ? AND created_at >= ?
    `).bind(tenantId, weekStart).first();

    const { results: userBreakdown } = await env.DB.prepare(`
      SELECT u.name, COUNT(*) as count, AVG(s.rating) as avg_rating
      FROM scripts s JOIN users u ON s.user_id = u.id
      WHERE s.tenant_id = ? AND s.created_at >= ?
      GROUP BY u.name ORDER BY count DESC
    `).bind(tenantId, weekStart).all();

    // Daily trend
    const { results: dailyTrend } = await env.DB.prepare(`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM scripts WHERE tenant_id = ? AND created_at >= ?
      GROUP BY DATE(created_at) ORDER BY date
    `).bind(tenantId, weekStart).all();

    return json({
      week_start: weekStart,
      summary: {
        total_scripts: weekScripts || 0,
        active_users: activeUsers || 0,
        daily_avg: dailyTrend?.length ? Math.round(weekScripts / dailyTrend.length) : 0,
      },
      by_user: userBreakdown || [],
      daily_trend: dailyTrend || [],
    });
  } catch (e) {
    console.error('Weekly report error:', e);
    return error('REPORT_FAILED', 'Failed to generate report', 500);
  }
}

function getWeekStart() {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Monday
  const monday = new Date(now.setDate(diff));
  return monday.toISOString().split('T')[0] + ' 00:00:00';
}

// GET /api/analytics/reports/history — read pre-generated cron reports
async function handleReportHistory(request, env, user) {
  const url = new URL(request.url);
  const days = parseInt(url.searchParams.get('days') || '7', 10);

  try {
    const tenantId = user.tenantId;
    const since = new Date();
    since.setDate(since.getDate() - days);
    const sinceStr = since.toISOString().split('T')[0];

    const { results: reports } = await env.DB.prepare(`
      SELECT id, report_date, report_type, summary, detail, created_at
      FROM daily_reports
      WHERE tenant_id = ? AND report_date >= ?
      ORDER BY report_date DESC
      LIMIT ?
    `).bind(tenantId, sinceStr, days).all();

    return json({
      reports: (reports || []).map(r => ({
        id: r.id,
        date: r.report_date,
        type: r.report_type,
        summary: r.summary,
        detail: r.detail ? JSON.parse(r.detail) : null,
        generated_at: r.created_at,
      })),
      count: reports?.length || 0,
    });
  } catch (e) {
    console.error('Report history error:', e);
    return error('REPORT_HISTORY_FAILED', 'Failed to load report history', 500);
  }
}
