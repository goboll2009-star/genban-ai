-- ==========================================
-- Migration 003: Script Library (WhatsApp 跟单助手话术库)
-- ==========================================

CREATE TABLE IF NOT EXISTS script_library (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id),
  script_text TEXT NOT NULL,
  tag TEXT DEFAULT '通用',
  customer_msg TEXT DEFAULT '',
  use_count INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_script_library_tenant ON script_library(tenant_id);
CREATE INDEX IF NOT EXISTS idx_script_library_user ON script_library(tenant_id, user_id);
CREATE INDEX IF NOT EXISTS idx_script_library_created ON script_library(tenant_id, created_at DESC);
