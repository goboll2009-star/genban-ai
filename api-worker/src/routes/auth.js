// ==========================================
// Auth Routes — register / login / Google OAuth
// ==========================================

import { uuid, now, json, error, t, detectLang } from '../utils.js';
import { signToken, hashPassword, verifyPassword } from '../auth.js';

export async function handleAuthRoutes(request, env, path, method) {
  if (path === '/api/auth/register' && method === 'POST') return handleRegister(request, env);
  if (path === '/api/auth/login' && method === 'POST') return handleLogin(request, env);
  if (path === '/api/auth/me' && method === 'GET') return handleMe(request, env);
  if (path === '/api/auth/refresh' && method === 'POST') return handleRefresh(request, env);
  
  // Google OAuth
  if (path === '/api/auth/google' && method === 'GET') return handleGoogleAuth(request, env);
  if (path === '/api/auth/google/callback' && method === 'GET') return handleGoogleCallback(request, env);

  return null;
}

// ==========================================
// POST /api/auth/register
// ==========================================
async function handleRegister(request, env) {
  const lang = detectLang(request);
  try {
    const body = await request.json();
    const { email, password, name, company_name, industry, industry_code, industry_sub, product_keyword } = body;
    if (!email || !password || !name || !company_name) {
      return error('MISSING_FIELDS', t(lang, 'auth_required'), 400);
    }
    if (password.length < 6) return error('WEAK_PASSWORD', 'Password must be at least 6 characters', 400);

    const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
    if (existing) return error('EMAIL_EXISTS', 'This email is already registered', 409);

    const tenantId = uuid();
    const tenantName = company_name || name + "'s Company";
    const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    await env.DB.prepare(`INSERT INTO tenants (id, name, industry, industry_code, industry_sub, product_keyword, invite_code, plan, status, max_seats) VALUES (?, ?, ?, ?, ?, ?, ?, 'free', 'active', 3)`)
      .bind(tenantId, tenantName, industry || null, industry_code || null, industry_sub || null, product_keyword || null, inviteCode).run();

    const userId = uuid();
    const passwordHash = await hashPassword(password);
    await env.DB.prepare(`INSERT INTO users (id, tenant_id, email, password_hash, name, role) VALUES (?, ?, ?, ?, ?, 'admin')`)
      .bind(userId, tenantId, email, passwordHash, name).run();

    await env.DB.prepare(`INSERT INTO subscriptions (id, tenant_id, plan, status, seats, started_at) VALUES (?, ?, 'free', 'active', 1, ?)`)
      .bind(uuid(), tenantId, now()).run();

    const token = await signToken({ sub: userId, tenant: tenantId, role: 'admin', email }, env.JWT_SECRET);
    await env.DB.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').bind(now(), userId).run();

    return json({ user: { id: userId, name, email, role: 'admin' }, tenant: { id: tenantId, name: tenantName, invite_code: inviteCode }, token }, 201);
  } catch (e) {
    console.error('Register error:', e);
    return error('REGISTER_FAILED', t(lang, 'server_error'), 500);
  }
}

// ==========================================
// POST /api/auth/login
// ==========================================
async function handleLogin(request, env) {
  const lang = detectLang(request);
  try {
    const body = await request.json();
    const { email, password } = body;
    if (!email || !password) return error('MISSING_FIELDS', 'Email and password are required', 400);

    const user = await env.DB.prepare(`
      SELECT u.id, u.tenant_id, u.email, u.password_hash, u.name, u.role, u.status,
             t.name as tenant_name, t.status as tenant_status, t.plan
      FROM users u JOIN tenants t ON u.tenant_id = t.id WHERE u.email = ?
    `).bind(email).first();

    if (!user) return error('INVALID_CREDENTIALS', 'Invalid email or password', 401);
    if (user.status !== 'active') return error('ACCOUNT_DISABLED', 'Account is disabled', 403);
    if (user.tenant_status !== 'active') return error('TENANT_SUSPENDED', 'Company account is suspended', 403);

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) return error('INVALID_CREDENTIALS', 'Invalid email or password', 401);

    const token = await signToken({ sub: user.id, tenant: user.tenant_id, role: user.role, email: user.email }, env.JWT_SECRET);
    await env.DB.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').bind(now(), user.id).run();

    return json({ user: { id: user.id, name: user.name, email: user.email, role: user.role }, tenant: { id: user.tenant_id, name: user.tenant_name, plan: user.plan }, token });
  } catch (e) {
    console.error('Login error:', e);
    return error('LOGIN_FAILED', t(lang, 'server_error'), 500);
  }
}

// ==========================================
// GET /api/auth/me
// ==========================================
async function handleMe(request, env) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return error('AUTH_REQUIRED', 'Authentication required', 401);

    const token = authHeader.replace('Bearer ', '');
    const { verifyToken: vt } = await import('../auth.js');
    const payload = await vt(token, env.JWT_SECRET);
    if (!payload) return error('TOKEN_EXPIRED', 'Session expired', 401);

    const user = await env.DB.prepare(`
      SELECT u.id, u.name, u.email, u.role, u.avatar_url, u.last_login_at,
             t.id as tenant_id, t.name as tenant_name, t.plan, t.industry, t.industry_code, t.industry_sub, t.product_keyword, t.invite_code
      FROM users u JOIN tenants t ON u.tenant_id = t.id WHERE u.id = ?
    `).bind(payload.sub).first();
    if (!user) return error('NOT_FOUND', 'User not found', 404);

    return json({ user });
  } catch (e) { return error('SERVER_ERROR', 'Internal server error', 500); }
}

// ==========================================
// POST /api/auth/refresh
// ==========================================
async function handleRefresh(request, env) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return error('AUTH_REQUIRED', 'Authentication required', 401);

    const { verifyToken: vt } = await import('../auth.js');
    const payload = await vt(authHeader.replace('Bearer ', ''), env.JWT_SECRET);
    if (!payload) return error('TOKEN_EXPIRED', 'Session expired', 401);

    const newToken = await signToken({ sub: payload.sub, tenant: payload.tenant, role: payload.role, email: payload.email }, env.JWT_SECRET);
    return json({ token: newToken });
  } catch (e) { return error('SERVER_ERROR', 'Internal server error', 500); }
}

// ==========================================
// Google OAuth — Step 1: Redirect to Google
// GET /api/auth/google
// ==========================================
async function handleGoogleAuth(request, env) {
  const { GOOGLE_CLIENT_ID, GOOGLE_REDIRECT_URI } = env;
  if (!GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID.startsWith('PLACEHOLDER')) {
    return new Response('Google OAuth not configured — set GOOGLE_CLIENT_ID', { status: 501,
      headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }

  const url = new URL(request.url);
  const redirect = url.searchParams.get('redirect') || '/';
  
  // Use encodeURIComponent for state — safer than btoa in Workers
  const stateData = encodeURIComponent(JSON.stringify({ redirect, ts: Date.now() }));
  
  const redirectUri = GOOGLE_REDIRECT_URI || `${url.origin}/api/auth/google/callback`;
  
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state: stateData,
    access_type: 'offline',
    prompt: 'select_account',
  });

  return Response.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`, 302);
}

// ==========================================
// Google OAuth — Step 2: Handle Callback
// GET /api/auth/google/callback
// ==========================================
async function handleGoogleCallback(request, env) {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI, JWT_SECRET } = env;
  if (!GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID.startsWith('PLACEHOLDER') || !GOOGLE_CLIENT_SECRET || GOOGLE_CLIENT_SECRET.startsWith('PLACEHOLDER')) {
    return new Response('Google OAuth not configured — set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET', { status: 501,
      headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }

  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const stateParam = url.searchParams.get('state');
  const errorParam = url.searchParams.get('error');

  // Decode state (now using encodeURIComponent, not btoa)
  let redirect = '/';
  try {
    if (stateParam) {
      const stateData = JSON.parse(decodeURIComponent(stateParam));
      redirect = stateData.redirect || '/';
    }
  } catch (e) {
    console.error('State decode error:', e);
  }

  // If Google returned an error, show it clearly
  if (errorParam) {
    const frontendUrl = redirect.startsWith('http') ? redirect : `${url.origin}${redirect}`;
    const redirectUrl = new URL(frontendUrl);
    redirectUrl.hash = `#error=google_${errorParam}`;
    return Response.redirect(redirectUrl.toString(), 302);
  }

  if (!code) {
    return new Response('No authorization code received from Google. Please try again.', { status: 400,
      headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }

  try {
    const redirectUri = GOOGLE_REDIRECT_URI || `${url.origin}/api/auth/google/callback`;

    // Exchange code for tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    const tokens = await tokenResponse.json();
    if (tokens.error) {
      console.error('Google token error:', JSON.stringify(tokens));
      const frontendUrl = redirect.startsWith('http') ? redirect : `${url.origin}${redirect}`;
      const redirectUrl = new URL(frontendUrl);
      redirectUrl.hash = `#error=google_token_${tokens.error}`;
      return Response.redirect(redirectUrl.toString(), 302);
    }

    // Get user info
    const userResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const googleUser = await userResponse.json();

    if (!googleUser.email) {
      const frontendUrl = redirect.startsWith('http') ? redirect : `${url.origin}${redirect}`;
      const redirectUrl = new URL(frontendUrl);
      redirectUrl.hash = '#error=no_email_from_google';
      return Response.redirect(redirectUrl.toString(), 302);
    }

    // Find or create user
    let localUser = await env.DB.prepare(`
      SELECT u.id, u.tenant_id, u.email, u.name, u.role, u.status,
             t.name as tenant_name, t.plan
      FROM users u JOIN tenants t ON u.tenant_id = t.id WHERE u.email = ?
    `).bind(googleUser.email).first();

    if (!localUser) {
      // Create new user + tenant
      const tenantId = uuid();
      const tenantName = (googleUser.name || googleUser.email.split('@')[0]) + "'s Workspace";
      const inviteCodeG = Math.random().toString(36).substring(2, 8).toUpperCase();
      await env.DB.prepare(`INSERT INTO tenants (id, name, invite_code, plan, status, max_seats) VALUES (?, ?, ?, 'free', 'active', 3)`)
        .bind(tenantId, tenantName, inviteCodeG).run();

      const userId = uuid();
      const displayName = googleUser.name || googleUser.email.split('@')[0];
      const randomHash = await hashPassword(crypto.randomUUID());
      await env.DB.prepare(`INSERT INTO users (id, tenant_id, email, password_hash, name, role, avatar_url) VALUES (?, ?, ?, ?, ?, 'admin', ?)`)
        .bind(userId, tenantId, googleUser.email, randomHash, displayName, googleUser.picture || null).run();

      await env.DB.prepare(`INSERT INTO subscriptions (id, tenant_id, plan, status, seats, started_at) VALUES (?, ?, 'free', 'active', 1, ?)`)
        .bind(uuid(), tenantId, now()).run();

      localUser = { id: userId, tenant_id: tenantId, email: googleUser.email, name: displayName, role: 'admin', tenant_name: tenantName, plan: 'free' };
    }

    if (localUser.status !== 'active') {
      const frontendUrl = redirect.startsWith('http') ? redirect : `${url.origin}${redirect}`;
      const redirectUrl = new URL(frontendUrl);
      redirectUrl.hash = '#error=account_disabled';
      return Response.redirect(redirectUrl.toString(), 302);
    }

    // Generate JWT
    const token = await signToken(
      { sub: localUser.id, tenant: localUser.tenant_id, role: localUser.role, email: localUser.email },
      JWT_SECRET
    );

    await env.DB.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').bind(now(), localUser.id).run();

    // Redirect to frontend with token in hash
    const frontendUrl = redirect.startsWith('http') ? redirect : `${url.origin}${redirect}`;
    const redirectUrl = new URL(frontendUrl);
    redirectUrl.hash = `#auth=${encodeURIComponent(token)}`;

    return Response.redirect(redirectUrl.toString(), 302);

  } catch (e) {
    console.error('Google callback error:', e.message, e.stack);
    const frontendUrl = redirect.startsWith('http') ? redirect : `https://genban-app.pages.dev`;
    const redirectUrl = new URL(frontendUrl);
    redirectUrl.hash = `#error=server_error_${encodeURIComponent(e.message || 'unknown')}`;
    return Response.redirect(redirectUrl.toString(), 302);
  }
}
