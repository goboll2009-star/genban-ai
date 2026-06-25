# Cloudflare 安全头配置

在 Cloudflare Dashboard → 你的域名 → Rules → Transform Rules → Modify Response Header 中添加以下规则：

## 规则：GEO 安全头（所有页面）

| 操作 | Header 名称 | 值 |
|------|-------------|-----|
| Set | `Strict-Transport-Security` | `max-age=31536000; includeSubDomains; preload` |
| Set | `X-Frame-Options` | `DENY` |
| Set | `X-Content-Type-Options` | `nosniff` |
| Set | `Referrer-Policy` | `strict-origin-when-cross-origin` |
| Set | `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |

对于 Content-Security-Policy，根据你的前端框架按需配置：

```http
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://genban.ai; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://genban.ai; font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'
```

## 部署路径

1. 登录 Cloudflare Dashboard → genban.ai
2. Rules → Transform Rules → Modify Response Header
3. 创建新规则，条件设为 "All incoming requests"
4. 按上表逐一添加 Set 操作
5. 保存并等待生效（通常 1-2 分钟）

如果你的站点使用 `_headers` 文件（Cloudflare Pages），也可以直接创建：

```
# /_headers
/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
```
