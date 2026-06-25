// ==========================================
// Customer CRM Routes — 客户管理
// ==========================================

import { uuid, now, json, error } from '../utils.js';

export async function handleCustomerRoutes(request, env, user, path, method) {
  const { pathname } = new URL(request.url);
  const base = '/api/customers';

  // GET /api/customers — list
  if (pathname === base && method === 'GET') {
    return handleList(request, env, user);
  }
  // POST /api/customers — create
  if (pathname === base && method === 'POST') {
    return handleCreate(request, env, user);
  }
  // PUT /api/customers/:id — update by ID in URL
  if (pathname.startsWith(base + '/') && method === 'PUT') {
    const id = pathname.replace(base + '/', '').split('/')[0];
    return handleUpdate(request, env, user, id);
  }
  // DELETE /api/customers/:id
  if (pathname.startsWith(base + '/') && method === 'DELETE') {
    const id = pathname.replace(base + '/', '').split('/')[0];
    return handleDelete(request, env, user, id);
  }
  return null;
}

async function handleList(request, env, user) {
  try {
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const search = url.searchParams.get('search');
    let q = 'SELECT * FROM customers WHERE tenant_id = ?';
    const p = [user.tenantId];
    if (status) { q += ' AND status = ?'; p.push(status); }
    if (search) { q += ' AND (company_name LIKE ? OR contact_name LIKE ? OR contact_email LIKE ?)'; p.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    q += ' ORDER BY updated_at DESC LIMIT 100';
    const { results } = await env.DB.prepare(q).bind(...p).all();
    return json({ data: results || [], count: results?.length || 0 });
  } catch (e) { return error('LIST_ERROR', e.message, 500); }
}

async function handleCreate(request, env, user) {
  try {
    const body = await request.json();
    const id = uuid();
    const now_iso = now();
    const fields = ['company_name', 'website', 'contact_name', 'contact_email', 'contact_phone', 'country', 'industry', 'source', 'status', 'score', 'notes'];
    const vals = {};
    fields.forEach(f => { vals[f] = body[f] || ''; });
    if (!vals.company_name) return error('VALIDATION', 'company_name is required', 400);
    await env.DB.prepare(`INSERT INTO customers (id, tenant_id, ${fields.join(', ')}, created_at, updated_at) VALUES (?, ?, ${fields.map(() => '?').join(', ')}, ?, ?)`)
      .bind(id, user.tenantId, ...fields.map(f => vals[f]), now_iso, now_iso).run();
    return json({ id, created: true }, 201);
  } catch (e) { return error('CREATE_ERROR', e.message, 500); }
}

async function handleUpdate(request, env, user, id) {
  try {
    const body = await request.json();
    const fields = ['company_name', 'website', 'contact_name', 'contact_email', 'contact_phone', 'country', 'industry', 'source', 'status', 'score', 'notes'];
    const sets = fields.filter(f => body[f] !== undefined).map(f => `${f} = ?`);
    const vals = fields.filter(f => body[f] !== undefined).map(f => body[f]);
    if (!sets.length) return error('VALIDATION', 'No fields to update', 400);
    vals.push(now());
    vals.push(user.tenantId, id);
    await env.DB.prepare(`UPDATE customers SET ${sets.join(', ')}, updated_at = ? WHERE tenant_id = ? AND id = ?`).bind(...vals).run();
    return json({ id, updated: true });
  } catch (e) { return error('UPDATE_ERROR', e.message, 500); }
}

async function handleDelete(request, env, user, id) {
  try {
    await env.DB.prepare('DELETE FROM customers WHERE tenant_id = ? AND id = ?').bind(user.tenantId, id).run();
    return json({ id, deleted: true });
  } catch (e) { return error('DELETE_ERROR', e.message, 500); }
}
