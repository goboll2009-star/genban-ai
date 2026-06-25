// Admin page worker for genban.ai/admin
const ADMIN_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Genban Admin</title>
<style>
  :root {
    --bg: #f5f6fa; --card: #fff; --border: #e8ecf1;
    --text: #1a1a2e; --text2: #6b7280; --text3: #9ca3af;
    --accent: #128c7e; --accent-light: #e8f5e9;
    --danger: #ef4444; --warning: #f59e0b;
    --radius: 8px; --sidebar-w: 220px;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: var(--bg); color: var(--text); min-height: 100vh; display: flex;
    -webkit-font-smoothing: antialiased;
  }

  .sidebar {
    width: var(--sidebar-w); background: #0f172a; color: #94a3b8;
    min-height: 100vh; flex-shrink: 0; display: flex; flex-direction: column;
    position: sticky; top: 0;
  }
  .sidebar-brand {
    padding: 24px 20px 20px; display: flex; align-items: center; gap: 10px;
    border-bottom: 1px solid rgba(255,255,255,.06);
  }
  .sidebar-brand .brand-icon {
    width: 36px; height: 36px; background: var(--accent); border-radius: 8px;
    display: flex; align-items: center; justify-content: center;
    font-size: 18px; color: #fff; flex-shrink: 0;
  }
  .sidebar-brand .brand-text { font-size: 15px; font-weight: 700; color: #e2e8f0; }
  .sidebar-brand .brand-sub { font-size: 10px; color: #64748b; }

  .sidebar-nav { flex: 1; padding: 12px 8px; }
  .sidebar-nav .nav-section { padding: 12px 12px 4px; font-size: 10px; font-weight: 700;
    text-transform: uppercase; color: #475569; letter-spacing: .05em; }
  .sidebar-nav a {
    display: flex; align-items: center; gap: 10px; padding: 10px 12px;
    color: #94a3b8; text-decoration: none; font-size: 13px; border-radius: 6px;
    transition: all .15s; margin-bottom: 1px; font-weight: 500;
  }
  .sidebar-nav a:hover { color: #e2e8f0; background: rgba(255,255,255,.05); }
  .sidebar-nav a.active {
    color: #fff; background: rgba(18,140,126,.2);
    box-shadow: inset 3px 0 0 var(--accent);
  }
  .sidebar-nav a .nav-icon { font-size: 16px; width: 20px; text-align: center; flex-shrink: 0; }

  .sidebar-footer {
    padding: 12px 12px 20px; border-top: 1px solid rgba(255,255,255,.06);
    display: flex; align-items: center; gap: 10px;
  }
  .sidebar-footer .avatar {
    width: 32px; height: 32px; background: #334155; border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
    font-size: 13px; color: #cbd5e1; flex-shrink: 0;
  }
  .sidebar-footer .user-info { flex: 1; min-width: 0; }
  .sidebar-footer .user-name { font-size: 12px; color: #e2e8f0; font-weight: 600; }
  .sidebar-footer .user-role { font-size: 10px; color: #64748b; }
  .sidebar-footer .btn-logout {
    background: none; border: 1px solid #334155; color: #94a3b8;
    font-size: 10px; padding: 4px 10px; border-radius: 4px; cursor: pointer;
    transition: all .15s;
  }
  .sidebar-footer .btn-logout:hover { border-color: #ef4444; color: #ef4444; }

  .main { flex: 1; display: flex; flex-direction: column; min-width: 0; }
  
  .topbar {
    background: var(--card); border-bottom: 1px solid var(--border);
    padding: 0 28px; height: 56px; display: flex; align-items: center;
    justify-content: space-between; flex-shrink: 0;
  }
  .topbar .page-title { font-size: 16px; font-weight: 700; }
  .topbar .topbar-right { display: flex; align-items: center; gap: 16px; font-size: 12px; color: var(--text2); }
  .topbar .deploy-status { display: flex; align-items: center; gap: 6px; }
  .topbar .deploy-status .dot {
    width: 7px; height: 7px; border-radius: 50%; background: #22c55e;
    box-shadow: 0 0 0 3px rgba(34,197,94,.15);
  }

  .content { flex: 1; padding: 28px; overflow-y: auto; }

  .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px; }
  .stat-card {
    background: var(--card); border: 1px solid var(--border); border-radius: 12px;
    padding: 18px 20px; display: flex; flex-direction: column; gap: 10px;
    transition: box-shadow .15s, border-color .15s; position: relative; overflow: hidden;
  }
  .stat-card::after {
    content: ''; position: absolute; top: -20px; right: -20px; width: 80px; height: 80px;
    border-radius: 50%; opacity: .06; pointer-events: none;
  }
  .stat-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,.06); border-color: #cbd5e1; }
  .stat-card .stat-top { display: flex; align-items: center; justify-content: space-between; }
  .stat-card .stat-icon {
    width: 36px; height: 36px; border-radius: 8px; display: flex;
    align-items: center; justify-content: center; flex-shrink: 0;
  }
  .stat-card .stat-icon svg { width: 18px; height: 18px; }
  .stat-icon.members { background: #ede9fe; color: #7c3aed; }
  .stat-icon.scripts { background: #dbeafe; color: #2563eb; }
  .stat-icon.api { background: #fef3c7; color: #d97706; }
  .stat-icon.active-today { background: #d1fae5; color: #059669; }
  .stat-card .stat-trend { font-size: 11px; font-weight: 600; display: flex; align-items: center; gap: 3px; padding: 2px 8px; border-radius: 10px; }
  .stat-trend.up { color: #059669; background: #d1fae5; }
  .stat-trend.down { color: #dc2626; background: #fee2e2; }
  .stat-trend.neutral { color: #6b7280; background: #f3f4f6; }
  .stat-card .stat-value { font-size: 30px; font-weight: 800; line-height: 1; letter-spacing: -.5px; }
  .stat-card .stat-label { font-size: 12px; color: var(--text2); font-weight: 500; }
  .stat-card .stat-sub { font-size: 11px; color: var(--text3); }

  .quick-actions { display: flex; gap: 8px; margin-bottom: 20px; flex-wrap: wrap; }
  .quick-actions .qa-btn {
    padding: 7px 16px; border-radius: 8px; font-size: 12px; font-weight: 600;
    cursor: pointer; border: 1px solid var(--border); background: var(--card);
    color: var(--text); display: flex; align-items: center; gap: 6px;
    transition: all .15s; white-space: nowrap;
  }
  .quick-actions .qa-btn:hover { border-color: var(--accent); color: var(--accent); background: var(--accent-light); }
  .quick-actions .qa-btn svg { width: 14px; height: 14px; }

  .dash-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }

  .donut-wrap { display: flex; align-items: center; gap: 28px; padding: 8px 0; }
  .donut {
    width: 120px; height: 120px; border-radius: 50%; flex-shrink: 0;
    background: conic-gradient(var(--donut-colors, #0ea5e9 0% 25%, #f97316 25% 50%, #ec4899 50% 75%, #8b5cf6 75% 100%));
    position: relative;
  }
  .donut::after {
    content: ''; position: absolute; inset: 28px; background: #fff; border-radius: 50%;
  }
  .donut-center { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; z-index: 1; }
  .donut-center .donut-total { font-size: 22px; font-weight: 800; text-align: center; line-height: 1; }
  .donut-legend { display: flex; flex-direction: column; gap: 8px; flex: 1; }
  .donut-legend .legend-item { display: flex; align-items: center; gap: 8px; font-size: 12px; }
  .legend-dot { width: 8px; height: 8px; border-radius: 3px; flex-shrink: 0; }
  .legend-name { flex: 1; color: var(--text2); }
  .legend-val { font-weight: 700; min-width: 24px; text-align: right; }
  .legend-pct { color: var(--text3); min-width: 36px; text-align: right; font-size: 11px; }

  .member-row { display: flex; align-items: center; gap: 10px; padding: 10px 0; border-bottom: 1px solid #f3f4f6; }
  .member-row:last-child { border-bottom: none; }
  .member-avatar {
    width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center;
    justify-content: center; font-size: 12px; font-weight: 700; color: #fff; flex-shrink: 0;
  }
  .member-info { flex: 1; min-width: 0; }
  .member-name { font-size: 13px; font-weight: 600; }
  .member-email { font-size: 11px; color: var(--text3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .member-time { font-size: 11px; color: var(--text3); flex-shrink: 0; }

  .top-active-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .top-active-table th { text-align: left; padding: 8px 12px; font-size: 11px; font-weight: 600; color: var(--text2); border-bottom: 1px solid #f3f4f6; text-transform: uppercase; letter-spacing: .03em; }
  .top-active-table td { padding: 10px 12px; border-bottom: 1px solid #f8f9fa; }
  .top-active-table tr:hover td { background: #fafbfc; }

  @media (max-width: 768px) {
    .stats-grid { grid-template-columns: repeat(2, 1fr); }
    .dash-grid { grid-template-columns: 1fr; }
    .donut-wrap { flex-direction: column; align-items: center; }
  }

  .card {
    background: var(--card); border: 1px solid var(--border); border-radius: var(--radius);
    padding: 20px; margin-bottom: 16px;
  }
  .card-header {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid #f3f4f6;
  }
  .card-header h3 { font-size: 14px; font-weight: 700; }

  .form-group { margin-bottom: 14px; }
  .form-group label { display: block; font-size: 12px; color: var(--text2); margin-bottom: 4px; font-weight: 600; }
  .form-group input, .form-group textarea, .form-group select {
    width: 100%; padding: 8px 12px; border: 1px solid var(--border); border-radius: 6px;
    font-size: 13px; font-family: inherit; outline: none; transition: border .15s;
    background: #fafbfc;
  }
  .form-group input:focus, .form-group textarea:focus, .form-group select:focus {
    border-color: var(--accent); background: #fff;
  }
  .form-group textarea { min-height: 60px; resize: vertical; }

  .btn {
    padding: 8px 18px; border: none; border-radius: 6px; font-size: 12px; font-weight: 600;
    cursor: pointer; transition: all .15s; display: inline-flex; align-items: center; gap: 6px;
  }
  .btn-primary { background: var(--accent); color: #fff; }
  .btn-primary:hover { background: #0d6b5f; }
  .btn-outline { background: #fff; color: var(--accent); border: 1px solid var(--accent); }
  .btn-outline:hover { background: var(--accent-light); }
  .btn-danger { background: var(--danger); color: #fff; }
  .btn-danger:hover { opacity: .9; }
  .btn-sm { padding: 4px 10px; font-size: 11px; }
  .btn-ghost { background: none; color: var(--text2); border: 1px solid transparent; }
  .btn-ghost:hover { background: #f3f4f6; }

  .row { display: flex; gap: 16px; }
  .row > * { flex: 1; }

  .pricing-editor { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
  .plan-card { background: #fafbfc; border: 1px solid var(--border); border-radius: var(--radius); padding: 16px; }
  .plan-card h4 { font-size: 14px; margin-bottom: 12px; color: var(--accent); }
  .plan-card .form-group { margin-bottom: 8px; }
  .plan-card .form-group label { font-size: 11px; }
  .plan-card .form-group input { font-size: 12px; padding: 6px 10px; }

  .login-overlay {
    position: fixed; inset: 0; background: linear-gradient(135deg, #075e54 0%, #128c7e 100%);
    z-index: 1000; display: flex; align-items: center; justify-content: center;
  }
  .login-box { background: #fff; border-radius: 12px; padding: 40px 32px; width: 360px; max-width: 90vw; box-shadow: 0 20px 60px rgba(0,0,0,.3); }
  .login-box h2 { text-align: center; font-size: 20px; margin-bottom: 8px; color: #075e54; }
  .login-box .sub { text-align: center; font-size: 13px; color: #999; margin-bottom: 28px; }
  .login-box .form-group { margin-bottom: 16px; }
  .login-box .form-group label { font-size: 12px; color: #666; margin-bottom: 4px; font-weight: 600; }
  .login-box .form-group input { width: 100%; padding: 10px 14px; border: 1px solid #ddd; border-radius: 8px; font-size: 14px; outline: none; }
  .login-box .form-group input:focus { border-color: #128c7e; }
  .login-box .btn { width: 100%; padding: 12px; background: #128c7e; color: #fff; border: none; border-radius: 8px; font-size: 15px; font-weight: 700; cursor: pointer; margin-top: 8px; }
  .login-box .btn:hover { background: #0d6b5f; }
  .login-box .error { color: #ef4444; font-size: 12px; text-align: center; margin-top: 8px; min-height: 18px; }
  .login-box .hint { text-align: center; font-size: 11px; color: #bbb; margin-top: 16px; }

  .tab-content { display: none; }
.tab-content.active { display: block; }
.toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background: #1e293b; color: #fff; padding: 10px 24px; border-radius: 20px; font-size: 13px; z-index: 999; opacity: 0; transition: opacity .3s; pointer-events: none; }
  .toast.show { opacity: 1; }

  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { padding: 10px 12px; text-align: left; border-bottom: 1px solid #f3f4f6; }
  th { font-weight: 600; color: var(--text2); font-size: 11px; background: #fafbfc; text-transform: uppercase; letter-spacing: .03em; }
  tr:hover td { background: #f8fafc; }
  .badge { display: inline-block; padding: 2px 10px; border-radius: 10px; font-size: 11px; font-weight: 600; }
  .badge-trial { background: #e0f2fe; color: #0369a1; }
  .badge-basic { background: #fff7ed; color: #c2410c; }
  .badge-pro { background: #fce7f3; color: #be185d; }
  .badge-enterprise { background: #ede9fe; color: #6d28d9; }

  .plan-dist { display: flex; flex-direction: column; gap: 10px; }
  .plan-dist-item { display: flex; align-items: center; gap: 10px; }
  .plan-dist-item .plan-dot { width: 10px; height: 10px; border-radius: 3px; flex-shrink: 0; }
  .plan-dist-item .plan-name { font-size: 12px; width: 60px; flex-shrink: 0; color: var(--text2); }
  .plan-dist-item .plan-bar-bg { flex: 1; height: 6px; background: #f3f4f6; border-radius: 3px; overflow: hidden; }
  .plan-dist-item .plan-bar-fill { height: 100%; border-radius: 3px; transition: width .3s; }
  .plan-dist-item .plan-count { font-size: 12px; width: 28px; text-align: right; font-weight: 700; flex-shrink: 0; }

  .plan-dot-trial { background: #0ea5e9; } .plan-bar-trial { background: #0ea5e9; }
  .plan-dot-basic { background: #f97316; } .plan-bar-basic { background: #f97316; }
  .plan-dot-pro { background: #ec4899; } .plan-bar-pro { background: #ec4899; }
  .plan-dot-enterprise { background: #8b5cf6; } .plan-bar-enterprise { background: #8b5cf6; }

  .empty-state { text-align: center; padding: 40px 20px; color: var(--text3); }
  .empty-state .empty-icon { font-size: 40px; margin-bottom: 12px; }
  .empty-state p { font-size: 13px; }

  .banner-card {
    border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden;
    cursor: pointer; transition: all .2s; background: var(--card);
  }
  .banner-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,.08); transform: translateY(-1px); }
  .banner-card .banner-label {
    padding: 8px 12px; font-size: 11px; color: var(--text2); text-align: center;
    background: #fafbfc; border-top: 1px solid var(--border); font-weight: 600;
  }

  @media (max-width: 768px) {
    body { flex-direction: column; }
    .sidebar { width: 100%; min-height: auto; position: static; flex-direction: row; overflow-x: auto; padding: 0; }
    .sidebar-brand, .sidebar-footer { display: none; }
    .sidebar-nav { display: flex; padding: 4px; }
    .sidebar-nav .nav-section { display: none; }
    .sidebar-nav a { padding: 8px 12px; white-space: nowrap; font-size: 12px; }
    .sidebar-nav a.active { box-shadow: inset 0 -2px 0 var(--accent); }
    .main { width: 100%; }
    .content { padding: 16px; }
    .stats-grid { grid-template-columns: repeat(2, 1fr); }
    .dash-grid { grid-template-columns: 1fr; }
    .pricing-editor { grid-template-columns: 1fr; }
    .topbar { padding: 0 16px; }
    .row { flex-direction: column; }

    .banner-card { max-width: 100%; }
  }
</style>
</head>
<body>

<div class="login-overlay" id="loginOverlay" style="display:flex">
  <div class="login-box">
    <!-- Normal login -->
    <div id="loginFormBox">
      <h2>Genban 后台管理</h2>
      <div class="sub">请输入管理员账号和密码</div>
      <div class="form-group">
        <label>账号</label>
        <input id="loginUser" type="text" placeholder="admin" autocomplete="username">
      </div>
      <div class="form-group">
        <label>密码</label>
        <input id="loginPass" type="password" placeholder="••••••" autocomplete="current-password">
      </div>
      <button class="btn" onclick="doLogin()">登 录</button>
      <div class="error" id="loginError"></div>
    </div>
    <!-- First-time setup (hidden by default) -->
    <div id="setupFormBox" style="display:none">
      <h2>初次设置</h2>
      <div class="sub">请设置管理员密码</div>
      <div class="form-group">
        <label>新密码</label>
        <input id="setupPass1" type="password" placeholder="至少6位" autocomplete="new-password">
      </div>
      <div class="form-group">
        <label>确认密码</label>
        <input id="setupPass2" type="password" placeholder="再次输入" autocomplete="new-password">
      </div>
      <button class="btn" onclick="doSetup()">设置密码</button>
      <div class="error" id="setupError"></div>
    </div>
  </div>
</div>

<aside class="sidebar">
  <div class="sidebar-brand">
    <div class="brand-icon">G</div>
    <div>
      <div class="brand-text">Genban</div>
      <div class="brand-sub">Control Panel</div>
    </div>
  </div>
  <nav class="sidebar-nav">
    <div class="nav-section">概览</div>
    <a href="#" class="active" onclick="switchTab('dashboard')" data-tab="dashboard">
      <span class="nav-icon">📊</span>仪表盘
    </a>
    <div class="nav-section">管理</div>
    <a href="#" onclick="switchTab('content')" data-tab="content">
      <span class="nav-icon">📝</span>页面内容
    </a>
    <a href="#" onclick="switchTab('pricing')" data-tab="pricing">
      <span class="nav-icon">💰</span>定价方案
    </a>
    <a href="#" onclick="switchTab('members')" data-tab="members">
      <span class="nav-icon">👥</span>会员管理
    </a>
    <a href="#" onclick="switchTab('affiliate')" data-tab="affiliate">
      <span class="nav-icon">🔗</span>用户推广
    </a>
    <div class="nav-section">系统</div>
    <a href="#" onclick="switchTab('system')" data-tab="system">
      <span class="nav-icon">⚙️</span>系统配置
    </a>
    <div class="nav-section">发布</div>
    <a href="#" onclick="switchTab('deploy')" data-tab="deploy">
      <span class="nav-icon">🚀</span>发布上线
    </a>
    <a href="https://genban.ai" target="_blank" style="opacity:.6">
      <span class="nav-icon">🔗</span>查看网站
    </a>
  </nav>
  <div class="sidebar-footer">
    <div class="avatar">A</div>
    <div class="user-info">
      <div class="user-name">管理员</div>
      <div class="user-role">Super Admin</div>
    </div>
    <a href="/" class="btn-home" style="font-size:10px;color:#64748b;text-decoration:none;padding:2px 6px;border:1px solid #334155;border-radius:4px;margin-right:6px;white-space:nowrap">返回首页</a>
    <button class="btn-logout" onclick="doLogout()">退出</button>
  </div>
</aside>

<div class="main">
  <header class="topbar">
    <div class="page-title" id="pageTitle">📊 仪表盘</div>
    <div class="topbar-right">
      <div class="deploy-status"><span class="dot"></span>已上线</div>
      <span id="currentTime"></span>
    </div>
  </header>

  <div class="content">
    <div class="tab-content active" id="tab-dashboard">
      <div class="stats-grid" id="statsGrid">
        <div class="stat-card">
          <div class="stat-top"><div class="stat-icon members"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div><div class="stat-trend neutral" id="trendMembers">—</div></div>
          <div class="stat-value" id="statMembers">...</div>
          <div class="stat-label">总会员</div>
          <div class="stat-sub" id="subMembers"></div>
        </div>
        <div class="stat-card">
          <div class="stat-top"><div class="stat-icon scripts"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></div><div class="stat-trend neutral" id="trendScripts">—</div></div>
          <div class="stat-value" id="statScripts">...</div>
          <div class="stat-label">总话术</div>
          <div class="stat-sub" id="subScripts"></div>
        </div>
        <div class="stat-card">
          <div class="stat-top"><div class="stat-icon api"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg></div><div class="stat-trend neutral" id="trendApi">—</div></div>
          <div class="stat-value" id="statApiCalls">...</div>
          <div class="stat-label">API 调用</div>
          <div class="stat-sub" id="subApi"></div>
        </div>
        <div class="stat-card">
          <div class="stat-top"><div class="stat-icon active-today"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg></div><div class="stat-trend neutral" id="trendActive">—</div></div>
          <div class="stat-value" id="statActive">...</div>
          <div class="stat-label">今日活跃</div>
          <div class="stat-sub" id="subActive"></div>
        </div>
      </div>
      <div class="quick-actions">
        <button class="qa-btn" onclick="switchTab('content')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>页面内容</button>
        <button class="qa-btn" onclick="switchTab('pricing')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>定价方案</button>
        <button class="qa-btn" onclick="switchTab('members')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>会员管理</button>
        <button class="qa-btn" onclick="switchTab('system')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>系统配置</button>
      </div>
      <div class="dash-grid">
        <div class="card">
          <div class="card-header"><h3>方案分布</h3></div>
          <div class="donut-wrap" id="planDist"></div>
        </div>
        <div class="card">
          <div class="card-header"><h3>最近加入</h3></div>
          <div id="recentMembers"></div>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><h3>活跃排行</h3></div>
        <table class="top-active-table">
          <thead><tr><th>#</th><th>用户</th><th>方案</th><th>话术调用</th></tr></thead>
          <tbody id="topActiveTable"></tbody>
        </table>
      </div>
    </div>

    <div class="tab-content" id="tab-content">
      <div class="card">
        <div class="card-header"><h3>Hero 区域</h3></div>
        <div class="row">
          <div class="form-group"><label>主标题</label><input id="heroTitle" placeholder="AI 外贸跟单助手"></div>
          <div class="form-group"><label>按钮文字</label><input id="ctaTrial" placeholder="🚀 免费试用"></div>
        </div>
        <div class="form-group"><label>描述文字（支持 &lt;br&gt; 换行）</label><textarea id="heroDesc" rows="3"></textarea></div>
        <div class="form-group"><label>副标题</label><input id="heroSub" placeholder="无需注册 · 打开即用"></div>
      </div>
      <div class="card">
        <div class="card-header"><h3>功能介绍</h3></div>
        <div class="form-group"><label>区块标题</label><input id="featuresTitle" placeholder="为什么外贸业务员都在用"></div>
        <div class="row">
          <div class="form-group"><label>功能1 标题</label><input id="feat1Title" placeholder="16 种语言"></div>
          <div class="form-group"><label>功能1 描述</label><textarea id="feat1Desc" rows="2"></textarea></div>
        </div>
        <div class="row">
          <div class="form-group"><label>功能2 标题</label><input id="feat2Title" placeholder="秒级生成"></div>
          <div class="form-group"><label>功能2 描述</label><textarea id="feat2Desc" rows="2"></textarea></div>
        </div>
        <div class="row">
          <div class="form-group"><label>功能3 标题</label><input id="feat3Title" placeholder="话术积累"></div>
          <div class="form-group"><label>功能3 描述</label><textarea id="feat3Desc" rows="2"></textarea></div>
        </div>
        <button class="btn btn-primary" onclick="saveContent()">💾 保存内容</button>
      </div>
    </div>

    <div class="tab-content" id="tab-pricing">
      <div class="card">
        <div class="card-header"><h3>定价方案</h3></div>
        <div class="pricing-editor" id="pricingEditor"></div>
      </div>
    </div>

    <div class="tab-content" id="tab-members">
      <div class="card">
        <div class="card-header">
          <h3>会员列表</h3>
          <button class="btn btn-primary" onclick="addMember()">+ 添加成员</button>
        </div>
        <table>
          <thead><tr><th>姓名</th><th>方案</th><th>话术数</th><th>加入时间</th><th>操作</th></tr></thead>
          <tbody id="memberTable"></tbody>
        </table>
      </div>
    </div>

    <div class="tab-content" id="tab-system">
      <div class="card">
        <div class="card-header"><h3>AI 配置</h3></div>
        <div class="form-group"><label>API 地址</label><input id="apiBase" placeholder="https://api.deepseek.com/v1"></div>
        <div class="form-group"><label>模型名称</label><input id="modelName" placeholder="deepseek-chat"></div>
        <div class="form-group"><label>API Key 状态</label><input id="apiKeyStatus" disabled value="检查中..."></div>
        <button class="btn btn-primary" onclick="saveSystemConfig()">💾 保存配置</button>
        <div style="font-size:11px;color:var(--text3);margin-top:8px">API Key 通过 wrangler secret 管理，此处仅配置 API 地址和模型</div>
      </div>
      <div class="card">
        <div class="card-header"><h3>修改管理员密码</h3></div>
        <div class="form-group"><label>当前密码</label><input id="adminCurPass" type="password" placeholder="输入当前密码"></div>
        <div class="form-group"><label>新密码</label><input id="adminNewPass" type="password" placeholder="至少6位"></div>
        <div class="form-group"><label>确认新密码</label><input id="adminConfirmPass" type="password" placeholder="再次输入"></div>
        <button class="btn btn-primary" onclick="changeAdminPassword()">更新密码</button>
        <div class="error" id="adminPassError" style="margin-top:8px"></div>
        <div class="success" id="adminPassSuccess" style="margin-top:8px;color:#2e7d32;display:none"></div>
      </div>
      <div class="card">
        <div class="card-header"><h3>数据统计</h3></div>
        <div id="systemStats" style="font-size:13px;color:var(--text2)">加载中...</div>
      </div>
    </div>

    <div class="tab-content" id="tab-deploy">
      <div class="card" style="text-align:center;padding:48px 20px">
        <div style="font-size:48px;margin-bottom:16px">📦</div>
        <h3 style="font-size:18px;margin-bottom:8px">生成最新页面</h3>
        <p style="color:var(--text2);margin-bottom:24px;font-size:14px;max-width:420px;margin-left:auto;margin-right:auto">根据你在后台修改的内容，生成新的落地页 HTML 并下载，上传到 Cloudflare Workers 即可发布。</p>
        <button class="btn btn-primary" onclick="generateAndDownload()" style="font-size:14px;padding:12px 32px">📥 下载 genban-landing.html</button>
      </div>
    </div>
    <!-- 用户推广 -->
    <div class="tab-content" id="tab-affiliate">
      <!-- 推广概览统计 -->
      <div class="stats-grid" style="margin-bottom:24px">
        <div class="stat-card">
          <div class="stat-info">
            <div class="stat-label">推广链接点击</div>
            <div class="stat-value" id="affClicks">0</div>
            <div style="font-size:11px;color:var(--text3);margin-top:4px">总计</div>
          </div>
          <div class="stat-icon members">👆</div>
        </div>
        <div class="stat-card">
          <div class="stat-info">
            <div class="stat-label">注册用户</div>
            <div class="stat-value" id="affSignups">0</div>
            <div style="font-size:11px;color:var(--text3);margin-top:4px">通过推广</div>
          </div>
          <div class="stat-icon active">👤</div>
        </div>
        <div class="stat-card">
          <div class="stat-info">
            <div class="stat-label">转化率</div>
            <div class="stat-value" id="affConvRate">0%</div>
            <div style="font-size:11px;color:var(--text3);margin-top:4px">注册/点击</div>
          </div>
          <div class="stat-icon revenue">📈</div>
        </div>
        <div class="stat-card">
          <div class="stat-info">
            <div class="stat-label">佣金收益</div>
            <div class="stat-value" id="affCommission">¥0</div>
            <div style="font-size:11px;color:var(--text3);margin-top:4px">累计</div>
          </div>
          <div class="stat-icon views">💰</div>
        </div>
        <div class="stat-card">
          <div class="stat-info">
            <div class="stat-label">可提现余额</div>
            <div class="stat-value" id="affBalance" style="color:var(--accent)">¥0</div>
            <div style="font-size:11px;color:var(--text3);margin-top:4px">已结算</div>
          </div>
          <div class="stat-icon" style="background:#e8f5e9">💳</div>
        </div>
      </div>

      <!-- 推广链接 -->
      <div class="card">
        <div class="card-header">
          <h3>🔗 我的推广链接</h3>
          <button class="btn btn-primary btn-sm" onclick="copyAffiliateLink()">📋 复制链接</button>
        </div>
        <div style="display:flex;gap:8px;align-items:stretch">
          <input id="affiliateLink" readonly style="flex:1;padding:10px 14px;border:1px solid var(--border);border-radius:6px;font-size:14px;background:#f8fafc;font-family:monospace;color:var(--text)" value="https://genban.ai?ref=YOUR_CODE">
          <button class="btn btn-outline" onclick="generateAffiliateCode()" style="white-space:nowrap">🔄 重新生成</button>
        </div>
        <div style="margin-top:8px;font-size:11px;color:var(--text3)">
          分享此链接，每成功邀请一位用户注册，即可获得 <strong style="color:var(--accent)">¥50</strong> 佣金奖励
        </div>
      </div>

      <!-- 推广素材 -->
      <div class="card">
        <div class="card-header"><h3>🎨 推广素材</h3></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px">
          <div class="banner-card" onclick="copyBannerCode('banner1')">
            <div class="banner-preview" style="background:linear-gradient(135deg,#075e54,#128c7e);padding:24px;border-radius:8px;color:#fff;text-align:center">
              <div style="font-size:20px;font-weight:800;margin-bottom:8px">Genban.ai</div>
              <div style="font-size:13px;opacity:.9;margin-bottom:12px">AI 外贸跟单助手 · 16 种语言秒回</div>
              <div style="display:inline-block;background:#fff;color:#128c7e;padding:6px 16px;border-radius:6px;font-size:13px;font-weight:700">免费试用 →</div>
            </div>
            <div class="banner-label">横幅广告 728×90</div>
          </div>
          <div class="banner-card" onclick="copyBannerCode('banner2')">
            <div class="banner-preview" style="background:#1a1a2e;padding:24px;border-radius:8px;color:#fff;text-align:center;border:1px solid #333">
              <div style="font-size:16px;font-weight:700;margin-bottom:6px;color:#22c55e">🚀 外贸人都在用</div>
              <div style="font-size:13px;opacity:.7;margin-bottom:10px">客户消息贴进来，16 种语言秒回</div>
              <div style="display:inline-block;background:#22c55e;color:#fff;padding:5px 14px;border-radius:5px;font-size:12px;font-weight:600">立即体验</div>
            </div>
            <div class="banner-label">侧边栏 300×250</div>
          </div>
          <div class="banner-card" onclick="copyBannerCode('banner3')">
            <div class="banner-preview" style="background:#f8fafc;padding:24px;border-radius:8px;text-align:center;border:1px solid var(--border)">
              <div style="font-size:24px;margin-bottom:8px">🤖</div>
              <div style="font-size:15px;font-weight:700;margin-bottom:4px;color:var(--text)">Genban 外贸助手</div>
              <div style="font-size:12px;color:var(--text2);margin-bottom:10px">不用再花时间写英文邮件</div>
              <div style="display:inline-block;background:var(--accent);color:#fff;padding:5px 14px;border-radius:5px;font-size:12px;font-weight:600">免费使用</div>
            </div>
            <div class="banner-label">文字链接</div>
          </div>
        </div>
      </div>

      <!-- 推广记录 -->
      <div class="card">
        <div class="card-header">
          <h3>📋 推广记录</h3>
          <button class="btn btn-outline btn-sm" onclick="exportAffiliateHistory()">📥 导出</button>
        </div>
        <table>
          <thead>
            <tr>
              <th>时间</th>
              <th>来源</th>
              <th>用户</th>
              <th>状态</th>
              <th>佣金</th>
            </tr>
          </thead>
          <tbody id="affiliateHistory">
            <tr><td colspan="5" style="text-align:center;color:var(--text3);padding:30px">还没有推广记录，快去分享你的链接吧 🚀</td></tr>
          </tbody>
        </table>
      </div>

      <!-- 推广规则 -->
      <div class="card">
        <div class="card-header"><h3>📖 推广规则</h3></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px">
          <div style="padding:16px;background:#f8fafc;border-radius:8px;text-align:center">
            <div style="font-size:28px;margin-bottom:8px">1️⃣</div>
            <div style="font-weight:700;margin-bottom:4px;font-size:14px">获取专属链接</div>
            <div style="font-size:12px;color:var(--text2)">后台自动生成你的专属推广链接</div>
          </div>
          <div style="padding:16px;background:#f8fafc;border-radius:8px;text-align:center">
            <div style="font-size:28px;margin-bottom:8px">2️⃣</div>
            <div style="font-weight:700;margin-bottom:4px;font-size:14px">分享推广</div>
            <div style="font-size:12px;color:var(--text2)">通过微信、邮件、社交媒体分享链接</div>
          </div>
          <div style="padding:16px;background:#f8fafc;border-radius:8px;text-align:center">
            <div style="font-size:28px;margin-bottom:8px">3️⃣</div>
            <div style="font-weight:700;margin-bottom:4px;font-size:14px">用户注册付费</div>
            <div style="font-size:12px;color:var(--text2)">被邀请人注册并订阅付费方案</div>
          </div>
          <div style="padding:16px;background:#f8fafc;border-radius:8px;text-align:center">
            <div style="font-size:28px;margin-bottom:8px">4️⃣</div>
            <div style="font-weight:700;margin-bottom:4px;font-size:14px">获得佣金</div>
            <div style="font-size:12px;color:var(--text2)">每单 ¥50 佣金，每月结算一次</div>
          </div>
        </div>
      </div>
    </div>
    <!-- /用户推广 -->
  </div>
</div>

<div class="toast" id="toast"></div>

<script>

const ADMIN_SESSION_KEY = 'admin_session';
const ADMIN_CREDS_KEY = 'admin_auth_store';

function getCreds() {
  try {
    const stored = localStorage.getItem(ADMIN_CREDS_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed && parsed.user && parsed.pass) return parsed;
    }
  } catch(e) {}
  return null;
}

// First-time setup: save admin password
function doSetup() {
  const p1 = document.getElementById('setupPass1').value;
  const p2 = document.getElementById('setupPass2').value;
  const err = document.getElementById('setupError');
  err.textContent = '';
  if (!p1 || !p2) { err.textContent = '请填写所有字段'; return; }
  if (p1.length < 6) { err.textContent = '密码至少6位'; return; }
  if (p1 !== p2) { err.textContent = '两次密码不一致'; return; }
  var creds = { user: 'admin', pass: p1 };
  localStorage.setItem(ADMIN_CREDS_KEY, JSON.stringify(creds));
  localStorage.setItem(ADMIN_SESSION_KEY, Date.now().toString());
  document.getElementById('loginOverlay').style.display = 'none';
  if (typeof loadAdminDashboard === 'function') loadAdminDashboard();
}

// Show setup or login form based on whether creds exist
function initLogin() {
  var creds = getCreds();
  var loginBox = document.getElementById('loginFormBox');
  var setupBox = document.getElementById('setupFormBox');
  if (!creds) {
    if (loginBox) loginBox.style.display = 'none';
    if (setupBox) setupBox.style.display = 'block';
  } else {
    if (loginBox) loginBox.style.display = 'block';
    if (setupBox) setupBox.style.display = 'none';
    // Auto-focus password field
    var passEl = document.getElementById('loginPass');
    if (passEl) setTimeout(function(){ passEl.focus(); }, 100);
  }
}

function doLogin() {
  const user = document.getElementById('loginUser').value.trim();
  const pass = document.getElementById('loginPass').value.trim();
  const creds = getCreds();
  if (!user || !pass) {
    document.getElementById('loginError').textContent = '请输入账号和密码';
    return;
  }
  if (creds && user === creds.user && pass === creds.pass) {
    localStorage.setItem(ADMIN_SESSION_KEY, Date.now().toString());
    document.getElementById('loginOverlay').style.display = 'none';
    document.getElementById('loginError').textContent = '';
    if (typeof loadAdminDashboard === 'function') loadAdminDashboard();
  } else {
    document.getElementById('loginError').textContent = '账号或密码错误';
  }
}

function doLogout() {
  localStorage.removeItem(ADMIN_SESSION_KEY);
  location.reload();
}

function checkLogin() {
  try {
    const session = localStorage.getItem(ADMIN_SESSION_KEY);
    if (session && (Date.now() - parseInt(session)) < 24*60*60*1000) {
      const overlay = document.getElementById('loginOverlay');
      if (overlay) overlay.style.display = 'none';
    }
  } catch(e) {
    // If anything fails, overlay stays visible - safe
  }
}

document.getElementById('loginPass').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') { if (document.getElementById('setupFormBox').style.display !== 'none') doSetup(); else doLogin(); }
});
document.getElementById('loginUser').focus();
checkLogin();

function updateClock() {
  document.getElementById('currentTime').textContent = new Date().toLocaleString('zh-CN', {hour:'2-digit',minute:'2-digit',month:'short',day:'numeric',weekday:'short'});
}
updateClock();
setInterval(updateClock, 30000);

const STORAGE = 'admin_panel_data';
function loadData() { try { return JSON.parse(localStorage.getItem(STORAGE) || '{}'); } catch(e) { return {}; } }
function saveData(d) { localStorage.setItem(STORAGE, JSON.stringify(d)); }

const defaults = {
  content: {
    heroTitle: 'AI 外贸跟单助手',
    heroDesc: '客户消息贴进来，16 种语言秒回。<br>不用再花时间写英文邮件。',
    ctaTrial: '🚀 免费试用', heroSub: '无需注册 · 打开即用 · 支持 16 种语言',
    featuresTitle: '为什么外贸业务员都在用',
    feat1Title: '16 种语言', feat1Desc: '客户发中文回中文，发西班牙语回西班牙语。覆盖英语、阿拉伯语、俄语、日语、泰语、越南语、印尼语、土耳其语、印地语、意大利语等主流外贸语种。',
    feat2Title: '秒级生成', feat2Desc: '粘贴客户消息，一键生成专业回复。报价、样品、交期、OEM 谈判全覆盖。',
    feat3Title: '话术积累', feat3Desc: '每条回复自动存入话术库，用得越多越智能。3 人团队共享，新人上手 0 成本。'
  },
  pricing: [
    { id:'trial', title:'一人版', price:'终身免费', period:'', features:['1 个行业知识库','1 个账号','16 种语言'], cta:'免费使用', featured:false },
    { id:'basic', title:'基础版', price:'¥299', period:'/月', features:['3 个账号','1 个行业','16 种语言'], cta:'立即订阅', featured:false },
    { id:'pro', title:'专业版', price:'¥599', period:'/月', features:['10 个账号','3 个行业','话术库共享','16 种语言'], cta:'立即订阅', featured:true },
    { id:'enterprise', title:'企业版', price:'¥999', period:'/月', features:['不限账号/行业','专属部署','16 种语言'], cta:'联系我们', featured:false }
  ],
  members: []
};

let data = loadData();
if (!data.content) data.content = {...defaults.content};
if (!data.pricing) data.pricing = JSON.parse(JSON.stringify(defaults.pricing));
if (!data.members) data.members = [];
saveData(data);


function loadContent() {
  var c = data.content;
  ['heroTitle','heroDesc','ctaTrial','heroSub','featuresTitle','feat1Title','feat1Desc','feat2Title','feat2Desc','feat3Title','feat3Desc'].forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.value = c[id] || '';
  });
}
function saveContent() {
  data.content = {
    heroTitle: document.getElementById('heroTitle').value,
    heroDesc: document.getElementById('heroDesc').value,
    ctaTrial: document.getElementById('ctaTrial').value,
    heroSub: document.getElementById('heroSub').value,
    featuresTitle: document.getElementById('featuresTitle').value,
    feat1Title: document.getElementById('feat1Title').value,
    feat1Desc: document.getElementById('feat1Desc').value,
    feat2Title: document.getElementById('feat2Title').value,
    feat2Desc: document.getElementById('feat2Desc').value,
    feat3Title: document.getElementById('feat3Title').value,
    feat3Desc: document.getElementById('feat3Desc').value,
  };
  saveData(data);
  showToast('内容已保存');
}

function renderPricing() {
  var container = document.getElementById('pricingEditor');
  container.innerHTML = data.pricing.map(function(p, i) {
    return '<div class="plan-card"><h4>'+(p.featured ? '⭐ ' : '')+(p.title || '方案 '+(i+1))+'</h4>'+
      '<div class="form-group"><label>名称</label><input value="'+esc(p.title)+'" onchange="updatePricing('+i+',&apos;title&apos;,this.value)"></div>'+
      '<div class="form-group"><label>价格</label><input value="'+esc(p.price)+'" onchange="updatePricing('+i+',&apos;price&apos;,this.value)"></div>'+
      '<div class="form-group"><label>周期（如 /月，留空=无）</label><input value="'+esc(p.period)+'" onchange="updatePricing('+i+',&apos;period&apos;,this.value)"></div>'+
      '<div class="form-group"><label>按钮文字</label><input value="'+esc(p.cta)+'" onchange="updatePricing('+i+',&apos;cta&apos;,this.value)"></div>'+
      '<div class="form-group"><label>功能列表（一行一个）</label><textarea rows="3" onchange="updatePricing('+i+',&apos;features&apos;,this.value.split(&apos;\\\\n&apos;).filter(function(f){return f.trim()}))">'+(p.features||[]).join('\\n')+'</textarea></div>'+
      '<label style="font-size:12px"><input type="checkbox" '+(p.featured?'checked':'')+' onchange="updatePricing('+i+',&apos;featured&apos;,this.checked)"> 推荐标记</label></div>';
  }).join('');
}
function updatePricing(index, key, value) { data.pricing[index][key] = value; saveData(data); }

function renderMembers() {
  var members = data.members || [];
  if (members.length === 0) {
    document.getElementById('memberTable').innerHTML = '<tr><td colspan="5" style="text-align:center;padding:30px;color:var(--text2)">还没有成员，点击右上角添加</td></tr>';
    return;
  }
  var plans = {trial:'一人版', basic:'基础版', pro:'专业版', enterprise:'企业版'};
  var badgeClass = {trial:'badge-trial', basic:'badge-basic', pro:'badge-pro', enterprise:'badge-enterprise'};
  document.getElementById('memberTable').innerHTML = members.map(function(m,i) {
    return '<tr><td><strong>'+esc(m.name)+'</strong></td><td><span class="badge '+(badgeClass[m.plan]||'badge-trial')+'">'+(plans[m.plan]||'一人版')+'</span></td><td>'+(m.scripts||0)+' 条</td><td>'+(m.joined||'--')+'</td><td><button class="btn btn-danger btn-sm" onclick="removeMember('+i+')">移除</button></td></tr>';
  }).join('');
}
function addMember() {
  var name = prompt('成员姓名：');
  if (!name) return;
  var plan = prompt('方案 (trial/basic/pro/enterprise)：', 'trial') || 'trial';
  data.members.push({ name: name, plan: plan, scripts: 0, joined: new Date().toLocaleDateString('zh-CN') });
  saveData(data);
  renderMembers();
  loadAdminDashboard();
  showToast(name + ' 已添加');
}
function removeMember(i) {
  if (!confirm('确定移除？')) return;
  data.members.splice(i, 1);
  saveData(data);
  renderMembers();
  loadAdminDashboard();
  showToast('已移除');
}

function generateAndDownload() {
  saveContent();
  
  var pricingHTML = data.pricing.map(function(p) {
    var btnClass = p.featured ? 'btn-primary' : 'btn-outline';
    var featuredClass = p.featured ? ' featured' : '';
    var priceHTML = p.period 
      ? '<div class="price">'+esc(p.price)+'<small>'+esc(p.period)+'</small></div>'
      : '<div class="price"><span style="font-size:34px;font-weight:800;color:#128c7e">'+esc(p.price)+'</span></div>';
    var featuresHTML = (p.features||[]).map(function(f) { return '<li>✅ '+esc(f)+'</li>'; }).join('');
    return '<div class="plan'+featuredClass+'"><h3>'+esc(p.title)+'</h3>'+priceHTML+'<ul>'+featuresHTML+'</ul><a href="/app" class="btn '+btnClass+'">'+esc(p.cta)+'</a></div>';
  }).join('\\n');

  var c = data.content;
  var html = '<!DOCTYPE html>\\n<html lang="zh-CN">\\n<head>\\n<meta charset="UTF-8">\\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\\n<title>'+esc(c.heroTitle)+'</title>\\n'+
    '<link rel="stylesheet" href="/style.css">\\n</head>\\n<body>\\n'+
    '<section class="hero"><h1>'+esc(c.heroTitle)+'</h1><p>'+c.heroDesc+'</p><a href="/app" class="cta">'+esc(c.ctaTrial)+'</a><div class="sub">'+esc(c.heroSub)+'</div></section>\\n'+
    '<section class="features"><div class="container"><h2>'+esc(c.featuresTitle)+'</h2><div class="features-grid">'+
    '<div class="feat-card"><div class="icon">🌐</div><h3>'+esc(c.feat1Title)+'</h3><p>'+esc(c.feat1Desc)+'</p></div>'+
    '<div class="feat-card"><div class="icon">⚡</div><h3>'+esc(c.feat2Title)+'</h3><p>'+esc(c.feat2Desc)+'</p></div>'+
    '<div class="feat-card"><div class="icon">📚</div><h3>'+esc(c.feat3Title)+'</h3><p>'+esc(c.feat3Desc)+'</p></div>'+
    '</div></div></section>\\n'+
    '<section class="pricing"><div class="container"><h2>定价方案</h2><div class="pricing-grid" style="grid-template-columns:repeat('+data.pricing.length+',1fr)">'+pricingHTML+'</div></div></section>\\n'+
    '<footer class="footer"><div class="container">© 2026 Genban.ai · <a href="/admin">后台管理</a> · 让每一封回复都专业</div></footer>\\n</body>\\n</html>';

  var blob = new Blob([html], {type: 'text/html'});
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'genban-landing.html';
  a.click();
  URL.revokeObjectURL(url);
  showToast('已下载！上传到 Cloudflare Workers 即可上线');
}

var tabTitles = { dashboard:'📊 仪表盘', content:'📝 页面内容', pricing:'💰 定价方案', members:'👥 会员管理', affiliate:'🔗 用户推广', deploy:'🚀 发布上线', system:'⚙️ 系统配置' };

function switchTab(tab) {
  document.querySelectorAll('.tab-content').forEach(function(t) { t.classList.remove('active'); });
  document.querySelectorAll('.sidebar-nav a[data-tab]').forEach(function(a) { a.classList.remove('active'); });
  var contentEl = document.getElementById('tab-' + tab);
  if (contentEl) contentEl.classList.add('active');
  var navLink = document.querySelector('[data-tab="' + tab + '"]');
  if (navLink) navLink.classList.add('active');
  document.getElementById('pageTitle').textContent = tabTitles[tab] || tab;
  if (tab === 'dashboard') loadAdminDashboard();
  if (tab === 'pricing') renderPricing();
  if (tab === 'members') renderMembers();
}

function showToast(msg) {
  var t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(function() { t.classList.remove('show'); }, 2500);
}

function esc(s) { return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

loadContent();
loadAdminDashboard();

// ── System Config ──
async function loadSystemConfig() {
  try {
    const resp = await fetch('/api/config');
    const cfg = await resp.json();
    document.getElementById('apiBase').value = cfg.api_base || 'https://api.deepseek.com/v1';
    document.getElementById('modelName').value = cfg.model || 'deepseek-chat';
    document.getElementById('apiKeyStatus').value = cfg.has_api_key ? '✅ 已配置' : '❌ 未配置';
    document.getElementById('apiKeyStatus').style.color = cfg.has_api_key ? '#2e7d32' : '#ef4444';
  } catch(e) {}
}
async function saveSystemConfig() {
  const config = {
    api_base: document.getElementById('apiBase').value.trim(),
    model: document.getElementById('modelName').value.trim()
  };
  try {
    await fetch('/api/admin/config', {
      method: 'PUT',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(config)
    });
    showToast('系统配置已保存');
  } catch(e) { showToast('保存失败'); }
}
async function loadAdminDashboard() {
  var el = document.getElementById('statMembers');
  if (!el) { setTimeout(loadAdminDashboard, 300); return; }
  try {
    var resp = await fetch('/api/admin/stats');
    var data = await resp.json();
    var tm = data.total_members || 0;
    var ts = data.total_scripts || 0;
    var ta = data.total_api_calls || 0;
    var at = data.active_today || 0;
    document.getElementById('statMembers').textContent = tm;
    document.getElementById('statScripts').textContent = ts;
    document.getElementById('statApiCalls').textContent = ta;
    document.getElementById('statActive').textContent = at;
    document.getElementById('subMembers').textContent = data.top_active && data.top_active[0] ? '最活跃: ' + data.top_active[0].name : '';
    document.getElementById('subScripts').textContent = tm > 0 ? '人均 ' + Math.round(ts / tm) + ' 条' : '';
    document.getElementById('subApi').textContent = tm > 0 ? '人均 ' + Math.round(ta / tm) + ' 次' : '';
    document.getElementById('subActive').textContent = tm > 0 ? Math.round(at / tm * 100) + '% 活跃率' : '';

    // Plan distribution: donut chart
    var dist = data.plan_distribution || {};
    var planNames = {trial:'试用版',basic:'基础版',pro:'专业版',enterprise:'企业版'};
    var planColors = {trial:'#0ea5e9',basic:'#f97316',pro:'#ec4899',enterprise:'#8b5cf6'};
    var total = Object.values(dist).reduce(function(a,b){return a+b;}, 0);
    var donutHtml = '';
    if (total > 0) {
      var acc = 0; var segments = [];
      for (var plan in dist) {
        var pct = Math.round(dist[plan] / total * 100);
        segments.push(planColors[plan] + ' ' + acc + '% ' + (acc + pct) + '%');
        acc += pct;
      }
      donutHtml = '<div class="donut" style="--donut-colors:' + segments.join(',') + '"><div class="donut-center"><div class="donut-total">' + total + '</div></div></div>';
      donutHtml += '<div class="donut-legend">';
      for (var p in dist) {
        var pct = Math.round(dist[p] / total * 100);
        donutHtml += '<div class="legend-item"><div class="legend-dot" style="background:' + planColors[p] + '"></div><div class="legend-name">' + (planNames[p]||p) + '</div><div class="legend-val">' + dist[p] + '</div><div class="legend-pct">' + pct + '%</div></div>';
      }
      donutHtml += '</div>';
    } else {
      donutHtml = '<div class="empty-state"><p style="color:var(--text3)">暂无会员数据</p></div>';
    }
    document.getElementById('planDist').innerHTML = donutHtml;

    // Recent members
    var recent = data.recent_members || [];
    var avatarColors = ['#7c3aed','#2563eb','#d97706','#059669','#dc2626','#8b5cf6','#ec4899','#0ea5e9'];
    document.getElementById('recentMembers').innerHTML = recent.map(function(m,i) {
      var initial = (m.name || '?')[0].toUpperCase();
      var d = new Date(m.createdAt);
      var now = new Date();
      var diffMin = Math.floor((now - d) / 60000);
      var timeAgo = diffMin < 1 ? '刚刚' : diffMin < 60 ? diffMin + '分钟前' : diffMin < 1440 ? Math.floor(diffMin/60) + '小时前' : Math.floor(diffMin/1440) + '天前';
      return '<div class="member-row"><div class="member-avatar" style="background:' + avatarColors[i % avatarColors.length] + '">' + initial + '</div><div class="member-info"><div class="member-name">' + m.name + '</div><div class="member-email">' + (m.email||'') + '</div></div><div class="member-time">' + timeAgo + '</div></div>';
    }).join('') || '<div class="empty-state"><p style="color:var(--text3);padding:20px 0">暂无数据</p></div>';

    // Top active
    var topActive = data.top_active || [];
    document.getElementById('topActiveTable').innerHTML = topActive.map(function(m,i) {
      var badgeClass = 'badge-' + (m.plan || 'trial');
      return '<tr><td style="color:var(--text3)">' + (i+1) + '</td><td><strong>' + m.name + '</strong></td><td><span class="badge ' + badgeClass + '">' + (planNames[m.plan]||m.plan||'试用版') + '</span></td><td style="font-weight:600">' + (m.scripts||0) + '</td></tr>';
    }).join('') || '<tr><td colspan="4" style="text-align:center;color:var(--text3);padding:24px">暂无数据</td></tr>';
  } catch(e) { setTimeout(loadAdminDashboard, 2000); }
}
// Init login form (show setup if no creds exist)
  initLogin();

// Override dashboard load// Override dashboard load
(function(){
  const origSwitchTab = switchTab;
  switchTab = function(tab) {
    origSwitchTab(tab);
    if (tab === 'dashboard') loadAdminDashboard();
    if (tab === 'system') loadSystemConfig();
    if (tab === 'members') loadMembersWithStats();
    if (tab === 'affiliate') loadAffiliateData();
  };
  // Load dashboard on first load
  if (document.querySelector('#tab-dashboard.active')) loadAdminDashboard();
})();
async function loadMembersWithStats() {
  try {
    const resp = await fetch('/api/admin/members');
    const data = await resp.json();
    const members = data.members || [];
    const planNames = {trial:'一人版',basic:'基础版',pro:'专业版',enterprise:'企业版'};
    const tbody = document.getElementById('memberTable');
    if (members.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text3)">暂无会员</td></tr>';
      return;
    }
    tbody.innerHTML = members.map(m => {
      const planBadge = '<span style="font-size:11px;padding:2px 8px;border-radius:8px;background:'+(m.plan==='pro'?'#fce4ec':m.plan==='enterprise'?'#fff3e0':m.plan==='basic'?'#e3f2fd':'#e8f5e9')+';color:'+(m.plan==='pro'?'#c62828':m.plan==='enterprise'?'#e65100':m.plan==='basic'?'#1565c0':'#2e7d32')+'">'+(planNames[m.plan]||m.plan)+'</span>';
      return '<tr><td><strong>'+m.name+'</strong><br><span style="font-size:11px;color:var(--text3)">'+m.email+'</span></td><td>'+planBadge+'</td><td>'+(m.scriptCount||0)+'</td><td>'+(m.createdAt?new Date(m.createdAt).toLocaleDateString('zh-CN'):'-')+'</td><td><select onchange="changeMemberPlan(\\''+m.email+'\\',this.value)" style="padding:4px 8px;border:1px solid var(--border);border-radius:4px;font-size:12px"><option value="">改套餐</option><option value="trial">一人版</option><option value="basic">基础版</option><option value="pro">专业版</option><option value="enterprise">企业版</option></select></td></tr>';
    }).join('');
  } catch(e) {}
}
async function changeMemberPlan(email, plan) {
  if (!plan) return;
  if (!confirm('确定将 '+email+' 的套餐改为 '+plan+'？')) return;
  try {
    await fetch('/api/admin/members/'+encodeURIComponent(email), {
      method:'PUT',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({plan})
    });
    showToast('套餐已更新');
    loadMembersWithStats();
    loadAdminDashboard();
  } catch(e) { showToast('操作失败'); }
}

// ── 用户推广 ──
const AFFILIATE_STORAGE = 'affiliate_store';
function getAffiliateData() {
  try { return JSON.parse(localStorage.getItem(AFFILIATE_STORAGE) || '{}'); } catch(e) { return {}; }
}
function saveAffiliateData(d) { localStorage.setItem(AFFILIATE_STORAGE, JSON.stringify(d)); }

function generateAffiliateCode() {
  var newCode = 'REF' + Math.random().toString(36).substring(2, 8).toUpperCase();
  var data = getAffiliateData();
  data.code = newCode;
  if (!data.history) data.history = [];
  saveAffiliateData(data);
  document.getElementById('affiliateLink').value = 'https://genban.ai?ref=' + newCode;
  showToast('推广码已更新：' + newCode);
}

function copyAffiliateLink() {
  var input = document.getElementById('affiliateLink');
  input.select();
  document.execCommand('copy');
  showToast('链接已复制到剪贴板！');
}

function copyBannerCode(bannerId) {
  var data = getAffiliateData();
  var code = data.code || 'YOUR_CODE';
  var banners = {
    banner1: '<a href="https://genban.ai?ref='+code+'"><img src="https://genban.ai/banner-728x90.png" alt="Genban AI 外贸助手" width="728" height="90"></a>',
    banner2: '<a href="https://genban.ai?ref='+code+'"><img src="https://genban.ai/banner-300x250.png" alt="Genban AI 外贸助手" width="300" height="250"></a>',
    banner3: '<a href="https://genban.ai?ref='+code+'">Genban AI 外贸跟单助手 · 16 种语言秒回 · 免费试用 →</a>'
  };
  var textarea = document.createElement('textarea');
  textarea.value = banners[bannerId] || '';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
  showToast('素材代码已复制！粘贴到你的网站即可');
}

function loadAffiliateData() {
  var data = getAffiliateData();
  if (!data.code) {
    data.code = 'REF' + Math.random().toString(36).substring(2, 8).toUpperCase();
    saveAffiliateData(data);
  }
  document.getElementById('affiliateLink').value = 'https://genban.ai?ref=' + data.code;

  // Load stats from localStorage (in production, fetch from API)
  var stats = data.stats || { clicks: 0, signups: 0, commission: 0, balance: 0 };
  var convRate = stats.clicks > 0 ? ((stats.signups / stats.clicks) * 100).toFixed(1) : '0';

  document.getElementById('affClicks').textContent = stats.clicks || 0;
  document.getElementById('affSignups').textContent = stats.signups || 0;
  document.getElementById('affConvRate').textContent = convRate + '%';
  document.getElementById('affCommission').textContent = '¥' + (stats.commission || 0);
  document.getElementById('affBalance').textContent = '¥' + (stats.balance || 0);

  // Load history
  var history = data.history || [];
  var tbody = document.getElementById('affiliateHistory');
  if (history.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text3);padding:30px">还没有推广记录，快去分享你的链接吧 🚀</td></tr>';
  } else {
    tbody.innerHTML = history.map(function(h) {
      var statusBadge = h.status === 'paid' ? '<span style="color:#2e7d32;font-weight:600">✅ 已结算</span>'
        : h.status === 'pending' ? '<span style="color:#f59e0b;font-weight:600">⏳ 待结算</span>'
        : '<span style="color:var(--text3)">' + (h.status || '--') + '</span>';
      return '<tr><td>' + (h.time || '--') + '</td><td>' + (h.source || '直接链接') + '</td><td>' + (h.user || '--') + '</td><td>' + statusBadge + '</td><td style="font-weight:700;color:var(--accent)">¥' + (h.commission || 0) + '</td></tr>';
    }).reverse().join('');
  }
}

function exportAffiliateHistory() {
  var data = getAffiliateData();
  var history = data.history || [];
  if (history.length === 0) { showToast('暂无数据可导出'); return; }
  var csv = '时间,来源,用户,状态,佣金\\n' + history.map(function(h) {
    return [h.time, h.source, h.user, h.status, h.commission].join(',');
  }).join('\\n');
  var blob = new Blob(['\\uFEFF' + csv], {type: 'text/csv;charset=utf-8'});
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'affiliate_history_' + new Date().toISOString().slice(0,10) + '.csv';
  a.click();
  URL.revokeObjectURL(url);
  showToast('推广记录已导出');
}


function changeAdminPassword() {
  const cur = document.getElementById('adminCurPass').value;
  const nw = document.getElementById('adminNewPass').value;
  const cf = document.getElementById('adminConfirmPass').value;
  const err = document.getElementById('adminPassError');
  const ok = document.getElementById('adminPassSuccess');
  err.textContent = ''; ok.style.display = 'none';
  if (!cur || !nw || !cf) { err.textContent = '请填写所有字段'; return; }
  if (nw.length < 6) { err.textContent = '新密码至少6位'; return; }
  if (nw !== cf) { err.textContent = '两次密码不一致'; return; }
  const creds = getCreds();
  if (cur !== creds.pass) { err.textContent = '当前密码错误'; return; }
  const newCreds = { user: creds.user, pass: nw };
  localStorage.setItem(ADMIN_CREDS_KEY, JSON.stringify(newCreds));
  document.getElementById('adminCurPass').value = '';
  document.getElementById('adminNewPass').value = '';
  document.getElementById('adminConfirmPass').value = '';
  ok.textContent = '密码已更新，下次登录请使用新密码';
  ok.style.display = 'block';
  showToast('管理员密码已更新');
}

</script>

<script>(function(){var l=localStorage.getItem('genban_lang');if(l){document.documentElement.lang=l;}})();</script>
</body>
</html>`;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/admin' || url.pathname === '/admin/') {
      return new Response(ADMIN_HTML, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store, no-cache, must-revalidate',
          'X-Frame-Options': 'DENY',
          'X-Content-Type-Options': 'nosniff',
        }
      });
    }
    return fetch(request);
  }
};
