# Genban Self-Hosting Guide (6.7)

Genban 核心链路依赖 Cloudflare Workers，但所有组件均可替换为自托管方案。

## 依赖组件及替换方案

| 组件 | Cloudflare 方案 | 自托管替代 |
|------|----------------|-----------|
| **LLM 推理** | Workers AI (Llama 3.2 3B/8B, DeepSeek) | Ollama / vLLM / LocalAI |
| **向量数据库** | Vectorize (Cloudflare) | Qdrant / Milvus / ChromaDB |
| **关系数据库** | D1 (SQLite) | PostgreSQL / SQLite |
| **KV 缓存** | Workers KV | Redis / KeyDB |
| **静态托管** | Cloudflare Pages | Nginx / Caddy |
| **函数计算** | Workers | Fastify / Express (Node) |

## 架构调整

```
当前: Workers AI → Vectorize → D1 → KV
自托管: Ollama/vLLM → Qdrant → PostgreSQL → Redis
```

## 配置化开关

在 `api-worker/wrangler.jsonc` 的 `vars` 中按需配置：

```jsonc
{
  "vars": {
    "SELF_HOSTED": "false",           // 设为 true 启用自托管模式
    "LLM_BASE_URL": "",              // 自托管 LLM API 地址
    "LLM_MODEL": "",                 // 模型名
    "VECTOR_DB_URL": "",             // 向量库地址
    "VECTOR_DB_API_KEY": "",         // 向量库密钥
    "DB_CONNECTION_STRING": "",      // 关系数据库连接串
    "REDIS_URL": "",                 // Redis 地址
  }
}
```

## 最小改动路径

1. 将 `env.AI.run()` 替换为通用 HTTP 调用（已有 `ai_client.py` 层）
2. 将 `env.VECTORIZE_INDEX.query()` 替换为 Qdrant/Chroma 客户端
3. 将 `env.DB.prepare()` 替换为 PostgreSQL 客户端
4. 将 `env.KV_NAMESPACE.get/put()` 替换为 Redis 客户端

已在 `api-worker/src/utils.js` 的 `callAIWithFallback` 中预留 `env.SELF_HOSTED` 判断。
