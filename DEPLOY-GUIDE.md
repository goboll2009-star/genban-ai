# Genban.ai Phase 1 部署完成状态

## 已部署资源

| 资源 | 状态 | 详情 |
|---|---|---|
| D1 数据库 | ✅ | `genban-db` — 8 张表已建（tenants, users, scripts, knowledge_docs, knowledge_content, knowledge_vectors, invitations, subscriptions） |
| KV SESSIONS | ✅ | `8d3827a3` — Session 存储 |
| KV RATE_LIMITS | ✅ | `0d0c6a93` — 限流计数 |
| Vectorize | ✅ | `genban-knowledge-index` — 768 维 cosine 索引 |
| API Worker | ✅ | `genban-api` — 路由 `api.genban.ai/*` |
| BG Worker | ✅ | `genban-bg` — 路由 `bg.genban.ai/*` |
| Pages 前端 | ✅ | `genban-app` — https://b0d08a18.genban-app.pages.dev |

## ⚠️ 待完成：DNS 配置

由于 OAuth token 缺少 DNS 写入权限，需要 **手动在 Cloudflare Dashboard** 添加 3 条 CNAME 记录：

1. 打开 https://dash.cloudflare.com/ → genban.ai → DNS → Records
2. 添加以下记录（**橙色云朵开启 = Proxied**）：

| 类型 | 名称 | 目标 | 代理 |
|---|---|---|---|
| CNAME | `api` | `genban.ai` | ✅ Proxied |
| CNAME | `bg` | `genban.ai` | ✅ Proxied |
| CNAME | `app` | `genban-app.pages.dev` | ✅ Proxied |

3. 然后在 Pages 项目设置中添加自定义域名：
   - Cloudflare Dashboard → Workers & Pages → genban-app → Custom Domains
   - 添加 `app.genban.ai`

## 验证步骤

DNS 生效后（通常 1-5 分钟），测试：

```bash
# 1. API 健康检查
curl https://api.genban.ai/api/health
# 预期: {"status":"ok"}

# 2. 公开定价 API
curl https://api.genban.ai/api/billing/plans
# 预期: {"plans":[...]}

# 3. 前端页面
open https://app.genban.ai
# 预期: 看到登录/注册页面

# 4. 注册测试
# 在前端页面注册一个账号，验证完整流程
```

## 本地开发

```bash
# API Worker
cd api-worker && npx wrangler dev

# BG Worker（另一个终端）
cd bg-worker && npx wrangler dev --port 8788

# 前端（修改 js/api.js 中的 BASE 指向 localhost:8787）
cd app && python3 -m http.server 3000
```

## 项目结构

```
Genban/
├── api-worker/          # API 服务 (api.genban.ai)
│   ├── wrangler.jsonc   # ✅ 已配置真实 IDs
│   ├── schema.sql       # D1 表结构
│   └── src/
│       ├── index.js     # 主入口 / 路由分发
│       ├── auth.js      # JWT 认证 / 密码哈希
│       ├── utils.js     # 工具 / 15 语言 i18n
│       └── routes/
│           ├── auth.js      # 注册/登录/me/refresh
│           ├── scripts.js   # 话术生成 (RAG Pipeline)
│           ├── knowledge.js # 知识库管理 (D1 存储)
│           └── team.js      # 团队/订阅/企业设置
│
├── bg-worker/           # 后台处理 (文档解析+向量化)
│   ├── wrangler.jsonc   # ✅ 已配置
│   └── src/index.js     # 文档处理 Pipeline
│
├── app/                 # 前端 SPA (app.genban.ai)
│   ├── index.html       # SPA 入口 (4 页面: 工作台/话术/知识库/设置)
│   ├── _redirects       # SPA 路由
│   └── js/
│       ├── api.js       # API 客户端
│       └── app.js       # Router / Auth / i18n (15 语言)
│
├── geo-worker/          # 现有 GEO 优化 Worker（保留）
├── PRODUCT-UPGRADE-DESIGN.md  # 产品升级技术方案
└── DEPLOY-GUIDE.md      # 本文件
```
