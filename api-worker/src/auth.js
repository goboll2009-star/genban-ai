// ==========================================
// Genban Auth — JWT sign/verify + middleware
// ==========================================

import { error, t, detectLang } from './utils.js';

// Simple HMAC-based JWT (no external deps)
// For production, use jose or @tsndr/cloudflare-worker-jwt
async function hmacSha256(key, data) {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    'raw', enc.encode(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false, ['sign', 'verify']
  );
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, enc.encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlEncode(str) {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  return atob(str);
}

// Sign a JWT token
export async function signToken(payload, secret, expiresInHours = 24) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncode(JSON.stringify({
    ...payload,
    iat: now,
    exp: now + expiresInHours * 3600,
  }));
  const signature = await hmacSha256(secret, `${header}.${body}`);
  return `${header}.${body}.${signature}`;
}

// Verify and decode a JWT token
export async function verifyToken(token, secret) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [headerB64, bodyB64, sig] = parts;
    
    // Verify signature
    const expectedSig = await hmacSha256(secret, `${headerB64}.${bodyB64}`);
    if (expectedSig !== sig) return null;

    // Decode payload
    const payload = JSON.parse(base64UrlDecode(bodyB64));

    // Check expiration
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

// Auth middleware — extracts and validates JWT
export async function authMiddleware(request, env) {
  const authHeader = request.headers.get('Authorization');
  const lang = detectLang(request);

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { error: error('AUTH_REQUIRED', t(lang, 'auth_required'), 401) };
  }

  const token = authHeader.replace('Bearer ', '');
  const payload = await verifyToken(token, env.JWT_SECRET);

  if (!payload) {
    return { error: error('TOKEN_EXPIRED', t(lang, 'token_expired'), 401) };
  }

  return {
    user: {
      id: payload.sub,
      tenantId: payload.tenant,
      role: payload.role,
      email: payload.email,
    },
    lang,
  };
}

// Require specific role(s)
export function requireRole(user, ...roles) {
  return roles.includes(user.role);
}

// Hash password using SHA-256 (simple for MVP; use bcrypt in production)
export async function hashPassword(password) {
  const enc = new TextEncoder();
  const hash = await crypto.subtle.digest('SHA-256', enc.encode(password));
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyPassword(password, hash) {
  const computed = await hashPassword(password);
  return computed === hash;
}
