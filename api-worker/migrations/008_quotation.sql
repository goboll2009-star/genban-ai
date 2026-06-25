CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    name TEXT NOT NULL,
    sku TEXT,
    category TEXT,
    specification TEXT,
    material TEXT,
    unit_cost REAL DEFAULT 0,
    packaging_cost REAL DEFAULT 0,
    moq INTEGER DEFAULT 1000,
    lead_time_days INTEGER DEFAULT 20,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS quotations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    customer_company TEXT,
    customer_country TEXT,
    product_id TEXT,
    product_name TEXT,
    quantity INTEGER DEFAULT 0,
    unit_price REAL DEFAULT 0,
    total_price REAL DEFAULT 0,
    currency TEXT DEFAULT 'USD',
    incoterm TEXT DEFAULT 'FOB',
    profit_margin REAL DEFAULT 0,
    valid_until TEXT,
    status TEXT DEFAULT 'draft',
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_products_tenant ON products(tenant_id);
CREATE INDEX IF NOT EXISTS idx_quotations_tenant ON quotations(tenant_id);
