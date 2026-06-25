#!/bin/bash
# ==========================================
# Genban.ai 知识库批量导入脚本
# 将 Cable Ties 本地的 _enriched.md 文件全部通过 API 上传到 Vectorize
# 用法: ./scripts/import-kb.sh <api-base-url> <jwt-token>
# 示例: ./scripts/import-kb.sh http://localhost:8787 "eyJ..."
# ==========================================
set -e

API_BASE="${1:-http://localhost:8787}"
TOKEN="$2"

if [ -z "$TOKEN" ]; then
  echo "Usage: $0 <api-base-url> <jwt-token>"
  echo "  Get a JWT token by logging in via the web UI and copying from localStorage"
  exit 1
fi

KB_DIR="/Users/weup/Documents/Cable Ties/Genban-KB"

declare -A CATEGORY_MAP
CATEGORY_MAP["01_Product"]="product"
CATEGORY_MAP["02_Customers"]="customer"
CATEGORY_MAP["03_ColdEmail"]="cold_email"
CATEGORY_MAP["04_FollowUp"]="followup"
CATEGORY_MAP["05_Objection"]="objection"
CATEGORY_MAP["06_SuccessCase"]="success_case"
CATEGORY_MAP["07_FailureCase"]="failure_case"
CATEGORY_MAP["08_Competitors"]="competitor"

echo "================================================"
echo " Genban.ai Knowledge Base Import"
echo " $(date '+%Y-%m-%d %H:%M:%S')"
echo " API Base: $API_BASE"
echo "================================================"

SUCCESS=0
FAILED=0
SKIPPED=0

for dir in "$KB_DIR"/*/; do
  dirname=$(basename "$dir")
  category="${CATEGORY_MAP[$dirname]}"
  
  if [ -z "$category" ]; then
    echo "  ⏭️  Skipping $dirname (no category mapping)"
    SKIPPED=$((SKIPPED + 1))
    continue
  fi
  
  echo ""
  echo ">>> [$dirname] → category: $category"
  
  # Find enriched markdown file
  enriched_file=""
  for f in "$dir"/*_enriched.md; do
    if [ -f "$f" ]; then
      enriched_file="$f"
      break
    fi
  done
  
  if [ -z "$enriched_file" ]; then
    echo "  ⚠️  No _enriched.md found in $dirname"
    SKIPPED=$((SKIPPED + 1))
    continue
  fi
  
  filename=$(basename "$enriched_file")
  echo "  Uploading: $filename"
  
  # Upload via multipart form-data
  response=$(curl -s -X POST "$API_BASE/api/knowledge/upload" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@$enriched_file" \
    -F "category=$category" \
    -w "\n%{http_code}")
  
  http_code=$(echo "$response" | tail -1)
  body=$(echo "$response" | sed '$d')
  
  if [ "$http_code" -eq 201 ]; then
    doc_id=$(echo "$body" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
    echo "  ✅ Uploaded → docId: $doc_id"
    SUCCESS=$((SUCCESS + 1))
  else
    echo "  ❌ Failed (HTTP $http_code): $(echo $body | head -c 100)"
    FAILED=$((FAILED + 1))
  fi
done

echo ""
echo "================================================"
echo " Import Summary"
echo "  ✅ Success: $SUCCESS"
echo "  ❌ Failed:  $FAILED"
echo "  ⏭️  Skipped: $SKIPPED"
echo "================================================"
echo ""
echo "To verify uploads:"
echo "  curl -s \"$API_BASE/api/knowledge/documents?page=1&page_size=50\" -H \"Authorization: Bearer \$TOKEN\" | jq '.data | length'"
