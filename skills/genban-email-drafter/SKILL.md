---
name: genban-email-drafter
description: >-
  AI 个性化 B2B 开发信生成器。根据客户画像、行业、公司类型生成定制邮件和 WhatsApp 消息，
  内置反垃圾规则和个性化策略。使用场景：用户需要为新客户生成开发信、优化现有邮件、
  或批量生成个性化外展邮件时。
user-invocable: true
---

# AI 开发信写手

为 B2B 外贸客户生成个性化开发信，支持邮件和 WhatsApp 双渠道。

## 核心能力

1. **AI 个性化生成** — 根据客户画像（行业、国家、职位）生成定制内容
2. **反垃圾保护** — 内置 10 条反垃圾规则，自动规避垃圾触发词
3. **多场景适配** — Agent/Distributor/Importer/OEM 四种语气自动切换
4. **策略学习** — 根据历史回复数据调整邮件风格
5. **降级保护** — AI 不可用时自动退回模板填充

## 使用方式

```
/genban-email-drafter <客户公司名> <产品线> <客户类型>
```

## 反垃圾规则 (NON-NEGOTIABLE)

- 禁止 ALL CAPS、禁止多余标点 (!!!, ???)
- 禁止垃圾词: free, guaranteed, act now, limited time, exclusive
- 主题 < 60 字符，自然口语化
- 3-4 短段落，个人化语气
- 包含软退订声明
- 纯文本，不用 HTML
- 绝不使用模板化语言

## 实现

执行 `pipeline/agents/email_drafter.py` 中的 `draft_all()` 函数。
