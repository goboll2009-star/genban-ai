# Genban.ai 产品升级技术方案

> 从 AI 话术助手 → AI 销售增长系统  
> 核心目标：帮企业复制销冠能力  
> 设计原则：MVP 优先，商业化验证驱动，避免过度工程化

---

## 目录

1. [产品信息架构](#1-产品信息架构)
2. [SaaS 后台结构](#2-saas-后台结构)
3. [数据库设计](#3-数据库设计)
4. [AI Agent 架构](#4-ai-agent-架构)
5. [企业知识库架构](#5-企业知识库架构)
6. [RAG 检索方案](#6-rag-检索方案)
7. [用户权限体系](#7-用户权限体系)
8. [多租户架构](#8-多租户架构)
9. [API 设计](#9-api-设计)
10. [MVP 开发路线图](#10-mvp-开发路线图)

---

## 1. 产品信息架构

### 1.1 产品导航结构

```
Genban.ai
│
├── 🏠 营销官网（genban.ai）
│   ├── 首页（Hero + 价值主张）
│   ├── 功能页（5 大模块总览）
│   ├── 定价页（Free / Pro / Team / Enterprise）
│   ├── 客户案例（Case Study）
│   ├── Blog / 资源中心
│   ├── 关于我们
│   ├── FAQ
│   └── 联系页面
│
├── 📱 产品 App（app.genban.ai）
│   │
│   ├── 🎯 工作台 Dashboard
│   │   ├── 快捷入口（生成话术 / 知识库 / 模拟训练）
│   │   ├── 今日统计（生成次数 / 采纳率 / 客户联系数）
│   │   └── 团队动态（谁刚完成了训练）
│   │
│   ├── 💬 模块1：AI 话术助手（现有能力，直接升级）
│   │   ├── 场景选择：破冰 / 跟进 / 报价 / 异议 / 成交
│   │   ├── 渠道切换：微信 / WhatsApp / 邮件 / 电话 / LinkedIn
│   │   ├── 输入客户消息 → AI 生成话术
│   │   ├── 话术历史（个人 + 团队共享）
│   │   ├── 收藏 / 评分 / 编辑 / 一键复制
│   │   └── 话术效果追踪（发送后的客户回复率）
│   │
│   ├── 📚 模块2：企业销售知识库（MVP 核心新增）
│   │   ├── 文档上传区（拖拽上传）
│   │   │   ├── 销冠聊天记录（微信/WhatsApp 导出）
│   │   │   ├── 成交案例文档
│   │   │   ├── 产品资料 / 规格书
│   │   │   ├── FAQ 文档
│   │   │   └── 培训手册
│   │   ├── 知识库状态
│   │   │   ├── 已学习文档数
│   │   │   ├── 知识条目数
│   │   │   ├── 上次更新时间
│   │   │   └── 知识覆盖率
│   │   ├── 知识检索（搜索企业知识）
│   │   └── 知识库设置（更新频率 / 清理 / 导出）
│   │
│   ├── 🎮 模块3：AI 销冠训练系统（Phase 2）
│   │   ├── 场景选择（基于企业真实客户场景）
│   │   ├── AI 模拟客户对话
│   │   ├── 实时评分面板
│   │   │   ├── 回应速度
│   │   │   ├── 话术匹配度
│   │   │   ├── 异议处理能力
│   │   │   └── 成交推进力
│   │   ├── 问题诊断 + 改进建议
│   │   ├── 个人训练记录 / 进步曲线
│   │   └── 团队训练排行榜
│   │
│   ├── 📊 模块4：AI 销售主管（Phase 2）
│   │   ├── 团队仪表盘
│   │   │   ├── 每人：联系数 / 跟进频率 / 回复效率 / 报价 / 成交率
│   │   │   └── 团队对比 / 趋势图
│   │   ├── 自动日报 / 周报 / 月报
│   │   ├── 异常预警（某业务员 3 天未跟进 / 成交率骤降）
│   │   └── 管理者洞察（谁需要培训 / 哪个环节卡住最多）
│   │
│   ├── 📈 模块5：AI 增长顾问（Phase 3）
│   │   ├── 产品维度：成交率排行 / 滞销预警
│   │   ├── 客户维度：成交画像 / 流失分析
│   │   ├── 渠道维度：ROI 对比
│   │   ├── 人员维度：培训需求识别
│   │   └── 增长建议（可执行行动项）
│   │
│   ├── ⚙️ 设置
│   │   ├── 个人设置（姓名 / 头像 / 密码）
│   │   ├── 团队管理（邀请成员 / 角色分配）
│   │   ├── 企业信息（公司名 / 行业 / 产品线）
│   │   ├── 订阅管理（查看方案 / 升级 / 账单）
│   │   └── API 密钥（企业版）
│   │
│   └── 👤 用户菜单
│       ├── 个人资料
│       ├── 我的话术收藏
│       ├── 训练记录
│       └── 退出登录
│
└── 📖 文档站（docs.genban.ai）
    ├── 快速上手
    ├── 功能指南
    ├── 企业部署指南
    ├── API 文档
    └── 更新日志
```

### 1.2 核心用户流程

**流程 A：销售人员日常使用（话术生成）**
```
登录 → 工作台 → 选择场景 → 选择渠道 → 输入客户消息 → AI 生成话术
→ 查看/编辑/复制 → 发送给客户 → 标记效果 → 优质话术自动进入团队库
```

**流程 B：管理者上传企业知识**
```
登录 → 知识库 → 上传销冠聊天记录/产品资料 → 系统自动学习
→ 查看知识覆盖率 → 话术生成时自动调用企业知识
```

**流程 C：新人训练**
```
登录 → 销冠训练 → 选择训练场景 → AI 模拟客户对话
→ 查看评分 → 查看改进建议 → 反复练习 → 查看进步曲线
```

**流程 D：管理者查看团队数据**
```
登录 → AI 销售主管 → 查看团队仪表盘 → 发现异常
→ 查看自动日报 → 安排培训 → 追踪改善
```

### 1.3 页面优先级（MVP 聚焦）

| 优先级 | 页面 | 理由 |
|---|---|---|
| P0 | 工作台 Dashboard | 所有操作的入口 |
| P0 | AI 话术助手（现有升级） | 核心价值，已有基础 |
| P0 | 企业知识库（上传 + 基础展示） | MVP 验证"企业专属"的核心差异 |
| P1 | 用户设置 / 团队管理 | 多用户必需 |
| P1 | 订阅管理 / 定价页 | 商业化必需 |
| P2 | AI 销冠训练系统 | 差异化能力 |
| P2 | AI 销售主管（日报/仪表盘） | 管理者价值 |
| P3 | AI 增长顾问 | 数据积累后才有价值 |

---

## 2. SaaS 后台结构

### 2.1 整体架构

```
                          Cloudflare Global Network
┌──────────────────────────────────────────────────────────────┐
│                                                               │
│  ┌─────────────┐   ┌──────────────┐   ┌──────────────────┐  │
│  │ Pages        │   │ Workers      │   │ Workers          │  │
│  │ (静态前端)    │   │ (API 服务)    │   │ (后台任务)        │  │
│  │              │   │              │   │                  │  │
│  │ genban.ai    │   │ api.genban.ai│   │ 知识库学习        │  │
│  │ app.genban.ai│   │              │   │ 日报生成          │  │
│  │ docs.genban.ai│  │ REST API     │   │ 分析计算          │  │
│  │              │   │ WebSocket    │   │                  │  │
│  └──────┬───────┘   └──────┬───────┘   └────────┬─────────┘  │
│         │                  │                     │            │
│         │         ┌────────┴────────┐            │            │
│         │         │                 │            │            │
│         ▼         ▼                 ▼            ▼            │
│  ┌──────────┐ ┌──────┐ ┌────────┐ ┌────────┐ ┌──────────┐   │
│  │ R2       │ │ D1   │ │ KV     │ │Vectorize│ │ Workers  │   │
│  │ 文件存储  │ │ 数据库│ │ 缓存   │ │向量存储 │ │ AI       │   │
│  │ 知识库文档│ │ 业务  │ │ Session│ │ 知识库  │ │ LLM 调用 │   │
│  │ 用户上传  │ │ 数据  │ │ 临时   │ │ 向量    │ │ 文本嵌入 │   │
│  └──────────┘ └──────┘ └────────┘ └────────┘ └──────────┘   │
│                                                               │
└──────────────────────────────────────────────────────────────┘
```

### 2.2 前端架构

```
前端（单页应用 SPA）
├── 框架：现有 HTML/CSS/JS 的渐进式升级
│   ├── MVP：原生 JS + 模块化（复用 dashboard-v2.html 代码风格）
│   └── 未来：可迁移到 React/Vue（不阻塞 MVP 上线）
│
├── 页面结构
│   ├── 营销官网：Cloudflare Pages 静态部署
│   ├── App 控制台：Cloudflare Pages + API 调用
│   └── 文档站：Cloudflare Pages 静态部署
│
├── 状态管理（MVP 简单方案）
│   ├── JWT Token（localStorage）
│   ├── 用户/团队信息（内存缓存 + API 刷新）
│   └── 不需要 Redux/Vuex（MVP 阶段）
│
└── UI 组件库
    └── 复用现有 dashboard-v2.html 的设计系统
        ├── CSS 变量体系（--bg, --card, --text, --accent 等）
        ├── 组件：卡片 / 表格 / 表单 / 按钮 / Toast / 弹窗
        └── 保持风格一致性
```

### 2.3 后端 API 服务（Cloudflare Workers）

```
api.genban.ai（单一 Worker，路由分发）
│
├── /api/auth/*          认证服务
│   ├── POST   /login           登录
│   ├── POST   /register        注册
│   ├── POST   /logout          登出
│   ├── GET    /me              当前用户信息
│   └── POST   /refresh-token   刷新 Token
│
├── /api/scripts/*        话术助手
│   ├── POST   /generate        生成话术
│   ├── GET    /history         话术历史（分页）
│   ├── POST   /:id/rate        评价话术
│   ├── POST   /:id/favorite    收藏话术
│   └── GET    /templates       场景模板列表
│
├── /api/knowledge/*      企业知识库
│   ├── POST   /upload          上传文档
│   ├── GET    /documents       文档列表
│   ├── DELETE  /documents/:id  删除文档
│   ├── GET    /status          知识库状态
│   ├── POST   /search          知识检索
│   └── POST   /relearn         重新学习
│
├── /api/training/*       销冠训练（Phase 2）
│   ├── POST   /start           开始训练
│   ├── POST   /respond         学员回复
│   ├── GET    /score           获取评分
│   └── GET    /history         训练历史
│
├── /api/analytics/*      数据分析（Phase 2-3）
│   ├── GET    /dashboard       团队仪表盘
│   ├── GET    /reports         报表列表
│   ├── GET    /reports/daily   日报
│   └── GET    /insights        AI 洞察
│
├── /api/team/*           团队管理
│   ├── GET    /members         成员列表
│   ├── POST   /invite          邀请成员
│   ├── DELETE  /members/:id    移除成员
│   └── PUT    /members/:id/role 修改角色
│
├── /api/billing/*        订阅计费
│   ├── GET    /plan            当前方案
│   ├── POST   /upgrade         升级方案
│   └── GET    /invoices        账单列表
│
└── /api/tenant/*         企业设置
    ├── GET    /settings          企业信息
    └── PUT    /settings          更新企业信息
```

### 2.4 后台任务 Worker

分离出一个独立的 Worker 处理异步任务，通过 KV 队列协调：

```
后台 Worker（通过 Cron Trigger 或 API 触发）
│
├── 知识库学习任务
│   ├── 文档解析（txt, csv, pdf, docx → 纯文本）
│   ├── 文本分块（Chunking）
│   ├── 向量化（Embedding → Vectorize）
│   └── 索引更新
│
├── 报表生成任务
│   ├── 日报（每日 18:00）
│   ├── 周报（每周一 08:00）
│   └── 月报（每月 1 日 08:00）
│
└── 数据清理任务
    ├── 过期 Session 清理
    └── 临时文件清理
```

### 2.5 技术选型总结

| 层级 | 技术 | 理由 |
|---|---|---|
| 前端 | 原生 HTML/CSS/JS（MVP） | 已有基础，零依赖，快速迭代 |
| 前端框架（未来） | React + Vite（可选） | 组件化，但 MVP 不需要 |
| API 服务 | Cloudflare Workers | 已有 geo-worker，延续技术栈 |
| 数据库 | Cloudflare D1（SQLite） | 免费额度大，边缘部署，SQL 兼容 |
| 向量存储 | Cloudflare Vectorize | 与 Workers 深度集成，免费额度 |
| 文件存储 | Cloudflare R2 | S3 兼容，免流出费 |
| 缓存 | Cloudflare KV | Session / 临时数据 |
| AI 推理 | Workers AI（@cf/meta/llama） | 嵌入 Cloudflare 生态，零配置 |
| 认证 | JWT + Workers 中间件 | 标准方案，无状态 |
| 定时任务 | Workers Cron Triggers | 原生支持 |

---

## 3. 数据库设计

### 3.1 D1 数据表（多租户）

```sql
-- ==========================================
-- 核心设计原则：
-- 1. 所有业务表带 tenant_id，实现数据隔离
-- 2. 外键级联：删除企业时清理所有数据
-- 3. 软删除优先（deleted_at），不丢数据
-- ==========================================

-- 企业/租户表
CREATE TABLE tenants (
    id              TEXT PRIMARY KEY,          -- UUID
    name            TEXT NOT NULL,             -- 企业名称
    industry        TEXT,                      -- 行业（电子/五金/服装/化工…）
    product_line    TEXT,                      -- 主营产品线
    plan            TEXT NOT NULL DEFAULT 'free', -- free / pro / team / enterprise
    status          TEXT NOT NULL DEFAULT 'active', -- active / suspended / cancelled
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 用户表
CREATE TABLE users (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email           TEXT NOT NULL,
    password_hash   TEXT NOT NULL,
    name            TEXT NOT NULL,
    role            TEXT NOT NULL DEFAULT 'salesperson', -- super_admin / admin / manager / salesperson
    avatar_url      TEXT,
    status          TEXT NOT NULL DEFAULT 'active', -- active / invited / disabled
    last_login_at   TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(tenant_id, email) -- 同企业内邮箱唯一
);

-- 话术记录表
CREATE TABLE scripts (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scene           TEXT NOT NULL,             -- icebreaking / followup / quotation / objection / closing
    channel         TEXT NOT NULL,             -- wechat / whatsapp / email / phone / linkedin
    customer_msg    TEXT NOT NULL,             -- 客户原始消息
    generated_text  TEXT NOT NULL,             -- AI 生成话术
    edited_text     TEXT,                      -- 用户编辑后的版本
    rating          INTEGER DEFAULT 0,         -- 1-5 评分
    is_favorite     INTEGER DEFAULT 0,         -- 是否收藏
    is_shared       INTEGER DEFAULT 0,         -- 是否分享到团队库
    effect          TEXT,                      -- 效果：replied / no_reply / converted
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_scripts_tenant ON scripts(tenant_id);
CREATE INDEX idx_scripts_user ON scripts(user_id);
CREATE INDEX idx_scripts_scene ON scripts(scene);
CREATE INDEX idx_scripts_shared ON scripts(tenant_id, is_shared);

-- 知识库文档表
CREATE TABLE knowledge_docs (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    uploaded_by     TEXT NOT NULL REFERENCES users(id),
    filename        TEXT NOT NULL,             -- 原始文件名
    file_type       TEXT NOT NULL,             -- txt / csv / pdf / docx / image
    file_size       INTEGER NOT NULL,          -- 字节数
    r2_key          TEXT NOT NULL,             -- R2 存储 key
    status          TEXT NOT NULL DEFAULT 'processing', -- processing / ready / failed
    chunk_count     INTEGER DEFAULT 0,         -- 分块数量
    token_count     INTEGER DEFAULT 0,         -- 估算 Token 数
    category        TEXT,                      -- 分类：chat_history / case / product / faq / training
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_knowledge_tenant ON knowledge_docs(tenant_id);
CREATE INDEX idx_knowledge_status ON knowledge_docs(status);

-- 知识向量索引表（与 Vectorize 的映射）
CREATE TABLE knowledge_vectors (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    doc_id          TEXT NOT NULL REFERENCES knowledge_docs(id) ON DELETE CASCADE,
    vectorize_id    TEXT NOT NULL,             -- Vectorize 中的 vector ID
    chunk_index     INTEGER NOT NULL,          -- 分块序号
    chunk_text      TEXT NOT NULL,             -- 分块原文（用于展示引用）
    token_count     INTEGER DEFAULT 0,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_vectors_tenant ON knowledge_vectors(tenant_id);
CREATE INDEX idx_vectors_doc ON knowledge_vectors(doc_id);

-- 训练记录表（Phase 2）
CREATE TABLE training_sessions (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id         TEXT NOT NULL REFERENCES users(id),
    scenario        TEXT NOT NULL,             -- 训练场景
    status          TEXT NOT NULL DEFAULT 'in_progress', -- in_progress / completed
    score_overall   INTEGER,                  -- 综合评分 0-100
    score_speed     INTEGER,                  -- 回应速度
    score_match     INTEGER,                  -- 话术匹配度
    score_objection INTEGER,                  -- 异议处理
    score_closing   INTEGER,                  -- 成交推进
    feedback        TEXT,                      -- AI 点评
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    completed_at    TEXT
);

CREATE INDEX idx_training_user ON training_sessions(user_id);

-- 训练对话明细表（Phase 2）
CREATE TABLE training_messages (
    id              TEXT PRIMARY KEY,
    session_id      TEXT NOT NULL REFERENCES training_sessions(id) ON DELETE CASCADE,
    role            TEXT NOT NULL,             -- customer / salesperson / system
    content         TEXT NOT NULL,
    score           INTEGER,                  -- 本条回复评分（仅 salesperson 消息有）
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 销售活动日志（Phase 2，用于 AI 主管）
CREATE TABLE activity_logs (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id         TEXT NOT NULL REFERENCES users(id),
    action          TEXT NOT NULL,             -- script_generated / customer_contacted / deal_closed
    detail          TEXT,                      -- JSON 附加信息
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_activity_tenant ON activity_logs(tenant_id);
CREATE INDEX idx_activity_user ON activity_logs(user_id);
CREATE INDEX idx_activity_date ON activity_logs(created_at);

-- 邀请码表
CREATE TABLE invitations (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    code            TEXT NOT NULL UNIQUE,      -- 6 位邀请码
    email           TEXT,                      -- 指定邮箱（可选，空则通用）
    role            TEXT NOT NULL DEFAULT 'salesperson',
    used_by         TEXT REFERENCES users(id),
    expires_at      TEXT NOT NULL,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 订阅记录表
CREATE TABLE subscriptions (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    plan            TEXT NOT NULL,
    status          TEXT NOT NULL DEFAULT 'active', -- active / cancelled / past_due
    seats           INTEGER DEFAULT 1,         -- 授权人数
    started_at      TEXT NOT NULL,
    expires_at      TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### 3.2 KV 存储用途

| KV Namespace | 用途 | 示例 |
|---|---|---|
| `sessions` | 用户登录 Session | `session:{token}` → `{user_id, tenant_id, expires}` |
| `rate_limits` | API 限流计数器 | `rl:{tenant_id}:{endpoint}:{minute}` → `count` |
| `knowledge_tasks` | 知识库处理任务队列 | `task:{doc_id}` → `{status, progress}` |

### 3.3 R2 存储结构

```
genban-knowledge/
├── {tenant_id}/
│   ├── chat_history/
│   │   └── {doc_id}_{filename}
│   ├── cases/
│   │   └── {doc_id}_{filename}
│   ├── products/
│   │   └── {doc_id}_{filename}
│   ├── faq/
│   │   └── {doc_id}_{filename}
│   └── training/
│       └── {doc_id}_{filename}
```

---

## 4. AI Agent 架构

### 4.1 Agent 全景图

```
                         ┌─────────────────────────┐
                         │     AI 编排层 (Orchestrator)  │
                         │     路由 / 上下文管理 / 工具调用    │
                         └────────────┬────────────┘
                                      │
        ┌─────────────┬───────────────┼───────────────┬─────────────┐
        ▼             ▼               ▼               ▼             ▼
  ┌──────────┐ ┌──────────┐ ┌──────────────┐ ┌──────────┐ ┌──────────┐
  │话术生成   │ │知识库     │ │销冠训练       │ │销售主管   │ │增长顾问   │
  │Agent     │ │Agent     │ │Agent         │ │Agent     │ │Agent     │
  │          │ │          │ │              │ │          │ │          │
  │模块1     │ │模块2     │ │模块3         │ │模块4     │ │模块5     │
  └──────────┘ └──────────┘ └──────────────┘ └──────────┘ └──────────┘
```

### 4.2 Agent 1：话术生成 Agent（模块1，现有能力升级）

```
话术生成 Agent
│
├── 输入
│   ├── 客户原始消息
│   ├── 场景类型（破冰/跟进/报价/异议/成交）
│   ├── 沟通渠道（微信/WhatsApp/邮件/电话/LinkedIn）
│   ├── 用户角色（新手/资深，影响话术风格）
│   └── 历史上下文（该客户之前的对话记录）
│
├── 处理流程
│   ├── 1. 理解意图：解析客户消息的真实意图
│   ├── 2. 检索知识：从企业知识库检索相关话术/案例/产品信息
│   │      └── 基于 Vectorize 的语义检索
│   ├── 3. 渠道适配：根据渠道调整格式
│   │      ├── 微信/WhatsApp：短句、自然、带表情符号
│   │      ├── 邮件：正式、结构化、带签名
│   │      ├── 电话：口语化、有节奏、标注停顿
│   │      └── LinkedIn：专业、简洁、带行动引导
│   ├── 4. 生成话术：调用 LLM（Workers AI @cf/meta/llama-3）
│   │      ├── System Prompt 注入企业知识库内容
│   │      ├── 语气控制（专业/热情/坚定/柔软）
│   │      └── 多语言适配（自动检测客户语言）
│   └── 5. 质量控制：检查长度、语气、信息完整性
│
├── 输出
│   ├── 3 个版本候选话术（保守/标准/进取）
│   ├── 话术分析（为什么这样写 / 关键说服点）
│   └── 下一步建议（如果客户回复 X，应该回 Y）
│
└── MVP 简化
    └── 第一版只生成 1 个版本，去掉候选和下一步建议
```

### 4.3 Agent 2：知识库 Agent（模块2，MVP 核心）

```
知识库 Agent
│
├── 文档学习流程
│   ├── 1. 上传 → R2 存储
│   ├── 2. 解析：提取纯文本（根据文件类型选解析器）
│   │      ├── .txt / .csv：直接读取
│   │      ├── .pdf：pdf-parse 或 Workers AI 文档解析
│   │      ├── .docx：mammoth.js
│   │      └── 聊天记录导出：解析微信/WhatsApp 格式
│   ├── 3. 清洗：去重 / 去噪 / 格式化
│   ├── 4. 分块：语义分块（按段落/对话轮次），每块 300-800 tokens
│   ├── 5. 向量化：
│   │      ├── Embedding 模型：@cf/baai/bge-base-en-v1.5（英文）
│   │      │                   @cf/baai/bge-small-zh-v1.5（中文）
│   │      └── 存储：Cloudflare Vectorize
│   └── 6. 更新索引：标记文档状态为 ready
│
├── 知识检索流程
│   ├── 1. 将用户查询转为向量
│   ├── 2. Vectorize 相似度检索（top-k = 5，threshold = 0.7）
│   ├── 3. 从 D1 获取对应 chunk_text（展示引用）
│   └── 4. 返回给话术生成 Agent 作为上下文
│
└── MVP 简化
    ├── 第一版只支持 .txt 和 .csv
    ├── 简单固定长度分块（500 字一块）
    └── 单一中文 Embedding 模型
```

### 4.4 Agent 3：销冠训练 Agent（模块3，Phase 2）

```
销冠训练 Agent
│
├── AI 客户模拟
│   ├── 基于企业真实客户数据生成客户画像
│   │      ├── 客户类型：价格敏感 / 质量导向 / 犹豫不决 / 专业买手
│   │      ├── 沟通风格：直接 / 迂回 / 友好 / 冷淡
│   │      └── 异议模式：砍价 / 比竞品 / 拖延 / 质疑质量
│   ├── 对话状态机
│   │      ├── 开场 → 需求了解 → 报价 → 异议处理 → 成交 / 流失
│   │      └── 每个阶段有 3-5 种可能的客户反应
│   └── 动态难度调整（根据学员表现）
│
├── 评分引擎
│   ├── 回应速度评分（是否在合理时间内回复）
│   ├── 话术匹配度（是否使用了企业知识库的优质话术）
│   ├── 异议处理（是否有效化解客户疑虑）
│   ├── 成交推进（是否在适当时机推进下一步）
│   └── 综合评分 + 逐条反馈
│
└── 训练建议
    ├── 薄弱环节识别
    ├── 推荐针对性练习场景
    └── 推荐学习企业知识库中的相关案例
```

### 4.5 Agent 4：销售主管 Agent（模块4，Phase 2）

```
销售主管 Agent
│
├── 数据收集
│   ├── 话术使用频率
│   ├── 客户联系数据（来自 activity_logs）
│   ├── 响应时间统计
│   └── 成交数据
│
├── 分析引擎（定时任务：每日 18:00）
│   ├── 个人维度
│   │      ├── 今日联系客户数
│   │      ├── 平均响应时间
│   │      ├── 话术采纳率
│   │      └── 成交转化漏斗
│   ├── 团队维度
│   │      ├── 团队对比排行
│   │      ├── 异常检测（某指标偏离团队均值 2σ）
│   │      └── 趋势分析（周环比/月环比）
│   └── 客户维度
│          ├── 沉默客户预警（3 天未跟进）
│          └── 高意向客户提醒
│
└── 报表生成
    ├── 日报模板：今日概况 / 个人表现 / 异常预警 / 明日建议
    ├── 周报模板：周趋势 / 团队对比 / 问题诊断 / 培训建议
    └── 月报模板：月度复盘 / 增长趋势 / ROI 分析 / 下月计划
```

### 4.6 Agent 5：增长顾问 Agent（模块5，Phase 3）

```
增长顾问 Agent
│
├── 多维度分析
│   ├── 产品维度
│   │      ├── 各产品线的话术使用频率
│   │      ├── 各产品线的成交率
│   │      └── 滞销产品预警
│   ├── 客户维度
│   │      ├── 成交客户画像（行业/规模/地区/痛点）
│   │      ├── 流失客户分析
│   │      └── 高价值客户特征
│   ├── 渠道维度
│   │      ├── 各渠道客户获取成本
│   │      ├── 各渠道成交率
│   │      └── 渠道 ROI 排名
│   └── 人员维度
│          ├── 销售能力雷达图
│          ├── 培训需求矩阵
│          └── 高潜人员识别
│
└── 增长建议引擎
    ├── 基于分析结果生成可执行建议
    ├── 建议优先级排序（影响力 × 可行性）
    └── 每条建议附带行动方案
```

### 4.7 Agent 调用架构（MVP 简化版）

```
MVP 第一版只需要一个 Agent 编排函数：

function orchestrateScriptGeneration(userInput) {
    // 1. 检索企业知识
    const knowledgeContext = await searchEnterpriseKnowledge(
        tenantId, userInput.query, { topK: 5 }
    );
    
    // 2. 构建 Prompt
    const systemPrompt = buildSystemPrompt({
        scene: userInput.scene,
        channel: userInput.channel,
        language: detectLanguage(userInput.customerMessage),
        knowledge: knowledgeContext,        // ← 企业专属上下文
        style: userInput.style || 'standard'
    });
    
    // 3. 调用 LLM
    const response = await ai.run('@cf/meta/llama-3.1-8b-instruct', {
        messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userInput.customerMessage }
        ],
        temperature: 0.7,
        max_tokens: 800
    });
    
    // 4. 后处理
    return postProcess(response);
}
```

---

## 5. 企业知识库架构

### 5.1 知识库数据流

```
┌─────────────────────────────────────────────────────────────────┐
│                        企业知识库数据流                            │
│                                                                   │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐  │
│  │ 销冠聊天   │    │ 成交案例   │    │ 产品资料   │    │ 培训文档   │  │
│  │ 记录       │    │          │    │          │    │          │  │
│  └─────┬─────┘    └─────┬─────┘    └─────┬─────┘    └─────┬─────┘  │
│        │               │               │               │         │
│        ▼               ▼               ▼               ▼         │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                    R2 文件存储                             │    │
│  │            genban-knowledge/{tenant_id}/...               │    │
│  └────────────────────────┬────────────────────────────────┘    │
│                           │                                      │
│                           ▼                                      │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              文档解析 Pipeline（后台 Worker）               │    │
│  │  ┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐  ┌──────────┐  │    │
│  │  │ .txt │  │ .csv │  │ .pdf │  │.docx │  │ 聊天记录   │  │    │
│  │  │ 直读  │  │ 直读  │  │ 解析  │  │ 解析  │  │ 格式化    │  │    │
│  │  └──┬───┘  └──┬───┘  └──┬───┘  └──┬───┘  └────┬─────┘  │    │
│  │     └─────────┴─────────┴─────────┴────────────┘        │    │
│  │                         │                                │    │
│  │                         ▼                                │    │
│  │              纯文本 → 清洗 → 分块 → 向量化                 │    │
│  └────────────────────────┬────────────────────────────────┘    │
│                           │                                      │
│              ┌────────────┴────────────┐                        │
│              ▼                         ▼                         │
│  ┌─────────────────────┐   ┌─────────────────────┐             │
│  │    D1 数据库          │   │   Vectorize 向量库    │             │
│  │  ┌───────────────┐  │   │  ┌───────────────┐  │             │
│  │  │ knowledge_docs│  │   │  │ namespace:    │  │             │
│  │  │ knowledge_    │  │   │  │ tenant_{id}   │  │             │
│  │  │ vectors       │  │   │  │               │  │             │
│  │  └───────────────┘  │   │  │ vector +      │  │             │
│  └─────────────────────┘   │  │ metadata:     │  │             │
│                            │  │ {doc_id,      │  │             │
│                            │  │  chunk_index, │  │             │
│                            │  │  category}    │  │             │
│                            │  └───────────────┘  │             │
│                            └─────────────────────┘             │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                     RAG 检索                               │   │
│  │                                                           │   │
│  │  用户查询 → Embedding → Vectorize.search(tenant_id, topK) │   │
│  │       → D1 取 chunk_text → 注入 LLM Prompt               │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### 5.2 文档解析策略

| 文件类型 | MVP 支持 | 解析方案 | 备注 |
|---|---|---|---|
| .txt | ✅ | 直接读取 | 最简单 |
| .csv | ✅ | 直接读取 + 按行列格式化 | 适合产品清单/FAQ 表格 |
| 微信聊天导出 | ✅ | 正则解析时间戳/发送者/内容，提取客户消息 | 核心差异化能力 |
| WhatsApp 导出 | ✅ | 类似微信，格式略有不同 | |
| .pdf | ❌（未来） | Workers AI 文档解析 或 pdf-parse | 可用第三方 API 过渡 |
| .docx | ❌（未来） | mammoth.js | 较复杂 |
| 图片/截图 | ❌（未来） | OCR + Workers AI Vision | Phase 3 |

### 5.3 分块策略

```
对话类内容（聊天记录）：
  按对话轮次分块（一问一答为一个块）
  每块约 200-500 tokens
  保留客户消息 + 销冠回复的完整轮次

文档类内容（产品资料、培训文档）：
  按段落分块（自然段落边界）
  每块约 300-800 tokens
  保持语义完整性，不在句子中间切断

FAQ 类内容：
  按 QA 对分块
  每块约 100-300 tokens
  问题作为标题，答案作为正文
```

### 5.4 Vectorize Namespace 设计

```
每个企业一个独立 Namespace（数据隔离 + 性能优化）

Namespace: tenant_{tenant_id}
│
├── vector_1: { 
│     id: "vec_xxx",
│     values: [0.12, -0.34, ...],    // 768 or 1024 dims
│     metadata: {
│         doc_id: "doc_xxx",
│         chunk_index: 0,
│         category: "chat_history",
│         source: "销冠张三-2024Q1"
│     }
│   }
├── vector_2: ...
└── vector_n: ...
```

### 5.5 知识库对话术生成的影响

```
没有企业知识库（当前）：
  Prompt: "你是一个外贸销售助手，帮我回复客户..."
  → 通用话术，无企业特色

有企业知识库（升级后）：
  Prompt: "你是{企业名}的销售代表。以下是企业的销售知识：
  
  【优秀话术示例】
  当客户说太贵了时，销冠王五通常这样回复：
  '我理解价格是您关心的点。我们和XX公司合作3年了，他们最初也有同样顾虑...'
  
  【产品信息】
  你们的优势是：交期比同行快 5 天，支持 OEM 最小起订量 500 件
  
  【成功案例】
  去年一个巴西客户，类似情况，最终通过样品试单建立信任...
  
  ---
  现在，请用上述风格和知识回复以下客户消息"
  → 企业定制话术，销冠风格，真实案例背书
```

---

## 6. RAG 检索方案

### 6.1 检索架构

```
                        用户查询
                           │
                           ▼
                  ┌─────────────────┐
                  │  查询预处理       │
                  │  - 语言检测      │
                  │  - 意图分类      │
                  │  - 关键词提取    │
                  │  - 查询扩展      │
                  └────────┬────────┘
                           │
              ┌────────────┴────────────┐
              ▼                         ▼
     ┌────────────────┐     ┌────────────────┐
     │ 语义检索         │     │ 关键词检索       │
     │ (Vectorize)     │     │ (D1 LIKE/FTS)  │
     │                 │     │                │
     │ Embedding →     │     │ SQL full-text  │
     │ Vector Search   │     │ search on      │
     │ top-K=10        │     │ chunk_text     │
     └────────┬────────┘     └────────┬────────┘
              │                       │
              └───────────┬───────────┘
                          │
                          ▼
                 ┌─────────────────┐
                 │  混合排序         │
                 │  - RRF 融合      │
                 │  - 语义分 + 关键词分 │
                 │  - 去重           │
                 │  → Top-5 结果     │
                 └────────┬────────┘
                          │
                          ▼
                 ┌─────────────────┐
                 │  重排序（可选）    │
                 │  - 相关性评分     │
                 │  - 时效性加权     │
                 │  - 来源权威性     │
                 └────────┬────────┘
                          │
                          ▼
                 ┌─────────────────┐
                 │  上下文组装       │
                 │  - 拼接 chunk     │
                 │  - 格式化引用     │
                 │  - Token 预算控制 │
                 └────────┬────────┘
                          │
                          ▼
                   注入 LLM Prompt
```

### 6.2 MVP 简化版（第一版上线）

```
MVP 阶段只保留最核心的语义检索：

用户查询
    │
    ▼
Embedding（@cf/baai/bge-small-zh-v1.5）
    │
    ▼
Vectorize.query(namespace: tenant_{id}, vector: queryVector, topK: 5)
    │
    ▼
D1 批量查 chunk_text
    │
    ▼
拼接到 System Prompt
```

跳过：查询扩展、混合检索、重排序。这些是优化项，不影响核心价值验证。

### 6.3 检索质量保障

| 机制 | MVP | Phase 2 |
|---|---|---|
| 语义检索 | ✅ Vectorize | 同 |
| 关键词检索 | ❌ | D1 FTS5 |
| 混合排序 | ❌ | RRF 融合 |
| 重排序 | ❌ | Cross-encoder |
| 查询改写 | ❌ | LLM 改写 |
| 引用溯源 | ✅ 显示来源文档 | 精确到段落 |
| 缓存热门查询 | ❌ | KV 缓存 |

### 6.4 Prompt 模板设计

```javascript
// 话术生成的 System Prompt 模板
const SYSTEM_PROMPT_TEMPLATE = `
你是{company_name}的外贸销售代表。你的沟通风格基于企业的实际销售经验。

## 企业背景
行业：{industry}
主营产品：{product_line}

## 企业销售知识（从知识库检索）
{knowledge_context}

## 当前场景
场景：{scene_name}
渠道：{channel}
沟通语言：{language}

## 回复要求
1. 使用上面的企业销售知识，模仿企业销冠的沟通风格
2. 回复要专业、自然，符合{channel}的沟通习惯
3. 长度控制在 80-200 字
4. 包含明确的下一步行动引导
5. 用{language}回复

## 注意事项
- 不要编造产品信息，只使用上面提供的企业知识
- 如果知识库中没有相关信息，用通用外贸知识补充
- 保持积极、专业但不咄咄逼人的语气
`;
```

---

## 7. 用户权限体系

### 7.1 角色定义（RBAC）

```
┌──────────────────────────────────────────────────────────────┐
│                        角色层级                                │
│                                                               │
│  ┌──────────────────────────────────────────┐                │
│  │  Super Admin（平台管理员）                  │                │
│  │  - 管理所有企业                             │                │
│  │  - 查看全局数据                             │                │
│  │  - 系统配置                                 │                │
│  │  - 不属于任何企业                            │                │
│  └──────────────────────────────────────────┘                │
│                    │                                          │
│                    ▼                                          │
│  ┌──────────────────────────────────────────┐                │
│  │  Admin（企业管理员）                        │                │
│  │  - 管理企业信息                             │                │
│  │  - 管理成员（增删改）                        │                │
│  │  - 管理订阅                                 │                │
│  │  - 管理知识库（上传/删除）                    │                │
│  │  - 查看所有数据报表                          │                │
│  └──────────────────────────────────────────┘                │
│                    │                                          │
│                    ▼                                          │
│  ┌──────────────────────────────────────────┐                │
│  │  Manager（销售主管/团队负责人）               │                │
│  │  - 查看团队仪表盘                           │                │
│  │  - 查看团队日报/周报/月报                    │                │
│  │  - 管理团队成员（仅自己团队）                  │                │
│  │  - 贡献知识库内容（上传）                     │                │
│  │  - 使用所有功能（话术/训练/分析）              │                │
│  └──────────────────────────────────────────┘                │
│                    │                                          │
│                    ▼                                          │
│  ┌──────────────────────────────────────────┐                │
│  │  Salesperson（销售人员）                    │                │
│  │  - 使用话术助手                              │                │
│  │  - 查看个人话术历史                          │                │
│  │  - 参加销冠训练                              │                │
│  │  - 查看个人数据                              │                │
│  │  - 查看共享话术库                            │                │
│  │  - 不能查看他人数据                          │                │
│  │  - 不能管理知识库（只能使用）                  │                │
│  └──────────────────────────────────────────┘                │
│                                                               │
│  特殊状态：                                                     │
│  ┌──────────────────────────────────────────┐                │
│  │  Individual（个人版用户）                    │                │
│  │  - 无企业归属                               │                │
│  │  - 无知识库功能                             │                │
│  │  - 只能使用基础话术助手                       │                │
│  └──────────────────────────────────────────┘                │
└──────────────────────────────────────────────────────────────┘
```

### 7.2 权限矩阵

| 功能 | Super Admin | Admin | Manager | Salesperson | Individual |
|---|---|---|---|---|---|
| 管理企业 | ✅ | ✅ | ❌ | ❌ | ❌ |
| 管理成员 | ✅ | ✅ | 仅自己团队 | ❌ | ❌ |
| 管理订阅 | ✅ | ✅ | ❌ | ❌ | ❌ |
| 上传知识库 | ✅ | ✅ | ✅ | ❌ | ❌ |
| 删除知识库 | ✅ | ✅ | ❌ | ❌ | ❌ |
| 话术助手 | ✅ | ✅ | ✅ | ✅ | ✅（限基础） |
| 查看共享话术库 | ✅ | ✅ | ✅ | ✅ | ❌ |
| 查看团队报表 | ✅ | ✅ | ✅ | ❌ | ❌ |
| 查看个人数据 | ✅ | ✅ | ✅ | ✅ | ❌ |
| 销冠训练 | ✅ | ✅ | ✅ | ✅ | ❌ |
| API 访问 | ✅ | ✅（企业版） | ❌ | ❌ | ❌ |

### 7.3 认证流程

```
1. 注册/登录
   ├── 邮箱 + 密码 → 注册（创建 user + tenant）
   ├── 邮箱 + 密码 → 登录 → 返回 JWT
   └── 邀请链接 → 注册（加入已有 tenant）

2. JWT Token 结构
   {
     sub: "user_xxx",        // 用户 ID
     tenant: "tenant_xxx",   // 企业 ID
     role: "salesperson",    // 角色
     iat: 1700000000,
     exp: 1700086400         // 24 小时过期
   }

3. 前端
   ├── Token 存 localStorage
   ├── 每次 API 请求带 Authorization: Bearer {token}
   └── 401 → 跳转登录页

4. Worker 中间件
   ├── 解析 JWT
   ├── 验证签名
   ├── 检查过期
   └── 注入 ctx.user = { id, tenantId, role }
```

### 7.4 数据隔离规则

```
API 层：
  - 所有查询自动带 WHERE tenant_id = ctx.user.tenantId
  - Manager 角色：额外过滤团队范围
  - Salesperson 角色：额外过滤 user_id = ctx.user.id

示例：
  GET /api/scripts/history
  → Salesperson：WHERE tenant_id=X AND user_id=Y
  → Manager：WHERE tenant_id=X AND user_id IN (团队列表)
  → Admin：WHERE tenant_id=X
```

---

## 8. 多租户架构

### 8.1 隔离方案

```
方案：共享数据库 + Tenant ID 隔离（D1 原生支持）

为什么选择这个方案：
  ✅ 成本最低（一个 D1 数据库服务所有企业）
  ✅ 开发简单（不需要动态创建数据库）
  ✅ D1 免费额度足够 MVP 阶段使用
  ✅ 升级路径清晰（未来可迁移到独立 D1）

隔离层级：
  ┌─────────────────────────────────────┐
  │  应用层                              │
  │  - API 中间件验证 JWT → tenant_id    │
  │  - 所有查询自动注入 tenant_id 条件    │
  ├─────────────────────────────────────┤
  │  数据库层                            │
  │  - 所有业务表有 tenant_id 列          │
  │  - 所有查询必须带 tenant_id WHERE     │
  ├─────────────────────────────────────┤
  │  存储层                              │
  │  - R2：按 tenant_id 分目录            │
  │  - Vectorize：按 tenant_id 分 namespace│
  ├─────────────────────────────────────┤
  │  缓存层                              │
  │  - KV key 前缀 tenant:{id}:          │
  └─────────────────────────────────────┘
```

### 8.2 企业注册流程

```
1. 用户访问 genban.ai → 点击"免费试用"
2. 填写：邮箱 + 密码 + 企业名称 + 行业
3. 系统自动：
   ├── 创建 tenant 记录
   ├── 创建用户（角色 = admin）
   ├── 创建 Vectorize namespace（tenant_{id}）
   ├── 创建 R2 目录（{tenant_id}/）
   └── 返回 JWT + 重定向到 app.genban.ai
4. 用户进入空的工作台（引导上传知识库）
```

### 8.3 数据隔离代码示例

```javascript
// Worker API 中间件
async function authMiddleware(request, env) {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader) return error(401, 'Missing token');
    
    const token = authHeader.replace('Bearer ', '');
    const payload = await verifyJWT(token, env.JWT_SECRET);
    
    return {
        userId: payload.sub,
        tenantId: payload.tenant,
        role: payload.role
    };
}

// 所有查询自动注入 tenant_id
async function getScriptHistory(env, user, params) {
    const { results } = await env.DB.prepare(`
        SELECT * FROM scripts 
        WHERE tenant_id = ? 
          AND user_id = ?
        ORDER BY created_at DESC 
        LIMIT ? OFFSET ?
    `).bind(user.tenantId, user.userId, params.limit, params.offset).all();
    
    return results;
}
```

### 8.4 企业隔离的安全性

```
防止跨企业数据访问的机制：
  1. JWT 中绑定 tenant_id（不可篡改）
  2. API 中间件强制注入 tenant_id 到所有查询
  3. 数据库不做跨 tenant 查询（除非 Super Admin）
  4. Vectorize namespace 隔离（search 时自动指定 namespace）
  5. R2 key 前缀包含 tenant_id
```

---

## 9. API 设计

### 9.1 API 设计规范

```
基础 URL：https://api.genban.ai/v1

通用规范：
  - RESTful 风格
  - JSON 请求/响应
  - Authorization: Bearer {token}
  - 分页：?page=1&page_size=20
  - 错误格式：{ "error": { "code": "xxx", "message": "xxx" } }
  - 所有响应带 request_id（追踪用）
```

### 9.2 核心 API 定义

```yaml
# ========== 认证 ==========
POST   /v1/auth/register
  Body: { email, password, name, company_name, industry }
  Response: { user, tenant, token }

POST   /v1/auth/login
  Body: { email, password }
  Response: { user, tenant, token }

GET    /v1/auth/me
  Response: { id, name, email, role, tenant, plan }

# ========== 话术助手（核心）==========
POST   /v1/scripts/generate
  Body: {
    scene: "icebreaking" | "followup" | "quotation" | "objection" | "closing",
    channel: "wechat" | "whatsapp" | "email" | "phone" | "linkedin",
    customer_message: "string",
    context_history: [{ role, content }],  // 可选：该客户历史对话
    language: "zh" | "en" | "es" | ...     // 可选：强制指定语言
  }
  Response: {
    id: "script_xxx",
    generated_text: "string",
    scene: "string",
    channel: "string",
    knowledge_sources: [{                    // 使用的企业知识引用
      doc_name: "销冠张三Q1记录",
      chunk_preview: "当客户说贵的时候..."
    }]
  }

GET    /v1/scripts/history
  Query: ?page=1&page_size=20&scene=followup&is_favorite=1
  Response: { data: [...], total, page, page_size }

POST   /v1/scripts/:id/rate
  Body: { rating: 1-5 }

POST   /v1/scripts/:id/favorite
  Body: { is_favorite: true }

POST   /v1/scripts/:id/share
  Body: {}  // 分享到团队库

# ========== 企业知识库（MVP 核心）==========
POST   /v1/knowledge/upload
  Content-Type: multipart/form-data
  Body: { file, category: "chat_history" | "case" | "product" | "faq" | "training" }
  Response: { id, filename, status: "processing", message: "文件已上传，正在学习..." }

GET    /v1/knowledge/documents
  Query: ?page=1&page_size=20&category=chat_history
  Response: {
    data: [{
      id, filename, file_type, file_size,
      status, chunk_count, created_at
    }],
    total
  }

DELETE /v1/knowledge/documents/:id
  Response: { success: true }

GET    /v1/knowledge/status
  Response: {
    total_docs, ready_docs, processing_docs,
    total_chunks, total_tokens,
    last_updated, coverage_score
  }

POST   /v1/knowledge/search
  Body: { query: "如何处理客户砍价" }
  Response: {
    results: [{
      doc_name, chunk_text, score, category
    }]
  }

# ========== 团队管理 ==========
GET    /v1/team/members
  Response: { data: [{ id, name, email, role, status, last_active }] }

POST   /v1/team/invite
  Body: { email, role: "manager" | "salesperson" }
  Response: { invitation_code, expires_at }

DELETE /v1/team/members/:id
  Response: { success: true }

# ========== 订阅 ==========
GET    /v1/billing/plan
  Response: { plan, status, seats, expires_at }

GET    /v1/billing/plans
  Response: [{ id, name, price, features, seats }]

# ========== 销冠训练（Phase 2）==========
POST   /v1/training/start
  Body: { scenario: "price_negotiation" }
  Response: { session_id, customer_first_message }

POST   /v1/training/:session_id/respond
  Body: { message: "string" }
  Response: { customer_response, score_current }

GET    /v1/training/:session_id/result
  Response: { score_overall, scores_detail, feedback, suggestions }

# ========== 数据分析（Phase 2-3）==========
GET    /v1/analytics/dashboard
  Query: ?period=this_week
  Response: { team_stats, member_ranking, alerts }

GET    /v1/analytics/reports/daily
  Query: ?date=2026-06-16
  Response: { summary, members, alerts }

GET    /v1/analytics/insights
  Response: [{ type, priority, title, description, action }]
```

### 9.3 API 限流策略

```
免费版：
  - 话术生成：20 次/天
  - 知识库：0（不可用）
  - API 访问：不可用

基础版/专业版：
  - 话术生成：200 次/天/人
  - 知识库：1GB 存储
  - API 访问：不可用

团队版：
  - 话术生成：500 次/天/人
  - 知识库：5GB 存储
  - API 访问：不可用

企业版：
  - 话术生成：无限
  - 知识库：50GB+ 存储
  - API 访问：可用

限流实现：KV 计数器 + Worker 中间件
  Key: rl:{tenant_id}:{endpoint}:{YYYYMMDDHH}
  Value: count
  TTL: 3600
```

### 9.4 错误码规范

```
400 Bad Request     - 参数错误
401 Unauthorized    - Token 缺失或无效
403 Forbidden       - 权限不足（角色不允许）
404 Not Found       - 资源不存在
409 Conflict        - 资源冲突（邮箱已注册等）
429 Too Many Requests - 超过限流
500 Internal Error  - 服务器错误

响应格式：
{
  "error": {
    "code": "QUOTA_EXCEEDED",
    "message": "今日话术生成次数已用完，请升级方案",
    "detail": { "current": 200, "limit": 200 }
  }
}
```

---

## 10. MVP 开发路线图

### 10.1 整体节奏

```
Phase 0 (当前) ─── 已有：基础话术助手单页 + Cloudflare 基础设施
         │
         ▼
Phase 1 (2-4 周) ─── MVP 上线：多租户 + 企业知识库 + 话术升级
         │             验证"企业专属 AI 销售助手"核心价值
         │
         ▼
Phase 2 (4-8 周) ─── 差异化构建：销冠训练 + AI 主管
         │             验证"复制销冠能力"和"管理者价值"
         │
         ▼
Phase 3 (8-12 周) ── 数据驱动：AI 增长顾问 + API 开放
         │             验证"数据分析驱动增长"
         │
         ▼
Phase 4 (持续) ─── 规模化：性能优化 / 高级功能 / 生态建设
```

### 10.2 Phase 1：MVP 上线（2-4 周，1 个全栈 + 1 个前端）

```
Week 1 — 基础设施搭建
├── ☐ 1.1 创建 D1 数据库，执行完整建表 SQL
├── ☐ 1.2 创建 KV Namespace（sessions / rate_limits）
├── ☐ 1.3 创建 R2 Bucket（genban-knowledge）
├── ☐ 1.4 创建 Vectorize Index（768 dims, cosine）
├── ☐ 1.5 搭建 API Worker 项目骨架（路由 + 中间件）
├── ☐ 1.6 实现 JWT 认证（注册 / 登录 / 中间件）
└── ☐ 1.7 实现 RBAC 权限中间件

Week 2 — 核心功能
├── ☐ 2.1 话术生成 API（集成 Workers AI LLM）
├── ☐ 2.2 话术历史 / 收藏 / 评分 API
├── ☐ 2.3 知识库上传 API（txt/csv → R2 → 解析 → Vectorize）
├── ☐ 2.4 知识库文档管理 API（列表 / 删除 / 状态）
├── ☐ 2.5 知识检索 API（语义搜索）
├── ☐ 2.6 话术生成集成知识库（RAG Pipeline）
└── ☐ 2.7 后台 Worker：文档解析 + 向量化

Week 3 — 前端升级
├── ☐ 3.1 登录/注册页面
├── ☐ 3.2 工作台 Dashboard（基于现有 dashboard-v2 升级）
├── ☐ 3.3 话术助手页面（场景选择 + 渠道切换 + 输入/输出）
├── ☐ 3.4 话术历史页面（列表 + 搜索 + 收藏/评分）
├── ☐ 3.5 知识库管理页面（上传 + 文档列表 + 状态展示）
├── ☐ 3.6 设置页面（个人信息 + 团队管理 + 订阅查看）
└── ☐ 3.7 前端多租户路由（登录后自动进入企业空间）

Week 4 — 测试 + 上线
├── ☐ 4.1 端到端测试（注册 → 上传知识 → 生成话术 → 验证知识引用）
├── ☐ 4.2 多租户隔离测试（两个企业互不可见数据）
├── ☐ 4.3 权限测试（各角色权限边界验证）
├── ☐ 4.4 限流测试
├── ☐ 4.5 部署到生产（api.genban.ai + app.genban.ai）
├── ☐ 4.6 监控 + 告警配置
└── ☐ 4.7 邀请 3-5 个种子用户测试

Phase 1 交付物：
  ✅ 多租户 SaaS 系统（注册/登录/企业空间）
  ✅ AI 话术助手（5 场景 × 5 渠道）
  ✅ 企业知识库（上传 → 学习 → 检索 → 注入话术）
  ✅ 基础团队管理（邀请/角色/权限）
  ✅ 可用的 Web App 控制台
```

### 10.3 Phase 2：差异化构建（4-8 周）

```
Week 5-6 — AI 销冠训练系统
├── ☐ AI 客户模拟引擎（客户画像 + 对话状态机）
├── ☐ 训练会话 API（开始 / 回复 / 评分 / 结束）
├── ☐ 评分引擎（4 维度评分）
├── ☐ 训练前端（对话界面 + 实时评分 + 反馈面板）
├── ☐ 个人训练记录 / 进步曲线
└── ☐ 训练场景管理（基于企业知识库生成场景）

Week 7-8 — AI 销售主管
├── ☐ Activity 数据采集（话术使用 / 客户联系记录）
├── ☐ 团队仪表盘 API + 前端
├── ☐ 自动日报 / 周报生成（Workers Cron Trigger）
├── ☐ 异常检测算法（均值偏移检测）
├── ☐ 报表查看页面
└── ☐ 管理者通知（邮件/站内）

Phase 2 交付物：
  ✅ 销冠训练系统（AI 客户模拟 + 评分 + 反馈）
  ✅ AI 销售主管（仪表盘 + 自动报表 + 异常预警）
```

### 10.4 Phase 3：数据驱动（8-12 周）

```
Week 9-12 — AI 增长顾问 + 生态
├── ☐ 多维度分析引擎（产品/客户/渠道/人员）
├── ☐ 增长建议引擎
├── ☐ 可视化分析页面
├── ☐ 企业 API 开放（企业版）
├── ☐ PDF/DOCX 文档解析支持
├── ☐ 多语言 Embedding 切换
└── ☐ 性能优化（缓存策略 / 查询优化）
```

### 10.5 关键决策说明

**为什么选择 Cloudflare 全家桶而不是自建？**
- 你们已经投了 Cloudflare（Workers + Pages + R2），迁移成本高
- D1 免费额度 5GB / 10 亿行读取 /月，MVP 够用
- Vectorize 免费额度 500 万向量，够 50-100 个企业客户
- Workers AI 有免费额度（LLaMA 3.1 / BGE Embedding）
- 零运维（不用管服务器/K8s/数据库扩容）

**为什么先做知识库而不是训练系统？**
- 知识库是训练系统的基础（训练场景需要企业真实数据）
- 知识库是话术助手升级的基础（RAG 让话术从通用变专属）
- 知识库的 ROI 最直接：上传销冠记录 → 话术立刻变好
- 训练系统需要更多 AI 工程投入，MVP 阶段 ROI 不明确

**为什么用原生 JS 而不是 React/Vue？**
- 已有 dashboard-v2.html 的成熟代码基础
- 1-2 人团队，不需要框架复杂度
- 可以在 Phase 3 引入框架（组件化重写），现在不必

### 10.6 成本估算（Cloudflare）

| 服务 | 免费额度 | MVP 预计用量 | 是否需要付费 |
|---|---|---|---|
| Workers | 10 万请求/天 | 5000 请求/天 | 免费 |
| D1 | 5GB / 10 亿行读/月 | < 500MB | 免费 |
| R2 | 10GB 存储 | < 2GB | 免费 |
| KV | 1000 万读/天 | < 50 万读/天 | 免费 |
| Vectorize | 500 万向量 | < 50 万向量 | 免费 |
| Workers AI | 每日免费额度 | 够用 | 免费（MVP） |
| Pages | 无限（500 次构建/月） | < 50 次构建/月 | 免费 |

**结论：MVP 阶段完全免费，零基础设施成本。**

---

## 附录 A：与现有代码的关系

```
现有文件                          升级后的用途
────────────────────────────────────────────────────
faq-preview.html                 → 营销官网首页（部分内容迁移）
dashboard-v2.html                → App 控制台基础模板
optimization/homepage-content-v2 → 营销官网内容素材
optimization/llms.txt            → 继续使用（SEO/GEO）
optimization/robots.txt          → 继续使用
optimization/sitemap.xml         → 继续使用
geo-worker/                      → 继续使用（GEO 优化）
SAAS-WEBSITE-KNOWLEDGE.md        → 参考资料保留
```

## 附录 B：关键风险与缓解

| 风险 | 影响 | 缓解措施 |
|---|---|---|
| Workers AI 可用性不稳定 | 话术生成失败 | 降级到通用 Prompt（不用知识库）|
| D1 性能瓶颈 | 查询变慢 | 加索引 / KV 缓存热点数据 |
| Vectorize 查询延迟 | 话术生成变慢 | 降低 topK / 缓存高频查询结果 |
| 知识库质量差 | RAG 效果不好 | 文档质量检查 + 用户引导 |
| 用户上传敏感数据 | 合规风险 | R2 加密 + 数据隔离 + 隐私政策 |

---

> **核心原则：先验证"企业专属 AI 销售助手"的价值，再堆功能。**
> Phase 1 的目标不是完美，是让一个企业用户上传销冠聊天记录后，能明显感受到 AI 回的话术更好了。
> 这个感受比任何技术指标都重要。

## 附录 C：实际实现状态（2026-06-17）

### 已完成

| 模块 | 功能 | 状态 |
|---|---|---|
| **认证系统** | JWT 注册/登录/中间件 | ✅ 已实现 |
| **多租户** | tenants 表 + tenant_id 隔离 + Vectorize namespace | ✅ 已实现 |
| **话术助手** | 5 场景 × 5 渠道 + RAG 知识库检索 | ✅ 已实现 |
| **话术历史** | 分页列表 + 场景筛选 + 收藏筛选 + 复制 | ✅ 已实现 |
| **知识库** | 上传(txt/csv/json) → 解析 → 分块 → Vectorize | ✅ 已实现 |
| **知识库管理** | 文档列表 + 删除 + 状态展示 + 统计 | ✅ 已实现 |
| **知识搜索** | 语义搜索 + 结果展示 | ✅ 已实现 |
| **团队管理** | 邀请成员 + 角色分配 + 移除 | ✅ 已实现 |
| **企业设置** | 企业信息编辑 + 订阅查看 | ✅ 已实现 |
| **工作台** | 统计卡片 + 快捷入口 + 最近话术 | ✅ 已实现 |
| **品牌定位** | Dashboard 品牌 Banner + Slogan | ✅ 已实现 |
| **销冠训练** | AI 客户模拟 + 对话练习 + LLM 评分反馈（MVP） | ✅ 已实现 |
| **i18n** | 16 语言支持 | ✅ 已实现 |

### 与设计文档的差异

| 设计文档 | 实际实现 | 原因 |
|---|---|---|
| R2 文件存储 | D1 直接存文本（knowledge_content 表） | MVP 简化，txt/csv < 5MB 时 D1 够用 |
| 4 维度评分（训练） | 1 次 LLM 综合评分 | MVP 极简验证，不做重引擎 |
| 混合检索（RRF） | 纯语义检索（Vectorize） | Phase 2 才需要 |
| 5 个 Agent 编排 | 1 个 LLM 调用 + 知识检索 | 先验证核心场景 |
| Super Admin 角色 | 未实现 | 先聚焦企业场景 |
| Individual 个人版 | 未实现 | 先聚焦企业场景 |

### 下一步优先级

1. **部署上线** — 种子用户验证"企业专属话术"价值
2. **PDF/DOCX 支持** — 扩展知识库文件类型
3. **训练系统升级** — 评分引擎 + 进步曲线
4. **AI 销售主管** — 团队仪表盘 + 自动报表
