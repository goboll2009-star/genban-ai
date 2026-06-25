# 🚀 Genban.ai GEO 优化部署指南

## 文件清单

| 文件 | 部署位置 | 用途 |
|------|---------|------|
| `robots.txt` | 网站根目录 (`/robots.txt`) | AI 爬虫访问控制 + Sitemap 引用 |
| `sitemap.xml` | 网站根目录 (`/sitemap.xml`) | 搜索引擎页面发现 |
| `llms.txt` | 网站根目录 (`/llms.txt`) | LLM 快速上下文 |
| `llms-full.txt` | 网站根目录 (`/llms-full.txt`) | LLM 完整上下文 |
| `_headers` | 项目根目录或 `public/` | Cloudflare Pages 安全头 |
| `schema-organization.jsonld` | 嵌入首页 `<head>` | 结构化数据标记 |
| `meta-tags.html` | 嵌入首页 `<head>` | Meta 标签补全 |
| `homepage-content-v2.html` | 嵌入首页 `<body>` | 首页内容扩充 |

---

## 步骤 1：静态文件部署（robots.txt / sitemap.xml / llms.txt）

### 如果使用 Cloudflare Pages
将以下文件放入项目的 `public/` 目录（如不存在则创建）：
- `robots.txt`
- `sitemap.xml`
- `llms.txt`
- `llms-full.txt`
- `_headers`

重新部署即可。访问以下 URL 验证：
- https://genban.ai/robots.txt → 应返回 200 并显示内容
- https://genban.ai/sitemap.xml → 应返回 200 并显示 XML
- https://genban.ai/llms.txt → 应返回 200 并显示内容

### 如果使用 Cloudflare Workers
在 Worker 代码中添加路由处理，为以上路径返回对应文件内容。

### 验证命令
```bash
curl -I https://genban.ai/robots.txt
curl https://genban.ai/sitemap.xml
curl https://genban.ai/llms.txt
```

---

## 步骤 2：首页 Meta 标签

将 `meta-tags.html` 中的内容合并到首页 `<head>` 标签内：

1. 替换 `<html>` 标签为 `<html lang="zh-CN">`
2. 替换/补充 `<title>` 标签
3. 添加 `<meta name="description">` — 最关键的一个
4. 添加所有 Open Graph 和 Twitter Card 标签
5. 添加 `<link rel="canonical">`

---

## 步骤 3：JSON-LD 结构化数据

将 `schema-organization.jsonld` 中的 `<script type="application/ld+json">` 整块粘贴到首页 `<head>` 标签内。

**部署前务必检查：**
- `logo` URL 是否指向实际 Logo 文件
- `sameAs` 中的社媒链接是否为已创建的真实账号
- 如果没有社媒账号，先删除对应条目（别留死链）

---

## 步骤 4：首页内容扩充

将 `homepage-content-v2.html` 中的 6 个 `<section>` 块整合到现有首页中。

**内容扩充后预期效果：**
- 首页字数：167 → 800+ 字
- 新增区域：信任信号条、使用场景、客户案例、竞品对比、功能详解、FAQ
- AI 可引用块：0 → 15+

---

## 步骤 5：安全头配置

**选项 A：Cloudflare Pages `_headers` 文件**
已提供 `_headers` 文件，放入项目根目录即可。

**选项 B：Cloudflare Dashboard 手动配置**
参见 `cloudflare-security-headers.md`。

---

## 步骤 6：站长工具注册

部署完成后，注册以下平台并提交 Sitemap：

1. **Google Search Console**
   - https://search.google.com/search-console
   - 添加属性 → https://genban.ai
   - 提交 Sitemap：https://genban.ai/sitemap.xml

2. **Bing Webmaster Tools**
   - https://www.bing.com/webmasters
   - 添加站点 → 提交 Sitemap
   - 可选：配置 IndexNow

---

## 优先级与预估工作量

| 优先级 | 操作 | 预估耗时 | 分数提升 |
|--------|------|---------|---------|
| 🔴 关键 | Schema + robots.txt + Sitemap | 30 分钟 | 10-15 分 |
| 🔴 关键 | Meta 标签补全 | 15 分钟 | 5-8 分 |
| 🟡 高 | llms.txt 部署 | 5 分钟 | 3-5 分 |
| 🟡 高 | 首页内容扩充 | 2-4 小时 | 8-12 分 |
| 🟢 中 | 安全头配置 | 10 分钟 | 2-3 分 |
| 🟢 中 | 站长工具注册 | 20 分钟 | 3-5 分 |

**全部完成后预估 GEO 分数：16 → 55-65（严重 → 一般，接近良好）**

---

## 后续持续优化

- 创建 LinkedIn 企业页面 → 更新 sameAs
- 开通 YouTube 频道 → 发布教程视频
- 注册 Product Hunt → 发布产品
- 邀请用户在 G2/Trustpilot 留评
- 创建博客 → 发布外贸 AI 相关内容
- 争取行业媒体报道 → 建立 Wikipedia 知名度

---

## ✅ 已自动部署（2026-06-16）

以下 4 个文件已通过 Cloudflare Worker `genban-geo-optimizer` 部署上线：

| 文件 | URL | 状态 |
|------|-----|------|
| robots.txt | https://genban.ai/robots.txt | ✅ 200 OK |
| sitemap.xml | https://genban.ai/sitemap.xml | ✅ 200 OK |
| llms.txt | https://genban.ai/llms.txt | ✅ 200 OK |
| llms-full.txt | https://genban.ai/llms-full.txt | ✅ 200 OK |

Worker 信息：
- 名称：`genban-geo-optimizer`
- 路由：仅拦截上述 4 个路径，其余流量原封不动透传至源站
- 首页确认不受影响：https://genban.ai/ → 200 OK

## 🔲 待手动完成

| 优先级 | 操作 | 位置 |
|--------|------|------|
| 🔴 关键 | 将 `meta-tags.html` 合并到首页 `<head>` | 需要访问源码 |
| 🔴 关键 | 将 `schema-organization.jsonld` 粘贴到首页 `<head>` | 需要访问源码 |
| 🟡 高 | 将 `homepage-content-v2.html` 整合到首页 `<body>` | 需要访问源码 |
| 🟢 中 | 按 `cloudflare-security-headers.md` 配置安全头 | Cloudflare Dashboard |
| 🟢 中 | 在 Google Search Console 提交 sitemap | search.google.com |
| 🟢 中 | 在 Bing Webmaster Tools 提交 sitemap | bing.com/webmasters |
