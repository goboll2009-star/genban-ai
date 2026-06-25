---
name: genban-feedback-learner
description: >-
  B2B 客户回复分析和策略自进化系统。分析客户回复内容、提取成功因素、
  自动调整 targeting/email_style/timing 策略。使用场景：分析客户回复、
  优化开发策略、或需要从历史回复中学习时。
user-invocable: true
---

# 反馈学习器

分析客户回复 → 提取成功因素 → 自动调整策略 → 管道自进化。

## 分析维度

| 维度 | 内容 |
|------|------|
| 情绪分析 | positive/neutral/negative |
| 兴趣等级 | high/medium/low/none |
| 回复类型 | 有意向/询价/拒绝/不相关/自动回复/举报 |
| 买家阶段 | awareness/consideration/decision |
| 成功因素 | 哪些邮件元素触发了回复 |
| 改进建议 | 下次如何做得更好 |

## 策略维度

自动更新 4 个策略维度：
- **targeting**: 最优国家、行业、客户类型
- **email_style**: 最优主题模式、语气、长度
- **timing**: 最优发送时段、跟进间隔
- **overall_summary**: 综合策略建议

## 使用方式

```
/genban-feedback-learner            # 分析所有回复更新策略
/genban-feedback-learner --reply "..." --context "..."  # 分析单条回复
```

## 实现

执行 `pipeline/agents/feedback_learner.py` 和 `pipeline/agents/reply_handler.py`。
