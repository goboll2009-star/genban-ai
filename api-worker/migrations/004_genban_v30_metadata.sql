-- ==========================================
-- Migration 004: Genban V3.0 metadata columns
-- Data standardization for knowledge base / training data pipeline
-- ==========================================

-- 1. Add metadata columns to scripts table
ALTER TABLE scripts ADD COLUMN country TEXT DEFAULT NULL;
ALTER TABLE scripts ADD COLUMN customer_type TEXT DEFAULT NULL;
ALTER TABLE scripts ADD COLUMN purpose TEXT DEFAULT NULL;
ALTER TABLE scripts ADD COLUMN customer_company TEXT DEFAULT NULL;

-- 2. Add metadata columns to industry_library table
ALTER TABLE industry_library ADD COLUMN country TEXT DEFAULT NULL;
ALTER TABLE industry_library ADD COLUMN customer_type TEXT DEFAULT NULL;
ALTER TABLE industry_library ADD COLUMN purpose TEXT DEFAULT NULL;

-- 3. Add index for metadata-driven analytics queries
CREATE INDEX IF NOT EXISTS idx_scripts_metadata ON scripts(country, customer_type, purpose);
CREATE INDEX IF NOT EXISTS idx_scripts_customer ON scripts(customer_company);
CREATE INDEX IF NOT EXISTS idx_library_metadata ON industry_library(country, customer_type);
