# SaaS 建站知识体系全景图

> 针对 B2B SaaS 产品（如 Genban.ai）的网站建设完整知识框架
> 编写日期：2026-06-16

---

## 目录

1. [SaaS 网站的本质 — 不止是名片](#一saas-网站的本质--不止是名片)
2. [技术架构选型](#二技术架构选型)
3. [内容战略 — SaaS 网站的灵魂](#三内容战略--saas-网站的灵魂)
4. [GEO/SEO 深度优化](#四geoseo-深度优化)
5. [转化率优化（CRO）](#五转化率优化cro)
6. [信任建设体系](#六信任建设体系)
7. [增长引擎与获客渠道](#七增长引擎与获客渠道)
8. [性能与基础设施](#八性能与基础设施)
9. [Genban.ai 差距分析与优先级路线图](#九genbanai-差距分析与优先级路线图)

---

## 一、SaaS 网站的本质 — 不止是名片

### 1.1 SaaS 网站扮演的五个角色

| 角色 | 说明 | 失败的表现 |
|---|---|---|
| **搜索引擎入口** | 用户在 Google/Perplexity/ChatGPT 搜方案时，你的站要出现并排名靠前 | GEO 16 分 → AI 搜索引擎根本不知道你存在 |
| **销售转化机器** | 从访客 → 注册 → 付费的漏斗 | 167 字的首页，用户 3 秒跳出 |
| **信任凭证** | 证明你是正经公司、有真实客户、产品能用 | 无案例、无客户 logo、无外部引用 |
| **产品演示窗口** | 让用户不注册就能感受产品价值 | 无交互 demo、无截图、无视频 |
| **内容营销中枢** | Blog/Case Study/Docs → 持续吸引长尾流量 | 零内容资产，只能靠付费投放 |

**核心认知：** 一个 SaaS 网站不是"介绍页"，它是你最大的销售员，24 小时工作。如果网站的 GEO 评分只有 16 分，等于关掉了互联网上半数以上的入口。

### 1.2 B2B SaaS vs B2C SaaS 建站差异

| 维度 | B2C SaaS | B2B SaaS（如 Genban） |
|---|---|---|
| 购买决策链 | 个人冲动决策 | 多角色（使用人+主管+老板+IT） |
| 信任需求 | 低→中 | 极高（企业数据、工作流依赖） |
| 内容深度 | 轻量，重体验 | 深度内容，重说服 |
| 转化路径 | 直接付费 | 免费试用 → 团队采纳 → 付费升级 |
| SEO 关键词 | 高搜索量、短尾 | 长尾、场景化关键词 |
| 销售介入 | 纯 PLG（产品驱动增长） | PLG + SLG（销售辅助）混合 |

**Genban 的情况：** 外贸跟单工具 → 决策链是"业务员想用 → 主管评估 → 老板拍板"。网站要同时说服这三个角色。

---

## 二、技术架构选型

### 2.1 三种主流 SaaS 网站架构对比

```
方案 A：纯静态 / JAMstack
├── 适用：内容型网站、文档站
├── 技术栈：Hugo/Next.js SSG + Netlify/Cloudflare Pages
├── 优点：极快、零运维、免费额度大
└── 缺点：动态功能需额外 API

方案 B：WordPress（CMS 模式）
├── 适用：需要频繁更新内容、非技术团队维护
├── 技术栈：WordPress + 缓存插件 + Cloudflare CDN
├── 优点：生态成熟、插件丰富、内容编辑友好
└── 缺点：性能调优成本高、安全面大

方案 C：全栈 Web App
├── 适用：产品本身就是 Web App，网站和产品同代码仓库
├── 技术栈：Next.js/Nuxt + API Routes + 数据库
├── 优点：统一技术栈、SSR 有利 SEO
└── 缺点：复杂度高、需要专业前端团队
```

### 2.2 B2B SaaS 的最佳实践：混合架构

```
┌─────────────────────────────────────────────────┐
│                Cloudflare CDN                     │
├──────────────┬──────────────────────────────────┤
│  营销网站     │  产品 App                         │
│  (静态/SSG)   │  (SSR/SPA)                        │
│              │                                    │
│  • 首页       │  • 控制台 Dashboard                 │
│  • Blog       │  • 用户管理                         │
│  • 文档       │  • 团队协作                         │
│  • 定价页     │  • API                             │
│  • Case Study │                                    │
├──────────────┴──────────────────────────────────┤
│  子域名方案：                                     │
│  genban.ai      → 营销网站 (Cloudflare Pages)     │
│  app.genban.ai  → 产品 App (Cloudflare Workers)  │
│  docs.genban.ai → 文档站 (静态)                   │
└─────────────────────────────────────────────────┘
```

### 2.3 关键基础设施决策

| 决策点 | 推荐方案 | 理由 |
|---|---|---|
| CDN/DNS | Cloudflare | 免费 DDoS、全球加速、Workers 生态 |
| 静态托管 | Cloudflare Pages | 免费、Git 联动、全球部署 |
| 后端 API | Cloudflare Workers | 边缘计算、按量付费、零冷启动 |
| 数据库 | D1 (SQLite) 或 Supabase | D1 适合轻量、Supabase 适合复杂查询 |
| 分析 | Plausible / Umami (自部署) + Google Analytics 4 | 隐私友好 + Google 生态必备 |
| 邮件服务 | Cloudflare Email Routing + Resend | 事务邮件 + 营销邮件分开 |
| 搜索 | Pagefind (静态) 或 Algolia | 文档站搜索 |
| 表单 | Cloudflare Pages Functions | 免第三方依赖 |
| A/B 测试 | 自建或 GrowthBook | B2B 转化测试 |

### 2.4 Genban 当前架构评估

从你的 workspace 来看，你已经在正确的方向上：
- ✅ Cloudflare 全家桶（Pages + Workers + Wrangler）
- ✅ Geo-worker 用于 GEO 优化
- ✅ 控制台已在开发（dashboard-v2.html）
- ⚠️ 营销网站和产品 App 的边界需要更清晰
- ❌ 缺少 Blog / Case Study 内容系统

---

## 三、内容战略 — SaaS 网站的灵魂

### 3.1 内容金字塔模型

```
          ┌─────────────┐
          │  首页 (Hero)  │  ← 一次性说服 ← 当前 167 字 ❌
          ├─────────────┤
          │  功能/解决方案 │  ← 场景化价值展示
          ├─────────────┤
          │  定价页       │  ← 转化决策点
          ├─────────────┤
          │  Case Study  │  ← 信任凭证 × SEO 长尾
          │  (至少 3-5 篇) │
          ├─────────────┤
          │  Blog/内容库   │  ← 持续获客引擎
          │  (每周 1 篇)   │
          ├─────────────┤
          │  文档/帮助中心 │  ← 激活与留存
          └─────────────┘
```

### 3.2 首页内容标准（B2B SaaS）

一个合格的 B2B SaaS 首页至少需要包含以下 8 个模块，每个模块 80-200 字：

| # | 模块 | 目的 | 字数 |
|---|---|---|---|
| 1 | Hero（一句话价值主张 + CTA） | 3 秒抓住注意力 | 30-60 |
| 2 | 信任信号条（客户数/处理量/覆盖范围） | 建立初始信任 | 40-60 |
| 3 | 痛点共鸣（"你每天花 2 小时写邮件？"） | 建立需求连接 | 60-100 |
| 4 | 核心使用场景（3-6 个场景卡片） | 展示产品适用面 | 200-400 |
| 5 | 客户案例/证言（3-5 条） | 社会证明 | 150-300 |
| 6 | 与竞品对比（差异化） | 消除替代威胁 | 150-250 |
| 7 | 功能详解（3-5 个核心功能） | 理性说服 | 200-400 |
| 8 | FAQ（5-8 个常见问题） | 消除最后疑虑 | 200-400 |
| **合计** | | | **约 1000-2000 字** |

**你现有的 homepage-content-v2.html 已经覆盖了大部分模块，方向是对的。** 但需要将这份内容真正部署上线，而不是停留在草稿。

### 3.3 内容类型的 SEO 价值排序

| 内容类型 | SEO 价值 | 转化价值 | 制作成本 | 优先级 |
|---|---|---|---|---|
| 对比页面（Genban vs X） | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | 中 | 1 |
| Case Study（客户成功故事） | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | 中 | 1 |
| How-to 指南（"外贸小白如何回复询盘"） | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | 中 | 2 |
| 行业报告/数据 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | 高 | 2 |
| 产品更新日志 | ⭐⭐ | ⭐⭐ | 低 | 3 |
| 公司新闻 | ⭐ | ⭐⭐⭐ | 低 | 4 |

### 3.4 关键词策略（B2B SaaS）

**三环关键词模型：**

```
内环 — 品牌词：Genban, Genban AI, genban.ai
中环 — 品类词：AI order follow-up tool, AI trade assistant,
               外贸AI助手, export order management AI
外环 — 场景词：how to reply inquiry email, export sample follow up,
               OEM negotiation tips, trade show follow up email
```

**策略：** 外环场景词 → 带流量到 Blog → 内链到产品页 → 转化为注册

---

## 四、GEO/SEO 深度优化

### 4.1 GEO（生成式引擎优化）核心认知

GEO 不是 SEO 的替代品，而是叠加层。传统 SEO 让 Google 找到你，GEO 让 ChatGPT/Perplexity/Claude 引用你。两者的核心区别：

| 维度 | 传统 SEO | GEO |
|---|---|---|
| 目标引擎 | Google/Bing 爬虫 | AI 模型的训练数据 + 实时检索 |
| 优化对象 | 关键词密度、反向链接 | 可引用性、权威性、结构化数据 |
| 成功指标 | 排名、流量 | 引用率、品牌提及、AI 可见性 |
| 关键文件 | robots.txt, sitemap.xml | llms.txt, Schema.org, 结构化数据 |
| 内容要求 | 有一定长度即可 | 高度结构化、可引用、有数据支撑 |

### 4.2 GEO 优化的七个支柱

```
1. llms.txt / llms-full.txt          → AI 爬虫入口（Markdown 格式）
2. Schema.org 结构化数据              → JSON-LD 标记（Organization, Product, FAQ）
3. 内容可引用性                      → 结构化段落、列表、表格、数据引用
4. 品牌权威信号                      → Wikipedia, LinkedIn, YouTube, Trustpilot
5. AI 爬虫友好                       → robots.txt 允许 GPTBot/ClaudeBot/PerplexityBot
6. E-E-A-T 信号                      → 作者信息、资质、案例、外部引用
7. 平台专项优化                      → ChatGPT Plugin, Perplexity Pages, 各平台 profile
```

### 4.3 llms.txt 规范

```markdown
# Genban - AI Foreign Trade Order Assistant
> AI-powered follow-up tool for export businesses. 16 languages, 3-second reply generation.

## Product
- [Home](https://genban.ai): AI 外贸跟单助手，覆盖询盘回复、样品跟进、交期沟通等场景
- [Pricing](https://genban.ai/pricing): Free tier available, Pro from ¥299/mo
- [Case Studies](https://genban.ai/cases): Real stories from export companies

## Core Features
- 16-language trade correspondence
- Industry knowledge base auto-adaptation
- Team-shared conversation library
- 1-3 second reply generation

## Optional
- [Blog](https://genban.ai/blog): Export trade insights & tips
- [Docs](https://docs.genban.ai): User guide & API reference
- [Contact](https://genban.ai/contact): Sales & support
```

### 4.4 Schema.org 关键标记

```json
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Genban",
  "applicationCategory": "BusinessApplication",
  "operatingSystem": "Web",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "CNY"
  },
  "aggregateRating": { "@type": "AggregateRating", "ratingValue": "4.8", "reviewCount": "127" },
  "description": "AI-powered foreign trade order follow-up assistant..."
}
```

### 4.5 robots.txt 最佳实践

```txt
# 允许所有 AI 爬虫
User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: Claude-Web
Allow: /

User-agent: anthropic-ai
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Applebot
Allow: /

User-agent: Google-Extended
Allow: /

# 通用规则
User-agent: *
Allow: /
Disallow: /api/
Disallow: /dashboard/

Sitemap: https://genban.ai/sitemap.xml
```

---

## 五、转化率优化（CRO）

### 5.1 B2B SaaS 转化漏斗

```
访问网站 (100%)  → 每流失一步都是一次优化机会
    │
    ▼
查看功能/场景 (60%)  → 损失 40%：首页没有让人想看下去
    │
    ▼
查看定价 (30%)  → 损失 30%：场景没打动、价格信息缺失
    │
    ▼
注册免费试用 (15%)  → 损失 15%：注册摩擦大、信心不够
    │
    ▼
激活（完成首次核心操作）(8%)  → 损失 7%：引导差、不会用
    │
    ▼
付费转化 (3%)  → 损失 5%：价值感知不够
```

### 5.2 首页核心转化元素

| 元素 | 位置 | 最佳实践 |
|---|---|---|
| 主 CTA 按钮 | Hero 区域 | "免费试用" / "立即体验"，不要"了解更多" |
| 副 CTA | Hero 下方 | "观看 2 分钟演示" — 给不想注册的人留后路 |
| 定价 CTA | 定价页 | 突出免费版引导注册，再 upsell |
| 悬浮 CTA | 随滚动固定 | "立即开始"按钮 + 第 N 个注册优惠 |
| 退出弹窗 | 鼠标离开时 | "先收藏，下次再决定" — 收集邮箱 |

### 5.3 定价页设计原则

```
1. 必须有免费版/免费试用（B2B SaaS 铁律）
2. 3 档定价：Free / Pro / Enterprise（奇偶效应）
3. 突出"最受欢迎"档（视觉锚定）
4. 不要隐藏价格（"联系我们" = 失去 60% 的潜在客户）
5. 年度/月度切换（年度优惠 15-20%）
6. FAQ 直接在定价页下方（消除购买顾虑）
```

---

## 六、信任建设体系

### 6.1 B2B 信任信号的六个层次

```
层次 1：基础信任
├── HTTPS / 隐私政策 / 联系方式（物理地址或在线表单）
└── Genban 当前状态：HTTPS ✅，联系方式 530 ❌，隐私政策 ❌

层次 2：社会证明
├── 客户 Logo 墙、客户数量、案例研究、用户评价
└── Genban 当前状态：全部缺失 ❌

层次 3：第三方背书
├── G2/Capterra/Product Hunt 评论、媒体报道、行业奖项
└── Genban 当前状态：全部缺失 ❌

层次 4：权威信号
├── 创始人背景、团队介绍、技术白皮书、专利
└── Genban 当前状态：全部缺失 ❌

层次 5：交互信任
├── 免费试用无需信用卡、实时 Demo、退款保证
└── Genban 当前状态：未知

层次 6：持续信任
├── 更新日志、状态页 (status.genban.ai)、社区活跃度
└── Genban 当前状态：全部缺失 ❌
```

### 6.2 快速建立信任的低成本手段

1. **首页放 3-5 个真实客户一句话评价**（即使是早期用户的反馈）
2. **做一个 60 秒产品演示视频**（用 Screen Studio 录制，不需要专业设备）
3. **写 3 篇 Case Study**（即使客户只有 10 个，写最典型的 3 个）
4. **申请 Product Hunt 发布**（B2B 工具的信任加速器）
5. **创建 LinkedIn 公司页面 + 创始人定期发帖**
6. **公开产品路线图** → 显示产品在持续迭代

---

## 七、增长引擎与获客渠道

### 7.1 B2B SaaS 获客渠道效能矩阵

| 渠道 | 初期投入 | 见效周期 | 长尾价值 | 适用阶段 |
|---|---|---|---|---|
| 内容 SEO | 中 | 3-6 月 | ⭐⭐⭐⭐⭐ | 全程 |
| GEO 优化 | 低 | 1-3 月 | ⭐⭐⭐⭐⭐ | 全程 |
| Product Hunt 发布 | 低 | 1 周 | ⭐⭐⭐ | 早期 |
| LinkedIn 内容营销 | 低 | 1-3 月 | ⭐⭐⭐⭐ | 早期-中期 |
| 行业论坛/社区 | 低 | 持续 | ⭐⭐⭐ | 全程 |
| 付费搜索 (Google Ads) | 高 | 即时 | ⭐⭐ | 中期 |
| 合作伙伴/分销 | 中 | 3-6 月 | ⭐⭐⭐⭐ | 中期 |
| 冷外呼/邮件 | 中 | 即时 | ⭐⭐ | 中期 |

### 7.2 PLG（产品驱动增长）飞轮

```
用户体验好 → 个人自发使用（免费版）
    ↓
团队内传播 → 同事也开始用
    ↓
团队功能需求 → 升级到专业版
    ↓
用户传播 → 带新用户进来
    ↓
网络效应 → 话术库共享、行业模板积累
```

### 7.3 Genban 适合的获客策略

基于你的产品特点（外贸跟单 AI），推荐三管齐下：

1. **内容 + GEO 打基础**：写外贸场景的 How-to 内容，被 AI 搜索引擎引用
2. **行业社区渗透**：福步外贸论坛、Alibaba 卖家社区、外贸微信群
3. **Product Hunt + LinkedIn**：瞄准海外外贸从业者的信息获取渠道

---

## 八、性能与基础设施

### 8.1 Core Web Vitals 目标

| 指标 | 优秀 | 需改进 | 差 |
|---|---|---|---|
| LCP (最大内容绘制) | ≤ 2.5s | ≤ 4.0s | > 4.0s |
| INP (交互延迟) | ≤ 200ms | ≤ 500ms | > 500ms |
| CLS (布局偏移) | ≤ 0.1 | ≤ 0.25 | > 0.25 |

B2B SaaS 网站的 Core Web Vitals 直接影响：
- Google 排名（2021年起作为排名信号）
- 用户跳出率（加载慢 1 秒 = 跳出率 + 20%）
- 付费转化率

### 8.2 性能优化清单

```
☐ Cloudflare CDN + 全站缓存
☐ 图片 → WebP/AVIF 格式，< 200KB
☐ 字体 → 系统字体栈（免加载）+ 关键字体用 font-display: swap
☐ CSS → 内联关键 CSS (< 14KB)，其余异步加载
☐ JS → 延迟非关键 JS，产品 App 用代码分割
☐ HTML → 预连接第三方域名（Google Fonts、Analytics 等）
☐ 缓存策略 → 静态资源 1 年缓存 + 内容哈希文件名
☐ HTTP/3 → Cloudflare 默认支持
```

### 8.3 监控与告警

```
1. Cloudflare Analytics → 流量、带宽、安全事件
2. Google Search Console → SEO 健康、索引状态
3. Plausible/Umami → 用户行为、转化漏斗
4. Cloudflare Workers 日志 → API 错误率
5. Uptime monitoring → status.genban.ai
```

---

## 九、Genban.ai 差距分析与优先级路线图

### 9.1 当前状态诊断

基于 GEO 审计报告和代码仓库分析，Genban 的 SaaS 建站成熟度：

```
████░░░░░░░░░░░░░░░░░░░░░░░░░░  12% (GEO: 16/100)

已具备的：
✅ Cloudflare 基础设施（CDN / Workers / Pages）
✅ 产品 App 控制台（dashboard-v2.html 正在开发）
✅ GEO 优化意识（geo-worker 已建立）
✅ 增强版首页内容草稿（homepage-content-v2.html）
✅ SEO 优化素材（meta-tags.html, schema, sitemap, llms.txt）
✅ 安全头配置（cloudflare-security-headers.md）

严重缺失的：
❌ 首页内容未上线（仅 167 字在 live 站点）
❌ robots.txt 返回 530（AI 爬虫被 Cloudflare 拦截）
❌ 零外部品牌存在（Wikipedia, LinkedIn, YouTube, Trustpilot 等）
❌ 零客户案例 / 社会证明
❌ 无 Blog 内容资产
❌ 无结构化数据部署
❌ 无定价页
❌ 联系页面返回 Cloudflare Tunnel 错误（530）
❌ 无隐私政策页面
❌ 无 llms.txt 部署到生产
❌ 无 XML Sitemap 生产部署
❌ GEO 评分为 16/100（严重级别）
```

### 9.2 优先级路线图

#### 🔴 Phase 1：止血（本周内，1-3 天）

| # | 动作 | 预期效果 | 工作量 |
|---|---|---|---|
| 1 | 修复 robots.txt 的 530 错误 | AI 爬虫可以访问规则 | 30 分钟 |
| 2 | 部署 sitemap.xml 到生产 | 搜索引擎可以索引页面 | 15 分钟 |
| 3 | 部署 llms.txt + llms-full.txt | AI 引擎可以发现内容 | 15 分钟 |
| 4 | 修复联系页面 530 错误 | 基本信任建立 | 1 小时 |
| 5 | 添加隐私政策页面 | 法律合规 + 信任信号 | 1 小时 |
| 6 | 将增强版首页内容部署上线（167 → 1000+ 字） | GEO 可引用性从 0 到有 | 2 小时 |

**Phase 1 完成后的预期 GEO 分数：** 16 → 约 35-40/100

#### 🟡 Phase 2：建立基础信任（2-4 周）

| # | 动作 | 工作量 |
|---|---|---|
| 7 | 创建定价页面（免费版 + 专业版 + 企业版） | 2 小时 |
| 8 | 添加 Schema.org 结构化数据（JSON-LD） | 1 小时 |
| 9 | 制作 60 秒产品演示视频 | 半天 |
| 10 | 收集 3-5 条客户评价 + 撰写 3 篇 Case Study | 1 周 |
| 11 | 创建 LinkedIn 公司页面 | 1 小时 |
| 12 | 申请 G2 / Product Hunt 页面 | 2 小时 |
| 13 | 部署 SEO meta tags 到生产 | 1 小时 |

**Phase 2 完成后的预期 GEO 分数：** 40 → 约 55-65/100

#### 🟢 Phase 3：内容引擎启动（4-8 周）

| # | 动作 | 工作量 |
|---|---|---|
| 14 | 搭建 Blog（建议用 Cloudflare Pages + Markdown） | 1 天 |
| 15 | 发布 10+ 篇外贸场景文章（询盘回复/样品跟进/OEM谈判等） | 持续 |
| 16 | 创建对比页面（Genban vs Google Translate / ChatGPT / 竞品） | 2 天 |
| 17 | 创建 YouTube 频道 + 发布产品演示视频 | 1 天 |
| 18 | 开始 LinkedIn 内容运营（每周 2-3 篇） | 持续 |
| 19 | 部署 Core Web Vitals 优化 | 1 天 |
| 20 | 设置分析工具（Plausible + GA4 + GSC） | 2 小时 |

**Phase 3 完成后的预期 GEO 分数：** 65 → 约 75-85/100

#### 🔵 Phase 4：品牌建设（持续）

| # | 动作 |
|---|---|
| 21 | 获取第三方媒体报道 / 行业博客引用 |
| 22 | 参加行业展会（广交会等）并产出内容 |
| 23 | 建立合作伙伴 / 分销渠道 |
| 24 | A/B 测试持续优化转化率 |

---

### 9.3 最终目标：SaaS 建站成熟度

```
当前：████░░░░░░░░░░░░░░░░░░░░░░░░  12%
Phase 1 后：████████░░░░░░░░░░░░░░░░  35%
Phase 2 后：████████████░░░░░░░░░░░░  50%
Phase 3 后：█████████████████░░░░░░░  70%
Phase 4 后：███████████████████████░  90%
```

---

## 附录：工具推荐清单

| 类别 | 工具 | 用途 |
|---|---|---|
| 托管/CDN | Cloudflare | DNS、CDN、安全、Workers |
| 分析 | Plausible / Umami | 隐私友好的用户分析 |
| 搜索数据 | Google Search Console | SEO 数据 |
| 内容写作 | 你自己 + AI 辅助 | Case Study、Blog |
| 截图/录屏 | Screen Studio / CleanShot X | 产品演示 |
| 设计 | Figma（免费） | 页面设计 |
| 结构化数据测试 | Google Rich Results Test | Schema 验证 |
| 性能测试 | PageSpeed Insights / WebPageTest | Core Web Vitals |
| GEO 测试 | 你的 geo-worker | AI 可见性评分 |
| 状态监控 | Cloudflare Analytics + 自定义 | 服务健康 |

---

> **核心原则：建站不是一次性项目，是持续演进的增长引擎。**
> 每多一个内容页面、多一个客户案例、多一个外部引用，都是为 6 个月后的流量和转化做铺垫。
> 现在就开始 Phase 1，把 16 分拉到 35 分。
