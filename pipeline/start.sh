#!/bin/bash
cd "$(dirname "$0")"

echo "🎪 Genban Pipeline"
echo "=================="
echo ""

# 1. Dashboard
if lsof -i :8899 > /dev/null 2>&1; then
  echo "✅ Dashboard: http://localhost:8899 (已运行)"
else
  nohup python3 dashboard.py > /tmp/dashboard.log 2>&1 &
  echo "✅ Dashboard: http://localhost:8899 (已启动)"
fi

# 2. Pipeline
echo ""
echo "📋 命令："
echo "  看板        → http://localhost:8899"
echo "  手动跑一次  → python3 run.py --auto"
echo "  查看配置    → cat config.yaml"
echo "  查看数据    → sqlite3 leads.db"
echo "  恢复全站    → cp config.yaml.full config.yaml"
echo ""
echo "⏰ 自动调度: 工作日 09:00 (launchd)"
launchctl list | grep -q genban.pipeline && echo "✅ 调度器: 已加载" || echo "⚠️  调度器: 未加载"
