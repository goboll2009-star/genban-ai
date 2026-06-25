import { json, error } from '../utils.js';

export async function handleExportRoutes(request, env, user, path, method) {
  if (path === '/api/export/scripts' && method === 'GET') {
    return handleExportScripts(request, env, user);
  }
  return null;
}

async function handleExportScripts(request, env, user) {
  try {
    const url = new URL(request.url);
    const filterScene = url.searchParams.get('scene');
    const filterCountry = url.searchParams.get('country');
    const filterChannel = url.searchParams.get('channel');
    let whereClause = 'WHERE tenant_id = ?';
    let params = [user.tenantId];
    if (filterScene) { whereClause += ' AND scene = ?'; params.push(filterScene); }
    if (filterCountry) { whereClause += ' AND country = ?'; params.push(filterCountry); }
    if (filterChannel) { whereClause += ' AND channel = ?'; params.push(filterChannel); }
    const { results } = await env.DB.prepare(
      `SELECT created_at, scene, channel, country, customer_type, purpose, customer_company, 
              product_keyword, rating, usage_outcome, industry_code, industry_sub
       FROM scripts ${whereClause} ORDER BY created_at DESC LIMIT 1000`
    ).bind(...params).all();

    const headers = 'created_at,scene,channel,country,customer_type,purpose,customer_company,product_keyword,rating,usage_outcome\n';
    const rows = (results || []).map(r =>
      [r.created_at, r.scene, r.channel, r.country, r.customer_type, r.purpose,
       r.customer_company, r.product_keyword, r.rating, r.usage_outcome]
        .map(v => (v === null || v === undefined) ? '' : `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    ).join('\n');

    return new Response(headers + rows, {
      headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="scripts_export.csv"' },
    });
  } catch (e) {
    return error('EXPORT_ERROR', e.message, 500);
  }
}
