-- ==========================================
-- Migration 002: Personal Edition (个人版免费 1-3人话术联动)
-- ==========================================

-- 1. Add industry_code, industry_sub to tenants
ALTER TABLE tenants ADD COLUMN industry_code TEXT DEFAULT NULL;
ALTER TABLE tenants ADD COLUMN industry_sub TEXT DEFAULT NULL;

-- 2. Add product_keyword to tenants (core product keyword)
ALTER TABLE tenants ADD COLUMN product_keyword TEXT DEFAULT NULL;

-- 3. Enhance scripts table with usage outcome, industry tags, product keyword, reuse tracking
ALTER TABLE scripts ADD COLUMN usage_outcome TEXT DEFAULT NULL;
ALTER TABLE scripts ADD COLUMN outcome_at TEXT DEFAULT NULL;
ALTER TABLE scripts ADD COLUMN industry_code TEXT DEFAULT NULL;
ALTER TABLE scripts ADD COLUMN industry_sub TEXT DEFAULT NULL;
ALTER TABLE scripts ADD COLUMN product_keyword TEXT DEFAULT NULL;
ALTER TABLE scripts ADD COLUMN reused_count INTEGER DEFAULT 0;
ALTER TABLE scripts ADD COLUMN last_reused_at TEXT DEFAULT NULL;
ALTER TABLE scripts ADD COLUMN contributed_to_library INTEGER DEFAULT 0;

-- 4. Create industry library table (anonymous, aggregated platform-level script library)
CREATE TABLE IF NOT EXISTS industry_library (
    id              TEXT PRIMARY KEY,
    industry_code   TEXT NOT NULL,
    industry_sub    TEXT NOT NULL,
    product_keyword TEXT,
    scene           TEXT NOT NULL,
    channel         TEXT NOT NULL,
    script_text     TEXT NOT NULL,
    usage_outcome   TEXT NOT NULL,
    source_tenant_id TEXT,       -- anonymized reference
    quality_score   REAL DEFAULT 0.0,
    included_count  INTEGER DEFAULT 0,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_library_industry ON industry_library(industry_code, industry_sub);
CREATE INDEX IF NOT EXISTS idx_library_scene ON industry_library(scene);
CREATE INDEX IF NOT EXISTS idx_library_product ON industry_library(product_keyword);

-- 5. Add max_seats to tenants (enforce 3-person limit on free tier)
ALTER TABLE tenants ADD COLUMN max_seats INTEGER DEFAULT 3;

-- 6. Create daily usage tracking table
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

-- 7. Create contribution log table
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

-- 8. Update subscriptions: personal edition seats default to 3 on free plan
-- (No schema change needed; handled in application logic)

-- 9. Add simple join code support to invitations table (already exists, verify structure)
-- invitations table already has: id, tenant_id, code, email, role, used_by, expires_at, created_at
-- This is sufficient for personal edition invite flow

-- 10. Add permanent invite code to tenants
ALTER TABLE tenants ADD COLUMN invite_code TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_tenants_invite_code ON tenants(invite_code);
