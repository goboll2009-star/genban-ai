-- Migration: Add Stripe integration columns
ALTER TABLE tenants ADD COLUMN stripe_customer_id TEXT;
ALTER TABLE subscriptions ADD COLUMN stripe_sub_id TEXT;
ALTER TABLE subscriptions ADD COLUMN stripe_customer_id TEXT;
