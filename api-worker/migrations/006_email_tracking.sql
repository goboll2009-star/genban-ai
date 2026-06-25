-- ==========================================
-- Migration 006: Email tracking (open/click tracking pixels)
-- Tracks email opens and link clicks for follow-up automation
-- ==========================================

CREATE TABLE IF NOT EXISTS email_tracking (
    id              TEXT PRIMARY KEY,
    email_id        TEXT NOT NULL,
    tracking_type   TEXT NOT NULL DEFAULT 'open',
    tracked_at      TEXT NOT NULL DEFAULT (datetime('now')),
    ip_address      TEXT,
    user_agent      TEXT,
    country         TEXT,
    referer         TEXT
);

CREATE INDEX IF NOT EXISTS idx_tracking_email ON email_tracking(email_id);
CREATE INDEX IF NOT EXISTS idx_tracking_type ON email_tracking(tracking_type);
CREATE INDEX IF NOT EXISTS idx_tracking_time ON email_tracking(tracked_at);
