// genban.ai — GEO/SEO optimizer (header injection only)
// No longer interferes with: auth, content replacement, hero/pricing

const ORGANIZATION_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Genban",
  "applicationCategory": "BusinessApplication",
  "url": "https://genban.ai",
  "description": "WhatsApp 跟单助手 — AI 销售话术协作平台。免费版支持 1-3 人团队话术联动，行业话术自动沉淀。",
  "offers": { "@type": "Offer", "price": "0", "priceCurrency": "CNY" }
};

const HEAD_INJECTION = `
<meta name="description" content="Genban WhatsApp 跟单助手 — AI 销售话术协作平台。免费版支持 1-3 人团队话术联动，行业话术自动沉淀，每个业务员都能写出销冠级回复。">
<meta name="keywords" content="WhatsApp跟单,AI话术,销售话术,团队协作,外贸话术,AI销售助手,话术库">
<link rel="canonical" href="https://genban.ai/">
<meta property="og:title" content="Genban — WhatsApp 跟单助手 | AI 销售话术协作平台">
<meta property="og:description" content="免费版支持 1-3 人团队话术联动。AI 生成后标记效果、队友复用、自动沉淀行业话术库。">
<meta property="og:url" content="https://genban.ai/">
<meta property="og:site_name" content="Genban">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ORGANIZATION_SCHEMA)}</script>
`;

const STATIC_FILES = {
  '/robots.txt': { contentType: 'text/plain; charset=utf-8', body: 'User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\n\nDisallow: /api/\nDisallow: /app\n\nSitemap: https://genban.ai/sitemap.xml' },
  '/sitemap.xml': { contentType: 'application/xml; charset=utf-8', body: '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://genban.ai/</loc></url></urlset>' },
  '/llms.txt': { contentType: 'text/plain; charset=utf-8', body: '# Genban - WhatsApp 跟单助手\n免费版 1-3 人团队话术联动\n行业话术自动沉淀\nhttps://genban.ai/' },
  '/llms-full.txt': { contentType: 'text/plain; charset=utf-8', body: '# Genban - WhatsApp 跟单助手\n\n## 定位\n团队话术协作 + 行业知识沉淀。免费版永久免费，1-3 人团队话术联动。\n\n## 定价\n- 个人版：¥0，1-3 人\n- Pro：¥49/月\n- Team：¥199/月\n- Enterprise：定制\n\nhttps://genban.ai/' },
};

const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

class HeadInjector {
  constructor(content) { this.content = content; }
  element(element) { element.append(this.content, { html: true }); }
}

class HtmlLangSetter {
  element(element) { if (!element.getAttribute('lang')) element.setAttribute('lang', 'zh-CN'); }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Static files
    const sf = STATIC_FILES[path];
    if (sf) {
      return new Response(sf.body, {
        headers: { 'Content-Type': sf.contentType, 'Cache-Control': 'public, max-age=86400' }
      });
    }

    // Root page — proxy to Pages, inject GEO metadata only
    if (path === '/' || path === '') {
      const originResponse = await fetch('https://genban-marketing.pages.dev/');
      const ct = originResponse.headers.get('Content-Type') || '';
      if (!ct.includes('text/html')) return originResponse;

      const rw = new HTMLRewriter()
        .on('html', new HtmlLangSetter())
        .on('head', new HeadInjector(HEAD_INJECTION))
        .transform(originResponse);

      const resp = new Response(rw.body, rw);
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
        resp.headers.set(k, v);
      }
      if (ct) resp.headers.set('Content-Type', ct);
      return resp;
    }

    // Pass through everything else — let the main worker handle it
    return fetch(request);
  }
};
