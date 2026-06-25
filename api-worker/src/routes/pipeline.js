// ==========================================
// Pipeline Sync Routes — 管道数据同步到 D1
// Receives lead/email state from local pipeline sync_to_saas.py
// ==========================================

import { uuid, now, json, error } from '../utils.js';

export async function handlePipelineRoutes(request, env, user, path, method) {
  const lang = detectLang ? detectLang(request) : 'en';

  // POST /api/pipeline/sync-lead — receive a single lead from pipeline
  if (path === '/api/pipeline/sync-lead' && method === 'POST') {
    return handleSyncLead(request, env);
  }

  // GET /api/pipeline/leads — list synced leads for follow-up views
  if (path === '/api/pipeline/leads' && method === 'GET') {
    return handleListLeads(request, env);
  }

  return null;
}

// Minimal detectLang fallback
function detectLang(request) {
  try { return request.headers.get('Accept-Language')?.split(',')[0]?.split('-')[0] || 'en'; }
  catch (e) { return 'en'; }
}

async function handleSyncLead(request, env) {
  try {
    const body = await request.json();
    const {
      source_lead_id, company, website, domain, country,
      product_line, grade, score, status,
      contact_name, contact_title, contact_linkedin,
      emails, phones, discovered_at, last_action, last_action_at, notes
    } = body;

    if (!domain && !company) {
      return error('MISSING_FIELDS', 'Need at least domain or company', 400);
    }

    // Check if this lead was already synced (by domain + company hash)
    const lookupDomain = domain || (website ? new URL(website).hostname : '');
    const existing = await env.DB.prepare(
      `SELECT id FROM pipeline_leads WHERE domain = ? AND company = ? LIMIT 1`
    ).bind(lookupDomain, company || '').first();

    if (existing) {
      // Update existing
      await env.DB.prepare(`
        UPDATE pipeline_leads SET
          grade = COALESCE(?, grade),
          score = COALESCE(?, score),
          status = COALESCE(?, status),
          contact_name = COALESCE(?, contact_name),
          contact_title = COALESCE(?, contact_title),
          contact_linkedin = COALESCE(?, contact_linkedin),
          emails = COALESCE(?, emails),
          last_action = COALESCE(?, last_action),
          last_action_at = COALESCE(?, last_action_at),
          notes = COALESCE(?, notes),
          updated_at = ?
        WHERE id = ?
      `).bind(
        grade || null, score || 0, status || null,
        contact_name || null, contact_title || null, contact_linkedin || null,
        emails ? JSON.stringify(emails) : null,
        last_action || null, last_action_at || null, notes || null,
        now(), existing.id
      ).run();

      return json({ id: existing.id, updated: true });
    }

    // Insert new
    const leadId = uuid();
    const emailStr = emails ? (Array.isArray(emails) ? JSON.stringify(emails) : emails) : '[]';
    const phoneStr = phones ? (Array.isArray(phones) ? JSON.stringify(phones) : phones) : '[]';

    await env.DB.prepare(`
      INSERT INTO pipeline_leads (id, source_lead_id, company, website, domain, country,
        product_line, grade, score, status,
        contact_name, contact_title, contact_linkedin,
        emails, phones, discovered_at, last_action, last_action_at, notes,
        created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      leadId, source_lead_id || null, company || null, website || null, lookupDomain || null,
      country || null, product_line || null, grade || null, score || 0, status || 'new',
      contact_name || null, contact_title || null, contact_linkedin || null,
      emailStr, phoneStr,
      discovered_at || null, last_action || null, last_action_at || null,
      notes || null,
      now(), now()
    ).run();

    return json({ id: leadId, created: true });
  } catch (e) {
    console.error('Pipeline sync error:', e);
    return error('SYNC_ERROR', e.message, 500);
  }
}

async function handleListLeads(request, env) {
  try {
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '50'), 200);
    const offset = parseInt(url.searchParams.get('offset') || '0');

    let query = `SELECT * FROM pipeline_leads WHERE tenant_id = ?`;
    let params = [];

    if (status) {
      query += ` WHERE status = ?`;
      params.push(status);
    }

    query += ` ORDER BY updated_at DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const { results } = await env.DB.prepare(query).bind(...params).all();
    return json({ data: results, limit, offset });
  } catch (e) {
    return error('LIST_ERROR', e.message, 500);
  }
}
