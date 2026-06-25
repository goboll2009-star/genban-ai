---
name: genban-pipeline
description: >-
  外贸客户开发管道总监。协调所有子 skill 完成每日自动化客户开发全流程：
  线索猎手 → 决策人猎头 → 背调专家 → 开发信写手 → 邮件投递员，
  集成质量守门、去重、反馈学习和漏斗追踪。使用场景：用户说"运行管道"、
  "今日运营"、"auto pipeline"、"开始开发客户"、或需要执行日常 B2B 开发流程时。
user-invocable: true
---

# Genban 管道总监

协调 5 个阶段 + 3 个守护模块完成全自动外贸客户开发。

## 依赖 Skills

| 阶段 | Skill | 作用 |
|------|-------|------|
| 🔍 线索猎手 | `$b2b-lead-gen` | 搜索引擎挖掘海外客户 |
| 🎯 决策人猎头 | `$find-decision-makers` | 找关键决策人联系方式 |
| 📋 背调专家 | `$b2b-bg-check` | 客户资质审查 A/B/C 分级 |
| ✍️ 开发信写手 | `$genban-email-drafter` | AI 个性化邮件生成 |
| 📤 邮件投递员 | `$cloudflare-email-service` | 合规发送+跟进 |
| 🛡️ 质量守门 | `$genban-quality-guard` | 线索/邮件质量评分 |
| 🔒 去重 | `$genban-dedup` | 5 层防重复 |
| 🧠 反馈学习 | `$genban-feedback-learner` | 回复分析+策略进化 |
| 📊 漏斗 | `$genban-funnel` | 转化率追踪+A/B实验 |

## 使用方式

```
/genban-pipeline              # 完整流程 (draft mode, 安全)
/genban-pipeline --auto       # 完整流程 + 自动发送
/genban-pipeline --phase 1    # 仅阶段1: 线索猎手
/genban-pipeline --report     # 生成战报
/genban-pipeline --learn      # 分析回复更新策略
```

## 执行流程

1. 初始化数据库和所有注册表
2. 依次执行 Phase 1-5
3. 每阶段后运行质量检查和去重
4. 运行反馈学习器分析新回复
5. 生成含漏斗数据的每日战报

## 实现

实际执行通过 `pipeline/orchestrator.py` 完成，该脚本已集成所有子模块。
