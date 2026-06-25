-- Migration 0002: FTS5 + Chunk overlap + Notifications
-- Up
CREATE VIRTUAL TABLE IF NOT EXISTS knowledge_fts USING fts5(chunk_text, category, doc_name, content='knowledge_vectors', content_rowid='rowid', tokenize='unicode61');
CREATE VIRTUAL TABLE IF NOT EXISTS scripts_fts USING fts5(generated_text, customer_msg, scene, channel, content='scripts', content_rowid='rowid', tokenize='unicode61');
CREATE INDEX IF NOT EXISTS idx_kv_tenant ON knowledge_vectors(tenant_id);
CREATE INDEX IF NOT EXISTS idx_kd_tenant_status ON knowledge_docs(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_notif_tenant ON notifications(tenant_id);
CREATE INDEX IF NOT EXISTS idx_notif_unread ON notifications(tenant_id, is_read);
CREATE INDEX IF NOT EXISTS idx_llm_calls_tenant ON llm_calls(tenant_id);
CREATE INDEX IF NOT EXISTS idx_llm_calls_created ON llm_calls(created_at);
