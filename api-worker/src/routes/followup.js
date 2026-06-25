// ==========================================
// Follow-up Routes — 自动跟单引擎
// Manages follow-up state machine and auto-generates next actions
// ==========================================

import { uuid, now, json, error } from '../utils.js';

// D1 write retry helper (5.5)
async function withRetry(fn, maxRetries = 3, delay = 200) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i === maxRetries - 1) throw e;
      await new Promise(r => setTimeout(r, delay * (i + 1)));
    }
  }
}

export async function handleFollowupRoutes(request, env, user, path, method) {
  // GET /api/followup/plan — Get follow-up plan for a lead
  if (path === '/api/followup/plan' && method === 'GET') {
    return handleGetPlan(request, env, user);
  }

  // GET /api/followup/active — List active follow-ups
  if (path === '/api/followup/active' && method === 'GET') {
    return handleActiveFollowups(request, env, user);
  }

  // POST /api/followup/check — Run follow-up check (detect opens, generate next actions)
  if (path === '/api/followup/check' && method === 'POST') {
    return handleCheckFollowups(request, env, user);
  }

  return null;
}

async function handleGetPlan(request, env, user) {
  try {
    const url = new URL(request.url);
    const leadEmail = url.searchParams.get('email');
    const company = url.searchParams.get('company');

    if (!leadEmail && !company) {
      return error('MISSING', 'Provide email or company name', 400);
    }

    let query = `SELECT * FROM followup_state WHERE tenant_id = ? AND status = 'active'`;
    let params = [user.tenantId];

    if (leadEmail) { query += ` AND lead_email = ?`; params.push(leadEmail); }
    if (company) { query += ` AND lead_company = ?`; params.push(company); }

    const result = await env.DB.prepare(query + ` ORDER BY updated_at DESC LIMIT 1`).bind(...params).first();
    if (!result) {
      // Return default follow-up timeline template
      return json({
        active: false,
        timeline: generateDefaultTimeline('develop', company || leadEmail || ''),
      });
    }

    return json({
      active: true,
      current_round: result.current_round,
      max_rounds: result.max_rounds,
      last_channel: result.last_channel,
      last_sent_at: result.last_sent_at,
      last_open_at: result.last_open_at,
      last_reply_at: result.last_reply_at,
      next_action: result.next_action,
      next_action_at: result.next_action_at,
      next_channel: result.next_channel,
      status: result.status,
    });
  } catch (e) {
    return error('PLAN_ERROR', e.message, 500);
  }
}

async function handleActiveFollowups(request, env, user) {
  try {
    const { results } = await env.DB.prepare(`
      SELECT * FROM followup_state
      WHERE tenant_id = ? AND status = 'active'
      ORDER BY next_action_at ASC NULLS LAST
      LIMIT 50
    `).bind(user.tenantId).all();

    return json({ data: results, count: results.length });
  } catch (e) {
    return error('LIST_ERROR', e.message, 500);
  }
}

async function handleCheckFollowups(request, env, user) {
  try {
    const body = await request.json();
    const { email, company, channel, reply_received, opened } = body;

    if (!email && !company) {
      return error('MISSING', 'Provide email or company', 400);
    }

    const ch = channel || 'email';

    // Check for existing followup state
    let existing = null;
    if (email) {
      existing = await env.DB.prepare(
        `SELECT * FROM followup_state WHERE tenant_id = ? AND lead_email = ? AND status = 'active' LIMIT 1`
      ).bind(user.tenantId, email).first();
    } else {
      existing = await env.DB.prepare(
        `SELECT * FROM followup_state WHERE tenant_id = ? AND lead_company = ? AND status = 'active' LIMIT 1`
      ).bind(user.tenantId, company).first();
    }

    const now_iso = now();
    const newId = uuid();

    if (existing) {
      // Update existing followup state
      let nextRound = existing.current_round;
      let nextAction = '';
      let nextActionAt = '';
      let nextChannel = 'email';

      if (reply_received) {
        // Reply received — complete this follow-up cycle
        nextAction = 'Awaiting reply — monitor for further engagement';
        nextActionAt = null;
      } else if (opened && existing.current_round < existing.max_rounds) {
        // Email was opened but no reply — advance to next round
        nextRound = existing.current_round + 1;
        nextAction = generateNextAction(nextRound, company || email);
        nextActionAt = addDays(now_iso, nextRound === 1 ? 3 : nextRound === 2 ? 7 : 14);
        nextChannel = nextRound === 2 ? 'whatsapp' : nextRound === 3 ? 'linkedin' : 'email';
      } else if (!opened) {
        // Not opened — try different angle
        nextAction = `Resend with different subject line (Round ${existing.current_round} follow-up)`;
        nextActionAt = addDays(now_iso, 5);
        nextChannel = ch;
      } else {
        // Max rounds reached — mark as completed
        nextAction = 'Follow-up sequence complete';
        nextActionAt = null;
      }

      await env.DB.prepare(`
        UPDATE followup_state SET
          current_round = ?, last_channel = ?, last_sent_at = ?,
          last_open_at = COALESCE(?, last_open_at),
          last_reply_at = COALESCE(?, last_reply_at),
          next_action = ?, next_action_at = ?, next_channel = ?,
          status = ?, updated_at = ?
        WHERE id = ?
      `).bind(
        nextRound, ch, now_iso,
        opened ? now_iso : null,
        reply_received ? now_iso : null,
        nextAction, nextActionAt, nextChannel,
        reply_received ? 'replied' : (nextRound >= existing.max_rounds && !nextActionAt ? 'completed' : 'active'),
        now_iso, existing.id
      ).run();

      // Sync customer status based on reply/open
      const newCrmStatus = reply_received ? 'negotiating' : (opened ? 'engaged' : 'contacted');
      await env.DB.prepare(
        "UPDATE customers SET status = ?, updated_at = ? WHERE tenant_id = ? AND (company_name = ? OR lead_company = ?)"
      ).bind(newCrmStatus, now_iso, user.tenantId, company, company).run().catch(() => {});

      return json({
        id: existing.id,
        updated: true,
        current_round: nextRound,
        next_action: nextAction,
        next_action_at: nextActionAt,
        next_channel: nextChannel,
      });
    } else {
      // Create new followup state
      const nextAction = generateDefaultTimeline('develop', company || email).steps[0];
      const nextActionAt = addDays(now_iso, 3);

      await env.DB.prepare(`
        INSERT INTO followup_state (id, tenant_id, user_id, lead_company, lead_email, last_channel,
          current_round, max_rounds, last_sent_at, next_action, next_action_at, next_channel, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, 1, 5, ?, ?, ?, ?, 'active', ?, ?)
      `).bind(
        newId, user.tenantId, user.id, company || null, email || null,
        ch, now_iso,
        nextAction.label, nextActionAt, ch,
        now_iso, now_iso
      ).run();

      // Sync customer status to 'contacted'
      await env.DB.prepare(
        "UPDATE customers SET status = 'contacted', updated_at = ? WHERE tenant_id = ? AND (company_name = ? OR lead_company = ?)"
      ).bind(now_iso, user.tenantId, company, company).run().catch(() => {});

      return json({
        id: newId,
        created: true,
        next_action: nextAction.label,
        next_action_at: nextActionAt,
        next_channel: ch,
      });
    }
  } catch (e) {
    return error('FOLLOWUP_ERROR', e.message, 500);
  }
}

function generateDefaultTimeline(purpose, company) {
  const actions = [
    { round: 1, label: `Send initial outreach to ${company || 'lead'}`, channel: 'email', delay_days: 1 },
    { round: 2, label: 'Share relevant case study or social proof', channel: 'email', delay_days: 3 },
    { round: 3, label: 'WhatsApp follow-up with personalized message', channel: 'whatsapp', delay_days: 7 },
    { round: 4, label: 'Connect and engage on LinkedIn', channel: 'linkedin', delay_days: 14 },
    { round: 5, label: 'Final follow-up with special incentive', channel: 'email', delay_days: 30 },
  ];
  return { steps: actions };
}

function generateNextAction(round, company) {
  const actions = {
    1: `Send initial outreach to ${company || 'lead'}`,
    2: 'Share relevant case study or social proof',
    3: 'WhatsApp follow-up with personalized message',
    4: 'Connect and engage on LinkedIn',
    5: 'Final follow-up with special incentive',
  };
  return actions[round] || `Follow-up round ${round} for ${company || 'lead'}`;
}

function addDays(dateStr, days) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().replace('T', ' ').substring(0, 19);
}
