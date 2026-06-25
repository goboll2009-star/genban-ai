-- Migration 001: Add 4-dimension scoring columns + new tables
-- Run against genban-db D1 database (local or remote)

-- 1. Ensure training_sessions table exists (may already exist on remote)
CREATE TABLE IF NOT EXISTS training_sessions (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id         TEXT NOT NULL REFERENCES users(id),
    scenario        TEXT NOT NULL,
    status          TEXT NOT NULL DEFAULT 'in_progress',
    score_overall   INTEGER,
    feedback        TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    completed_at    TEXT
);

-- 2. Add 4D scoring columns (safe even if columns already exist)
-- SQLite doesn't support IF NOT EXISTS for ALTER, so we catch errors
ALTER TABLE training_sessions ADD COLUMN score_speed INTEGER;
ALTER TABLE training_sessions ADD COLUMN score_match INTEGER;
ALTER TABLE training_sessions ADD COLUMN score_objection INTEGER;
ALTER TABLE training_sessions ADD COLUMN score_closing INTEGER;

-- 3. Ensure training_messages table exists
CREATE TABLE IF NOT EXISTS training_messages (
    id              TEXT PRIMARY KEY,
    session_id      TEXT NOT NULL REFERENCES training_sessions(id) ON DELETE CASCADE,
    role            TEXT NOT NULL,
    content         TEXT NOT NULL,
    score           INTEGER,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 4. Create daily_reports table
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

-- 5. Create growth_insights table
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
