-- Genban.ai D1 数据库 Schema
-- 多租户 SaaS 架构 — 个人版免费 1-3人话术联动 + 行业话术沉淀

PRAGMA foreign_keys = ON;

-- 企业/租户表
CREATE TABLE IF NOT EXISTS tenants (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    industry        TEXT,
    industry_code   TEXT,
    industry_sub    TEXT,
    product_line    TEXT,
    product_keyword TEXT,
    plan            TEXT NOT NULL DEFAULT 'free',
    status          TEXT NOT NULL DEFAULT 'active',
    invite_code     TEXT UNIQUE,
    max_seats       INTEGER DEFAULT 3,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 用户表
CREATE TABLE IF NOT EXISTS users (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email           TEXT NOT NULL,
    password_hash   TEXT NOT NULL,
    name            TEXT NOT NULL,
    role            TEXT NOT NULL DEFAULT 'salesperson',
    avatar_url      TEXT,
    status          TEXT NOT NULL DEFAULT 'active',
    last_login_at   TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(tenant_id, email)
);

CREATE INDEX IF NOT EXISTS idx_users_tenant ON users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- 话术记录表（增强版 — 行业标签 + 使用效果 + 复用追踪）
CREATE TABLE IF NOT EXISTS scripts (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scene           TEXT NOT NULL,
    channel         TEXT NOT NULL,
    customer_msg    TEXT NOT NULL,
    generated_text  TEXT NOT NULL,
    edited_text     TEXT,
    rating          INTEGER DEFAULT 0,
    is_favorite     INTEGER DEFAULT 0,
    is_shared       INTEGER DEFAULT 0,
    usage_outcome   TEXT DEFAULT NULL,
    outcome_at      TEXT DEFAULT NULL,
    industry_code   TEXT DEFAULT NULL,
    industry_sub    TEXT DEFAULT NULL,
    product_keyword TEXT DEFAULT NULL,
    reused_count    INTEGER DEFAULT 0,
    last_reused_at  TEXT DEFAULT NULL,
    contributed_to_library INTEGER DEFAULT 0,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_scripts_tenant ON scripts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_scripts_user ON scripts(user_id);
CREATE INDEX IF NOT EXISTS idx_scripts_scene ON scripts(scene);
CREATE INDEX IF NOT EXISTS idx_scripts_shared ON scripts(tenant_id, is_shared);
CREATE INDEX IF NOT EXISTS idx_scripts_industry ON scripts(industry_code, industry_sub);
CREATE INDEX IF NOT EXISTS idx_scripts_outcome ON scripts(tenant_id, usage_outcome);

-- 行业话术库（平台级匿名聚合）
CREATE TABLE IF NOT EXISTS industry_library (
    id              TEXT PRIMARY KEY,
    industry_code   TEXT NOT NULL,
    industry_sub    TEXT NOT NULL,
    product_keyword TEXT,
    scene           TEXT NOT NULL,
    channel         TEXT NOT NULL,
    script_text     TEXT NOT NULL,
    usage_outcome   TEXT NOT NULL,
    source_tenant_id TEXT,
    quality_score   REAL DEFAULT 0.0,
    included_count  INTEGER DEFAULT 0,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_library_industry ON industry_library(industry_code, industry_sub);
CREATE INDEX IF NOT EXISTS idx_library_scene ON industry_library(scene);
CREATE INDEX IF NOT EXISTS idx_library_product ON industry_library(product_keyword);

-- 每日用量追踪
CREATE TABLE IF NOT EXISTS daily_usage (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    usage_date      TEXT NOT NULL,
    scripts_generated INTEGER DEFAULT 0,
    bonus_earned    INTEGER DEFAULT 0,
    daily_limit     INTEGER DEFAULT 20,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(tenant_id, usage_date)
);

CREATE INDEX IF NOT EXISTS idx_usage_tenant_date ON daily_usage(tenant_id, usage_date);

-- 贡献记录
CREATE TABLE IF NOT EXISTS contribution_log (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id         TEXT NOT NULL REFERENCES users(id),
    script_id       TEXT NOT NULL REFERENCES scripts(id) ON DELETE CASCADE,
    action          TEXT NOT NULL,
    bonus_tokens    INTEGER DEFAULT 0,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_contrib_tenant ON contribution_log(tenant_id);
CREATE INDEX IF NOT EXISTS idx_contrib_user ON contribution_log(user_id);

-- 知识库文档表
CREATE TABLE IF NOT EXISTS knowledge_docs (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    uploaded_by     TEXT NOT NULL REFERENCES users(id),
    filename        TEXT NOT NULL,
    file_type       TEXT NOT NULL,
    file_size       INTEGER NOT NULL,
    status          TEXT NOT NULL DEFAULT 'processing',
    chunk_count     INTEGER DEFAULT 0,
    token_count     INTEGER DEFAULT 0,
    category        TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_knowledge_tenant ON knowledge_docs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_status ON knowledge_docs(status);

-- 知识库文档内容表
CREATE TABLE IF NOT EXISTS knowledge_content (
    id              TEXT PRIMARY KEY,
    doc_id          TEXT NOT NULL REFERENCES knowledge_docs(id) ON DELETE CASCADE,
    content         TEXT NOT NULL,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_content_doc ON knowledge_content(doc_id);

-- 知识向量索引表
CREATE TABLE IF NOT EXISTS knowledge_vectors (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    doc_id          TEXT NOT NULL REFERENCES knowledge_docs(id) ON DELETE CASCADE,
    vectorize_id    TEXT NOT NULL,
    chunk_index     INTEGER NOT NULL,
    chunk_text      TEXT NOT NULL,
    token_count     INTEGER DEFAULT 0,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_vectors_tenant ON knowledge_vectors(tenant_id);
CREATE INDEX IF NOT EXISTS idx_vectors_doc ON knowledge_vectors(doc_id);

-- 邀请码表
CREATE TABLE IF NOT EXISTS invitations (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    code            TEXT NOT NULL UNIQUE,
    email           TEXT,
    role            TEXT NOT NULL DEFAULT 'salesperson',
    used_by         TEXT REFERENCES users(id),
    expires_at      TEXT NOT NULL,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_invitations_code ON invitations(code);

-- 订阅记录表
CREATE TABLE IF NOT EXISTS subscriptions (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    plan            TEXT NOT NULL,
    status          TEXT NOT NULL DEFAULT 'active',
    seats           INTEGER DEFAULT 1,
    started_at      TEXT NOT NULL,
    expires_at      TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_tenant ON subscriptions(tenant_id);

-- 训练系统表
CREATE TABLE IF NOT EXISTS training_sessions (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id         TEXT NOT NULL REFERENCES users(id),
    scenario        TEXT NOT NULL,
    status          TEXT NOT NULL DEFAULT 'in_progress',
    score_overall   INTEGER,
    score_speed     INTEGER,
    score_match     INTEGER,
    score_objection INTEGER,
    score_closing   INTEGER,
    feedback        TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    completed_at    TEXT
);

CREATE INDEX IF NOT EXISTS idx_training_user ON training_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_training_tenant ON training_sessions(tenant_id);

CREATE TABLE IF NOT EXISTS training_messages (
    id              TEXT PRIMARY KEY,
    session_id      TEXT NOT NULL REFERENCES training_sessions(id) ON DELETE CASCADE,
    role            TEXT NOT NULL,
    content         TEXT NOT NULL,
    score           INTEGER,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_training_msgs_session ON training_messages(session_id);

-- 日报存储表
CREATE TABLE IF NOT EXISTS daily_reports (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    report_date     TEXT NOT NULL,
    report_type     TEXT NOT NULL DEFAULT 'daily',
    summary         TEXT NOT NULL,
    detail          TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(tenant_id, report_date, report_type)
);

CREATE INDEX IF NOT EXISTS idx_reports_tenant ON daily_reports(tenant_id);
CREATE INDEX IF NOT EXISTS idx_reports_date ON daily_reports(report_date);

-- AI 增长顾问分析表
CREATE TABLE IF NOT EXISTS growth_insights (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    insight_type    TEXT NOT NULL,
    category        TEXT NOT NULL,
    title           TEXT NOT NULL,
    description     TEXT NOT NULL,
    priority        INTEGER DEFAULT 2,
    data_snapshot   TEXT,
    generated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_insights_tenant ON growth_insights(tenant_id);
CREATE INDEX IF NOT EXISTS idx_insights_type ON growth_insights(insight_type);

-- ==========================================
-- Script Library (WhatsApp 跟单助手)
-- ==========================================
CREATE TABLE IF NOT EXISTS script_library (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  script_text TEXT NOT NULL,
  tag TEXT DEFAULT '通用',
  customer_msg TEXT DEFAULT '',
  use_count INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_script_library_tenant ON script_library(tenant_id);
CREATE INDEX IF NOT EXISTS idx_script_library_user ON script_library(tenant_id, user_id);
CREATE INDEX IF NOT EXISTS idx_script_library_created ON script_library(tenant_id, created_at DESC);

-- Pipeline leads (synced from local pipeline to SaaS)
CREATE TABLE IF NOT EXISTS pipeline_leads (
    id              TEXT PRIMARY KEY,
    source_lead_id  INTEGER,
    company         TEXT,
    website         TEXT,
    domain          TEXT,
    country         TEXT,
    product_line    TEXT,
    grade           TEXT,
    score           INTEGER DEFAULT 0,
    status          TEXT DEFAULT 'new',
    contact_name    TEXT,
    contact_title   TEXT,
    contact_linkedin TEXT,
    emails          TEXT DEFAULT '[]',
    phones          TEXT DEFAULT '[]',
    discovered_at   TEXT,
    last_action     TEXT,
    last_action_at  TEXT,
    notes           TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_pipeline_leads_domain ON pipeline_leads(domain);
CREATE INDEX IF NOT EXISTS idx_pipeline_leads_status ON pipeline_leads(status);
CREATE INDEX IF NOT EXISTS idx_pipeline_leads_updated ON pipeline_leads(updated_at);
-- Customer CRM table
CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  company_name TEXT NOT NULL,
  website TEXT,
  contact_name TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  country TEXT,
  industry TEXT,
  source TEXT DEFAULT 'manual',
  status TEXT DEFAULT 'new',
  score INTEGER DEFAULT 0,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_customers_tenant ON customers(tenant_id);
CREATE INDEX IF NOT EXISTS idx_customers_status ON customers(status);

-- ==========================================
-- LLM 调用日志表（Token 消耗 + 性能追踪）
-- 2026-06-25: Added for 1.9 / 8.6 check items
-- ==========================================
CREATE TABLE IF NOT EXISTS llm_calls (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  user_id TEXT,
  trace_id TEXT,
  route TEXT NOT NULL,
  model TEXT NOT NULL,
  input_tokens INTEGER DEFAULT 0,
  output_tokens INTEGER DEFAULT 0,
  latency_ms INTEGER DEFAULT 0,
  status TEXT DEFAULT 'success',
  error_message TEXT,
  cached INTEGER DEFAULT 0,
  fallback_chain TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_llm_calls_tenant ON llm_calls(tenant_id);
CREATE INDEX IF NOT EXISTS idx_llm_calls_created ON llm_calls(created_at);
CREATE INDEX IF NOT EXISTS idx_llm_calls_model ON llm_calls(model);
CREATE INDEX IF NOT EXISTS idx_llm_calls_route ON llm_calls(route);

-- ==========================================
-- 模型路由配置表（1.1 场景-模型映射）
-- 2026-06-25: Added for 1.1 / 1.4 check items
-- ==========================================
CREATE TABLE IF NOT EXISTS model_routes (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  route_name TEXT NOT NULL,
  primary_model TEXT NOT NULL,
  fallback_model TEXT,
  fallback_model2 TEXT,
  complexity_threshold TEXT DEFAULT 'medium',
  max_tokens INTEGER DEFAULT 800,
  temperature REAL DEFAULT 0.7,
  is_active INTEGER DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_model_routes_tenant ON model_routes(tenant_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_model_routes_name ON model_routes(tenant_id, route_name);

-- ==========================================
-- FTS5 full-text search for BM25 keyword matching
-- 2026-06-25: Added for Hybrid Search (2.5)
-- ==========================================
CREATE VIRTUAL TABLE IF NOT EXISTS knowledge_fts USING fts5(
  chunk_text,
  category,
  doc_name,
  content='knowledge_vectors',
  content_rowid='rowid',
  tokenize='unicode61'
);
CREATE VIRTUAL TABLE IF NOT EXISTS scripts_fts USING fts5(
  generated_text,
  customer_msg,
  scene,
  channel,
  content='scripts',
  content_rowid='rowid',
  tokenize='unicode61'
);

-- ==========================================
-- 通知表（9.11 通知中心）
-- 2026-06-25: Added for notification center
-- ==========================================
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  user_id TEXT,
  type TEXT DEFAULT 'info',
  message TEXT NOT NULL,
  is_read INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notif_tenant ON notifications(tenant_id);
CREATE INDEX IF NOT EXISTS idx_notif_unread ON notifications(tenant_id, is_read);
ALTER TABLE customers ADD COLUMN analysis_cache TEXT;
