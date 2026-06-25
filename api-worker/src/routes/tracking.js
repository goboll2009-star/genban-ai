// ==========================================
// Tracking Routes — Email open/click tracking pixels
// Returns 1x1 transparent GIF and records the event
// ==========================================

import { uuid, now, json, error } from '../utils.js';

// 1x1 transparent GIF (43 bytes)
const TRACKING_GIF = new Uint8Array([
  0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00,
  0x80, 0x00, 0x00, 0xff, 0xff, 0xff, 0x21, 0xf9, 0x04, 0x01,
  0x00, 0x00, 0x00, 0x00, 0x2c, 0x00, 0x00, 0x00, 0x00, 0x01,
  0x00, 0x01, 0x00, 0x00, 0x02, 0x02, 0x44, 0x01, 0x00, 0x3b
]);

export async function handleTrackingRoutes(request, env, path, method) {
  // GET /api/track/open — Email open tracking pixel
  if (path === '/api/track/open' && method === 'GET') {
    return handleTrackOpen(request, env);
  }

  // GET /api/track/click — Link click tracking
  if (path === '/api/track/click' && method === 'GET') {
    return handleTrackClick(request, env);
  }

  return null;
}

async function handleTrackOpen(request, env) {
  const url = new URL(request.url);
  const emailId = url.searchParams.get('email_id');

  if (emailId) {
    try {
      const cf = request.cf || {};
      await env.DB.prepare(`
        INSERT INTO email_tracking (id, email_id, tracking_type, tracked_at, ip_address, user_agent, country, referer)
        VALUES (?, ?, 'open', ?, ?, ?, ?, ?)
      `).bind(
        uuid(), emailId, now(),
        request.headers.get('CF-Connecting-IP') || '',
        request.headers.get('User-Agent') || '',
        cf.country || '',
        request.headers.get('Referer') || ''
      ).run();
    } catch (e) {
      // Non-fatal: tracking is best-effort
    }
  }

  // Return 1x1 transparent GIF
  return new Response(TRACKING_GIF, {
    headers: {
      'Content-Type': 'image/gif',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

async function handleTrackClick(request, env) {
  const url = new URL(request.url);
  const emailId = url.searchParams.get('email_id');
  const targetUrl = url.searchParams.get('url');

  if (emailId && targetUrl) {
    try {
      const cf = request.cf || {};
      await env.DB.prepare(`
        INSERT INTO email_tracking (id, email_id, tracking_type, tracked_at, ip_address, user_agent, country, referer)
        VALUES (?, ?, 'click', ?, ?, ?, ?, ?)
      `).bind(
        uuid(), emailId, now(),
        request.headers.get('CF-Connecting-IP') || '',
        request.headers.get('User-Agent') || '',
        cf.country || '',
        targetUrl
      ).run();
    } catch (e) {
      // Non-fatal
    }
  }

  // Redirect to target URL
  if (targetUrl) {
    const safeUrl = targetUrl.startsWith('http') ? targetUrl : `https://${targetUrl}`;
    return Response.redirect(safeUrl, 302);
  }

  return new Response(TRACKING_GIF, {
    headers: {
      'Content-Type': 'image/gif',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    },
  });
}
