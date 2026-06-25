// ==========================================
// Team Routes — 团队管理 + 租户设置
// 注意：billing 相关已迁移到 billing.js
// ==========================================

import { uuid, now, json, error, t, detectLang } from '../utils.js';
import { requireRole, signToken, hashPassword } from '../auth.js';

export async function handleTeamRoutes(request, env, user, path, method) {
  const lang = detectLang(request);

  // GET /api/team/members
  if (path === '/api/team/members' && method === 'GET') {
    return handleListMembers(request, env, user);
  }

  // POST /api/team/invite
  if (path === '/api/team/invite' && method === 'POST') {
    return handleInvite(request, env, user, lang);
  }

  // DELETE /api/team/members/:id
  const delMemberMatch = path.match(/^\/api\/team\/members\/([^\/]+)$/);
  if (delMemberMatch && method === 'DELETE') {
    return handleRemoveMember(request, env, user, delMemberMatch[1], lang);
  }

  // PUT /api/team/members/:id/role
  const roleMatch = path.match(/^\/api\/team\/members\/([^\/]+)\/role$/);
  if (roleMatch && method === 'PUT') {
    return handleUpdateRole(request, env, user, roleMatch[1], lang);
  }

  // POST /api/team/join (accept invitation)
  if (path === '/api/team/join' && method === 'POST') {
    return handleJoin(request, env, lang);
  }


  // POST /api/team/join-code — Generate simple invite link for personal edition
  if (path === '/api/team/join-code' && method === 'POST') {
    return handleGenerateJoinCode(request, env, user);
  }

  // GET /api/tenant/settings
  if (path === '/api/tenant/settings' && method === 'GET') {
    return handleGetTenant(request, env, user);
  }

  // PUT /api/tenant/settings
  if (path === '/api/tenant/settings' && method === 'PUT') {
    return handleUpdateTenant(request, env, user, lang);
  }

  return null;
}

// ==========================================
// List Members
// ==========================================
async function handleListMembers(request, env, user) {
  try {
    const { results } = await env.DB.prepare(`
      SELECT id, name, email, role, avatar_url, status, last_login_at, created_at
      FROM users WHERE tenant_id = ? ORDER BY created_at ASC
    `).bind(user.tenantId).all();
    return json({ data: results });
  } catch (e) {
    return error('QUERY_FAILED', 'Failed to list members', 500);
  }
}

// ==========================================
// Invite Member
// ==========================================
async function handleInvite(request, env, user, lang) {
  if (!requireRole(user, 'admin', 'manager')) {
    return error('PERMISSION_DENIED', t(lang, 'permission_denied'), 403);
  }

  try {
    const body = await request.json();
    const { email, role: inviteRole } = body;

    if (!email) {
      return error('MISSING_EMAIL', 'Email is required', 400);
    }

    const validRoles = ['manager', 'salesperson'];
    const role = validRoles.includes(inviteRole) ? inviteRole : 'salesperson';

    const existing = await env.DB.prepare(
      'SELECT id FROM users WHERE tenant_id = ? AND email = ?'
    ).bind(user.tenantId, email).first();

    if (existing) {
      return error('ALREADY_MEMBER', 'User is already a member of this team', 409);
    }

    // Check seat limit for free/personal plan
    const tenantPlan = await env.DB.prepare(
      'SELECT plan, max_seats FROM tenants WHERE id = ?'
    ).bind(user.tenantId).first();
    const memberCount = await env.DB.prepare(
      'SELECT COUNT(*) as count FROM users WHERE tenant_id = ? AND status = ?'
    ).bind(user.tenantId, 'active').first();
    const maxSeats = tenantPlan?.max_seats || 3;
    if (tenantPlan?.plan === 'free' && (memberCount?.count || 0) >= maxSeats) {
      return error('SEAT_LIMIT', `个人版仅支持 ${maxSeats} 人。您的团队已满，请升级 Pro 或 Team 版。`, 403);
    }

    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

    await env.DB.prepare(`
      INSERT INTO invitations (id, tenant_id, code, email, role, expires_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).bind(uuid(), user.tenantId, code, email, role, expiresAt).run();

    return json({
      invitation_code: code, email, role, expires_at: expiresAt,
      message: t(lang, 'invite_sent'),
    }, 201);
  } catch (e) {
    return error('INVITE_FAILED', t(lang, 'server_error'), 500);
  }
}

// ==========================================
// Join via Invitation
// ==========================================
async function handleJoin(request, env, lang) {
  try {
    const body = await request.json();
    const { code, email, password, name } = body;

    if (!code || !email || !password || !name) {
      return error('MISSING_FIELDS', 'code, email, password, and name are required', 400);
    }

    // Look up tenant by permanent invite code
    const tenant = await env.DB.prepare(
      'SELECT id, name, plan, max_seats FROM tenants WHERE invite_code = ?'
    ).bind(code.toUpperCase()).first();

    if (!tenant) return error('INVALID_CODE', '无效的邀请码', 400);

    // Check seat limit
    const memberCount = await env.DB.prepare(
      'SELECT COUNT(*) as count FROM users WHERE tenant_id = ? AND status = ?'
    ).bind(tenant.id, 'active').first();
    const maxSeats = tenant.max_seats || 3;
    if (tenant.plan === 'free' && (memberCount?.count || 0) >= maxSeats) {
      return error('SEAT_LIMIT', `个人版仅支持 ${maxSeats} 人。该团队已满。`, 403);
    }

    const existing = await env.DB.prepare(
      'SELECT id FROM users WHERE tenant_id = ? AND email = ?'
    ).bind(tenant.id, email).first();

    if (existing) return error('ALREADY_MEMBER', 'Already a member', 409);

    const userId = uuid();
    const passwordHash = await hashPassword(password);
    await env.DB.prepare(`
      INSERT INTO users (id, tenant_id, email, password_hash, name, role)
      VALUES (?, ?, ?, ?, ?, ?)
    `).bind(userId, tenant.id, email, passwordHash, name, 'salesperson').run();

    const token = await signToken(
      { sub: userId, tenant: tenant.id, role: 'salesperson', email },
      env.JWT_SECRET
    );

    return json({
      user: { id: userId, name, email, role: 'salesperson' },
      tenant: { id: tenant.id, name: tenant.name, invite_code: code.toUpperCase() },
      token,
    }, 201);
  } catch (e) {
    return error('JOIN_FAILED', t(lang, 'server_error'), 500);
  }
}

// ==========================================
// Remove Member
// ==========================================
async function handleRemoveMember(request, env, user, memberId, lang) {
  if (!requireRole(user, 'admin')) {
    return error('PERMISSION_DENIED', t(lang, 'permission_denied'), 403);
  }
  if (memberId === user.id) {
    return error('CANNOT_REMOVE_SELF', 'Cannot remove yourself', 400);
  }

  try {
    const result = await env.DB.prepare(
      'DELETE FROM users WHERE id = ? AND tenant_id = ?'
    ).bind(memberId, user.tenantId).run();

    if (result.changes === 0) return error('NOT_FOUND', t(lang, 'not_found'), 404);
    return json({ success: true, message: t(lang, 'delete_success') });
  } catch (e) {
    return error('REMOVE_FAILED', t(lang, 'server_error'), 500);
  }
}

// ==========================================
// Update Member Role
// ==========================================
async function handleUpdateRole(request, env, user, memberId, lang) {
  if (!requireRole(user, 'admin')) {
    return error('PERMISSION_DENIED', t(lang, 'permission_denied'), 403);
  }

  try {
    const body = await request.json();
    const { role } = body;

    if (!['admin', 'manager', 'salesperson'].includes(role)) {
      return error('INVALID_ROLE', 'Invalid role', 400);
    }

    const result = await env.DB.prepare(
      'UPDATE users SET role = ?, updated_at = ? WHERE id = ? AND tenant_id = ?'
    ).bind(role, now(), memberId, user.tenantId).run();

    if (result.changes === 0) return error('NOT_FOUND', t(lang, 'not_found'), 404);
    return json({ success: true, role });
  } catch (e) {
    return error('UPDATE_FAILED', t(lang, 'server_error'), 500);
  }
}

// ==========================================
// Tenant Settings
// ==========================================
async function handleGetTenant(request, env, user) {
  try {
    const tenant = await env.DB.prepare(
      'SELECT id, name, industry, industry_code, industry_sub, product_line, product_keyword, invite_code, plan, status, max_seats, created_at FROM tenants WHERE id = ?'
    ).bind(user.tenantId).first();
    return json(tenant);
  } catch (e) {
    return error('QUERY_FAILED', 'Failed to get settings', 500);
  }
}

async function handleUpdateTenant(request, env, user, lang) {
  if (!requireRole(user, 'admin')) {
    return error('PERMISSION_DENIED', t(lang, 'permission_denied'), 403);
  }

  try {
    const body = await request.json();
    const { name, industry, industry_code, industry_sub, product_line, product_keyword } = body;

    const updates = [];
    const params = [];

    if (name) { updates.push('name = ?'); params.push(name); }
    if (industry !== undefined) { updates.push('industry = ?'); params.push(industry); }
    if (industry_code !== undefined) { updates.push('industry_code = ?'); params.push(industry_code); }
    if (industry_sub !== undefined) { updates.push('industry_sub = ?'); params.push(industry_sub); }
    if (product_line !== undefined) { updates.push('product_line = ?'); params.push(product_line); }
    if (product_keyword !== undefined) { updates.push('product_keyword = ?'); params.push(product_keyword); }

    if (updates.length === 0) {
      return error('NO_CHANGES', 'No fields to update', 400);
    }

    updates.push('updated_at = ?');
    params.push(now(), user.tenantId);

    await env.DB.prepare(
      `UPDATE tenants SET ${updates.join(', ')} WHERE id = ?`
    ).bind(...params).run();

    return json({ success: true });
  } catch (e) {
    return error('UPDATE_FAILED', t(lang, 'server_error'), 500);
  }
}


// ==========================================
// Generate Simple Join Code (Personal Edition)
// ==========================================
async function handleGenerateJoinCode(request, env, user) {
  const lang = detectLang(request);
  try {
    // Return the tenant's permanent invite code
    const tenant = await env.DB.prepare(
      'SELECT invite_code, name FROM tenants WHERE id = ?'
    ).bind(user.tenantId).first();

    if (!tenant?.invite_code) {
      // Generate one if missing (backward compat)
      const code = Math.random().toString(36).substring(2, 8).toUpperCase();
      await env.DB.prepare('UPDATE tenants SET invite_code = ? WHERE id = ?')
        .bind(code, user.tenantId).run();
      return json({ invitation_code: code, team_name: tenant?.name || '' }, 201);
    }

    return json({ invitation_code: tenant.invite_code, team_name: tenant.name });
  } catch (e) {
    console.error('Join code error:', e);
    return error('JOIN_CODE_FAILED', t(lang, 'server_error'), 500);
  }
}
