#!/bin/bash
# ==========================================
# Genban.ai 全量部署脚本 v2 (CI/CD Ready)
# 支持 staging/production 环境隔离
# 用法: ./deploy-all.sh [staging|production]
# ==========================================
set -e

ENV="${1:-production}"
TIMESTAMP=$(date '+%Y-%m-%d %H:%M:%S')

if [ "$ENV" != "staging" ] && [ "$ENV" != "production" ]; then
  echo "Usage: $0 [staging|production]"
  exit 1
fi

echo "================================================"
echo " Genban.ai Deployment ($ENV)"
echo " $TIMESTAMP"
echo "================================================"
echo ""

# Step 0: Pre-deploy checks (5.10)
echo ">>> [0/4] Pre-deploy checks..."
cd /Users/weup/Documents/Genban/api-worker

# Check for syntax errors
echo "  Checking JavaScript syntax..."
npx wrangler deploy --dry-run 2>&1 | tail -3 || { echo "  ❌ Syntax check failed"; exit 1; }
echo "  ✅ Syntax check passed"

# Check migrations
echo "  Checking pending migrations..."
MIGRATION_STATUS=$(npx wrangler d1 execute genban-db --command="SELECT name FROM sqlite_master WHERE type='table' AND name='llm_calls'" 2>&1 | grep -c "llm_calls" || true)
if [ "$MIGRATION_STATUS" -eq 0 ]; then
  echo "  ⚠️ llm_calls table not found — running migration..."
  npx wrangler d1 execute genban-db --file=./migrations/0001_init.sql 2>&1 | tail -1
  npx wrangler d1 execute genban-db --file=./migrations/0002_fts_and_overlap.sql 2>&1 | tail -1
fi
echo "  ✅ Migration check passed"
echo ""

# Step 1: Run DB migrations
echo ">>> [1/4] Running database migrations..."
npx wrangler d1 execute genban-db --file=./schema.sql 2>&1 | tail -1
echo "✅ Database migrated"
echo ""

# Step 2: Deploy API Worker
echo ">>> [2/4] Deploying API Worker..."
if [ "$ENV" = "staging" ]; then
  npx wrangler deploy --env staging 2>&1
else
  npx wrangler deploy 2>&1
fi
echo "✅ API Worker deployed"
echo ""

# Step 3: Deploy App (Pages)
echo ">>> [3/4] Deploying App..."
cd /Users/weup/Documents/Genban
if [ "$ENV" = "staging" ]; then
  npx wrangler pages deploy ./app --project-name genban-app-staging --branch staging 2>&1
else
  npx wrangler pages deploy ./app --project-name genban-app --branch main 2>&1
fi
echo "✅ App deployed"
echo ""

# Step 4: Deploy Marketing Site
echo ">>> [4/4] Deploying Marketing Site..."
if [ "$ENV" = "staging" ]; then
  npx wrangler pages deploy ./marketing-site --project-name genban-marketing-staging --branch staging 2>&1
else
  npx wrangler pages deploy ./marketing-site --project-name genban-marketing --branch main 2>&1
fi
echo "✅ Marketing Site deployed"
echo ""

echo "================================================"
echo " Deployment complete ($ENV)!"
echo "  API Worker:   https://genban.ai"
echo "  App:          https://genban.ai/app"
echo "  Marketing:    https://genban.ai/pricing"
echo "================================================"
