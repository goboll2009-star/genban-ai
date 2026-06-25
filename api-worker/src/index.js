// ==========================================
// Genban API Worker — Main Entry
// api.genban.ai — v2 with Stripe billing
// ==========================================

import { corsHeaders, handleCORS, json, error } from './utils.js';
import { authMiddleware } from './auth.js';
import { handleAuthRoutes } from './routes/auth.js';
import { handleScriptRoutes, handleTenantStats } from './routes/scripts.js';
import { handleKnowledgeRoutes } from './routes/knowledge.js';
import { handleTrainingRoutes } from './routes/training.js';
import { handleAnalyticsRoutes } from './routes/analytics.js';
import { handleGrowthRoutes } from './routes/growth.js';
import { handleTeamRoutes } from './routes/team.js';
import { handleBillingRoutes } from './routes/billing.js';
import { handlePipelineRoutes } from './routes/pipeline.js';
import { handleCopilotRoutes } from './routes/copilot.js';
import { handleTrackingRoutes } from './routes/tracking.js';
import { handleFollowupRoutes } from './routes/followup.js';
import { handleStrategyRoutes } from './routes/strategy.js';
import { handlePerformanceRoutes } from './routes/performance.js';
import { handleQuotationRoutes } from './routes/quotation.js';
import { handleStaticPages } from './routes/pages_static.js';
import { handleDashboardRoutes } from './routes/dashboard.js';
import { handleOutcomeAnalyticsRoutes } from './routes/outcome_analytics.js';
import { handleExportRoutes } from './routes/export.js';
import { handleDataQualityRoutes } from './routes/dataquality.js';
import { handleUserStatsRoutes } from './routes/user_stats.js';
import { handleCustomerRoutes } from './routes/customers.js';

// Marketing pages origin
const MARKETING_ORIGIN = 'genban-marketing.pages.dev';
import { handleAnalysisRoutes } from './routes/analysis.js';
import { handleExecutiveRoutes } from './routes/executive.js';

// Routes that don't require authentication
const PUBLIC_ROUTES = [
  { method: 'POST', pattern: '/api/auth/register' },
  { method: 'POST', pattern: '/api/auth/login' },
  { method: 'POST', pattern: '/api/team/join' },
  { method: 'GET', pattern: '/api/billing/plans' },
  { method: 'POST', pattern: '/api/billing/webhook' },
  { method: 'GET', pattern: '/api/health' },
  { method: 'GET', pattern: '/api/auth/google' },
  { method: 'GET', pattern: '/api/auth/google/callback' },
  { method: 'GET', pattern: '/copilot' },
  { method: 'GET', pattern: '/copilot.html' },
  { method: 'GET', pattern: '/strategy' },
  { method: 'GET', pattern: '/strategy.html' },
  { method: 'GET', pattern: '/team' },
  { method: 'GET', pattern: '/team.html' },
  { method: 'GET', pattern: '/getting-started' },
  { method: 'GET', pattern: '/start' },
  { method: 'GET', pattern: '/admin' },
  { method: 'GET', pattern: '/admin.html' },
  { method: 'GET', pattern: '/import' },
  { method: 'GET', pattern: '/import.html' },
];

function isPublicRoute(method, path) {
  return PUBLIC_ROUTES.some(r => r.method === method && path === r.pattern);
}

// Keep-warm scheduled handler (every 5 min)
// Fix 5.3: Cold start prevention
async function scheduled(event, env, ctx) {
  const start = Date.now();
  try {
    // Hit health endpoint to warm up
    await env.DB.prepare('SELECT 1').run();
    const warmMsg = `Keep-warm at ${new Date().toISOString()}`;
    console.log(warmMsg + ` (${Date.now() - start}ms)`);
  } catch (e) {
    console.error('Keep-warm error:', e.message?.substring(0, 80));
  }
}

export default {
  scheduled(event, env, ctx) { return scheduled(event, env, ctx); },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;
    const origin = env.CORS_ORIGIN || '*';

    if (method === 'OPTIONS') {
      return handleCORS(request, env);
    }

    if (path === '/api/health' && method === 'GET') {
      return json({ status: 'ok', timestamp: Date.now() });
    }

    let response;

    try {
      // Marketing pages — proxy to Cloudflare Pages
      // .html and clean URLs get rewritten to -content files to bypass Pages Clean URL redirect
      if (path === '/' || path === '/pricing' || path === '/blog' || path === '/contact' || path === '/about' || path === '/privacy' || path === '/terms' || path.startsWith('/docs/') || (path.endsWith('.html') && !path.startsWith('/app/')) || path.endsWith('.css') || path.endsWith('.js') || path === '/favicon.ico' || path.startsWith('/images/')) {
        const marketingUrl = new URL(request.url);
        marketingUrl.hostname = MARKETING_ORIGIN;
        // Map marketing pages to -content files to avoid Pages' Clean URL self-redirect loop
        const contentPaths = {
          '/': '/root-content',
          '/index.html': '/root-content',
          '/pricing': '/pricing-content',
          '/pricing.html': '/pricing-content',
          '/blog': '/blog-content',
          '/blog.html': '/blog-content',
          '/contact': '/contact-content',
          '/contact.html': '/contact-content',
          '/about': '/about-content',
          '/about.html': '/about-content',
          '/privacy': '/privacy-content',
          '/privacy.html': '/privacy-content',
          '/terms': '/terms-content',
          '/terms.html': '/terms-content',
        };
        const contentPath = contentPaths[path] || path;
        // Try embedded content first (from pages_static.js) — faster and more reliable
        if (contentPath && (path === '/' || path === '/index.html' || Object.values(contentPaths).includes(contentPath))) {
          const staticResponse = await handleStaticPages(request, env, contentPath);
          if (staticResponse) return staticResponse;
        }
        // Fall back to proxy if not found in embedded content
        marketingUrl.pathname = contentPath;
        // CRITICAL: Don't pass original request (has Host: genban.ai header)
        // Pages project rejects requests with mismatched Host header → timeout (HTTP 000)
        const proxyHeaders = new Headers(request.headers);
        proxyHeaders.set('Host', MARKETING_ORIGIN);
        const proxyReq = new Request(marketingUrl.toString(), {
          method: request.method,
          headers: proxyHeaders,
          body: ['GET','HEAD'].includes(request.method) ? null : request.body,
        });
        return fetch(proxyReq);
      }

      // Email tracking pixel routes (public, loaded by email clients)
      if (path.startsWith('/api/track/')) {
        response = await handleTrackingRoutes(request, env, path, method);
        if (response) return addCors(response, origin);
      }

      // Pipeline sync routes (pre-auth, uses pre-shared key)
      if (path.startsWith('/api/pipeline/')) {
        response = await handlePipelineRoutes(request, env, null, path, method);
        if (response) return addCors(response, origin);
      }

      // Copilot page redirect
      if (path === '/quote' || path === '/quotation') {
        return new Response(null, { status: 302, headers: { 'Location': '/app/quotation.html' } });
      }

      if (path === '/team' || path === '/team.html') {
        return new Response(null, { status: 302, headers: { 'Location': '/app/team.html' } });
      }

      if (path === '/docs' || path === '/docs/' || path === '/docs/api.html') {
        return new Response(`<!DOCTYPE html><html lang="zh-CN"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>API 文档 - Genban V3.0</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#f5f5f5;color:#1a1a1a;line-height:1.6}
.container{max-width:900px;margin:0 auto;padding:30px 20px}
h1{font-size:26px;color:#075e54;margin-bottom:4px}
.subtitle{font-size:13px;color:#888;margin-bottom:24px}
.card{background:#fff;border-radius:10px;border:1px solid #e8e8e8;padding:20px;margin-bottom:16px}
.card h2{font-size:16px;color:#075e54;margin-bottom:6px}
.card .method{display:inline-block;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:700;color:#fff;margin-right:6px}
.get{background:#2563eb}
.post{background:#059669}
.need{background:#dc2626}
.free{background:#6b7280}
.card p{font-size:13px;color:#666;margin-bottom:8px}
pre{background:#1e293b;color:#e2e8f0;padding:14px;border-radius:8px;font-size:12px;overflow-x:auto;margin:8px 0}
code{font-family:'SF Mono',Monaco,monospace}
.url{font-size:14px;font-weight:600;color:#075e54;margin-bottom:4px}
.endpoints{display:grid;gap:8px;margin:12px 0}
.ep{display:flex;align-items:center;gap:8px;padding:8px 12px;background:#f8fafc;border-radius:6px;font-size:13px}
.ep .tag{font-size:10px;padding:2px 6px;border-radius:3px;color:#fff}
.try-btn{display:inline-block;padding:6px 14px;border-radius:6px;font-size:12px;font-weight:600;text-decoration:none;background:#128c7e;color:#fff;margin-top:6px}
.try-btn:hover{background:#0d6b5f}
</style></head><body>
<div class="container">
<h1> Genban V3.0 API 文档</h1>
<p class="subtitle">AI Sales Growth Operating System — 全部 REST API 端点</p>

<div class="card">
<h2>概览</h2>
<p>Base URL: <code>https://genban.ai</code></p>
<p>认证方式: <code>Authorization: Bearer &lt;token&gt;</code> (从 localStorage 获取)</p>
<p>获取 token: 登录 genban.ai → F12 → Application → Local Storage → <code>genban_token</code></p>
</div>

<div class="card"><h2><span class="method get">GET</span> <span class="method free">FREE</span> 系统</h2>
<div class="url">/api/health</div><p>健康检查</p>
<pre>curl https://genban.ai/api/health</pre></div>

<div class="card"><h2><span class="method post">POST</span> <span class="method free">FREE</span> 报价计算</h2>
<div class="url">/api/quotations/calculate</div><p>EXW / FOB / CIF / DDP 精确计算（12 航线 + 12 国关税）</p>
<pre>curl -X POST https://genban.ai/api/quotations/calculate \\
  -H "Content-Type: application/json" \\
  -d '{"unit_cost":0.025,"quantity":10000,"target_country":"DE","profit_margin":20}'</pre></div>

<div class="card"><h2><span class="method get">GET</span> <span class="method free">FREE</span> 参考数据</h2>
<div class="url">/api/quotations/rates/freight</div><p>获取运费参考表</p>
<div class="url">/api/quotations/rates/tariff</div><p>获取关税参考表</p>
<div class="url">/api/quotations/rates/packaging</div><p>获取包装配置表</p></div>

<div class="card"><h2><span class="method post">POST</span> <span class="method need">AUTH</span> 公司分析</h2>
<div class="url">/api/analysis/company</div><p>网站扫描 + LLM 分析 + 联系人挖掘</p>
<pre>curl -X POST https://genban.ai/api/analysis/company \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer &lt;token&gt;" \\
  -d '{"website":"example.com"}'</pre></div>

<div class="card"><h2><span class="method post">POST</span> <span class="method need">AUTH</span> 深度分析</h2>
<div class="url">/api/analysis/deep</div><p>公司分析 + 联系人 + 策略卡 + 风险评估</p></div>

<div class="card"><h2><span class="method post">POST</span> <span class="method need">AUTH</span> Sales Copilot</h2>
<div class="url">/api/copilot/generate</div><p>一次性生成 Email + WhatsApp + LinkedIn 三版开发信 + 跟进计划 (RAG 增强)</p></div>

<div class="card"><h2><span class="method post">POST</span> <span class="method need">AUTH</span> 报价 + AI 策略</h2>
<div class="url">/api/quotations/strategy</div><p>报价计算 + AI 谈判策略（推荐术语、价格锚点、让步空间、话术建议）</p></div>

<div class="card"><h2><span class="method post">POST</span> <span class="method need">AUTH</span> CEO 问</h2>
<div class="url">/api/executive/ask</div><p>自然语言业务问答（AI 分析脚本/报价/团队数据后回答）</p>
<div class="url">/api/executive/health</div><p>经营健康度报告</p>
<div class="url">/api/executive/recommend</div><p>AI 行动建议（基于数据的下一步优先事项）</p></div>

<div class="card"><h2><span class="method get">GET</span> <span class="method need">AUTH</span> 经营分析</h2>
<div class="url">/api/dashboard</div><p>综合仪表盘数据</p>
<div class="url">/api/strategy/overview</div><p>策略优化概览</p>
<div class="url">/api/team/performance</div><p>团队绩效排名</p></div>

<div class="card"><h2><span class="method post">POST</span> <span class="method need">AUTH</span> 知识库</h2>
<div class="url">/api/knowledge/upload</div><p>上传文档到知识库</p>
<div class="url">/api/knowledge/batch-import</div><p>批量导入话术（max 500 条/批）</p>
<pre>curl -X POST https://genban.ai/api/knowledge/batch-import \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer &lt;token&gt;" \\
  -d '{"entries":[{"generated_text":"...","channel":"knowledge","scene":"faq"}]}'</pre></div>

<div class="card"><h2><span class="method get">GET</span> <span class="method free">FREE</span> 页面列表</h2>
<div class="ep"><a href="/">/ — 营销官网</a></div>
<div class="ep"><a href="/copilot">/copilot — Sales Copilot 独立页</a></div>
<div class="ep"><a href="/getting-started">/getting-started — 快速入门</a></div>
<div class="ep"><a href="/import">/import — CSV 批量导入</a></div>
<div class="ep"><a href="/docs">/docs — 本页面</a> <span class="tag" style="background:#128c7e">NEW</span></div>
</div>
</div></body></html>
`, {
          headers: { 'Content-Type': 'text/html;charset=utf-8', 'Access-Control-Allow-Origin': '*' },
        });
      }

      if (path === '/copilot' || path === '/copilot.html') {
        const _p = await handleStaticPages(request, env, path);
        if (_p) return _p;
      }

      if (path === '/import' || path === '/import.html') {
        return handleStaticPages(request, env, '/import');
      }

      if (path === '/admin' || path === '/admin.html') {
        const _a = await handleStaticPages(request, env, '/admin');
        if (_a) return _a;
      }

      if (path === '/getting-started' || path === '/start') {
        return new Response(null, { status: 302, headers: { 'Location': '/copilot' } });
      }

      if (path === '/strategy' || path === '/strategy.html') {
        return new Response(null, { status: 302, headers: { 'Location': '/app/strategy.html' } });
      }


      // Redirect from /app (no .html) to /copilot (which handles auth gracefully)
      if (path === '/app' || path === '/app/') {
        return new Response(null, { status: 302, headers: { 'Location': '/copilot' } });
      }

      // Page handler - serve /app/*.html directly from Worker
      if (path.startsWith('/app/') && path.endsWith('.html')) {
        const _x = await handleStaticPages(request, env, path);
        if (_x) return _x;
      }

      // Quotation calculate and reference data (pre-auth)
      if (path === '/api/quotations/calculate') {
        response = await handleQuotationRoutes(request, env, null, path, method);
        if (response) return addCors(response, origin);
      }
      if (path.startsWith('/api/quotations/rates/')) {
        response = await handleQuotationRoutes(request, env, null, path, method);
        if (response) return addCors(response, origin);
      }

      if (isPublicRoute(method, path)) {
        if (path.startsWith('/api/auth/')) {
          response = await handleAuthRoutes(request, env, path, method);
        } else if (path === '/api/team/join') {
          response = await handleTeamRoutes(request, env, null, path, method);
        } else if (path.startsWith('/api/billing/')) {
          response = await handleBillingRoutes(request, env, null, path, method);
        }

        if (response) {
          return addCors(response, origin);
        }
        return addCors(error('NOT_FOUND', 'Not found', 404), origin);
      }

      const authResult = await authMiddleware(request, env);
      if (authResult.error) {
        return addCors(authResult.error, origin);
      }

      const { user } = authResult;
      // GCRA rate limit (generic cell rate algorithm) — burst-aware
      // Allows: 30 req/min with burst up to 5 extra in 10s window
      const rlKey = 'rl_gcra:' + user.id;
      const now_s = Math.floor(Date.now() / 1000);
      try {
        const rlState = await env.RATE_LIMITS.get(rlKey);
        let tat = now_s; // theoretical arrival time
        if (rlState) {
          const parsed = JSON.parse(rlState);
          tat = parsed.tat || now_s;
        }
        const increment = 2;  // 2 seconds per request = 30 req/min
        const burst = 10;     // allow burst of 10 extra seconds
        const newTat = Math.max(tat, now_s) + increment;
        const allowed = newTat - burst <= now_s;
        if (!allowed) {
          const retryAfter = Math.ceil(newTat - burst - now_s);
          return addCors(error('RATE_LIMITED', 'Too many requests. Please slow down.', 429), origin);
        }
        // Store new TAT with 120s TTL
        await env.RATE_LIMITS.put(rlKey, JSON.stringify({ tat: newTat }), { expirationTtl: 120 });
      } catch (rle) {
        console.log('Rate limit error:', rle.message?.substring(0, 80));
      }

      if (path.startsWith('/api/auth/')) {
        response = await handleAuthRoutes(request, env, path, method);
      } else if (path.startsWith('/api/scripts/')) {
        response = await handleScriptRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/knowledge/')) {
        response = await handleKnowledgeRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/training/')) {
        response = await handleTrainingRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/analytics/')) {
        response = await handleAnalyticsRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/growth/')) {
        response = await handleGrowthRoutes(request, env, user, path, method);
      } else if (path === '/api/tenant/stats' && method === 'GET') {
        response = await handleTenantStats(request, env, user);
      } else if (path.startsWith('/api/team/performance') || path === '/api/team/coach') {
        response = await handlePerformanceRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/team/') || path.startsWith('/api/tenant/')) {
        response = await handleTeamRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/billing/')) {
        response = await handleBillingRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/outcomes/')) {
        response = await handleOutcomeAnalyticsRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/data/')) {
        response = await handleDataQualityRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/export/')) {
        response = await handleExportRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/dashboard')) {
        response = await handleDashboardRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/user/')) {
        response = await handleUserStatsRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/quotations') || path.startsWith('/api/products')) {
        response = await handleQuotationRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/strategy/')) {
        response = await handleStrategyRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/followup/')) {
        response = await handleFollowupRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/executive/')) {
        response = await handleExecutiveRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/analysis/')) {
        response = await handleAnalysisRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/copilot/')) {
        response = await handleCopilotRoutes(request, env, user, path, method);
      } else if (path.startsWith('/api/customers')) {
        response = await handleCustomerRoutes(request, env, user, path, method);
      }

      if (response) {
        return addCors(response, origin);
      }

      return addCors(error('NOT_FOUND', 'Not found', 404), origin);
    } catch (e) {
      console.error('Unhandled error:', e);
      return addCors(error('SERVER_ERROR', 'Internal server error', 500), origin);
    }
  },
};

function addCors(response, origin) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(corsHeaders(origin))) {
    if (!headers.has(key)) {
      headers.set(key, value);
    }
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
