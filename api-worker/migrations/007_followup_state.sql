-- ==========================================
-- Migration 007: Follow-up state machine
-- Tracks each lead/email's follow-up cycle and auto-generates next actions
-- ==========================================

CREATE TABLE IF NOT EXISTS followup_state (
    id              TEXT PRIMARY KEY,
    tenant_id       TEXT NOT NULL,
    user_id         TEXT NOT NULL,
    lead_company    TEXT,
    lead_email      TEXT,
    last_channel    TEXT DEFAULT 'email',
    current_round   INTEGER DEFAULT 1,
    max_rounds      INTEGER DEFAULT 5,
    last_message_sent TEXT,
    last_sent_at    TEXT,
    last_open_at    TEXT,
    last_reply_at   TEXT,
    next_action     TEXT,
    next_action_at  TEXT,
    next_channel    TEXT DEFAULT 'email',
    status          TEXT DEFAULT 'active',
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_followup_tenant ON followup_state(tenant_id);
CREATE INDEX IF NOT EXISTS idx_followup_status ON followup_state(status);
CREATE INDEX IF NOT EXISTS idx_followup_next ON followup_state(next_action_at);
CREATE INDEX IF NOT EXISTS idx_followup_user ON followup_state(user_id);
