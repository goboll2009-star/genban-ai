-- ==========================================
-- Migration 005: Pipeline leads table for SaaS sync
-- Stores leads synced from the local pipeline to enable
-- follow-up assistant and customer management features.
-- ==========================================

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
