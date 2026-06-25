#!/usr/bin/env python3
"""
Genban Pipeline Dashboard — 本地看板
Usage: python3 dashboard.py
Open: http://localhost:8899
"""
import json, os, sqlite3, time
from datetime import datetime, timedelta
from http.server import HTTPServer, BaseHTTPRequestHandler

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "leads.db")
PORT = 8899

def db_query(sql, params=()):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = lambda c, r: {col[0]: r[idx] for idx, col in enumerate(c.description)}
    rows = conn.execute(sql, params).fetchall()
    conn.close()
    return rows

def get_stats():
    today = datetime.now().strftime('%Y-%m-%d')
    return {
        'total_leads': db_query("SELECT COUNT(*) as n FROM leads")[0]['n'],
        'today_leads': db_query("SELECT COUNT(*) as n FROM leads WHERE date(discovered_at)=?", (today,))[0]['n'],
        'a_grade': db_query("SELECT COUNT(*) as n FROM leads WHERE grade='A' AND status!='archived'")[0]['n'],
        'b_grade': db_query("SELECT COUNT(*) as n FROM leads WHERE grade='B' AND status!='archived'")[0]['n'],
        'total_emails': db_query("SELECT COUNT(*) as n FROM emails")[0]['n'],
        'drafts': db_query("SELECT COUNT(*) as n FROM emails WHERE status='draft'")[0]['n'],
        'sent_today': db_query("SELECT COUNT(*) as n FROM emails WHERE date(sent_at)=?", (today,))[0]['n'],
        'total_sent': db_query("SELECT COUNT(*) as n FROM emails WHERE status='sent'")[0]['n'],
        'pipeline_runs': db_query("SELECT COUNT(*) as n FROM pipeline_runs")[0]['n'],
    }

def get_recent_drafts(limit=10):
    return db_query("""
        SELECT e.subject, e.email_to, e.status, e.created_at, l.company, l.domain, l.grade
        FROM emails e LEFT JOIN leads l ON e.lead_id = l.id
        ORDER BY e.created_at DESC LIMIT ?
    """, (limit,))

def get_recent_leads(limit=10):
    return db_query("""
        SELECT company, domain, grade, emails, contact_name, discovered_at
        FROM leads WHERE emails != '[]' AND emails != ''
        ORDER BY discovered_at DESC LIMIT ?
    """, (limit,))

class DashboardHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/api/stats':
            self.send_json(get_stats())
        elif self.path == '/api/drafts':
            self.send_json(get_recent_drafts())
        elif self.path == '/api/leads':
            self.send_json(get_recent_leads())
        else:
            self.send_html(self.render_page())

    def send_json(self, data):
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(data, default=str).encode())

    def send_html(self, html):
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.end_headers()
        self.wfile.write(html.encode())

    def render_page(self):
        s = get_stats()
        return f'''<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Genban Pipeline — 看板</title>
<style>
:root {{ --bg:#f5f5f5; --card:#fff; --text:#1a1a1a; --muted:#666; --green:#059669; --blue:#2563eb; --amber:#d97706; --red:#dc2626; --border:#e5e5e5; --radius:8px; }}
* {{ margin:0; padding:0; box-sizing:border-box; }}
body {{ font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; background:var(--bg); color:var(--text); padding:24px; }}
h1 {{ font-size:20px; font-weight:600; margin-bottom:4px; }}
.sub {{ color:var(--muted); font-size:13px; margin-bottom:24px; }}
.grid {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:12px; margin-bottom:24px; }}
.card {{ background:var(--card); border:1px solid var(--border); border-radius:var(--radius); padding:16px; }}
.card .num {{ font-size:28px; font-weight:700; }}
.card .label {{ font-size:12px; color:var(--muted); margin-top:2px; }}
.card.green .num {{ color:var(--green); }}
.card.blue .num {{ color:var(--blue); }}
.card.amber .num {{ color:var(--amber); }}
table {{ width:100%; background:var(--card); border:1px solid var(--border); border-radius:var(--radius); border-collapse:collapse; overflow:hidden; }}
th {{ text-align:left; padding:10px 14px; font-size:11px; font-weight:600; color:var(--muted); text-transform:uppercase; border-bottom:1px solid var(--border); background:#fafafa; }}
td {{ padding:10px 14px; font-size:13px; border-bottom:1px solid var(--border); }}
tr:last-child td {{ border-bottom:none; }}
.grade {{ display:inline-block; padding:1px 8px; border-radius:10px; font-size:11px; font-weight:600; }}
.grade-A {{ background:#d1fae5; color:#065f46; }}
.grade-B {{ background:#fef3c7; color:#92400e; }}
.grade-C {{ background:#fee2e2; color:#991b1b; }}
.status {{ font-size:11px; }}
.status-draft {{ color:var(--amber); }}
.status-sent {{ color:var(--green); }}
.section-title {{ font-size:14px; font-weight:600; margin:24px 0 10px; }}
.empty {{ color:var(--muted); font-size:13px; padding:24px; text-align:center; }}
.refresh {{ font-size:11px; color:var(--muted); text-align:right; margin-bottom:12px; }}
</style>
</head>
<body>
<h1>🎪 Genban Pipeline 看板</h1>
<p class="sub">本地自动化管道 · 每30秒自动刷新 · <span id="clock">--</span></p>

<div class="grid" id="stats">
  <div class="card blue"><div class="num">{s['total_leads']}</div><div class="label">总线索</div></div>
  <div class="card green"><div class="num">{s['today_leads']}</div><div class="label">今日新增</div></div>
  <div class="card"><div class="num">{s['a_grade']}</div><div class="label">A 级线索</div></div>
  <div class="card"><div class="num">{s['b_grade']}</div><div class="label">B 级线索</div></div>
  <div class="card blue"><div class="num">{s['drafts']}</div><div class="label">待发草稿</div></div>
  <div class="card green"><div class="num">{s['sent_today']}</div><div class="label">今日已发</div></div>
  <div class="card"><div class="num">{s['total_sent']}</div><div class="label">累计发送</div></div>
  <div class="card"><div class="num">{s['pipeline_runs']}</div><div class="label">运行次数</div></div>
</div>

<p class="section-title">📋 待发草稿</p>
<div id="drafts"><p class="empty">加载中…</p></div>

<p class="section-title">🔍 最近有联系人的线索</p>
<div id="leads"><p class="empty">加载中…</p></div>

<p class="refresh">🔄 自动刷新 · 调度: 工作日 09:00 · launchd</p>

<script>
function fmt(t) {{ if(!t) return '--'; return new Date(t).toLocaleString('zh-CN'); }}
function load() {{
  fetch('/api/drafts').then(r=>r.json()).then(data => {{
    if(!data.length) {{ document.getElementById('drafts').innerHTML='<p class="empty">暂无待发草稿</p>'; return; }}
    let h='<table><tr><th>收件人</th><th>主题</th><th>公司</th><th>评级</th><th>状态</th><th>创建时间</th></tr>';
    data.forEach(d => {{
      let g = d.grade ? `<span class="grade grade-${{d.grade}}">${{d.grade}}</span>` : '--';
      let st = d.status=='draft' ? '<span class="status status-draft">草稿</span>' : '<span class="status status-sent">已发送</span>';
      h+=`<tr><td>${{d.email_to||'--'}}</td><td>${{(d.subject||'').substring(0,50)}}</td><td>${{(d.company||'').substring(0,30)}}</td><td>${{g}}</td><td>${{st}}</td><td>${{fmt(d.created_at)}}</td></tr>`;
    }});
    h+='</table>';
    document.getElementById('drafts').innerHTML=h;
  }});
  fetch('/api/leads').then(r=>r.json()).then(data => {{
    if(!data.length) {{ document.getElementById('leads').innerHTML='<p class="empty">暂无有联系人的线索</p>'; return; }}
    let h='<table><tr><th>公司</th><th>域名</th><th>联系人</th><th>邮箱</th><th>评级</th><th>发现时间</th></tr>';
    data.forEach(l => {{
      let emails = '--';
      try {{ let arr=JSON.parse(l.emails); emails=arr.slice(0,2).join(', '); }} catch(e) {{}}
      let g = l.grade ? `<span class="grade grade-${{l.grade}}">${{l.grade}}</span>` : '--';
      h+=`<tr><td>${{(l.company||'').substring(0,30)}}</td><td>${{(l.domain||'').substring(0,25)}}</td><td>${{l.contact_name||'--'}}</td><td>${{emails}}</td><td>${{g}}</td><td>${{fmt(l.discovered_at)}}</td></tr>`;
    }});
    h+='</table>';
    document.getElementById('leads').innerHTML=h;
  }});
  fetch('/api/stats').then(r=>r.json()).then(s => {{
    document.getElementById('stats').innerHTML = `
      <div class="card blue"><div class="num">${{s.total_leads}}</div><div class="label">总线索</div></div>
      <div class="card green"><div class="num">${{s.today_leads}}</div><div class="label">今日新增</div></div>
      <div class="card"><div class="num">${{s.a_grade}}</div><div class="label">A 级线索</div></div>
      <div class="card"><div class="num">${{s.b_grade}}</div><div class="label">B 级线索</div></div>
      <div class="card blue"><div class="num">${{s.drafts}}</div><div class="label">待发草稿</div></div>
      <div class="card green"><div class="num">${{s.sent_today}}</div><div class="label">今日已发</div></div>
      <div class="card"><div class="num">${{s.total_sent}}</div><div class="label">累计发送</div></div>
      <div class="card"><div class="num">${{s.pipeline_runs}}</div><div class="label">运行次数</div></div>
    `;
  }});
  document.getElementById('clock').textContent = new Date().toLocaleTimeString('zh-CN');
}}
load();
setInterval(load, 30000);
</script>
</body>
</html>'''

if __name__ == '__main__':
    print(f"🎪 Genban Pipeline Dashboard")
    print(f"   http://localhost:{PORT}")
    print(f"   Press Ctrl+C to stop")
    server = HTTPServer(('0.0.0.0', PORT), DashboardHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n👋 Dashboard stopped")
