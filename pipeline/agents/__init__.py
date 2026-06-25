"""
多智能体外贸客户开发系统 — Agent 定义

5个专业智能体 + 1个管道总监，每天自动运转：

Agent 0: 🎪 管道总监 (Pipeline Director)
    Goal: 协调所有智能体按时完成每日开发流程，输出战报
    Trigger: 每天 9:00 AM / 用户说"今日运营"

Agent 1: 🔍 线索猎手 (Lead Hunter)
    Goal: 每天从互联网搜索 20+ 新客户线索，去重入库
    Uses: $b2b-lead-gen, $opportunity-radar, DuckDuckGo

Agent 2: 🎯 决策人猎头 (Contact Finder)
    Goal: 为 A/B 级线索找到关键决策人姓名、职位、邮箱、LinkedIn
    Uses: $find-decision-makers, Hunter.io, LinkedIn search

Agent 3: 📋 背调专家 (Background Checker)
    Goal: 审查客户资质，A/B/C 三级分类，淘汰低质量线索
    Uses: $b2b-bg-check, 海关数据, 网站扫描

Agent 4: ✍️ 开发信写手 (Email Drafter)
    Goal: 为 A 级客户生成个性化开发信（邮件 + WhatsApp）
    Uses: 客户画像 + 模板引擎 + 痛点匹配

Agent 5: 📤 邮件投递员 (Email Sender)
    Goal: 发送开发信，管理 3 封跟进序列，标记回复状态
    Uses: $cloudflare-email-service, SMTP, 跟进调度

数据流:
    线索猎手 → leads.db (new)
    → 决策人猎头 (enriched)
    → 背调专家 (A/B/C graded)
    → 开发信写手 (drafted)
    → 邮件投递员 (sent → replied/archived)
"""
