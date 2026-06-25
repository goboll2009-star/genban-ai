// ==========================================
// Billing Routes — Stripe Checkout + Webhook
// ==========================================

import { uuid, now, json, error } from '../utils.js';
import Stripe from 'stripe';

// Plan definitions — aligned with genban.ai/pricing
const PLANS = {
  free: {
    id: 'free',
    name: { zh: '免费版', en: 'Free' },
    price: 0,
    features: [
      { zh: '每月 100 条话术', en: '100 scripts/month' },
      { zh: '1 个知识库文档', en: '1 knowledge doc' },
      { zh: '基础场景覆盖', en: 'Basic scenes' },
      { zh: '50MB 存储空间', en: '50MB storage' },
    ],
  },
  pro: {
    id: 'pro',
    name: { zh: '专业版', en: 'Pro' },
    price: 39,
    yearlyPrice: 388,
    features: [
      { zh: '每月 2,000 条话术', en: '2,000 scripts/month' },
      { zh: '10 个知识库文档', en: '10 knowledge docs' },
      { zh: '全部 7 大场景', en: 'All 7 scenes' },
      { zh: '个人话术库', en: 'Personal script library' },
      { zh: '500MB 存储空间', en: '500MB storage' },
      { zh: '优先客服支持', en: 'Priority support' },
    ],
  },
  enterprise: {
    id: 'enterprise',
    name: { zh: '企业版', en: 'Enterprise' },
    price: 299,
    yearlyPrice: 2880,
    features: [
      { zh: '每月 10,000 条话术', en: '10,000 scripts/month' },
      { zh: '无限知识库文档', en: 'Unlimited knowledge docs' },
      { zh: '10 个团队成员', en: '10 team members' },
      { zh: '团队话术库共享', en: 'Team script library' },
      { zh: '5GB 存储空间', en: '5GB storage' },
      { zh: '线上团队培训', en: 'Team training' },
    ],
  },
};

// Stripe Price IDs — create these in Stripe Dashboard and fill in
// Go to https://dashboard.stripe.com/products to create products/prices
const STRIPE_PRICES = {
  'pro_monthly':    'price_1R7viPP5Iyu53N8YfGQC5ZEq',
  'pro_yearly':     'price_1R7vi3P5Iyu53N8YVfLrxLhA',
  'enterprise_monthly': 'price_1R7vijP5Iyu53N8YF8GS2cJi',
  'enterprise_yearly':  'price_1R7vjCP5Iyu53N8YAdC8VWMi',
};

function getStripe(env) {
  if (!env.STRIPE_SECRET_KEY) {
    return null;
  }
  return new Stripe(env.STRIPE_SECRET_KEY);
}

// ==========================================
// Route handler
// ==========================================
export async function handleBillingRoutes(request, env, user, path, method) {
  // GET /api/billing/plans (public)
  if (path === '/api/billing/plans' && method === 'GET') {
    return json({ plans: Object.values(PLANS) });
  }

  // POST /api/billing/webhook (public, no auth)
  if (path === '/api/billing/webhook' && method === 'POST') {
    return handleWebhook(request, env);
  }

  // Authenticated routes below
  if (!user) return null;

  // GET /api/billing/plan
  if (path === '/api/billing/plan' && method === 'GET') {
    return handleGetPlan(env, user);
  }

  // POST /api/billing/create-checkout-session
  if (path === '/api/billing/create-checkout-session' && method === 'POST') {
    return handleCreateCheckoutSession(request, env, user);
  }

  // GET /api/billing/portal
  if (path === '/api/billing/portal' && method === 'GET') {
    return handlePortal(request, env, user);
  }

  return null;
}

// ==========================================
// GET /api/billing/plan
// ==========================================
async function handleGetPlan(env, user) {
  try {
    const sub = await env.DB.prepare(`
      SELECT plan, status, seats, started_at, expires_at, stripe_sub_id
      FROM subscriptions WHERE tenant_id = ? AND status = 'active'
      ORDER BY created_at DESC LIMIT 1
    `).bind(user.tenantId).first();

    const tenant = await env.DB.prepare(
      'SELECT plan, stripe_customer_id FROM tenants WHERE id = ?'
    ).bind(user.tenantId).first();

    return json({
      plan: sub?.plan || tenant?.plan || 'free',
      status: sub?.status || 'active',
      seats: sub?.seats || 1,
      hasStripeCustomer: !!tenant?.stripe_customer_id,
      startedAt: sub?.started_at || null,
      expiresAt: sub?.expires_at || null,
    });
  } catch (e) {
    return error('QUERY_FAILED', 'Failed to get plan', 500);
  }
}

// ==========================================
// POST /api/billing/create-checkout-session
// ==========================================
async function handleCreateCheckoutSession(request, env, user) {
  const stripe = getStripe(env);
  if (!stripe) {
    return json({
      note: 'Stripe not yet configured. Set STRIPE_SECRET_KEY env var and create Price IDs.',
      setupSteps: [
        '1. Get your Stripe Secret Key from https://dashboard.stripe.com/apikeys',
        '2. Add STRIPE_SECRET_KEY to wrangler.jsonc vars or: wrangler secret put STRIPE_SECRET_KEY',
        '3. Create products at https://dashboard.stripe.com/products',
        '4. Update STRIPE_PRICES in api-worker/src/routes/billing.js',
        '5. Set STRIPE_WEBHOOK_SECRET via: wrangler secret put STRIPE_WEBHOOK_SECRET',
      ],
    });
  }

  try {
    const body = await request.json();
    const { planId, interval } = body;

    if (!planId || !PLANS[planId]) {
      return error('INVALID_PLAN', 'Invalid plan. Use: free, pro, enterprise', 400);
    }

    if (planId === 'free') {
      return error('FREE_PLAN', 'Cannot purchase free plan', 400);
    }

    const priceKey = `${planId}_${interval === 'year' ? 'yearly' : 'monthly'}`;
    const priceId = STRIPE_PRICES[priceKey];

    if (!priceId || priceId.startsWith('price_') === false || priceId.includes('PRO') || priceId.includes('ENT')) {
      return json({
        note: 'Stripe Price IDs need to be configured. Create products/prices in Stripe Dashboard.',
        plan: planId,
        interval: interval || 'month',
        setupSteps: [
          '1. Go to https://dashboard.stripe.com/products',
          '2. Create product: ' + PLANS[planId].name.en + ' ' + (interval === 'year' ? 'Yearly' : 'Monthly') + ' — ¥' + (interval === 'year' ? PLANS[planId].yearlyPrice : PLANS[planId].price),
          '3. Copy the Price ID (starts with price_...)',
          '4. Update STRIPE_PRICES["' + priceKey + '"] in api-worker/src/routes/billing.js',
        ],
      });
    }

    // Get or create Stripe Customer
    let customerId;
    const tenant = await env.DB.prepare(
      'SELECT stripe_customer_id FROM tenants WHERE id = ?'
    ).bind(user.tenantId).first();

    if (tenant?.stripe_customer_id) {
      customerId = tenant.stripe_customer_id;
    } else {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { tenant_id: user.tenantId },
      });
      customerId = customer.id;
      await env.DB.prepare(
        'UPDATE tenants SET stripe_customer_id = ? WHERE id = ?'
      ).bind(customerId, user.tenantId).run();
    }

    // Create Checkout Session
    const appUrl = env.APP_URL || 'https://app.genban.ai';
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      mode: 'subscription',
      success_url: `${appUrl}/#settings?checkout=success`,
      cancel_url: `${appUrl}/#settings?checkout=canceled`,
      metadata: {
        tenant_id: user.tenantId,
        plan: planId,
        interval: interval || 'month',
      },
      allow_promotion_codes: true,
      billing_address_collection: 'auto',
    });

    return json({ url: session.url });
  } catch (e) {
    console.error('Checkout session error:', e);
    return error('CHECKOUT_FAILED', e.message || 'Failed to create checkout session', 500);
  }
}

// ==========================================
// GET /api/billing/portal
// ==========================================
async function handlePortal(request, env, user) {
  const stripe = getStripe(env);
  if (!stripe) return error('STRIPE_NOT_CONFIGURED', 'Stripe not configured', 503);

  try {
    const tenant = await env.DB.prepare(
      'SELECT stripe_customer_id FROM tenants WHERE id = ?'
    ).bind(user.tenantId).first();

    if (!tenant?.stripe_customer_id) {
      return error('NO_CUSTOMER', 'No Stripe customer found. Subscribe first.', 400);
    }

    const appUrl = env.APP_URL || 'https://app.genban.ai';
    const portal = await stripe.billingPortal.sessions.create({
      customer: tenant.stripe_customer_id,
      return_url: `${appUrl}/#settings`,
    });

    return json({ url: portal.url });
  } catch (e) {
    console.error('Portal error:', e);
    return error('PORTAL_FAILED', e.message, 500);
  }
}

// ==========================================
// POST /api/billing/webhook
// ==========================================
async function handleWebhook(request, env) {
  const stripe = getStripe(env);
  if (!stripe) return error('STRIPE_NOT_CONFIGURED', 'Stripe not configured', 503);

  try {
    const signature = request.headers.get('stripe-signature');
    if (!signature || !env.STRIPE_WEBHOOK_SECRET) {
      return error('WEBHOOK_ERROR', 'Missing signature or webhook secret', 400);
    }

    const body = await request.text();
    let event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, env.STRIPE_WEBHOOK_SECRET);
    } catch (e) {
      console.error('Webhook signature error:', e.message);
      return error('WEBHOOK_SIGNATURE', 'Invalid signature', 400);
    }

    console.log(`Stripe webhook: ${event.type}`);

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        await handleCheckoutCompleted(env, session);
        break;
      }
      case 'customer.subscription.updated': {
        const subscription = event.data.object;
        await handleSubscriptionUpdated(env, subscription);
        break;
      }
      case 'customer.subscription.deleted': {
        const subscription = event.data.object;
        await handleSubscriptionDeleted(env, subscription);
        break;
      }
      case 'invoice.paid': {
        console.log('Invoice paid:', event.data.object.id);
        break;
      }
      case 'invoice.payment_failed': {
        console.log('Payment failed:', event.data.object.id);
        break;
      }
    }

    return json({ received: true });
  } catch (e) {
    console.error('Webhook error:', e);
    return error('WEBHOOK_FAILED', e.message, 500);
  }
}

async function handleCheckoutCompleted(env, session) {
  const { tenant_id, plan } = session.metadata || {};
  if (!tenant_id || !plan) return;

  const subId = session.subscription;
  const customerId = session.customer;

  // Deactivate old subscription
  await env.DB.prepare(
    "UPDATE subscriptions SET status = 'inactive' WHERE tenant_id = ? AND status = 'active'"
  ).bind(tenant_id).run();

  // Create new subscription
  await env.DB.prepare(`
    INSERT INTO subscriptions (id, tenant_id, plan, status, seats, started_at, stripe_sub_id, stripe_customer_id)
    VALUES (?, ?, ?, 'active', 1, ?, ?, ?)
  `).bind(uuid(), tenant_id, plan, now(), subId, customerId).run();

  // Update tenant plan
  await env.DB.prepare(
    'UPDATE tenants SET plan = ?, updated_at = ? WHERE id = ?'
  ).bind(plan, now(), tenant_id).run();

  console.log(`Checkout completed: tenant=${tenant_id} plan=${plan}`);
}

async function handleSubscriptionUpdated(env, subscription) {
  const customerId = subscription.customer;

  const tenant = await env.DB.prepare(
    'SELECT id FROM tenants WHERE stripe_customer_id = ?'
  ).bind(customerId).first();

  if (!tenant) return;

  const expiresAt = subscription.current_period_end
    ? new Date(subscription.current_period_end * 1000).toISOString()
    : null;

  if (subscription.status === 'active') {
    await env.DB.prepare(
      "UPDATE subscriptions SET status = 'active', expires_at = ? WHERE stripe_sub_id = ?"
    ).bind(expiresAt, subscription.id).run();
  } else if (subscription.status === 'past_due') {
    await env.DB.prepare(
      "UPDATE subscriptions SET status = 'past_due' WHERE stripe_sub_id = ?"
    ).bind(subscription.id).run();
  }

  console.log(`Subscription updated: ${subscription.id} -> ${subscription.status}`);
}

async function handleSubscriptionDeleted(env, subscription) {
  const tenant = await env.DB.prepare(
    'SELECT id FROM tenants WHERE stripe_customer_id = ?'
  ).bind(subscription.customer).first();

  if (!tenant) return;

  await env.DB.prepare(
    "UPDATE subscriptions SET status = 'canceled' WHERE stripe_sub_id = ?"
  ).bind(subscription.id).run();

  await env.DB.prepare(
    "UPDATE tenants SET plan = 'free', updated_at = ? WHERE id = ?"
  ).bind(now(), tenant.id).run();

  console.log(`Subscription canceled: tenant=${tenant.id}`);
}

// ==========================================
// Plan limits helper
// ==========================================
export function getPlanLimits(plan) {
  const limits = {
    free:       { scriptsPerDay: 100, seats: 1, storageMB: 50, knowledgeDocs: 1 },
    pro:        { scriptsPerDay: 2000, seats: 1, storageMB: 500, knowledgeDocs: 10 },
    enterprise: { scriptsPerDay: 10000, seats: 10, storageMB: 5000, knowledgeDocs: 999 },
  };
  return limits[plan] || limits.free;
}

export { PLANS };
