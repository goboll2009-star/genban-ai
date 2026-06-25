---
name: genban-funnel
description: >-
  B2B 转化漏斗追踪和 A/B 实验框架。追踪各阶段转化率、生成漏斗报告、
  支持策略 A/B 对比实验。使用场景：查看转化数据、开始 A/B 实验、
  或需要数据驱动优化决策时。
user-invocable: true
---

# 漏斗追踪器 + 实验框架

追踪管道各阶段转化率，支持 A/B 策略对比。

## 追踪阶段

```
发现 → 富化 → 背调 → 草稿 → 发送 → 回复
```

## A/B 实验

- 自动平衡分配 A/B 变体
- 跟踪各变体的发送量、回复率、举报率
- 统计显著性判断
- 自动选优

## 使用方式

```
/genban-funnel                     # 查看漏斗数据
/genban-funnel --experiment start  # 开始 A/B 实验
/genban-funnel --experiment status # 查看实验状态
```

## 实现

执行 `pipeline/agents/funnel_tracker.py`。
