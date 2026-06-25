---
name: genban-dedup
description: >-
  B2B 客户去重卫士。5 层防护防止重复开发同一客户：黑名单拦截、冷却期检查、
  精确域名匹配、公司名模糊匹配、AI 语义判断。使用场景：检查新线索是否重复、
  建立公司注册表、或需要防止重复联系客户时。
user-invocable: true
---

# 去重卫士

5 层防护防止重复开发同一客户。

## 5 层防护

| 层 | 机制 | 效果 |
|----|------|------|
| L1 | 黑名单 (退信/举报) | 永久隔离 |
| L2 | 90天冷却期 | 不重复打扰 |
| L3 | domain+product 哈希 | 精确去重 |
| L4 | 公司名模糊匹配 | Inc/Ltd/LLC 归一化 |
| L5 | AI 语义判断 | 同公司不同域名检测 |

## 公司注册表

- 维护 canonical_company_id
- 同一公司多域名自动归并
- 24h 内同公司不重发邮件

## 使用方式

```
/genban-dedup <公司名> <域名>    # 检查是否重复
/genban-dedup --batch            # 批量去重所有线索
```

## 实现

执行 `pipeline/agents/dedup_guard.py` 和 `pipeline/agents/company_registry.py`。
