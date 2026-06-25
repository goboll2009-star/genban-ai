#!/usr/bin/env python3
"""
外贸客户开发管道 — 主入口

每天触发一次，自动跑完 5 个智能体的全流程。

用法:
  python3 run.py              # 完整流程 (draft mode, 安全)
  python3 run.py --auto       # 完整流程 + 自动发送邮件
  python3 run.py --today      # 仅生成今日报告
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from orchestrator import main

if __name__ == "__main__":
    main()
