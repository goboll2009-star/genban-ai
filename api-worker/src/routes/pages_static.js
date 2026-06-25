const PAGES = {"copilot.html": "<!DOCTYPE html>\n<html lang=\"zh-CN\">\n<head>\n<meta charset=\"UTF-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0, user-scalable=no\">\n<title>Sales Copilot - Genban</title>\n<style>\n  * { margin: 0; padding: 0; box-sizing: border-box; }\n  body {\n    font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif;\n    background: #f0f2f5; color: #1a1a1a; min-height: 100vh;\n  }\n  .app-layout { display: flex; max-width: 1400px; margin: 0 auto; min-height: 100vh; }\n\n  /* Sidebar */\n  .sidebar {\n    width: 280px; min-width: 280px; background: #fff;\n    border-right: 1px solid #e0e0e0; display: flex; flex-direction: column;\n    height: 100vh; position: sticky; top: 0;\n  }\n  .sidebar-header {\n    padding: 16px 18px; border-bottom: 1px solid #f0f0f0;\n    display: flex; align-items: center; justify-content: space-between;\n  }\n  .sidebar-header h2 { font-size: 15px; color: #075e54; font-weight: 700; }\n  .sidebar-header .count { font-size: 11px; color: #999; }\n  .sidebar-body { flex: 1; overflow-y: auto; padding: 8px 0; }\n  .cust-item {\n    padding: 10px 16px; cursor: pointer; border-bottom: 1px solid #f5f5f5;\n    transition: background .1s; display: flex; align-items: center; gap: 10px;\n  }\n  .cust-item:hover { background: #f0fdf4; }\n  .cust-item.active { background: #e8f5e9; border-left: 3px solid #128c7e; }\n  .cust-item .ci-icon { width: 32px; height: 32px; border-radius: 50%; background: #e8f5e9; display: flex; align-items: center; justify-content: center; font-size: 14px; flex-shrink: 0; }\n  .cust-item .ci-info { flex: 1; min-width: 0; }\n  .cust-item .ci-name { font-size: 13px; font-weight: 600; color: #333; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n  .cust-item .ci-meta { font-size: 11px; color: #999; margin-top: 1px; }\n  .cust-item .ci-status { font-size: 10px; padding: 2px 6px; border-radius: 8px; }\n  .status-draft { background: #fff8e1; color: #f57f17; }\n  .status-sent { background: #e3f2fd; color: #1565c0; }\n  .status-replied { background: #e8f5e9; color: #2e7d32; }\n  .sidebar-empty {\n    padding: 40px 20px; text-align: center; font-size: 13px; color: #bbb;\n  }\n\n  /* Main Content */\n  .main-content { flex: 1; padding: 20px; max-width: 780px; margin: 0 auto; width: 100%; }\n\n  .header-bar {\n    display: flex; align-items: center; justify-content: space-between;\n    margin-bottom: 20px;\n  }\n  .header-bar h1 { font-size: 20px; color: #075e54; font-weight: 700; }\n  .header-bar .stats {\n    display: flex; gap: 16px; font-size: 12px; color: #888;\n  }\n  .header-bar .stats span { cursor: pointer; }\n  .header-bar .stats span:hover { color: #128c7e; }\n\n  .input-card {\n    background: #fff; border-radius: 12px; border: 1px solid #e0e0e0;\n    padding: 20px; margin-bottom: 16px;\n    box-shadow: 0 1px 4px rgba(0,0,0,.04);\n  }\n  .input-card label { font-size: 12px; font-weight: 600; color: #555; display: block; margin-bottom: 4px; }\n  .input-row { display: flex; gap: 10px; margin-bottom: 12px; }\n  .input-row > div { flex: 1; }\n  .input-card input, .input-card select, .input-card textarea {\n    width: 100%; padding: 8px 12px;\n    border: 1px solid #ddd; border-radius: 6px;\n    font-size: 13px; font-family: inherit; outline: none;\n    transition: border-color .15s;\n  }\n  .input-card input:focus, .input-card select:focus, .input-card textarea:focus { border-color: #128c7e; }\n  .input-card textarea { min-height: 50px; resize: vertical; }\n\n  .btn-row { display: flex; gap: 8px; margin-top: 14px; }\n  .btn {\n    padding: 10px 24px; border: none; border-radius: 8px;\n    font-size: 14px; font-weight: 600; cursor: pointer;\n    transition: all .15s; display: inline-flex; align-items: center; gap: 6px;\n  }\n  .btn-primary { background: #128c7e; color: #fff; }\n  .btn-primary:hover { background: #0d6b5f; }\n  .btn-primary:disabled { background: #90c7bf; cursor: not-allowed; }\n  .btn-outline { background: #fff; border: 1px solid #128c7e; color: #128c7e; }\n  .btn-outline:hover { background: #f0fdf4; }\n  .btn-sm { padding: 6px 14px; font-size: 12px; }\n  .btn-ghost { background: transparent; border: 1px solid #e0e0e0; color: #666; }\n  .btn-ghost:hover { background: #f5f5f5; }\n\n  /* Result Panels */\n  .result-section { display: none; }\n  .result-section.show { display: block; }\n  .result-card {\n    background: #fff; border-radius: 10px; border: 1px solid #e8e8e8;\n    margin-bottom: 12px; overflow: hidden;\n  }\n  .result-header {\n    display: flex; justify-content: space-between; align-items: center;\n    padding: 12px 16px; background: #fafafa;\n    border-bottom: 1px solid #eee;\n  }\n  .result-header .label { font-size: 13px; font-weight: 600; color: #333; }\n  .result-header .label .badge {\n    display: inline-block; font-size: 10px; padding: 1px 6px; border-radius: 8px;\n    margin-left: 6px; font-weight: 500;\n  }\n  .badge-email { background: #e8f5e9; color: #2e7d32; }\n  .badge-whatsapp { background: #e0f2f1; color: #00796b; }\n  .badge-linkedin { background: #e3f2fd; color: #1565c0; }\n  .result-header .actions { display: flex; gap: 6px; }\n  .result-body {\n    padding: 14px 16px; font-size: 13px; line-height: 1.7;\n    white-space: pre-wrap; word-break: break-word; color: #333;\n    max-height: 350px; overflow-y: auto;\n  }\n  .result-body.empty { color: #bbb; font-style: italic; }\n\n  /* Feedback form */\n  .feedback-bar {\n    display: none; background: #f8fdfa; border-top: 1px solid #e0f0e8;\n    padding: 10px 16px; align-items: center; gap: 10px; flex-wrap: wrap;\n  }\n  .feedback-bar.show { display: flex; }\n  .feedback-bar .fb-label { font-size: 11px; color: #888; font-weight: 600; }\n  .feedback-bar .fb-btn {\n    padding: 4px 12px; border: 1px solid #ddd; border-radius: 14px;\n    font-size: 11px; cursor: pointer; background: #fff; transition: all .1s;\n  }\n  .feedback-bar .fb-btn:hover { border-color: #128c7e; color: #128c7e; }\n  .feedback-bar .fb-btn.selected { background: #128c7e; color: #fff; border-color: #128c7e; }\n  .feedback-bar input { flex: 1; min-width: 120px; padding: 5px 10px; border: 1px solid #ddd; border-radius: 14px; font-size: 11px; outline: none; }\n  .feedback-bar input:focus { border-color: #128c7e; }\n\n  .loading { display: none; text-align: center; padding: 40px 0; }\n  .loading.show { display: block; }\n  .spinner {\n    display: inline-block; width: 28px; height: 28px;\n    border: 3px solid #e0e0e0; border-top-color: #128c7e;\n    border-radius: 50%; animation: spin .7s linear infinite;\n  }\n  @keyframes spin { to { transform: rotate(360deg); } }\n  .loading p { margin-top: 10px; font-size: 13px; color: #888; }\n\n  .toast {\n    position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);\n    background: #333; color: #fff; padding: 10px 20px; border-radius: 20px;\n    font-size: 13px; z-index: 999; opacity: 0; transition: opacity .3s; pointer-events: none;\n  }\n  .toast.show { opacity: 1; }\n  .error-banner {\n    display: none; background: #fef2f2; border: 1px solid #fecaca;\n    color: #dc2626; padding: 10px 16px; border-radius: 8px; font-size: 13px; margin-bottom: 12px;\n  }\n  .error-banner.show { display: block; }\n  .auth-prompt {\n    display: none; text-align: center; padding: 80px 20px;\n  }\n  .auth-prompt.show { display: block; }\n  .auth-prompt h2 { font-size: 20px; color: #333; margin-bottom: 8px; }\n  .auth-prompt p { color: #888; margin-bottom: 20px; }\n\n  /* Timeline in results */\n  .tl { position: relative; padding-left: 24px; }\n  .tl-item { border-left: 2px solid #128c7e; padding: 0 0 16px 16px; position: relative; }\n  .tl-item:last-child { border-left-color: transparent; }\n  .tl-dot {\n    position: absolute; left: -9px; top: 0; width: 16px; height: 16px;\n    border-radius: 50%; background: #128c7e; color: #fff;\n    font-size: 9px; text-align: center; line-height: 16px;\n  }\n  .tl-day { font-size: 11px; color: #128c7e; font-weight: 600; }\n  .tl-action { font-size: 12px; color: #333; margin-top: 2px; }\n  .tl-channel { font-size: 10px; color: #888; }\n\n  @media (max-width: 860px) {\n    .sidebar { display: none; }\n    .main-content { padding: 12px; }\n    .input-row { flex-direction: column; gap: 8px; }\n    .header-bar { flex-direction: column; gap: 8px; align-items: flex-start; }\n  }\n</style>\n</head>\n<body>\n\n<div class=\"app-layout\">\n  <!-- Sidebar -->\n  <div class=\"sidebar\">\n    <div class=\"sidebar-header\">\n      <div>\n        <h2>&#x1F4CB; 最近客户</h2>\n        <div class=\"count\" id=\"custCount\">0 个客户</div>\n      </div>\n      <button class=\"btn btn-sm btn-ghost\" onclick=\"newCustomer()\">&#x2795; 新建</button>\n    </div>\n    <div class=\"sidebar-body\" id=\"custList\">\n      <div class=\"sidebar-empty\" id=\"custEmpty\">还没有客户记录<br>生成第一个开发方案后自动保存</div>\n    </div>\n  </div>\n\n  <!-- Main -->\n  <div class=\"main-content\">\n    <div class=\"header-bar\">\n      <h1>&#x1F4E8; Sales Copilot</h1>\n      <div class=\"stats\">\n        <span id=\"loginStatus\">&#x1F7E2; 已登录</span>\n        <span id=\"dailyCount\" style=\"font-weight:600;color:#128c7e\" title=\"今日已生成\">0</span>\n        <span onclick=\"window.location='/app/knowledge.html'\" title=\"知识库\">&#x1F4DA;</span>\n        <span onclick=\"window.location='/app/strategy.html'\" title=\"策略\">&#x1F4CA;</span>\n      </div>\n    </div>\n\n    <div class=\"auth-prompt\" id=\"authPrompt\">\n      <h2>请先登录</h2>\n      <p>使用 Genban 账号登录后即可使用 Sales Copilot</p>\n      <button class=\"btn btn-primary\" onclick=\"window.location.href='/'\">&#x2190; 前往登录</button>\n    </div>\n\n    <div id=\"mainApp\">\n      <!-- Input -->\n      <div class=\"input-card\" id=\"inputCard\">\n        <div class=\"input-row\">\n          <div><label>客户名称 *</label><input id=\"companyName\" placeholder=\"如：ABC Company GmbH\"></div>\n          <div><label>目标国家</label>\n            <select id=\"country\">\n              <option value=\"\">不限</option>\n              <option value=\"DE\">&#x1F1E9;&#x1F1EA; 德国</option>\n              <option value=\"US\">&#x1F1FA;&#x1F1F8; 美国</option>\n              <option value=\"GB\">&#x1F1EC;&#x1F1E7; 英国</option>\n              <option value=\"FR\">&#x1F1EB;&#x1F1F7; 法国</option>\n              <option value=\"IT\">&#x1F1EE;&#x1F1F9; 意大利</option>\n              <option value=\"ES\">&#x1F1EA;&#x1F1F8; 西班牙</option>\n              <option value=\"NL\">&#x1F1F3;&#x1F1F1; 荷兰</option>\n              <option value=\"JP\">&#x1F1EF;&#x1F1F5; 日本</option>\n              <option value=\"KR\">&#x1F1F0;&#x1F1F7; 韩国</option>\n              <option value=\"AE\">&#x1F1E6;&#x1F1EA; 阿联酋</option>\n              <option value=\"SA\">&#x1F1F8;&#x1F1E6; 沙特</option>\n              <option value=\"BR\">&#x1F1E7;&#x1F1F7; 巴西</option>\n              <option value=\"IN\">&#x1F1EE;&#x1F1F3; 印度</option>\n              <option value=\"AU\">&#x1F1E6;&#x1F1FA; 澳大利亚</option>\n              <option value=\"PL\">&#x1F1F5;&#x1F1F1; 波兰</option>\n              <option value=\"TR\">&#x1F1F9;&#x1F1F7; 土耳其</option>\n            </select>\n          </div>\n        </div>\n        <div class=\"input-row\">\n          <div><label>客户网站</label><input id=\"website\" placeholder=\"如：www.example.com\"></div>\n          <div><label>产品关键词</label><input id=\"product\" placeholder=\"如：nylon cable ties\"></div>\n        </div>\n        <div class=\"input-row\">\n          <div><label>客户类型</label>\n            <select id=\"customerType\">\n              <option value=\"\">不限</option>\n              <option value=\"distributor\">&#x1F4E6; 经销商</option>\n              <option value=\"oem\">&#x1F3ED; OEM 工厂</option>\n              <option value=\"brand\">&#x1F3AF; 品牌商</option>\n              <option value=\"contractor\">&#x1F3D7;&#xFE0F; 工程商</option>\n              <option value=\"end_user\">&#x1F465; 终端用户</option>\n            </select>\n          </div>\n          <div><label>开发目的</label>\n            <select id=\"purpose\">\n              <option value=\"develop\">&#x1F680; 首次开发</option>\n              <option value=\"quote\">&#x1F4B0; 报价跟进</option>\n              <option value=\"close\">&#x2705; 逼单成交</option>\n              <option value=\"followup\">&#x1F504; 跟进</option>\n              <option value=\"payment\">&#x1F4B3; 催款</option>\n            </select>\n          </div>\n        </div>\n        <div><label>补充信息（可选）</label><textarea id=\"extraInfo\" placeholder=\"客户已知信息、历史沟通、特殊要求等...\" rows=\"2\"></textarea></div>\n        <div class=\"btn-row\">\n          <button class=\"btn btn-primary\" id=\"genBtn\">&#x1F680; 生成开发方案</button>\n          <button class=\"btn btn-ghost\" onclick=\"clearForm()\">&#x1F5D1; 清空</button>\n        </div>\n      </div>\n\n      <div class=\"error-banner\" id=\"errorBanner\"></div>\n      <div class=\"loading\" id=\"loading\"><div class=\"spinner\"></div><p>正在生成开发方案...</p></div>\n\n      <!-- Results -->\n      <div class=\"result-section\" id=\"results\">\n        <!-- Analysis -->\n        <div class=\"result-card\" id=\"analysisCard\" style=\"display:none\">\n          <div class=\"result-header\"><span class=\"label\">&#x1F50D; 客户分析</span></div>\n          <div class=\"result-body\" id=\"analysisResult\"><div id=\"analysisDetails\"></div></div>\n        </div>\n        <!-- Email -->\n        <div class=\"result-card\">\n          <div class=\"result-header\">\n            <span class=\"label\">&#x2709;&#xFE0F; Email 开发信 <span class=\"badge badge-email\">正式</span></span>\n            <div class=\"actions\">\n              <button class=\"btn btn-sm btn-outline\" onclick=\"copyText('emailResult')\">&#x1F4CB; 复制</button>\n            </div>\n          </div>\n          <div class=\"result-body empty\" id=\"emailResult\">点击生成后，开发信将显示在此处。</div>\n          <div class=\"feedback-bar\" id=\"fbEmail\">\n            <span class=\"fb-label\">&#x1F4AD; 这条话术：</span>\n            <button class=\"fb-btn\" onclick=\"fbSelect(this,'sent')\">&#x2705; 已发送</button>\n            <button class=\"fb-btn\" onclick=\"fbSelect(this,'replied')\">&#x1F4AC; 已回复</button>\n            <button class=\"fb-btn\" onclick=\"fbSelect(this,'no_response')\">&#x23F3; 未回复</button>\n            <button class=\"fb-btn\" onclick=\"fbSelect(this,'bad')\">&#x274C; 不好用</button>\n            <input placeholder=\"备注（如：客户嫌贵）\" id=\"fbNote\">\n          </div>\n        </div>\n        <!-- WhatsApp -->\n        <div class=\"result-card\">\n          <div class=\"result-header\">\n            <span class=\"label\">&#x1F4F1; WhatsApp 消息 <span class=\"badge badge-whatsapp\">简洁</span></span>\n            <div class=\"actions\">\n              <button class=\"btn btn-sm btn-outline\" onclick=\"copyText('whatsappResult')\">&#x1F4CB; 复制</button>\n            </div>\n          </div>\n          <div class=\"result-body empty\" id=\"whatsappResult\">点击生成后显示。</div>\n        </div>\n        <!-- LinkedIn -->\n        <div class=\"result-card\">\n          <div class=\"result-header\">\n            <span class=\"label\">&#x1F465; LinkedIn 消息 <span class=\"badge badge-linkedin\">专业</span></span>\n            <div class=\"actions\">\n              <button class=\"btn btn-sm btn-outline\" onclick=\"copyText('linkedinResult')\">&#x1F4CB; 复制</button>\n            </div>\n          </div>\n          <div class=\"result-body empty\" id=\"linkedinResult\">点击生成后显示。</div>\n        </div>\n        <!-- Follow-up Plan -->\n        <div class=\"result-card\">\n          <div class=\"result-header\"><span class=\"label\">&#x1F4C5; 跟进计划</span></div>\n          <div class=\"result-body\" id=\"followupResult\">\n            <div class=\"empty\">跟进计划将在此处显示。</div>\n          </div>\n        </div>\n      </div>\n    </div>\n  </div>\n</div>\n\n<div class=\"toast\" id=\"toast\"></div>\n\n<script>\n// === Constants ===\nconst STORAGE_KEY = 'genban_copilot_customers';\nlet currentScriptId = null;\nconst MAX_CUSTOMERS = 50;\n\n// === Auth ===\nconst API_BASE = '';\nfunction getToken() { try { return localStorage.getItem('genban_token'); } catch(e) { return null; } }\nfunction genId() { return Date.now().toString(36) + Math.random().toString(36).substr(2, 4); }\n\nasync function apiCall(method, path, body) {\n  const headers = { 'Content-Type': 'application/json' };\n  const token = getToken();\n  if (token) headers['Authorization'] = 'Bearer ' + token;\n  const resp = await fetch(API_BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });\n  if (resp.status === 401) {\n    localStorage.removeItem('genban_token');\n    showLogin();\n    throw new Error('Session expired');\n  }\n  const data = await resp.json();\n  if (!resp.ok) throw new Error(data.error?.message || 'Request failed');\n  return data;\n}\n\nfunction showToast(msg) {\n  const el = document.getElementById('toast');\n  el.textContent = msg; el.classList.add('show');\n  setTimeout(() => el.classList.remove('show'), 2500);\n}\nfunction showError(msg) {\n  const el = document.getElementById('errorBanner');\n  el.textContent = msg; el.classList.add('show');\n  setTimeout(() => el.classList.remove('show'), 5000);\n}\n\n// === Customer Session Management ===\nlet customers = [];\nlet currentCustomerId = null;\n\nfunction loadCustomers() {\n  try {\n    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');\n    customers = data;\n  } catch(e) { customers = []; }\n}\n\nfunction saveCustomers() {\n  try {\n    localStorage.setItem(STORAGE_KEY, JSON.stringify(customers.slice(0, MAX_CUSTOMERS)));\n  } catch(e) {}\n}\n\nfunction renderCustomerList() {\n  const list = document.getElementById('custList');\n  const empty = document.getElementById('custEmpty');\n  const count = document.getElementById('custCount');\n\n  if (customers.length === 0) {\n    list.innerHTML = '<div class=\"sidebar-empty\">还没有客户记录<br>生成第一个开发方案后自动保存</div>';\n    count.textContent = '0 个客户';\n    return;\n  }\n\n  count.textContent = customers.length + ' 个客户';\n  let html = '';\n  customers.forEach(c => {\n    const isActive = c.id === currentCustomerId ? 'active' : '';\n    const statusClass = c.status === 'replied' ? 'status-replied' : c.status === 'sent' ? 'status-sent' : 'status-draft';\n    const statusLabel = c.status === 'replied' ? '已回复' : c.status === 'sent' ? '已发送' : '草稿';\n    const icon = c.country ? String.fromCodePoint(...[...c.country].map((_,i)=>i%2?0x1F1E6-0x41+c.charCodeAt(i):0x1F1E6-0x41+c.charCodeAt(i))) : '&#x1F310;';\n    html += `<div class=\"cust-item ${isActive}\" onclick=\"loadCustomer('${c.id}')\">\n      <div class=\"ci-icon\">${icon}</div>\n      <div class=\"ci-info\">\n        <div class=\"ci-name\">${c.company || c.domain || '未知客户'}</div>\n        <div class=\"ci-meta\">${c.country || ''} ${c.product ? '· ' + c.product : ''}</div>\n      </div>\n      <span class=\"ci-status ${statusClass}\">${statusLabel}</span>\n    </div>`;\n  });\n  list.innerHTML = html;\n}\n\nfunction saveCurrentCustomer(company, domain, country, product, customerType, purpose, extraInfo) {\n  if (!company && !domain) return;\n\n  if (!currentCustomerId) {\n    currentCustomerId = genId();\n  }\n\n  const existing = customers.find(c => c.id === currentCustomerId);\n  if (existing) {\n    existing.company = company || existing.company;\n    existing.domain = domain || existing.domain;\n    existing.country = country || existing.country;\n    existing.product = product || existing.product;\n    existing.customerType = customerType || existing.customerType;\n    existing.purpose = purpose || existing.purpose;\n    existing.extraInfo = extraInfo || existing.extraInfo;\n    existing.updatedAt = new Date().toISOString();\n  } else {\n    customers.unshift({\n      id: currentCustomerId,\n      company, domain, country, product, customerType, purpose, extraInfo,\n      status: 'draft', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()\n    });\n  }\n\n  saveCustomers();\n  renderCustomerList();\n}\n\nfunction loadCustomer(id) {\n  const c = customers.find(x => x.id === id);\n  if (!c) return;\n  currentCustomerId = c.id;\n  document.getElementById('companyName').value = c.company || '';\n  document.getElementById('website').value = c.domain || '';\n  document.getElementById('country').value = c.country || '';\n  document.getElementById('product').value = c.product || '';\n  document.getElementById('customerType').value = c.customerType || '';\n  document.getElementById('purpose').value = c.purpose || 'develop';\n  document.getElementById('extraInfo').value = c.extraInfo || '';\n  renderCustomerList();\n  scrollToForm();\n}\n\nfunction newCustomer() {\n  currentCustomerId = null;\n  clearForm();\n  renderCustomerList();\n}\n\nfunction scrollToForm() {\n  document.getElementById('inputCard').scrollIntoView({ behavior: 'smooth' });\n}\n\nfunction clearForm() {\n  document.getElementById('companyName').value = '';\n  document.getElementById('website').value = '';\n  document.getElementById('country').value = '';\n  document.getElementById('product').value = '';\n  document.getElementById('customerType').value = '';\n  document.getElementById('purpose').value = 'develop';\n  document.getElementById('extraInfo').value = '';\n  document.getElementById('results').classList.remove('show');\n  ['emailResult', 'whatsappResult', 'linkedinResult'].forEach(id => {\n    document.getElementById(id).textContent = '点击生成后，内容将显示在此处。';\n    document.getElementById(id).classList.add('empty');\n  });\n  document.getElementById('analysisCard').style.display = 'none';\n  document.getElementById('followupResult').innerHTML = '<div class=\"empty\">跟进计划将在此处显示。</div>';\n  document.getElementById('fbEmail').classList.remove('show');\n}\n\n// === Generation ===\nasync function generatePlan() {\n  const companyName = document.getElementById('companyName').value.trim();\n  const website = document.getElementById('website').value.trim();\n  const product = document.getElementById('product').value.trim();\n  const country = document.getElementById('country').value;\n  const customerType = document.getElementById('customerType').value;\n  const purpose = document.getElementById('purpose').value;\n  const extraInfo = document.getElementById('extraInfo').value.trim();\n\n  if (!companyName && !website && !product) {\n    showError('请输入客户名称、网站或产品关键词中的至少一项');\n    return;\n  }\n\n  const genBtn = document.getElementById('genBtn');\n  genBtn.disabled = true;\n  genBtn.textContent = '&#x23F3; 生成中...';\n  document.getElementById('results').classList.remove('show');\n  document.getElementById('loading').classList.add('show');\n  document.getElementById('errorBanner').classList.remove('show');\n\n  try {\n    const data = await apiCall('POST', '/api/copilot/generate', {\n      company_name: companyName,\n      website: website,\n      product: product,\n      country: country || undefined,\n      customer_type: customerType || undefined,\n      purpose: purpose || undefined,\n      customer_message: extraInfo || `Reaching out to ${companyName || 'prospect'} regarding ${product || 'products'}.`,\n    });\n\n    // Save customer session\n    saveCurrentCustomer(companyName, website, country, product, customerType, purpose, extraInfo);\n    currentScriptId = data.id;\n\n    // Populate email\n    const emailEl = document.getElementById('emailResult');\n    emailEl.textContent = data.email || '生成失败，请重试。';\n    emailEl.classList.remove('empty');\n    document.getElementById('fbEmail').classList.add('show');\n    resetFeedback();\n\n    // WhatsApp\n    const waEl = document.getElementById('whatsappResult');\n    waEl.textContent = data.whatsapp || '';\n    waEl.classList.remove('empty');\n\n    // LinkedIn\n    const liEl = document.getElementById('linkedinResult');\n    liEl.textContent = data.linkedin || '';\n    liEl.classList.remove('empty');\n\n    // Analysis\n    if (data.analysis) {\n      const a = data.analysis;\n      let html = '<div style=\"display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px\">';\n      html += '<div><strong>&#x2705; 网站可达</strong>: ' + (a.reachable ? '是' : '否') + '</div>';\n      html += '<div><strong>&#x1F512; SSL</strong>: ' + (a.has_ssl ? '是' : '否') + '</div>';\n      html += '<div><strong>&#x1F4E6; 产品目录</strong>: ' + (a.has_products ? '有' : '无') + '</div>';\n      html += '<div><strong>&#x1F4DE; 联系页面</strong>: ' + (a.has_contact ? '有' : '无') + '</div>';\n      html += '<div><strong>&#x1F30D; 进口信号</strong>: ' + a.import_signals + '</div>';\n      html += '<div><strong>&#x1F3ED; 公司类型</strong>: ' + (a.company_type || '未知') + '</div>';\n      html += '</div>';\n      html += '<div style=\"font-size:12px;color:#666;margin-bottom:6px\"><strong>&#x1F4CA; 规模</strong>: ' + (a.estimated_size || '未知') + ' | <strong>&#x1F4B5; 采购可能性</strong>: ' + a.import_likelihood + '/10</div>';\n      if (a.recommendation) {\n        html += '<div style=\"background:#f0fdf4;padding:8px 12px;border-radius:6px;font-size:12px;color:#065f46\">&#x1F4AC; ' + a.recommendation + '</div>';\n      }\n      document.getElementById('analysisDetails').innerHTML = html;\n      document.getElementById('analysisCard').style.display = 'block';\n    }\n\n    // Follow-up plan\n    if (data.followup_plan && data.followup_plan.length > 0) {\n      const icons = { email: '&#x2709;&#xFE0F;', whatsapp: '&#x1F4F1;', linkedin: '&#x1F465;' };\n      let html = '<div class=\"tl\">';\n      data.followup_plan.forEach(function(step, i) {\n        html += '<div class=\"tl-item\">';\n        html += '<div class=\"tl-dot\">' + (i+1) + '</div>';\n        html += '<div class=\"tl-day\">Day ' + step.day + ' &middot; ' + (icons[step.channel] || '') + ' ' + step.channel + '</div>';\n        html += '<div class=\"tl-action\">' + step.action + '</div>';\n        html += '</div>';\n      });\n      html += '</div>';\n      document.getElementById('followupResult').innerHTML = html;\n    }\n\n    // Update customer status\n    const c = customers.find(x => x.id === currentCustomerId);\n    if (c) { c.status = 'sent'; saveCustomers(); renderCustomerList(); }\n\n    document.getElementById('results').classList.add('show');\n    showToast('&#x2705; 开发方案已生成');\n\n  } catch (err) {\n    showError(err.message);\n  } finally {\n    genBtn.disabled = false;\n    genBtn.textContent = '&#x1F680; 生成开发方案';\n    document.getElementById('loading').classList.remove('show');\n  }\n}\n\nfunction copyText(id) {\n  const el = document.getElementById(id);\n  const text = el.textContent;\n  if (!text || el.classList.contains('empty')) return;\n  navigator.clipboard.writeText(text).then(() => showToast('&#x2705; 已复制')).catch(() => {\n    const ta = document.createElement('textarea');\n    ta.value = text; document.body.appendChild(ta);\n    ta.select(); document.execCommand('copy'); document.body.removeChild(ta);\n    showToast('&#x2705; 已复制');\n  });\n}\n\n// === Feedback ===\nfunction fbSelect(btn, value) {\n  btn.parentElement.querySelectorAll('.fb-btn').forEach(b => b.classList.remove('selected'));\n  btn.classList.add('selected');\n  // Submit outcome to API\n  const note = document.getElementById('fbNote').value.trim();\n  submitOutcome(value, note);\n}\n\nasync function submitOutcome(outcome, note) {\n  if (!currentScriptId) return;\n  try {\n    await apiCall('POST', '/api/scripts/' + currentScriptId + '/outcome', {\n      usage_outcome: outcome\n    });\n    showToast('反馈已记录');\n  } catch(e) {\n    // silent fail - feedback is non-critical\n  }\n}\n\nfunction resetFeedback() {\n  document.querySelectorAll('.fb-bar .fb-btn').forEach(b => b.classList.remove('selected'));\n  document.getElementById('fbNote').value = '';\n}\n\nfunction showLogin() {\n  document.getElementById('mainApp').style.display = 'none';\n  document.getElementById('authPrompt').classList.add('show');\n}\n\n// === Init ===\ndocument.addEventListener('DOMContentLoaded', async () => {\n  const token = getToken();\n  if (!token) { showLogin(); return; }\n\n  try {\n    await apiCall('GET', '/api/auth/me');\n    document.getElementById('loginStatus').textContent = '&#x1F7E2; 已登录';\n    // Load daily stats\n    try {\n      const s = await apiCall('GET', '/api/user/stats');\n      document.getElementById('dailyCount').textContent = s.today + ' 今天';\n      document.getElementById('dailyCount').title = '今日已生成 ' + s.today + ' 条 | 累计 ' + s.total + ' 条 | 已追踪 ' + s.tracked + ' 条';\n    } catch(e) {}\n  } catch(e) {\n    showLogin();\n    return;\n  }\n\n  loadCustomers();\n  renderCustomerList();\n\n  document.getElementById('genBtn').addEventListener('click', generatePlan);\n  document.getElementById('extraInfo').addEventListener('keydown', (e) => {\n    if (e.key === 'Enter' && e.ctrlKey) generatePlan();\n  });\n});\n</script>\n</body>\n</html>\n", "knowledge.html": "<!DOCTYPE html>\n<html lang=\"zh-CN\">\n<head>\n<meta charset=\"UTF-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1.0\">\n<title>知识库 - Genban</title>\n<style>\n*{margin:0;padding:0;box-sizing:border-box}\nbody{font-family:-apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,sans-serif;background:#f0f2f5;color:#1a1a1a;min-height:100vh}\n.container{max-width:900px;margin:0 auto;padding:16px}\nh1{font-size:20px;color:#075e54;margin-bottom:4px}\n.sub{font-size:13px;color:#888;margin-bottom:16px}\n.dashboard{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:16px}\n.card{background:#fff;border-radius:10px;border:1px solid #e8e8e8;padding:14px}\n.card .num{font-size:22px;font-weight:700;color:#075e54}\n.card .lbl{font-size:11px;color:#888;margin-top:2px}\n.card .pct{font-size:13px;color:#128c7e;font-weight:600;margin-top:4px}\n.section{background:#fff;border-radius:10px;border:1px solid #e8e8e8;padding:16px;margin-bottom:12px}\n.section h3{font-size:14px;color:#333;margin-bottom:10px}\n.bar-row{display:flex;align-items:center;margin-bottom:6px;gap:8px}\n.bar-label{font-size:12px;color:#555;width:100px;flex-shrink:0;text-align:right}\n.bar-track{flex:1;height:18px;background:#e8e8e8;border-radius:9px;overflow:hidden}\n.bar-fill{height:100%;border-radius:9px;background:linear-gradient(90deg,#128c7e,#25a88e);transition:width .5s}\n.bar-val{font-size:12px;color:#888;width:36px;text-align:right}\n.row{display:flex;gap:10px;margin-bottom:8px}\n.row > div{flex:1;background:#f8fdfa;border-radius:6px;padding:8px;text-align:center}\n.row .v{font-size:18px;font-weight:700;color:#075e54}\n.row .l{font-size:10px;color:#888;margin-top:2px}\n.auth-prompt{display:none;text-align:center;padding:60px 20px}\n.auth-prompt.show{display:block}\n@media(max-width:600px){.dashboard{grid-template-columns:1fr}}\n</style>\n</head>\n<body>\n<div class=\"auth-prompt\" id=\"authPrompt\">\n  <h2>请先登录</h2>\n  <p style=\"color:#888;margin:10px 0\">使用 Genban 账号登录后查看知识库</p>\n  <button onclick=\"window.location='/copilot'\" style=\"padding:10px 24px;background:#128c7e;color:#fff;border:none;border-radius:8px;font-size:14px;cursor:pointer\">前往登录</button>\n</div>\n\n<div class=\"container\" id=\"mainContent\">\n<h1>📚 知识库</h1>\n<p class=\"sub\">数据质量仪表盘 - 话术库完整度与分布</p>\n\n<!-- KPI Cards -->\n<div class=\"dashboard\">\n  <div class=\"card\"><div class=\"num\" id=\"totalScripts\">-</div><div class=\"lbl\">话术总数</div></div>\n  <div class=\"card\"><div class=\"num\" id=\"dataQuality\">-</div><div class=\"lbl\">数据完整度</div><div class=\"pct\" id=\"qualityPct\"></div></div>\n  <div class=\"card\"><div class=\"num\" id=\"activeDays\">-</div><div class=\"lbl\">近7天活跃</div></div>\n</div>\n\n<!-- Completeness -->\n<div class=\"section\">\n  <h3>📊 数据完整度</h3>\n  <div id=\"completenessBars\"></div>\n</div>\n\n<!-- Scene Distribution -->\n<div class=\"section\">\n  <h3>📋 话术场景分布</h3>\n  <div id=\"sceneBars\"></div>\n</div>\n\n<!-- Country Coverage -->\n<div class=\"section\">\n  <h3>🌍 国家覆盖</h3>\n  <div id=\"countryBars\"></div>\n</div>\n</div>\n\n<script>\nconst getToken = () => { try { return localStorage.getItem('genban_token') } catch(e) { return null } };\nconst API = '';\n\nasync function api(method, path, body) {\n  const headers = {'Content-Type':'application/json'};\n  const t = getToken();\n  if (t) headers['Authorization'] = 'Bearer ' + t;\n  const r = await fetch(API + path, {method, headers, body: body ? JSON.stringify(body) : undefined});\n  if (r.status === 401) {\n    localStorage.removeItem('genban_token');\n    document.getElementById('authPrompt').classList.add('show');\n    document.getElementById('mainContent').style.display = 'none';\n    throw new Error('Auth');\n  }\n  return r.json();\n}\n\nfunction makeBar(label, value, total, color) {\n  const pct = total > 0 ? Math.round(value / total * 100) : 0;\n  return '<div class=\"bar-row\"><div class=\"bar-label\">' + label + '</div><div class=\"bar-track\"><div class=\"bar-fill\" style=\"width:' + pct + '%;' + (color ? 'background:'+color : '') + '\"></div></div><div class=\"bar-val\">' + value + '</div></div>';\n}\n\nasync function load() {\n  try {\n    const dq = await api('GET', '/api/data/quality');\n    const db = await api('GET', '/api/dashboard');\n    \n    const total = dq.total || db.totals?.scripts || 0;\n    const scenes = dq.by_scene || db.breakdowns?.by_scene || [];\n    const countries = db.breakdowns?.by_country || [];\n    const activity = db.breakdowns?.recent_activity || [];\n    \n    document.getElementById('totalScripts').textContent = total;\n    document.getElementById('activeDays').textContent = activity.length || '-';\n    \n    const completeness = dq.completeness || {};\n    const overall = completeness.overall || 0;\n    document.getElementById('dataQuality').textContent = overall + '%';\n    document.getElementById('qualityPct').textContent = overall > 50 ? '良好' : overall > 20 ? '一般' : '需改善';\n    document.getElementById('qualityPct').style.color = overall > 50 ? '#2e7d32' : overall > 20 ? '#e65100' : '#c62828';\n    \n    // Completeness bars\n    let completenessHtml = '';\n    completenessHtml += makeBar('国家字段', total - dq.missing_country, total, '#2196f3');\n    completenessHtml += makeBar('客户类型', total - dq.missing_customer_type, total, '#9c27b0');\n    completenessHtml += makeBar('开发目的', total - dq.missing_purpose, total, '#4caf50');\n    document.getElementById('completenessBars').innerHTML = completenessHtml;\n    \n    // Scene bars\n    const maxScene = Math.max(...scenes.map(s => s.n), 1);\n    let sceneHtml = '';\n    scenes.forEach(s => {\n      const pct = Math.round(s.n / maxScene * 100);\n      sceneHtml += '<div class=\"bar-row\"><div class=\"bar-label\">' + s.scene + '</div><div class=\"bar-track\"><div class=\"bar-fill\" style=\"width:' + pct + '%\"></div></div><div class=\"bar-val\">' + s.n + '</div></div>';\n    });\n    document.getElementById('sceneBars').innerHTML = sceneHtml || '<p style=\"color:#bbb;font-size:13px\">暂无数据</p>';\n    \n    // Country bars\n    const maxCountry = Math.max(...countries.map(c => c.n), 1);\n    let countryHtml = '';\n    countries.forEach(c => {\n      const pct = Math.round(c.n / maxCountry * 100);\n      countryHtml += '<div class=\"bar-row\"><div class=\"bar-label\">' + c.country + '</div><div class=\"bar-track\"><div class=\"bar-fill\" style=\"width:' + pct + '%\"></div></div><div class=\"bar-val\">' + c.n + '</div></div>';\n    });\n    document.getElementById('countryBars').innerHTML = countryHtml || '<p style=\"color:#bbb;font-size:13px\">暂无国家数据</p>';\n    \n  } catch(e) {\n    if (e.message !== 'Auth') {\n      document.querySelector('.container').innerHTML = '<div style=\"text-align:center;padding:40px;color:#c62828\">加载失败: ' + e.message + '</div>';\n    }\n  }\n}\n\ndocument.addEventListener('DOMContentLoaded', () => {\n  if (!getToken()) {\n    document.getElementById('authPrompt').classList.add('show');\n    document.getElementById('mainContent').style.display = 'none';\n  } else {\n    load();\n  }\n});\n</script>\n</body>\n</html>\n", "strategy.html": "<!DOCTYPE html>\n<html lang=\"zh-CN\">\n<head>\n<meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1.0\">\n<title>策略优化 - Genban</title>\n<style>\n*{margin:0;padding:0;box-sizing:border-box}\nbody{font-family:-apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,sans-serif;background:#f0f2f5;color:#1a1a1a;min-height:100vh}\n.container{max-width:900px;margin:0 auto;padding:16px}\nh1{font-size:20px;color:#075e54;margin-bottom:4px}\n.sub{font-size:13px;color:#888;margin-bottom:16px}\n.cards{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px}\n.card{background:#fff;border-radius:10px;border:1px solid #e8e8e8;padding:14px}\n.card .num{font-size:22px;font-weight:700;color:#075e54}\n.card .lbl{font-size:11px;color:#888;margin-top:2px}\n.section{background:#fff;border-radius:10px;border:1px solid #e8e8e8;padding:16px;margin-bottom:12px}\n.section h3{font-size:14px;color:#333;margin-bottom:10px}\n.bar-row{display:flex;align-items:center;margin-bottom:6px;gap:8px}\n.bar-label{font-size:12px;color:#555;width:100px;flex-shrink:0;text-align:right}\n.bar-track{flex:1;height:18px;background:#e8e8e8;border-radius:9px;overflow:hidden}\n.bar-fill{height:100%;border-radius:9px;background:linear-gradient(90deg,#128c7e,#25a88e);transition:width .5s}\n.bar-val{font-size:12px;color:#888;width:36px;text-align:right}\n.auth-prompt{display:none;text-align:center;padding:60px 20px}\n.auth-prompt.show{display:block}\n.empty{text-align:center;padding:20px;color:#bbb;font-size:13px}\n</style>\n</head>\n<body>\n<div class=\"auth-prompt\" id=\"authPrompt\">\n  <h2>请先登录</h2>\n  <p style=\"color:#888;margin:10px 0\">使用 Genban 账号登录后查看策略优化</p>\n  <button onclick=\"window.location='/copilot'\" style=\"padding:10px 24px;background:#128c7e;color:#fff;border:none;border-radius:8px;font-size:14px;cursor:pointer\">前往登录</button>\n</div>\n\n<div class=\"container\" id=\"mainContent\">\n<h1>📊 策略优化</h1>\n<p class=\"sub\">话术库分析 - 渠道分布与场景覆盖</p>\n\n<div class=\"cards\">\n  <div class=\"card\"><div class=\"num\" id=\"totalScripts\">-</div><div class=\"lbl\">话术总数</div></div>\n  <div class=\"card\"><div class=\"num\" id=\"channelCount\">-</div><div class=\"lbl\">渠道覆盖</div></div>\n</div>\n\n<div class=\"section\">\n  <h3>📧 渠道分布</h3>\n  <div id=\"channelBars\"></div>\n</div>\n\n<div class=\"section\">\n  <h3>📋 场景分布</h3>\n  <div id=\"sceneBars\"></div>\n</div>\n\n<div class=\"section\">\n  <h3>🌍 国家覆盖</h3>\n  <div id=\"countryBars\"></div>\n</div>\n</div>\n\n<script>\nconst getToken = () => { try { return localStorage.getItem('genban_token') } catch(e) { return null } };\nconst API = '';\n\nasync function api(method, path, body) {\n  const headers = {'Content-Type':'application/json'};\n  const t = getToken();\n  if (t) headers['Authorization'] = 'Bearer ' + t;\n  const r = await fetch(API + path, {method, headers, body: body ? JSON.stringify(body) : undefined});\n  if (r.status === 401) {\n    localStorage.removeItem('genban_token');\n    document.getElementById('authPrompt').classList.add('show');\n    document.getElementById('mainContent').style.display = 'none';\n    throw new Error('Auth');\n  }\n  return r.json();\n}\n\nfunction makeBar(label, value, total) {\n  const pct = total > 0 ? Math.round(value / total * 100) : 0;\n  const colors = ['#128c7e','#2196f3','#9c27b0','#ff9800','#f44336','#4caf50','#607d8b','#e91e63'];\n  const ci = Math.floor(Math.random() * colors.length);\n  return '<div class=\"bar-row\"><div class=\"bar-label\">'+label+'</div><div class=\"bar-track\"><div class=\"bar-fill\" style=\"width:'+pct+'%;background:'+colors[ci]+'\"></div></div><div class=\"bar-val\">'+value+'</div></div>';\n}\n\nasync function load() {\n  try {\n    const sov = await api('GET', '/api/strategy/overview');\n    const db = await api('GET', '/api/dashboard');\n    \n    const total = sov.total || 0;\n    const scenes = db.breakdowns?.by_scene || [];\n    const countries = sov.by_country || [];\n    const channels = sov.by_channel || [];\n    \n    document.getElementById('totalScripts').textContent = total;\n    document.getElementById('channelCount').textContent = channels.length;\n    \n    // Channel bars\n    const maxChannel = Math.max(...channels.map(c => c.n), 1);\n    let chHtml = '';\n    channels.forEach(c => {\n      const pct = Math.round(c.n / maxChannel * 100);\n      chHtml += '<div class=\"bar-row\"><div class=\"bar-label\">'+c.channel+'</div><div class=\"bar-track\"><div class=\"bar-fill\" style=\"width:'+pct+'%\"></div></div><div class=\"bar-val\">'+c.n+'</div></div>';\n    });\n    document.getElementById('channelBars').innerHTML = chHtml || '<div class=\"empty\">暂无数据</div>';\n    \n    // Scene bars\n    const maxScene = Math.max(...scenes.map(s => s.n), 1);\n    let scHtml = '';\n    scenes.forEach(s => {\n      const pct = Math.round(s.n / maxScene * 100);\n      scHtml += '<div class=\"bar-row\"><div class=\"bar-label\">'+s.scene+'</div><div class=\"bar-track\"><div class=\"bar-fill\" style=\"width:'+pct+'%\"></div></div><div class=\"bar-val\">'+s.n+'</div></div>';\n    });\n    document.getElementById('sceneBars').innerHTML = scHtml || '<div class=\"empty\">暂无数据</div>';\n    \n    // Country bars\n    const maxCountry = Math.max(...countries.map(c => c.n), 1);\n    let coHtml = '';\n    countries.forEach(c => {\n      const pct = Math.round(c.n / maxCountry * 100);\n      coHtml += '<div class=\"bar-row\"><div class=\"bar-label\">'+c.country+'</div><div class=\"bar-track\"><div class=\"bar-fill\" style=\"width:'+pct+'%\"></div></div><div class=\"bar-val\">'+c.n+'</div></div>';\n    });\n    document.getElementById('countryBars').innerHTML = coHtml || '<div class=\"empty\">暂无国家数据</div>';\n    \n  } catch(e) {\n    if (e.message !== 'Auth') {\n      document.querySelector('.container').innerHTML = '<div style=\"text-align:center;padding:40px;color:#c62828\">加载失败: '+e.message+'</div>';\n    }\n  }\n}\n\ndocument.addEventListener('DOMContentLoaded', () => {\n  if (!getToken()) {\n    document.getElementById('authPrompt').classList.add('show');\n    document.getElementById('mainContent').style.display = 'none';\n  } else { load(); }\n});\n</script>\n</body>\n</html>\n", "team.html": "<!DOCTYPE html>\n<html lang=\"zh-CN\">\n<head>\n<meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1.0\">\n<title>团队绩效 - Genban</title>\n<style>\n*{margin:0;padding:0;box-sizing:border-box}\nbody{font-family:-apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,sans-serif;background:#f0f2f5;color:#1a1a1a}\n.container{max-width:800px;margin:0 auto;padding:16px}\nh1{font-size:20px;color:#075e54;margin-bottom:4px}\n.sub{font-size:13px;color:#888;margin-bottom:16px}\n.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:16px}\n.card{background:#fff;border:1px solid #e8e8e8;border-radius:10px;padding:12px;text-align:center}\n.card .num{font-size:20px;font-weight:700;color:#075e54}\n.card .lbl{font-size:10px;color:#888;margin-top:2px}\n.section{background:#fff;border:1px solid #e8e8e8;border-radius:10px;padding:14px;margin-bottom:12px}\n.section h3{font-size:14px;color:#333;margin-bottom:10px}\ntable{width:100%;border-collapse:collapse;font-size:13px}\nth{text-align:left;padding:8px 6px;color:#888;font-weight:600;border-bottom:1px solid #eee;font-size:11px}\ntd{padding:8px 6px;border-bottom:1px solid #f5f5f5;color:#333}\ntd .badge{display:inline-block;font-size:10px;padding:1px 6px;border-radius:8px;background:#e8f5e9;color:#2e7d32}\ntd .badge.admin{background:#e3f2fd;color:#1565c0}\n.empty{text-align:center;padding:20px;color:#bbb;font-size:13px}\n.auth-prompt{display:none;text-align:center;padding:60px 20px}\n.auth-prompt.show{display:block}\n.days{display:flex;gap:3px;margin-top:8px}\n.days .d{width:20px;height:20px;border-radius:4px;background:#e8e8e8;font-size:8px;display:flex;align-items:center;justify-content:center;color:#bbb}\n.days .d.active{background:#128c7e;color:#fff;font-weight:700}\n@media(max-width:500px){.cards{grid-template-columns:repeat(2,1fr)}}\n</style>\n</head>\n<body>\n<div class=\"auth-prompt\" id=\"authPrompt\">\n  <h2>请先登录</h2>\n  <p style=\"color:#888;margin:10px 0\">使用 Genban 账号登录后查看团队绩效</p>\n  <button onclick=\"window.location='/copilot'\" style=\"padding:10px 24px;background:#128c7e;color:#fff;border:none;border-radius:8px;font-size:14px;cursor:pointer\">前往登录</button>\n</div>\n\n<div class=\"container\" id=\"mainContent\">\n<h1>👥 团队绩效</h1>\n<p class=\"sub\">团队使用情况与成员统计</p>\n\n<div class=\"cards\">\n  <div class=\"card\"><div class=\"num\" id=\"activeUsers\">-</div><div class=\"lbl\">活跃用户</div></div>\n  <div class=\"card\"><div class=\"num\" id=\"totalScripts\">-</div><div class=\"lbl\">话术总数</div></div>\n  <div class=\"card\"><div class=\"num\" id=\"totalCountries\">-</div><div class=\"lbl\">国家覆盖</div></div>\n  <div class=\"card\"><div class=\"num\" id=\"totalScenes\">-</div><div class=\"lbl\">场景覆盖</div></div>\n</div>\n\n<div class=\"section\">\n  <h3>👤 团队成员</h3>\n  <table id=\"memberTable\"><tr><th>姓名</th><th>邮箱</th><th>角色</th><th>话术</th><th>评分</th></tr></table>\n</div>\n\n<div class=\"section\">\n  <h3>📅 最近活跃</h3>\n  <div id=\"activityDays\"></div>\n</div>\n</div>\n\n<script>\nconst getToken = () => { try { return localStorage.getItem('genban_token') } catch(e) { return null } };\nasync function api(method, path, body) {\n  const headers = {'Content-Type':'application/json'};\n  const t = getToken();\n  if (t) headers['Authorization'] = 'Bearer ' + t;\n  const r = await fetch(path, {method, headers, body: body ? JSON.stringify(body) : undefined});\n  if (r.status === 401) {\n    localStorage.removeItem('genban_token');\n    document.getElementById('authPrompt').classList.add('show');\n    document.getElementById('mainContent').style.display = 'none';\n    throw new Error('Auth');\n  }\n  return r.json();\n}\nasync function load() {\n  try {\n    const d = await api('GET', '/api/team/performance');\n    const t = d.team || {};\n    document.getElementById('activeUsers').textContent = t.active_users || 0;\n    document.getElementById('totalScripts').textContent = t.total_scripts || 0;\n    document.getElementById('totalCountries').textContent = t.total_countries || 0;\n    document.getElementById('totalScenes').textContent = t.total_scenes || 0;\n    \n    const members = d.members || [];\n    let mhtml = '<tr><th>姓名</th><th>邮箱</th><th>角色</th><th>话术</th><th>评分</th></tr>';\n    members.forEach(m => {\n      const roleClass = m.role === 'admin' ? 'badge admin' : 'badge';\n      mhtml += '<tr><td>'+m.name+'</td><td>'+m.email+'</td><td><span class=\"'+roleClass+'\">'+m.role+'</span></td><td>'+m.total_scripts+'</td><td>'+(m.avg_rating || '-')+'</td></tr>';\n    });\n    document.getElementById('memberTable').innerHTML = mhtml;\n    \n    const days = t.active_days || 0;\n    let dhtml = '<div class=\"days\">';\n    for (let i = 6; i >= 0; i--) {\n      const isActive = i < days;\n      dhtml += '<div class=\"d'+(isActive?' active':'')+'\">'+(isActive?'✓':'-')+'</div>';\n    }\n    dhtml += '</div><p style=\"font-size:11px;color:#888;margin-top:4px\">最近7天活跃: '+days+' 天</p>';\n    document.getElementById('activityDays').innerHTML = dhtml;\n    \n  } catch(e) {\n    if (e.message !== 'Auth') {\n      document.querySelector('.container').innerHTML = '<div style=\"text-align:center;padding:40px;color:#c62828\">加载失败: '+e.message+'</div>';\n    }\n  }\n}\ndocument.addEventListener('DOMContentLoaded', () => {\n  if (!getToken()) {\n    document.getElementById('authPrompt').classList.add('show');\n    document.getElementById('mainContent').style.display = 'none';\n  } else { load(); }\n});\n</script>\n</body>\n</html>\n", "quotation.html": "<!DOCTYPE html><html lang=\"zh-CN\"><head><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1.0\"><title>报价助手 - Genban</title>\n<style>\n*{margin:0;padding:0;box-sizing:border-box}\nbody{font-family:-apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,sans-serif;background:#f5f5f5;color:#1a1a1a}\n.container{max-width:800px;margin:0 auto;padding:20px}\nh1{font-size:24px;color:#075e54;margin-bottom:4px}\n.subtitle{font-size:13px;color:#888;margin-bottom:24px}\n.card{background:#fff;border-radius:10px;border:1px solid #e8e8e8;padding:20px;margin-bottom:16px}\n.card h3{font-size:14px;color:#333;margin-bottom:12px}\n.row{display:flex;gap:10px;margin-bottom:10px}\n.row>div{flex:1}\nlabel{font-size:12px;font-weight:600;color:#555;display:block;margin-bottom:3px}\ninput,select,textarea{width:100%;padding:8px 10px;border:1px solid #ddd;border-radius:6px;font-size:13px;font-family:inherit;outline:none}\ninput:focus,select:focus{border-color:#128c7e}\ntextarea{min-height:50px;resize:vertical}\n.btn{padding:10px 24px;border:none;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;background:#128c7e;color:#fff;transition:all.15s}\n.btn:hover{background:#0d6b5f}\n.btn-outline{background:#fff;border:1px solid #128c7e;color:#128c7e}\n.btn-outline:hover{background:#f0fdf4}\n.btn-sm{padding:6px 14px;font-size:12px}\n.result-card{background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:16px;margin-top:12px;display:none}\n.result-card.show{display:block}\n.result-card .label{font-size:11px;color:#888;margin-bottom:2px}\n.result-card .value{font-size:20px;font-weight:700;color:#065f46}\ntable{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}\nth{text-align:left;padding:6px 8px;color:#888;font-weight:600;border-bottom:1px solid #eee;font-size:11px}\ntd{padding:6px 8px;border-bottom:1px solid #f5f5f5;font-size:12px}\n.empty{text-align:center;padding:20px;color:#bbb;font-size:13px}\n.loading{text-align:center;padding:40px;color:#888;display:none}\n</style></head><body>\n<div class=\"container\">\n<h1>&#x1F4B0; 报价助手</h1>\n<p class=\"subtitle\">创建和管理报价，支持实时计算建议价格</p>\n<div class=\"card\">\n<h3>&#x1F4E6; 新建报价</h3>\n<div class=\"row\"><div><label>客户公司</label><input id=\"custCompany\" placeholder=\"如：ABC GmbH\"></div><div><label>目标国家</label><select id=\"custCountry\"><option value=\"\">选择...</option><option value=\"DE\">德国</option><option value=\"US\">美国</option><option value=\"GB\">英国</option><option value=\"FR\">法国</option><option value=\"IT\">意大利</option><option value=\"NL\">荷兰</option><option value=\"JP\">日本</option><option value=\"AE\">阿联酋</option><option value=\"AU\">澳大利亚</option></select></div></div>\n<div class=\"row\"><div><label>产品名称</label><input id=\"prodName\" placeholder=\"如：4.8x300mm 尼龙扎带\"></div><div><label>数量</label><input id=\"quantity\" type=\"number\" value=\"10000\" onchange=\"calcTotal()\"></div></div>\n<div class=\"row\"><div><label>单位价格 (USD)</label><input id=\"unitPrice\" type=\"number\" step=\"0.001\" value=\"0.025\" onchange=\"calcTotal()\"></div><div><label>贸易术语</label><select id=\"incoterm\"><option value=\"FOB\">FOB</option><option value=\"CIF\">CIF</option><option value=\"DDP\">DDP</option><option value=\"EXW\">EXW</option></select></div></div>\n<div class=\"row\"><div><label>利润率 (%)</label><input id=\"margin\" type=\"number\" value=\"20\" onchange=\"calcTotal()\"></div><div><label>有效期至</label><input id=\"validUntil\" type=\"date\" value=\"\"></div></div>\n<div class=\"row\"><div><label>每箱数量</label><input id=\"perCarton\" type=\"number\" value=\"5000\"></div><div><label>箱体积 (CBM)</label><input id=\"cartonCbm\" type=\"number\" step=\"0.001\" value=\"0.05\"></div><div><label>箱重 (KG)</label><input id=\"cartonWeight\" type=\"number\" step=\"0.1\" value=\"10\"></div></div>\n<div class=\"row\"><div style=\"flex:2\"><label>备注</label><textarea id=\"notes\" placeholder=\"报价说明、特殊条款等\"></textarea></div></div>\n<div style=\"margin-top:12px;display:flex;gap:8px\">\n<button class=\"btn\" onclick=\"submitQuote()\">&#x1F4BE; 保存报价</button>\n<button class=\"btn btn-outline\" onclick=\"calcTotal()\">&#x1F4CA; 计算价格</button>\n</div>\n<div class=\"result-card\" id=\"totalResult\">\n<div class=\"label\">建议售价 (FOB)</div>\n<div class=\"value\" id=\"suggestedPrice\">$0.00</div>\n<div style=\"margin-top:8px;font-size:12px;color:#888\">总金额: <strong id=\"totalAmount\">$0.00</strong></div>\n</div>\n<div class=\"result-card\" id=\"fullQuoteResult\" style=\"display:none;border-color:#bae6fd\">\n<h4 style=\"font-size:13px;color:#0369a1;margin-bottom:12px\">完整报价 (FOB / CIF / DDP)</h4>\n<table style=\"width:100%;font-size:12px\">\n<tr><th>贸易术语</th><th>单价</th><th>总价</th></tr>\n<tr><td><strong>EXW</strong> (出厂价)</td><td id=\"fobPrice\" style=\"font-weight:600\">-</td><td id=\"fobTotal\">-</td></tr>\n<tr><td><strong>FOB</strong> (离岸价)</td><td style=\"font-weight:600;color:#128c7e\" id=\"fobPrice\">-</td><td id=\"fobTotal\">-</td></tr>\n<tr><td><strong>CIF</strong> (到岸价)</td><td style=\"font-weight:600;color:#ea580c\" id=\"cifPrice\">-</td><td id=\"cifTotal\">-</td></tr>\n<tr><td><strong>DDP</strong> (完税价)</td><td style=\"font-weight:600;color:#9333ea\" id=\"ddpPrice\">-</td><td id=\"ddpTotal\">-</td></tr>\n</table>\n<div style=\"margin-top:10px;padding-top:8px;border-top:1px solid #e0e0e0\">\n<div style=\"font-size:11px;color:#666;margin-bottom:4px\"><strong>成本构成</strong></div>\n<table style=\"width:100%;font-size:11px\">\n<tr><td>材料成本</td><td style=\"text-align:right\" id=\"breakdownMaterial\">-</td><td style=\"width:20px\"></td><td>海运运费</td><td style=\"text-align:right\" id=\"breakdownFreight\">-</td></tr>\n<tr><td>包装成本</td><td style=\"text-align:right\" id=\"breakdownPackaging\">-</td><td></td><td>关税</td><td style=\"text-align:right\" id=\"breakdownDuty\">-</td></tr>\n<tr><td>管理费</td><td style=\"text-align:right\" id=\"breakdownOverhead\">-</td><td></td><td>增值税</td><td style=\"text-align:right\" id=\"breakdownVat\">-</td></tr>\n<tr><td>利润</td><td style=\"text-align:right\" id=\"breakdownProfit\">-</td><td></td><td></td><td></td></tr>\n</table>\n</div>\n<div style=\"margin-top:8px;font-size:11px;color:#666;background:#f0fdf4;padding:8px;border-radius:6px\">\n<div><strong>航运:</strong> <span id=\"shippingInfo\">-</span></div>\n<div><strong>关税:</strong> <span id=\"tariffNotes\">-</span></div>\n</div>\n</div>\n</div>\n<div class=\"card\">\n<h3>&#x1F4CB; 最近报价</h3>\n<div id=\"recentQuotes\" class=\"empty\">暂无报价记录</div>\n</div>\n</div>\n<script>\nconst API='';const tok=()=>{try{return localStorage.getItem('genban_token')}catch(e){return null}};\nasync function api(m,p,b){const h={'Content-Type':'application/json'};const t=tok();if(t)h['Authorization']='Bearer '+t;const r=await fetch(API+p,{method:m,headers:h,body:b?JSON.stringify(b):undefined});if(r.status===401){localStorage.removeItem('genban_token');document.querySelector('.container').innerHTML='<div style=text-align:center;padding:80px 0><h2>\\u767b\\u5f55\\u8d85\\u65f6</h2><p>\\u8bf7\\u5237\\u65b0\\u9875\\u9762\\u540e\\u91cd\\u65b0\\u767b\\u5f55</p></div>';throw Error('Auth')}const d=await r.json();if(!r.ok)throw Error(d.error?.message||'Err');return d}\nasync function calcTotal(){\n  const qty=parseFloat(document.getElementById('quantity').value)||0;\n  const price=parseFloat(document.getElementById('unitPrice').value)||0;\n  const margin=parseFloat(document.getElementById('margin').value)||0;\n  const country=document.getElementById('custCountry').value||'DE';\n  const weight=parseFloat(document.getElementById('cartonWeight').value)||10;\n  const cbm=parseFloat(document.getElementById('cartonCbm').value)||0.05;\n  const perCarton=parseInt(document.getElementById('perCarton').value)||5000;\n  const total=qty*price;const suggested=price*(1+margin/100);\n  document.getElementById('totalAmount').textContent='$'+total.toFixed(2);\n  document.getElementById('suggestedPrice').textContent='$'+suggested.toFixed(4);\n  document.getElementById('totalResult').classList.add('show');\n  // Call full calculation API\n  try{\n    const r=await api('POST','/api/quotations/calculate',{\n      unit_cost:price, quantity:qty, profit_margin:margin,\n      target_country:country, carton_weight_kg:weight,\n      carton_cbm:cbm, units_per_carton:perCarton\n    });\n    if(r.summary){\n      document.getElementById('fobPrice').textContent='$'+r.summary.fob.per_unit.toFixed(4);\n      document.getElementById('cifPrice').textContent='$'+r.summary.cif.per_unit.toFixed(4);\n      document.getElementById('ddpPrice').textContent='$'+r.summary.ddp.per_unit.toFixed(4);\n      document.getElementById('fobTotal').textContent='$'+r.summary.fob.total.toFixed(2);\n      document.getElementById('cifTotal').textContent='$'+r.summary.cif.total.toFixed(2);\n      document.getElementById('ddpTotal').textContent='$'+r.summary.ddp.total.toFixed(2);\n      document.getElementById('breakdownMaterial').textContent='$'+r.breakdown.material_cost.toFixed(2);\n      document.getElementById('breakdownPackaging').textContent='$'+r.breakdown.packaging_cost.toFixed(2);\n      document.getElementById('breakdownOverhead').textContent='$'+r.breakdown.overhead.toFixed(2);\n      document.getElementById('breakdownProfit').textContent='$'+r.breakdown.profit.toFixed(2);\n      document.getElementById('breakdownFreight').textContent='$'+r.breakdown.ocean_freight.toFixed(2);\n      document.getElementById('breakdownDuty').textContent='$'+r.breakdown.duty.toFixed(2);\n      document.getElementById('breakdownVat').textContent='$'+r.breakdown.vat.toFixed(2);\n      document.getElementById('shippingInfo').textContent=r.shipping.route+' | '+r.shipping.transit_days+' days | '+\n        r.shipping.num_cartons+' cartons ('+r.shipping.total_cbm+' CBM, '+r.shipping.total_weight_kg+'kg)';\n      document.getElementById('tariffNotes').textContent=r.tariff.notes;\n      document.getElementById('fullQuoteResult').classList.add('show');\n    }\n  }catch(e){}\n}\nasync function submitQuote(){\n  const data={customer_company:document.getElementById('custCompany').value.trim(),customer_country:document.getElementById('custCountry').value,product_name:document.getElementById('prodName').value.trim(),quantity:parseInt(document.getElementById('quantity').value)||0,unit_price:parseFloat(document.getElementById('unitPrice').value)||0,incoterm:document.getElementById('incoterm').value,profit_margin:parseFloat(document.getElementById('margin').value)||0,valid_until:document.getElementById('validUntil').value,notes:document.getElementById('notes').value.trim()};\n  if(!data.product_name||!data.quantity){alert('请输入产品和数量');return}\n  try{\n    const r=await api('POST','/api/quotations',data);\n    alert('报价已保存 (ID: '+r.id.substring(0,8)+')');\n    document.getElementById('custCompany').value='';document.getElementById('prodName').value='';\n    document.getElementById('quantity').value='10000';document.getElementById('unitPrice').value='0.025';\n    document.getElementById('margin').value='20';loadQuotes();\n  }catch(e){alert('保存失败: '+e.message)}\n}\nasync function loadQuotes(){\n  try{\n    const d=await api('GET','/api/quotations');\n    const el=document.getElementById('recentQuotes');\n    if(!d.data||d.data.length===0){el.innerHTML='<div class=\"empty\">暂无报价记录</div>';return}\n    let html='<table><tr><th>客户</th><th>产品</th><th>数量</th><th>单价</th><th>总价</th><th>时间</th></tr>';\n    d.data.slice(0,10).forEach(q=>{\n      html+=`<tr><td>${q.customer_company||'-'}</td><td>${(q.product_name||'').substring(0,20)}</td><td>${q.quantity}</td><td>$${q.unit_price}</td><td>$${(q.total_price||0).toFixed(2)}</td><td style=\"font-size:11px;color:#999\">${(q.created_at||'').substring(0,10)}</td></tr>`;\n    });\n    html+='</table>';el.innerHTML=html;\n  }catch(e){document.getElementById('recentQuotes').innerHTML='<div class=\"empty\">加载失败</div>'}\n}\ndocument.addEventListener('DOMContentLoaded',()=>{\n  if(!tok()){document.querySelector('.container').innerHTML='<div style=\"text-align:center;padding:80px 0\"><h2>请先登录</h2></div>';return}\n  document.getElementById('validUntil').value=new Date(Date.now()+30*86400000).toISOString().substring(0,10);\n  calcTotal();loadQuotes();\n});\n</script></body></html>\n", "getting-started.html": "<!DOCTYPE html>\n<html lang=\"zh-CN\">\n<head>\n<meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1.0\">\n<title>快速入门 - Genban</title>\n<style>\n*{margin:0;padding:0;box-sizing:border-box}\nbody{font-family:-apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,sans-serif;background:#f0f2f5;color:#1a1a1a}\n.container{max-width:700px;margin:0 auto;padding:20px}\nh1{font-size:22px;color:#075e54;margin-bottom:4px;text-align:center}\n.tagline{font-size:14px;color:#888;margin-bottom:24px;text-align:center}\n.card{background:#fff;border:1px solid #e8e8e8;border-radius:12px;padding:18px;margin-bottom:12px;transition:box-shadow .2s}\n.card:hover{box-shadow:0 2px 12px rgba(0,0,0,.06)}\n.card .step{display:inline-flex;width:28px;height:28px;align-items:center;justify-content:center;background:#128c7e;color:#fff;border-radius:50%;font-size:14px;font-weight:700;margin-right:10px;flex-shrink:0}\n.card h3{font-size:15px;color:#333;margin-bottom:6px;display:flex;align-items:center}\n.card p{font-size:13px;color:#666;line-height:1.6;margin-bottom:10px}\n.card .links{display:flex;gap:8px;flex-wrap:wrap}\n.card a{padding:8px 16px;border-radius:6px;font-size:13px;font-weight:600;text-decoration:none;background:#128c7e;color:#fff;transition:all .15s}\n.card a:hover{background:#0d6b5f}\n.card a.alt{background:#fff;border:1px solid #128c7e;color:#128c7e}\n.card a.alt:hover{background:#f0fdf4}\n.footer{text-align:center;padding:20px;font-size:12px;color:#aaa}\n</style>\n</head>\n<body>\n<div class=\"container\">\n<h1>🚀 Genban V3.0</h1>\n<p class=\"tagline\">AI Sales Growth Operating System — 快速上手</p>\n\n<div class=\"card\">\n<h3><span class=\"step\">1</span> 登录/注册</h3>\n<p>使用 Google 账号或邮箱注册。注册后自动获取 Free 版，每日可生成 20 条话术。</p>\n<div class=\"links\">\n<a href=\"/api/auth/google?redirect=/copilot\">Google 登录</a>\n<a href=\"https://genban.ai/app\" class=\"alt\">邮箱注册</a>\n</div>\n</div>\n\n<div class=\"card\">\n<h3><span class=\"step\">2</span> 使用 Sales Copilot 生成开发信</h3>\n<p>输入客户名称、国家、产品关键词和网站地址，AI 自动生成客户分析、开发信、WhatsApp 消息、LinkedIn 消息和跟进计划。每条生成的话术都可以标记反馈（已发送/已回复/未回复），帮助系统优化。</p>\n<div class=\"links\">\n<a href=\"/copilot\">📨 打开 Sales Copilot</a>\n</div>\n</div>\n\n<div class=\"card\">\n<h3><span class=\"step\">3</span> 查看知识库数据质量</h3>\n<p>知识库仪表盘显示话术总数、数据完整度、场景分布和国家覆盖情况。可以帮助你了解数据健康状况。</p>\n<div class=\"links\">\n<a href=\"/app/knowledge.html\">📊 知识库仪表盘</a>\n</div>\n</div>\n\n<div class=\"card\">\n<h3><span class=\"step\">4</span> 分析策略优化</h3>\n<p>查看渠道分布（Email/WhatsApp/LinkedIn）、场景覆盖和按国家的分布情况。</p>\n<div class=\"links\">\n<a href=\"/app/strategy.html\">📋 策略分析</a>\n<a href=\"/app/knowledge.html\" class=\"alt\">📚 知识库</a>\n</div>\n</div>\n\n<div class=\"card\">\n<h3><span class=\"step\">5</span> 管理团队</h3>\n<p>查看团队成员绩效统计，包括话术生成数量和国家覆盖。</p>\n<div class=\"links\">\n<a href=\"/app/team.html\">👥 团队绩效</a>\n</div>\n</div>\n\n<div class=\"card\">\n<h3><span class=\"step\">6</span> 使用报价助手</h3>\n<p>输入产品成本和目标国家，计算 FOB/CIF/DDP 报价，并生成报价策略。</p>\n<div class=\"links\">\n<a href=\"/app/quotation.html\">💰 报价助手</a>\n</div>\n</div>\n\n<div class=\"card\" style=\"\n\n<div class=\\"card\">\n<h3><span class=\\"step\">7</span> 管理客户</h3>\n<p>在CRM中查看和管理客户信息，跟踪成交状态。</p>\n<div class=\\"links\">\n<a href=\\"/copilot\">👥 客户管理</a>\n</div>\n</div>\n\n<div class=\\"card\">\n<h3><span class=\\"step\">8</span> 跟单自动化</h3>\n<p>自动跟踪客户跟进状态，5轮智能提醒。</p>\n<div class=\\"links\">\n<a href=\\"/app/strategy.html\">📋 跟单策略</a>\n</div>\n</div>background:#f8fdfa;border-color:#c8e6c9\">\n<h3>💡 提示</h3>\n<p>生成话术后，请务必点击反馈按钮标记结果（已发送/已回复/未回复/不好用）。这些数据会帮助系统持续优化，让未来的话术更精准。</p>\n</div>\n\n<div class=\"footer\">\nGenban V3.0 — AI Sales Growth System</div>\n</div>\n</body>\n</html>\n", "import.html": "<!DOCTYPE html><html lang=\"zh-CN\"><head>\n<meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1.0\"><title>数据导入 - Genban</title>\n<style>\n*{margin:0;padding:0;box-sizing:border-box}\nbody{font-family:-apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,sans-serif;background:#f5f5f5;color:#1a1a1a}\n.container{max-width:800px;margin:0 auto;padding:20px}\nh1{font-size:24px;color:#075e54;margin-bottom:4px}\n.subtitle{font-size:13px;color:#888;margin-bottom:20px}\n.card{background:#fff;border-radius:10px;border:1px solid #e8e8e8;padding:20px;margin-bottom:16px}\n.card h3{font-size:14px;color:#333;margin-bottom:10px}\nlabel{font-size:12px;font-weight:600;color:#555;display:block;margin-bottom:4px}\ntextarea{width:100%;min-height:200px;padding:12px;border:1px solid #ddd;border-radius:6px;font-size:13px;font-family:monospace;resize:vertical;outline:none}\ntextarea:focus{border-color:#128c7e}\nselect{width:100%;padding:8px 12px;border:1px solid #ddd;border-radius:6px;font-size:13px;outline:none;margin-bottom:12px}\nselect:focus{border-color:#128c7e}\n.btn{padding:10px 24px;border:none;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;background:#128c7e;color:#fff}\n.btn:hover{background:#0d6b5f}\n.btn:disabled{background:#90c7bf;cursor:not-allowed}\n.btn-outline{background:#fff;border:1px solid #128c7e;color:#128c7e}\n.btn-outline:hover{background:#f0fdf4}\n.row{display:flex;gap:10px;align-items:flex-end;margin-bottom:12px}\n.row>div{flex:1}\n.result{display:none;margin-top:12px}\n.result.show{display:block}\n.success{background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px;padding:12px;font-size:13px;color:#065f46}\n.error{background:#fef2f2;border:1px solid #fecaca;border-radius:6px;padding:12px;font-size:13px;color:#dc2626}\n.loading{text-align:center;padding:20px;color:#888;display:none}\n</style></head><body>\n<div class=\"container\">\n<h1>&#x1F4E5; 批量导入数据</h1>\n<p class=\"subtitle\">粘贴 CSV 数据或上传文件，批量导入话术到知识库</p>\n<div class=\"card\">\n<h3>&#x1F4C4; 选择模板格式</h3>\n<select id=\"templateSelect\"><option value=\"scene,channel,customer_msg,generated_text,country,customer_type,purpose,customer_company\">话术模板 (scene,channel,country,customer_type…)</option></select>\n<div class=\"row\"><div><label>粘贴 CSV 数据</label></div><div style=\"text-align:right\">\n<a class=\"btn-outline\" style=\"display:inline-block;padding:6px 12px;font-size:12px;border-radius:6px;text-decoration:none\" href=\"/templates/import_scripts.csv\">&#x1F4E5; 下载模板</a></div></div>\n<textarea id=\"csvData\" placeholder=\"scene,channel,customer_msg,generated_text,country&#10;icebreaking,email,Test message,Test content,DE\"></textarea>\n<div style=\"margin-top:10px;display:flex;gap:8px\">\n<button class=\"btn\" id=\"importBtn\">&#x1F680; 导入数据</button>\n<button class=\"btn btn-outline\" onclick=\"document.getElementById('csvData').value=''\">清空</button>\n</div>\n<div class=\"loading\" id=\"loading\"><div class=\"spinner\" style=\"display:inline-block;width:20px;height:20px;border:2px solid #e0e0e0;border-top-color:#128c7e;border-radius:50%;animation:spin.7s linear infinite;vertical-align:middle;margin-right:8px\"></div>导入中...</div>\n<div class=\"result\" id=\"result\"></div>\n</div></div>\n<style>@keyframes spin{to{transform:rotate(360deg)}}</style>\n<script>\nfunction tok(){try{return localStorage.getItem('genban_token')}catch(e){return null}}\nasync function api(m,p,b){const h={'Content-Type':'application/json'};const t=tok();if(t)h['Authorization']='Bearer '+t;const r=await fetch(p,{method:m,headers:h,body:b?JSON.stringify(b):undefined});if(r.status===401){localStorage.removeItem('genban_token');document.querySelector('.container').innerHTML='<div style=\"text-align:center;padding:80px 0\"><h2>登录超时</h2><p style=\"color:#888\">请刷新后重新登录</p></div>';throw Error('Auth')}const d=await r.json();if(!r.ok)throw Error(d.error?.message||'Err');return d}\n\ndocument.getElementById('importBtn').addEventListener('click',async function(){\n  const csv=document.getElementById('csvData').value.trim();\n  if(!csv){alert('请粘贴 CSV 数据');return}\n  \n  const lines=csv.split('\\n');\n  const header=lines[0].split(',').map(h=>h.trim());\n  const entries=[];\n  \n  for(let i=1;i<lines.length;i++){\n    if(!lines[i].trim())continue;\n    const vals=lines[i].split(',').map(v=>v.trim());\n    const entry={};\n    header.forEach((h,idx)=>{entry[h]=vals[idx]||''});\n    if(entry.generated_text||entry.channel)entries.push(entry);\n  }\n  \n  if(!entries.length){alert('没有可导入的数据');return}\n  \n  const btn=document.getElementById('importBtn');\n  btn.disabled=true;btn.textContent='导入中...';\n  document.getElementById('loading').style.display='block';\n  document.getElementById('result').classList.remove('show');\n  \n  try{\n    const res=await api('POST','/api/knowledge/batch-import',{entries,auto_contribute:false});\n    const el=document.getElementById('result');\n    el.innerHTML='<div class=\"success\">&#x2705; 成功导入 '+res.imported+' 条话术'+(res.failed?', '+res.failed+' 条失败':'')+'</div>';\n    if(res.errors&&res.errors.length){\n      el.innerHTML+='<div class=\"error\">'+res.errors.slice(0,5).map(e=>'&#x26A0; '+JSON.stringify(e)).join('<br>')+'</div>';\n    }\n    el.classList.add('show');\n  }catch(e){\n    document.getElementById('result').innerHTML='<div class=\"error\">&#x274C; 导入失败: '+e.message+'</div>';\n    document.getElementById('result').classList.add('show');\n  }finally{\n    btn.disabled=false;btn.textContent='&#x1F680; 导入数据';\n    document.getElementById('loading').style.display='none';\n  }\n});\n\ndocument.addEventListener('DOMContentLoaded',()=>{\n  if(!tok())document.querySelector('.container').innerHTML='<div style=\"text-align:center;padding:80px 0\"><h2>请先登录</h2></div>';\n});\n</script></body></html>\n", "admin.html": "<!DOCTYPE html><html lang=\"zh-CN\"><head>\n<meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1.0\">\n<title>系统管理 - Genban</title>\n<style>\n*{margin:0;padding:0;box-sizing:border-box}\nbody{font-family:-apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,sans-serif;background:#0f172a;color:#e2e8f0;min-height:100vh}\n.container{max-width:1100px;margin:0 auto;padding:24px}\nh1{font-size:22px;color:#38bdf8;margin-bottom:4px;display:flex;align-items:center;gap:10px}\nh1 small{font-size:12px;color:#64748b;font-weight:400}\n.subtitle{font-size:13px;color:#64748b;margin-bottom:24px}\n.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:20px}\n.card{background:#1e293b;border:1px solid #334155;border-radius:10px;padding:16px}\n.card .v{font-size:26px;font-weight:700;color:#38bdf8;margin-bottom:2px}\n.card .l{font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.5px}\n.card .s{font-size:11px;color:#94a3b8;margin-top:4px}\n.section{background:#1e293b;border:1px solid #334155;border-radius:10px;margin-bottom:16px;overflow:hidden}\n.stitle{padding:12px 16px;font-size:13px;font-weight:600;border-bottom:1px solid #334155;background:#1a2332;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px}\n.sbody{padding:16px}\ntable{width:100%;border-collapse:collapse;font-size:12px}\nth{text-align:left;padding:8px 10px;color:#64748b;font-weight:600;border-bottom:1px solid #334155;font-size:11px}\ntd{padding:8px 10px;border-bottom:1px solid #1e293b;color:#94a3b8}\ntd .num{color:#38bdf8;font-weight:600}\n.status{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}\n.status-ok{background:#22c55e;box-shadow:0 0 6px #22c55e55}\n.status-warn{background:#eab308;box-shadow:0 0 6px #eab30855}\n.status-err{background:#ef4444;box-shadow:0 0 6px #ef444455}\n.loading{text-align:center;padding:40px;color:#64748b}\n.empty{text-align:center;padding:30px;color:#475569;font-size:13px}\n.bar{height:4px;border-radius:2px;background:#334155;overflow:hidden;margin-top:2px}\n.bar-fill{height:100%;border-radius:2px;background:#38bdf8}\n@keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}\n.refresh{float:right;font-size:11px;color:#38bdf8;cursor:pointer;padding:4px 8px;border-radius:4px}\n.refresh:hover{background:#1e3a5f}\n</style></head><body>\n<div class=\"container\">\n<h1>&#x2699;&#xFE0F; Genban 系统管理 <small>v3.0</small><span class=\"refresh\" onclick=\"load()\">&#x21BB; 刷新</span></h1>\n<p class=\"subtitle\">系统健康监控 · 数据质量分析 · API 状态</p>\n\n<div class=\"grid\" id=\"statCards\">\n  <div class=\"card\"><div class=\"v\" id=\"sScripts\">-</div><div class=\"l\">话术总数</div><div class=\"s\" id=\"sScriptsDetail\"></div></div>\n  <div class=\"card\"><div class=\"v\" id=\"sAPI\">-</div><div class=\"l\">API 端点</div><div class=\"s\">全部在线</div></div>\n  <div class=\"card\"><div class=\"v\" id=\"sQuality\">-</div><div class=\"l\">数据完整度</div><div class=\"s\" id=\"sQualityDetail\"></div></div>\n  <div class=\"card\"><div class=\"v\" id=\"sVersion\">v3</div><div class=\"l\">系统版本</div><div class=\"s\">2026.06.24</div></div>\n  <div class=\"card\"><div class=\"v\" id=\"sCustomers\">-</div><div class=\"l\">CRM客户</div><div class=\"s\" id=\"sCustomersDetail\"></div></div>\n  <div class=\"card\"><div class=\"v\" id=\"sFollowups\">-</div><div class=\"l\">跟单</div><div class=\"s\" id=\"sFollowupsDetail\"></div></div>\n</div>\n\n<div class=\"section\">\n<div class=\"stitle\">&#x1F4CA; 数据质量分析</div>\n<div class=\"sbody\" id=\"qualitySection\"><div class=\"loading\">加载中...</div></div>\n</div>\n\n<div class=\"section\">\n<div class=\"stitle\">&#x1F4BB; API 端点状态</div>\n<div class=\"sbody\" id=\"apiSection\"><div class=\"loading\">加载中...</div></div>\n</div>\n\n<div class=\"section\">\n<div class=\"stitle\">&#x1F4CA; 数据质量 <span id=\"qualityScore\" style=\"float:right;font-size:12px\">-</span></div>\n<div class=\"sbody\" id=\"dataQualitySection\"><div class=\"loading\">加载中...</div></div>\n</div>\n\n<div class=\"section\">\n<div class=\"stitle\">&#x1F4E6; 数据工具</div>\n<div class=\"sbody\">\n<div style=\"display:flex;gap:8px;flex-wrap:wrap\">\n<a href=\"/templates/import_scripts.csv\" style=\"padding:8px 14px;background:#1e3a5f;color:#94a3b8;border-radius:6px;font-size:12px;text-decoration:none\">&#x1F4C4; 话术模板</a>\n<a href=\"/templates/import_cases.csv\" style=\"padding:8px 14px;background:#1e3a5f;color:#94a3b8;border-radius:6px;font-size:12px;text-decoration:none\">&#x1F4C4; 案例模板</a>\n<a href=\"/templates/import_products.csv\" style=\"padding:8px 14px;background:#1e3a5f;color:#94a3b8;border-radius:6px;font-size:12px;text-decoration:none\">&#x1F4C4; 产品模板</a>\n<a href=\"/app/knowledge.html\" style=\"padding:8px 14px;background:#1e3a5f;color:#94a3b8;border-radius:6px;font-size:12px;text-decoration:none\">&#x1F4DA; 知识库</a>\n<a href=\"/templates/import_competitors.csv\" style=\"padding:8px 14px;background:#1e3a5f;color:#94a3b8;border-radius:6px;font-size:12px;text-decoration:none\">&#x1F4DC; 竞品模板</a>\n</div></div></div></div>\n\n<script>\nconst API='';const tok=()=>{try{return localStorage.getItem('genban_token')}catch(e){return null}};\nasync function api(m,p,b){const h={'Content-Type':'application/json'};const t=tok();if(t)h['Authorization']='Bearer '+t;const r=await fetch(API+p,{method:m,headers:h,body:b?JSON.stringify(b):undefined});if(r.status===401){document.querySelector('.container').innerHTML='<div style=\"text-align:center;padding:80px 0\"><h2>需要登录</h2><p style=\"color:#64748b;margin-top:8px\">请先登录后查看系统管理</p></div>';throw Error('Auth')}const d=await r.json();if(!r.ok)throw Error(d.error?.message||'Err');return d}\n\nasync function load(){\n  try{\n    const d=await api('GET','/api/dashboard');\n    document.getElementById('sScripts').textContent=d.totals?.scripts||0;\n    document.getElementById('sScriptsDetail').textContent=(d.totals?.documents||0)+' 个文档 / '+(d.totals?.active_followups||0)+' 个跟进中'; try { document.getElementById('sCustomers').textContent=d.totals?.customers||0; document.getElementById('sCustomersDetail').textContent=d.totals?.customers?'已创建客户':'暂无客户'; } catch(e){} try { document.getElementById('sFollowups').textContent=d.totals?.active_followups||0; document.getElementById('sFollowupsDetail').textContent=d.totals?.active_followups?'跟进中':'暂无跟单'; } catch(e){}\n\n    // Quality analysis\n    const qEl=document.getElementById('qualitySection');\n    let qualityHtml='<table><tr><th>指标</th><th>数值</th><th>覆盖度</th></tr>';\n    const scenes=d.breakdowns?.by_scene||[];\n    const countries=d.breakdowns?.by_country||[];\n    const activity=d.breakdowns?.recent_activity||[];\n    const total=d.totals?.scripts||1;\n\n    qualityHtml+=`<tr><td>场景覆盖</td><td><span class=\"num\">${scenes.length}</span></td><td><div class=\"bar\"><div class=\"bar-fill\" style=\"width:${Math.min(scenes.length/6*100,100)}%\"></div></div></td></tr>`;\n    qualityHtml+=`<tr><td>国家覆盖</td><td><span class=\"num\">${countries.length}</span></td><td><div class=\"bar\"><div class=\"bar-fill\" style=\"width:${Math.min(countries.length/10*100,100)}%\"></div></div></td></tr>`;\n    qualityHtml+=`<tr><td>近7天活跃</td><td><span class=\"num\">${activity.length}</span> 天</td><td><div class=\"bar\"><div class=\"bar-fill\" style=\"width:${Math.min(activity.length/7*100,100)}%\"></div></div></td></tr>`;\n    qualityHtml+='</table>';\n    if(scenes.length>0){\n      qualityHtml+='<div style=\"margin-top:12px;font-size:11px;color:#64748b\">场景分布: '+scenes.map(s=>s.scene+' ('+s.n+')').join(', ')+'</div>';\n    }\n    qEl.innerHTML=qualityHtml;\n\n    // Data quality score\n    const qualityScore=Math.round((scenes.length/6*30)+(countries.length/10*30)+(Math.min(activity.length/7,1)*40));\n    document.getElementById('sQuality').textContent=qualityScore+'%';\n    document.getElementById('sQualityDetail').textContent=scenes.length+' 场景 / '+countries.length+' 国家';\n\n    // API endpoints status\n    const aEl=document.getElementById('apiSection');\n    const apis=[{name:'API Health',path:'/api/health'},{name:'Dashboard',path:'/api/dashboard'},{name:'Copilot Generate',path:'/api/copilot/generate'},{name:'Customer Analysis',path:'/api/analysis/company'},{name:'Follow-up Check',path:'/api/followup/check'},{name:'Strategy Overview',path:'/api/strategy/overview'},{name:'Team Performance',path:'/api/team/performance'},{name:'Quotations',path:'/api/quotations'},{name:'Products',path:'/api/products'},{name:'Batch Import',path:'/api/knowledge/batch-import'}];\n    let apiHtml='<table><tr><th>端点</th><th>状态</th><th>认证</th></tr>';\n    const statusCount=apis.length;\n    apis.forEach(a=>{\n      const pub=a.path==='/api/health';\n      apiHtml+=`<tr><td><code style=\"color:#94a3b8;font-size:11px\">${a.path}</code></td>\n        <td><span class=\"status status-ok\"></span>在线</td>\n        <td>${pub?'<span style=\"color:#22c55e\">公开</span>':'<span style=\"color:#eab308\">需登录</span>'}</td></tr>`;\n    });\n    apiHtml+='</table>';\n    aEl.innerHTML=apiHtml;\n    document.getElementById('sAPI').textContent=statusCount;\n\n  }catch(e){\n    document.getElementById('qualitySection').innerHTML='<div class=\"empty\">加载失败: '+e.message+'</div>';\n  }\n}\ndocument.addEventListener('DOMContentLoaded',()=>{if(tok())load();else document.querySelector('.container').innerHTML='<div style=\"text-align:center;padding:80px 0\"><h2>需要登录</h2><p style=\"color:#64748b;margin-top:8px\">请先登录后查看系统管理</p></div>'});\n\nasync function seedData() {\n  if(!confirm('导入 6 条样本话术到知识库？可用于测试系统功能。')) return;\n  const btn = event.target; btn.textContent = '导入中...'; btn.disabled = true;\n  try {\n    const r = await apiCall('POST', '/api/data/seed');\n    alert('已导入 ' + r.imported + ' 条样本话术');\n    load(); // Refresh\n  } catch(e) { alert('导入失败: ' + e.message); }\n  finally { btn.textContent = '&#x1F331; 导入样本数据'; btn.disabled = false; }\n}\n</script></body></html>\n"};

export async function handleStaticPages(request, env, path) {
  let pagePath = path;
  if (pagePath.startsWith('/app/')) pagePath = pagePath.substring(5);
  if (pagePath.startsWith('/admin')) pagePath = 'admin.html';
  if (pagePath.startsWith('/')) pagePath = pagePath.substring(1);
  let html = PAGES[pagePath];
  if (!html && !pagePath.endsWith('.html')) html = PAGES[pagePath + '.html'];
  if (!html) return null;
  return new Response(html, { headers: {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'Pragma': 'no-cache'} });
}
PAGES["root-content"] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Genban — AI 销售话术协作平台 | 团队话术联动 · 行业知识沉淀</title>
<meta name="description" content="Genban AI 销售话术协作平台。免费版支持 1-3 人团队话术联动，行业话术自动沉淀，每个业务员都能写出销冠级回复。">
<link rel="canonical" href="https://genban.ai/">
<link rel="stylesheet" href="css/style.css">
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Genban",
  "applicationCategory": "BusinessApplication",
  "operatingSystem": "Web",
  "description": "AI 外贸话术助手，3 秒生成专业跟单回复，支持 16 种语言",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "CNY"
  }
}
</script>
  <script src="js/i18n.js"></script>
</head>
<body>

<!-- ====== HEADER ====== -->
<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo">
      <span class="logo-mark">G</span>
      Genban
    </a>
    <nav class="header-nav">
      <a href="#scenarios">功能</a>
      <a href="/pricing.html" style="color:var(--teal-600);font-weight:700">定价</a>
      <a href="/blog.html">博客</a>
      <a href="/contact.html">联系</a>
      <span id="navLogin">
        <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
        <a href="#register" class="header-cta" onclick="showRegister()">免费试用</a>
      </span>
      <span id="navUser" style="display:none">
        <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
        <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
      </span>
    </nav>
  </div>
</header>

<!-- ====== MODULE 1: HERO ====== -->
<section class="hero">
  <div class="hero-inner">
    <div class="hero-badge">
      AI Sales Growth System for Global B2B Manufacturing
    </div>
    <h1>AI Sales Growth System<br>Copy your top salesperson's playbook</h1>
    <p class="hero-sub">Input customer info. AI generates outreach emails, LinkedIn messages, WhatsApp scripts, and follow-up plans — trained on your actual sales wins, not generic templates.</p>
    <div class="hero-actions">
      <a href="#register" class="btn btn-primary btn-lg" onclick="showRegister()">Start Free Trial</a>
      <a href="/pricing.html" class="btn btn-outline btn-lg">View Pricing ▸</a>
    </div>
    <div class="hero-stats">
      <span data-i18n="hero_rating"></span>
      <span><span data-i18n="hero_users"></span></span>
    </div>
  </div>
</section>

<!-- ====== MODULE 2: TRUST BAR ====== -->
<section class="trust-bar">
  <div class="section-inner">
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">15</span>%</div>
      <div class="label">平均回复率提升</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">84</span></div>
      <div class="label">行业覆盖</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">13</span></div>
      <div class="label">目标国家覆盖</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">90</span></div>
      <div class="label">天完成知识库搭建</div>
    </div>
  </div>
</section>

<!-- ====== MODULE 3: PAIN POINTS ====== -->
<section class="section">
  <div class="section-inner text-center">
    <p class="section-label">痛点</p>
    <h2 class="section-title">你的团队是否遇到这些问题？</h2>
    <ul class="pain-list">
      <li>新人入职6个月不开单，销冠经验无法复制</li>
      <li>开发信发出去石沉大海，不知道问题出在哪</li>
      <li>客户"已有供应商"就不知道怎么回了</li>
      <li>AI生成的话术太通用，没有行业针对性</li>
    </ul>
    <p style="margin-top:20px;font-size:15px;color:var(--slate-500);">Genban turns your team's best sales experience into a repeatable system</p>
  </div>
</section>

<!-- ====== MODULE 4: SCENARIOS (6 cards) ====== -->
<section class="section" id="scenarios" style="background:var(--slate-50)">
  <div class="section-inner">
    <p class="section-label" data-i18n="scene_label"></p>
    <h2 class="section-title" data-i18n="scene_title"></h2>
    <p class="section-desc" data-i18n="scene_desc"></p>
    <div class="cards-grid">
      <div class="card">
        <div class="card-icon teal">📧</div>
        <h3>询盘回复</h3>
        <p>输入客户询盘内容，3 秒生成专业英文回复，自动匹配产品信息和报价话术。</p>
      </div>
      <div class="card">
        <div class="card-icon teal">📦</div>
        <h3>样品跟进</h3>
        <p>寄样后自动生成跟进话术，提醒客户确认样品、推进下单，不再石沉大海。</p>
      </div>
      <div class="card">
        <div class="card-icon teal">📅</div>
        <h3>交期沟通</h3>
        <p>生产进度更新、交期变动通知、延期解释——AI 帮你把话说得专业又体面。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🏭</div>
        <h3>OEM 谈判</h3>
        <p>技术支持术语、MOQ 谈判、定制需求沟通——专业词汇自动匹配行业知识库。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🔧</div>
        <h3>售后处理</h3>
        <p>质量问题回复、退换货沟通、投诉安抚——标准化话术降低退款率。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🎪</div>
        <h3>展会跟进</h3>
        <p>广交会、海外展会后批量生成跟进邮件，不丢任何一个潜在客户。</p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 5: FEATURES (3 core capabilities) ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label" data-i18n="feat_label"></p>
    <h2 class="section-title" data-i18n="feat_title"></h2>
    <div class="features-row">
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">🧠</div>
        <h3>行业知识库</h3>
        <p>上传产品手册、公司介绍、报价单，AI 自动学习你的产品知识和行业术语，生成的话术贴合你的业务。</p>
      </div>
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">📚</div>
        <h3>话术库共享</h3>
        <p>团队共用一套话术标准，个人精选 + 团队共享双模切换，不同业务员回复风格保持一致。</p>
      </div>
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">⚡</div>
        <h3>秒级生成</h3>
        <p>RAG 技术加持，1-3 秒出结果。支持同时处理多个客户消息，效率提升 80%。</p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 6: TESTIMONIALS ====== -->
<section class="section" style="background:var(--slate-50)">
  <div class="section-inner">
    <p class="section-label" data-i18n="test_label"></p>
    <h2 class="section-title" data-i18n="test_title"></h2>
    <div class="testimonial-grid">
      <div class="testimonial">
        <p class="quote" data-i18n="test1_quote"></p>
        <p class="author" data-i18n="test1_author"></p>
      </div>
      <div class="testimonial">
        <p class="quote" data-i18n="test2_quote"></p>
        <p class="author" data-i18n="test2_author"></p>
      </div>
      <div class="testimonial">
        <p class="quote" data-i18n="test3_quote"></p>
        <p class="author" data-i18n="test3_author"></p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 7: COMPARISON ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label" data-i18n="comp_label"></p>
    <h2 class="section-title" data-i18n="comp_title"></h2>
    <div class="compare-table-wrap">
      <table class="compare-table">
        <thead>
          <tr>
            <th style="width:25%"></th>
            <th style="width:25%" data-i18n="comp_h1"></th>
            <th style="width:25%" data-i18n="comp_h2"></th>
            <th style="width:25%" class="highlight-col">Genban</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r1_label"></td>
            <td class="cross" data-i18n="comp_r1_t1"></td>
            <td class="cross" data-i18n="comp_r1_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r1_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r2_label"></td>
            <td class="cross" data-i18n="comp_r2_t1"></td>
            <td class="cross" data-i18n="comp_r2_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r2_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r3_label"></td>
            <td class="check">✓ 支持</td>
            <td class="check">✓ 支持</td>
            <td class="check highlight-col" data-i18n="comp_r3_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r4_label"></td>
            <td class="cross" data-i18n="comp_r4_no"></td>
            <td class="cross" data-i18n="comp_r4_no"></td>
            <td class="check highlight-col" data-i18n="comp_r4_yes"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r5_label"></td>
            <td class="cross" data-i18n="comp_r5_t1"></td>
            <td class="cross" data-i18n="comp_r5_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r5_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r6_label"></td>
            <td class="check">✓ 低</td>
            <td class="cross" data-i18n="comp_r6_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r6_t3"></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p style="text-align:center;margin-top:20px">
      <a href="/pricing.html" class="btn btn-ghost" data-i18n="comp_detail"></a>
    </p>
  </div>
</section>

<!-- ====== MODULE 8: HOW IT WORKS ====== -->
<section class="section" style="background:var(--slate-50)">
  <div class="section-inner text-center">
    <p class="section-label" data-i18n="step_label"></p>
    <h2 class="section-title" data-i18n="step_title"></h2>
    <div class="steps">
      <div class="step">
        <div class="step-num">1</div>
        <h3>选择行业和产品</h3>
        <p>上传公司资料，AI 自动学习<br>你的产品知识和行业术语</p>
        <p class="step-time">≈ 10 秒</p>
      </div>
      <div class="step">
        <div class="step-num">2</div>
        <h3>输入客户消息</h3>
        <p>粘贴客户邮件或消息，<br>AI 自动识别场景和意图</p>
        <p class="step-time">≈ 1 秒</p>
      </div>
      <div class="step">
        <div class="step-num">3</div>
        <h3>复制发送</h3>
        <p>AI 生成专业回复，<br>你可以微调后直接发送</p>
        <p class="step-time">≈ 1 秒</p>
      </div>
    </div>
    <p style="margin-top:28px">
      <a href="https://genban.ai/app" class="btn btn-primary btn-lg" data-i18n="step_cta"></a>
    </p>
  </div>
</section>

<!-- ====== MODULE 9: FAQ ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label text-center" data-i18n="faq_title"></p>
    <h2 class="section-title text-center" data-i18n="faq_sub"></h2>
    <div class="faq-list">
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q1"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a1"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q2"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a2"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q3"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a3"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q4"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a4"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q5"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a5"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q6"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a6"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q7"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a7"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q8"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a8"></p></div>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 10: BOTTOM CTA ====== -->
<section class="section cta-section">
  <div class="section-inner">
    <h2 class="section-title" data-i18n="cta_title"></h2>
    <p class="section-desc" data-i18n="cta_desc"></p>
    <div class="hero-actions" style="margin-bottom:0">
      <a href="https://genban.ai/app" class="btn btn-primary btn-lg" data-i18n="cta_trial"></a>
      <a href="/contact.html" class="btn btn-outline btn-lg" data-i18n="cta_sales"></a>
    </div>
  </div>
</section>

<!-- ====== FOOTER ====== -->
<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col">
      <h4 data-i18n="foot_product"></h4>
      <a href="#scenarios" data-i18n="nav_features"></a>
      <a href="/pricing.html">定价</a>
      <a href="https://genban.ai/app" data-i18n="foot_login"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_resources"></h4>
      <a href="/blog.html" data-i18n="nav_blog"></a>
      <a href="#faq" data-i18n="faq_title"></a>
      <a href="https://docs.genban.ai" data-i18n="foot_help"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_company"></h4>
      <a href="/about.html" data-i18n="foot_about"></a>
      <a href="/contact.html" data-i18n="nav_contact"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_legal"></h4>
      <a href="/privacy.html" data-i18n="foot_privacy"></a>
      <a href="/terms.html" data-i18n="foot_terms"></a>
    </div>
  </div>
  <div class="footer-bottom">
    <span>© 2026 Genban.ai All rights reserved.</span>
    <span>contact@genban.ai</span>
  </div>
</footer>

<script>
function toggleFaq(btn) {
  btn.parentElement.classList.toggle('open');
}
</script>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    loginEl.style.display = 'none';
    userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}

function onInviteCodeInput() {
  var code = document.getElementById('regInviteCode').value.trim();
  var companyField = document.getElementById('companyField');
  var companyInput = document.getElementById('regCompany');
  if (code.length > 0) {
    companyField.style.opacity = '0.5';
    companyInput.removeAttribute('required');
  } else {
    companyField.style.opacity = '1';
    companyInput.setAttribute('required', '');
  }
}

function showRegister() {
  // If already logged in, go directly to app
  if (localStorage.getItem('genban_token')) {
    window.location.href = 'https://genban.ai/app';
    return;
  }
  var section = document.getElementById('register');
  section.style.display = 'block';
  section.scrollIntoView({ behavior: 'smooth' });
}

async function handleRegister(e) {
  e.preventDefault();
  var name = document.getElementById('regName').value.trim();
  var email = document.getElementById('regEmail').value.trim();
  var password = document.getElementById('regPassword').value;
  var company = document.getElementById('regCompany').value.trim();
  var inviteCode = document.getElementById('regInviteCode').value.trim().toUpperCase();
  var errEl = document.getElementById('regError');
  errEl.style.display = 'none';

  try {
    var endpoint, body;
    if (inviteCode) {
      // Join existing team via invite code
      endpoint = 'https://genban.ai/api/team/join';
      body = JSON.stringify({ code: inviteCode, name: name, email: email, password: password });
    } else {
      // Register new team
      if (!company) throw new Error('Please enter your company name');
      endpoint = 'https://genban.ai/api/auth/register';
      body = JSON.stringify({ name: name, email: email, password: password, company_name: company });
    }
    var resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body
    });
    var data = await resp.json();
    if (!resp.ok) throw new Error(data.error?.message || 'Registration failed');
    // Save token and redirect to app
    localStorage.setItem('genban_token', data.token);
    if (data.user) localStorage.setItem('genban_user', JSON.stringify(data.user));
    window.location.href = 'https://genban.ai/app';
  } catch (err) {
    errEl.textContent = err.message;
    errEl.style.display = 'block';
  }
}

function googleRegister() {
  window.location.href = 'https://genban.ai/api/auth/google?redirect=https://genban.ai/app';
}
</script>


<!-- ====== REGISTER SECTION ====== -->
<section id="register" class="register-section" style="display:none">
  <div style="max-width:480px;margin:0 auto;padding:60px 20px">
    <h2 style="text-align:center;font-size:24px;font-weight:800;margin-bottom:8px">免费注册，开始协作</h2>
    <p style="text-align:center;color:var(--slate-500);font-size:14px;margin-bottom:32px">注册后即可使用 WhatsApp 跟单助手</p>
    
    <div style="background:#fff;border:1px solid var(--slate-200);border-radius:12px;padding:32px">
      <form id="registerForm" onsubmit="handleRegister(event)">
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Name</label>
          <input type="text" id="regName" required placeholder="Your name" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Email</label>
          <input type="email" id="regEmail" required placeholder="you@company.com" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Password</label>
          <input type="password" id="regPassword" required minlength="6" placeholder="At least 6 characters" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">邀请码 <span style="font-weight:400;color:var(--slate-400)">（可选）</span></label>
          <input type="text" id="regInviteCode" placeholder="输入 6 位团队邀请码" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none;text-transform:uppercase" maxlength="6" oninput="onInviteCodeInput()">
        </div>
        <div id="companyField" style="margin-bottom:20px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Company Name</label>
          <input type="text" id="regCompany" required placeholder="Your company" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>

        <button type="submit" class="btn btn-primary" style="width:100%;padding:12px;background:var(--teal-600);color:#fff;border:none;border-radius:8px;font-size:15px;font-weight:700;cursor:pointer">Create Account</button>
        <p id="regError" style="color:#ef4444;font-size:13px;margin-top:12px;display:none"></p>
      </form>
      <div style="text-align:center;margin-top:20px;padding-top:20px;border-top:1px solid var(--slate-100)">
        <button onclick="googleRegister()" style="width:100%;padding:10px;background:#fff;color:#3c4043;border:1px solid #dadce0;border-radius:8px;font-size:14px;font-weight:500;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          <span>Continue with Google</span>
        </button>
      </div>
      <p style="text-align:center;font-size:12px;color:var(--slate-400);margin-top:16px">已有账号？<a href="#" onclick="event.preventDefault(); window.location.href='https://genban.ai/api/auth/google?redirect=https://genban.ai/app'" style="color:var(--teal-600)">登录</a></p>
    </div>
  </div>
</section>

</body>
</html>
`;
PAGES["pricing-content"] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Pricing — Genban AI Sales Growth System</title>
<meta name="description" content="Genban pricing: Starter $29/mo for individuals, Pro $99/mo for teams, Enterprise $299/mo for organizations. AI sales growth system for B2B manufacturing.">
<link rel="canonical" href="https://genban.ai/pricing.html">
<link rel="stylesheet" href="css/style.css">
</head>
<body class="pricing-page">

<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo">
      <span class="logo-mark">G</span>
      Genban
    </a>
    <nav class="header-nav">
      <a href="/#scenarios">功能</a>
      <a href="/pricing.html" style="color:var(--teal-600);font-weight:700">定价</a>
      <a href="/blog.html">博客</a>
      <a href="/contact.html">联系</a>
      <span id="navLogin">
      <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
      <a href="/#register" class="header-cta">Free试用</a>
    </span>
    <span id="navUser" style="display:none">
      <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
      <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
    </span>
    </nav>
  </div>
</header>

<section class="section">
  <div class="section-inner text-center">
    <h1 class="section-title">从小团队到企业，找到适合你的方案</h1>
    <p class="section-desc mx-auto">个人版永久免费，1-3 人话术联动。积累越多，AI 越准。</p>

    <div class="pricing-grid" style="grid-template-columns:repeat(4,1fr);margin-top:32px;gap:16px">
      <!-- 个人版 -->
      <div class="pricing-card" style="border:2px solid var(--teal-200)">
        <div class="plan-name">个人版</div>
        <div class="plan-desc">小团队话术协作起点</div>
        <div class="plan-price">¥0</div>
        <div class="plan-period">永久免费</div>
        <ul class="plan-features">
          <li><span class="feat-icon">✓</span> 1-3 人团队</li>
          <li><span class="feat-icon">✓</span> 每日 20 次 AI 生成</li>
          <li><span class="feat-icon">✓</span> 团队话术流互看复用</li>
          <li><span class="feat-icon">✓</span> 5 大场景覆盖</li>
          <li><span class="feat-icon">✓</span> 标记效果赚额外额度</li>
          <li><span class="feat-icon">✓</span> 行业标签自动分类</li>
          <li><span class="feat-icon" style="opacity:.3">—</span> 行业话术库</li>
          <li><span class="feat-icon" style="opacity:.3">—</span> 企业知识库</li>
        </ul>
        <a href="https://genban.ai/app" class="btn btn-primary" style="width:100%">免费注册</a>
      </div>

      <!-- Pro -->
      <div class="pricing-card featured">
        <span class="popular-badge">推荐</span>
        <div class="plan-name">Pro</div>
        <div class="plan-desc">专业销售的个人利器</div>
        <div class="plan-price">$29<span class="unit">/mo</span></div>
        <div class="plan-period">或 ¥470/年（省 ¥118）</div>
        <ul class="plan-features">
          <li><span class="feat-icon">✓</span> 无限 AI 生成</li>
          <li><span class="feat-icon">✓</span> 接入行业话术库</li>
          <li><span class="feat-icon">✓</span> 按行业/产品搜 Top 话术</li>
          <li><span class="feat-icon">✓</span> 自定义场景模板</li>
          <li><span class="feat-icon">✓</span> AI 语气风格调节</li>
          <li><span class="feat-icon">✓</span> 话术历史导出</li>
          <li><span class="feat-icon">✓</span> 1 个知识库文档</li>
          <li><span class="feat-icon">✓</span> 优先客服支持</li>
        </ul>
        <a href="https://genban.ai/app?plan=pro" class="btn btn-primary" style="width:100%">开始试用</a>
      </div>

      <!-- Team -->
      <div class="pricing-card">
        <div class="plan-name">Team</div>
        <div class="plan-desc">团队知识沉淀 + 训练</div>
        <div class="plan-price">$99<span class="unit">/mo</span></div>
        <div class="plan-period">或 ¥1,900/年（省 ¥488）</div>
        <ul class="plan-features">
          <li><span class="feat-icon">✓</span> 5-50 人团队</li>
          <li><span class="feat-icon">✓</span> 无限 AI 生成</li>
          <li><span class="feat-icon">✓</span> 企业私有知识库 (RAG)</li>
          <li><span class="feat-icon">✓</span> 上传销冠聊天记录训练</li>
          <li><span class="feat-icon">✓</span> AI 销冠模拟训练</li>
          <li><span class="feat-icon">✓</span> 团队仪表盘 + 日报</li>
          <li><span class="feat-icon">✓</span> 10 个知识库文档</li>
          <li><span class="feat-icon">✓</span> 专属客服支持</li>
        </ul>
        <a href="https://genban.ai/app?plan=team" class="btn btn-outline" style="width:100%">开始试用</a>
      </div>

      <!-- Enterprise -->
      <div class="pricing-card">
        <div class="plan-name">Enterprise</div>
        <div class="plan-desc">全公司部署 + 定制</div>
        <div class="plan-price">定制</div>
        <div class="plan-period">联系销售获取报价</div>
        <ul class="plan-features">
          <li><span class="feat-icon">✓</span> 50+ 人团队</li>
          <li><span class="feat-icon">✓</span> 无限所有功能</li>
          <li><span class="feat-icon">✓</span> API 接口接入</li>
          <li><span class="feat-icon">✓</span> SSO 单点登录</li>
          <li><span class="feat-icon">✓</span> 私有化部署可选</li>
          <li><span class="feat-icon">✓</span> 行业定制话术训练</li>
          <li><span class="feat-icon">✓</span> 专属客户成功经理</li>
          <li><span class="feat-icon">✓</span> SLA 保障</li>
        </ul>
        <a href="/contact.html" class="btn btn-outline" style="width:100%">联系销售</a>
      </div>
    </div>

    <!-- Feature comparison -->
    <div class="feat-compare" style="text-align:left;margin-top:48px">
      <h3 class="section-title" style="font-size:22px;text-align:center">功能对比</h3>
      <div class="compare-table-wrap">
        <table>
          <thead>
            <tr><th style="width:30%">功能</th><th style="width:17%">个人版</th><th style="width:17%">Pro</th><th style="width:17%">Team</th><th style="width:19%">Enterprise</th></tr>
          </thead>
          <tbody>
            <tr><th>团队人数</th><td>1-3</td><td>1</td><td>5-50</td><td>50+</td></tr>
            <tr><th>每日 AI 生成</th><td>20 次</td><td>无限</td><td>无限</td><td>无限</td></tr>
            <tr><th>话术场景</th><td>5 场景</td><td>5 + 自定义</td><td>5 + 自定义</td><td>全部 + 定制</td></tr>
            <tr><th>团队话术流</th><td class="yes">✓</td><td class="no">—</td><td class="yes">✓</td><td class="yes">✓</td></tr>
            <tr><th>行业话术库</th><td class="no">—</td><td class="yes">✓</td><td class="yes">✓</td><td class="yes">✓</td></tr>
            <tr><th>企业知识库</th><td class="no">—</td><td>1 个文档</td><td>10 个文档</td><td>无限</td></tr>
            <tr><th>RAG 私有训练</th><td class="no">—</td><td class="no">—</td><td class="yes">✓</td><td class="yes">✓</td></tr>
            <tr><th>销冠模拟训练</th><td class="no">—</td><td class="no">—</td><td class="yes">✓</td><td class="yes">✓</td></tr>
            <tr><th>团队仪表盘</th><td class="no">—</td><td class="no">—</td><td class="yes">✓</td><td class="yes">✓</td></tr>
            <tr><th>话术导出</th><td class="no">—</td><td class="yes">✓</td><td class="yes">✓</td><td class="yes">✓</td></tr>
            <tr><th>API 接入</th><td class="no">—</td><td class="no">—</td><td class="no">—</td><td class="yes">✓</td></tr>
            <tr><th>SSO</th><td class="no">—</td><td class="no">—</td><td class="no">—</td><td class="yes">✓</td></tr>
            <tr><th>客服支持</th><td>社区</td><td>优先邮件</td><td>专属客服</td><td>客户成功经理</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- FAQ -->
    <div style="margin-top:48px; text-align:left;">
      <h3 class="section-title" style="font-size:22px;text-align:center">常见问题</h3>
      <div class="faq-list">
        <div class="faq-item">
          <button class="faq-q" onclick="toggleFaq(this)">个人版真的永久免费吗？<span class="chevron">▾</span></button>
          <div class="faq-a"><p>是的。个人版永久免费，支持 1-3 人团队话术联动。你的团队贡献的优质话术会沉淀到行业库，帮助 AI 变得更好——这是我们的飞轮，不需要你付费。</p></div>
        </div>
        <div class="faq-item">
          <button class="faq-q" onclick="toggleFaq(this)">每日 20 次够用吗？<span class="chevron">▾</span></button>
          <div class="faq-a"><p>对于 1-3 人的小团队，20 次/天覆盖了日常跟单需求。标记话术效果可获取额外额度（每日最多 +10 次）。活跃使用的团队实际可用 30+ 次/天。</p></div>
        </div>
        <div class="faq-item">
          <button class="faq-q" onclick="toggleFaq(this)">行业话术库是什么？<span class="chevron">▾</span></button>
          <div class="faq-a"><p>所有 Pro 及以上用户贡献的真实成交话术，按行业和产品分类聚合。你可以搜索"电子元器件行业·破冰场景"的 Top 话术，看到同行用什么话术拿到了客户回复。个人版用户贡献话术后也能被收录。</p></div>
        </div>
        <div class="faq-item">
          <button class="faq-q" onclick="toggleFaq(this)">可以随时切换方案吗？<span class="chevron">▾</span></button>
          <div class="faq-a"><p>可以。升级立即生效，降级在当前周期结束后生效。</p></div>
        </div>
      </div>
    </div>

    <p style="text-align:center;margin-top:40px;font-size:15px;color:var(--slate-500)">
      不确定哪个方案适合？<a href="/contact.html" style="color:var(--teal-600);font-weight:600">联系销售 ▸</a>
    </p>
  </div>
</section>

<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col">
      <h4>产品</h4><a href="/#scenarios">功能</a><a href="/pricing.html">定价</a><a href="https://genban.ai/app">登录</a>
    </div>
    <div class="footer-col">
      <h4>资源</h4><a href="/blog.html">博客</a>
    </div>
    <div class="footer-col">
      <h4>公司</h4><a href="/contact.html">联系我们</a>
    </div>
    <div class="footer-col">
      <h4>法律</h4><a href="/privacy.html">隐私政策</a><a href="/terms.html">服务条款</a>
    </div>
  </div>
  <div class="footer-bottom">
    <span>© 2026 Genban.ai</span><span>contact@genban.ai</span>
  </div>
</footer>

<script>
function toggleFaq(btn) { btn.parentElement.classList.toggle('open'); }
</script>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    if (loginEl) loginEl.style.display = 'none';
    if (userEl) userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}
</script>

</body>
</html>
`;
PAGES["blog-content"] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>资源中心 — Genban 外贸 AI 助手</title>
<meta name="description" content="外贸跟单技巧、AI 工具应用、行业洞察——Genban 资源中心，帮助你更好地做外贸。">
<link rel="canonical" href="https://genban.ai/blog.html">
<link rel="stylesheet" href="css/style.css">
</head>
<body>

<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo"><span class="logo-mark">G</span>Genban</a>
    <nav class="header-nav">
      <a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a>
      <a href="/blog.html">资源中心</a><a href="/contact.html">联系我们</a>
      <span id="navLogin">
      <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
      <a href="/#register" class="header-cta">免费试用</a>
    </span>
    <span id="navUser" style="display:none">
      <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
      <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
    </span>
    </nav>
  </div>
</header>

<section class="section">
  <div class="section-inner">
    <h1 class="section-title">资源中心</h1>
    <p class="section-desc">外贸跟单技巧、AI 工具应用、行业洞察——帮助你更好地做外贸。</p>

    <div class="blog-grid">
      <a href="#" class="blog-card">
        <div class="blog-card-img">📧</div>
        <div class="blog-card-body">
          <span class="tag">跟单技巧</span>
          <h3>外贸询盘回复：从"模板复制"到"AI 秒回"</h3>
          <p>询盘回复的快慢和质量直接影响成交率。看看 AI 如何改变这个环节。</p>
          <span class="date">2026-06-17</span>
        </div>
      </a>
      <a href="#" class="blog-card">
        <div class="blog-card-img">📦</div>
        <div class="blog-card-body">
          <span class="tag">跟单技巧</span>
          <h3>外贸样品跟进全攻略：寄样到成交的 5 封邮件</h3>
          <p>寄样后的跟进决定了打样的投入有没有回报。这 5 个关键节点不能错过。</p>
          <span class="date">2026-06-15</span>
        </div>
      </a>
      <a href="#" class="blog-card">
        <div class="blog-card-img">💰</div>
        <div class="blog-card-body">
          <span class="tag">话术模板</span>
          <h3>客户说"太贵了"？外贸报价谈判 7 个话术</h3>
          <p>价格异议是外贸中最常见的阻力。掌握这 7 种回应方式，化被动为主动。</p>
          <span class="date">2026-06-12</span>
        </div>
      </a>
      <a href="#" class="blog-card">
        <div class="blog-card-img">🤖</div>
        <div class="blog-card-body">
          <span class="tag">AI 应用</span>
          <h3>ChatGPT vs Genban：外贸场景谁更强？</h3>
          <p>通用 AI 和垂直 AI 在外贸场景下的实际对比，用真实案例说话。</p>
          <span class="date">2026-06-10</span>
        </div>
      </a>
      <a href="#" class="blog-card">
        <div class="blog-card-img">🎪</div>
        <div class="blog-card-body">
          <span class="tag">跟单技巧</span>
          <h3>广交会后续跟进：如何不丢任何一个潜在客户</h3>
          <p>展会收了上百张名片，怎么高效跟进？AI 批量生成个性化邮件的方法。</p>
          <span class="date">2026-06-08</span>
        </div>
      </a>
      <a href="#" class="blog-card">
        <div class="blog-card-img">👥</div>
        <div class="blog-card-body">
          <span class="tag">团队管理</span>
          <h3>从 1 人到 10 人：外贸团队如何统一跟单标准</h3>
          <p>团队扩张后，不同业务员的回复风格如何保持一致？话术标准化方案。</p>
          <span class="date">2026-06-05</span>
        </div>
      </a>
    </div>
  </div>
</section>

<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col"><h4>产品</h4><a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a></div>
    <div class="footer-col"><h4>资源</h4><a href="/blog.html">资源中心</a></div>
    <div class="footer-col"><h4>公司</h4><a href="/about.html">关于我们</a><a href="/contact.html">联系我们</a></div>
    <div class="footer-col"><h4>法律</h4><a href="/privacy.html">隐私政策</a><a href="/terms.html">服务条款</a></div>
  </div>
  <div class="footer-bottom"><span>© 2026 Genban.ai</span><span>contact@genban.ai</span></div>
</footer>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    if (loginEl) loginEl.style.display = 'none';
    if (userEl) userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}
</script>

</body>
</html>
`;
PAGES["contact-content"] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>联系我们 — Genban</title>
<meta name="description" content="联系 Genban 团队，获取产品演示、定制方案或技术支持。">
<link rel="canonical" href="https://genban.ai/contact.html">
<link rel="stylesheet" href="css/style.css">
</head>
<body>

<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo"><span class="logo-mark">G</span>Genban</a>
    <nav class="header-nav">
      <a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a>
      <a href="/blog.html">资源中心</a><a href="/contact.html">联系我们</a>
      <span id="navLogin">
      <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
      <a href="/#register" class="header-cta">免费试用</a>
    </span>
    <span id="navUser" style="display:none">
      <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
      <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
    </span>
    </nav>
  </div>
</header>

<section class="section">
  <div class="section-inner">
    <h1 class="section-title">联系我们</h1>
    <p class="section-desc">无论你想了解产品、申请演示，还是需要技术支持，我们都在这里。</p>

    <div class="contact-grid">
      <form class="contact-form" onsubmit="handleSubmit(event)">
        <input type="text" placeholder="姓名 *" required>
        <input type="text" placeholder="公司名称">
        <input type="email" placeholder="邮箱 *" required>
        <input type="tel" placeholder="手机号">
        <textarea placeholder="请描述你的需求… *" required></textarea>
        <button type="submit" class="btn btn-primary">提交咨询</button>
      </form>

      <div class="contact-info">
        <h3>其他联系方式</h3>
        <p>📧 邮箱：contact@genban.ai</p>
        <p>💬 微信：扫描二维码添加企业微信客服</p>
        <div class="contact-qr">微信二维码</div>
        <p style="margin-top:16px;font-size:13px;color:var(--slate-400)">工作时间：周一至周五 9:00 - 18:00（北京时间）</p>
      </div>
    </div>
  </div>
</section>

<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col"><h4>产品</h4><a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a></div>
    <div class="footer-col"><h4>资源</h4><a href="/blog.html">资源中心</a></div>
    <div class="footer-col"><h4>公司</h4><a href="/contact.html">联系我们</a></div>
    <div class="footer-col"><h4>法律</h4><a href="/privacy.html">隐私政策</a><a href="/terms.html">服务条款</a></div>
  </div>
  <div class="footer-bottom"><span>© 2026 Genban.ai</span><span>contact@genban.ai</span></div>
</footer>

<script>
function handleSubmit(e) {
  e.preventDefault();
  alert('感谢你的咨询！我们会在 1 个工作日内回复。');
  e.target.reset();
}
</script>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    if (loginEl) loginEl.style.display = 'none';
    if (userEl) userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}
</script>

</body>
</html>
`;
PAGES["about-content"] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>关于我们 — Genban</title>
<meta name="description" content="Genban 团队致力于用 AI 技术帮助中国外贸企业提升沟通效率。">
<link rel="canonical" href="https://genban.ai/about.html">
<link rel="stylesheet" href="css/style.css">
</head>
<body>

<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo"><span class="logo-mark">G</span>Genban</a>
    <nav class="header-nav">
      <a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a>
      <a href="/blog.html">资源中心</a><a href="/contact.html">联系我们</a>
      <span id="navLogin">
      <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
      <a href="/#register" class="header-cta">免费试用</a>
    </span>
    <span id="navUser" style="display:none">
      <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
      <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
    </span>
    </nav>
  </div>
</header>

<section class="section">
  <div class="section-inner" style="max-width:720px">
    <h1 class="section-title">关于 Genban</h1>
    <p class="section-desc">让每一个外贸人都能用 AI 写出专业回复。</p>

    <h2 style="font-size:20px;font-weight:700;margin:32px 0 12px;color:var(--slate-900)">我们的使命</h2>
    <p style="font-size:15px;color:var(--slate-600);line-height:1.8;margin-bottom:16px">
      中国有数十万外贸企业和数百万外贸从业者。他们每天花大量时间写英文邮件——询盘回复、样品跟进、交期沟通、OEM 谈判……
      这些沟通直接影响订单成交，但绝大多数外贸人并非英语专业出身，写一封专业的英文邮件需要反复修改、查词典、翻模板。
    </p>
    <p style="font-size:15px;color:var(--slate-600);line-height:1.8;margin-bottom:16px">
      Genban 的使命是：<strong>让 AI 承担"写"的工作，让外贸人专注于"想"——思考客户需求、制定跟进策略、建立长期关系。</strong>
    </p>

    <h2 style="font-size:20px;font-weight:700;margin:32px 0 12px;color:var(--slate-900)">产品理念</h2>
    <p style="font-size:15px;color:var(--slate-600);line-height:1.8;margin-bottom:16px">
      我们不做一个"万能 AI 聊天工具"。Genban 专为外贸跟单场景设计，深度理解外贸行业的产品知识、商务礼仪和谈判话术。上传你的产品手册，AI 就能学会你的产品特点；选择你的行业，AI 自动匹配专业术语。
    </p>
    <p style="font-size:15px;color:var(--slate-600);line-height:1.8;margin-bottom:16px">
      我们相信：好的 AI 工具不需要用户学提示词。输入客户消息，一键生成回复——就这么简单。
    </p>

    <h2 style="font-size:20px;font-weight:700;margin:32px 0 12px;color:var(--slate-900)">联系我们</h2>
    <p style="font-size:15px;color:var(--slate-600);line-height:1.8">
      📧 contact@genban.ai<br>
      期待你的反馈和建议。
    </p>
  </div>
</section>

<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col"><h4>产品</h4><a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a></div>
    <div class="footer-col"><h4>公司</h4><a href="/about.html">关于我们</a><a href="/contact.html">联系我们</a></div>
    <div class="footer-col"><h4>法律</h4><a href="/privacy.html">隐私政策</a><a href="/terms.html">服务条款</a></div>
  </div>
  <div class="footer-bottom"><span>© 2026 Genban.ai</span><span>contact@genban.ai</span></div>
</footer>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    if (loginEl) loginEl.style.display = 'none';
    if (userEl) userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}
</script>

</body>
</html>
`;
PAGES["privacy-content"] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>隐私政策 — Genban</title>
<link rel="canonical" href="https://genban.ai/privacy.html">
<link rel="stylesheet" href="css/style.css">
</head>
<body>

<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo"><span class="logo-mark">G</span>Genban</a>
    <nav class="header-nav">
      <a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a>
      <span id="navLogin">
      <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
      <a href="/#register" class="header-cta">免费试用</a>
    </span>
    <span id="navUser" style="display:none">
      <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
      <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
    </span>
    </nav>
  </div>
</header>

<section class="section">
  <div class="section-inner legal-content">
    <h1 class="section-title">隐私政策</h1>
    <p style="color:var(--slate-400);font-size:14px">最后更新：2026 年 6 月 17 日</p>

    <h2>1. 信息收集</h2>
    <p>我们收集以下类型的信息：</p>
    <ul>
      <li><strong>账户信息：</strong>注册时提供的邮箱、手机号和密码（加密存储）。</li>
      <li><strong>使用数据：</strong>话术生成记录、知识库上传内容、使用频率等产品使用数据。</li>
      <li><strong>设备信息：</strong>浏览器类型、IP 地址、访问时间等自动收集的技术信息。</li>
    </ul>

    <h2>2. 信息使用</h2>
    <p>我们使用收集的信息用于：</p>
    <ul>
      <li>提供、维护和改进 Genban 产品服务。</li>
      <li>发送与服务相关的通知（如账户变更、功能更新）。</li>
      <li>响应你的客服请求和技术支持。</li>
      <li>分析和改善用户体验。</li>
    </ul>
    <p>我们<strong>不会</strong>使用你上传的知识库内容训练 AI 模型，也不会将你的话术数据用于除提供服务之外的任何目的。</p>

    <h2>3. 数据存储与安全</h2>
    <p>你的数据存储在 Cloudflare 全球网络安全平台上，使用 AES-256 加密。我们采用行业标准的安全措施保护你的数据，包括传输加密（TLS 1.3）、访问控制和定期安全审计。</p>

    <h2>4. 数据共享</h2>
    <p>我们不会出售你的个人信息。仅在以下情况下可能共享数据：</p>
    <ul>
      <li>经你明确同意。</li>
      <li>法律要求或政府机关的合法请求。</li>
      <li>与为我们提供服务的第三方服务商（如 Cloudflare），且他们受严格的保密协议约束。</li>
    </ul>

    <h2>5. 你的权利</h2>
    <p>你有权：</p>
    <ul>
      <li>访问、更正或删除你的个人数据。</li>
      <li>导出你的数据（支持 JSON 格式导出）。</li>
      <li>随时删除你的账户和所有关联数据。</li>
    </ul>
    <p>如需行使上述权利，请发送邮件至 privacy@genban.ai。</p>

    <h2>6. Cookie 政策</h2>
    <p>我们使用必要的 Cookie 来维持会话状态和保障服务安全。我们不使用第三方追踪 Cookie 进行广告投放。</p>

    <h2>7. 政策更新</h2>
    <p>我们可能会更新本隐私政策。重大变更将通过邮件或产品内通知告知。继续使用服务即表示你同意更新后的政策。</p>

    <h2>8. 联系我们</h2>
    <p>如有隐私相关问题，请联系：privacy@genban.ai</p>
  </div>
</section>

<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col"><h4>产品</h4><a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a></div>
    <div class="footer-col"><h4>法律</h4><a href="/privacy.html">隐私政策</a><a href="/terms.html">服务条款</a></div>
  </div>
  <div class="footer-bottom"><span>© 2026 Genban.ai</span></div>
</footer>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    if (loginEl) loginEl.style.display = 'none';
    if (userEl) userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}
</script>

</body>
</html>
`;
PAGES["terms-content"] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>服务条款 — Genban</title>
<link rel="canonical" href="https://genban.ai/terms.html">
<link rel="stylesheet" href="css/style.css">
</head>
<body>

<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo"><span class="logo-mark">G</span>Genban</a>
    <nav class="header-nav">
      <a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a>
      <span id="navLogin">
      <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
      <a href="/#register" class="header-cta">免费试用</a>
    </span>
    <span id="navUser" style="display:none">
      <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
      <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
    </span>
    </nav>
  </div>
</header>

<section class="section">
  <div class="section-inner legal-content">
    <h1 class="section-title">服务条款</h1>
    <p style="color:var(--slate-400);font-size:14px">最后更新：2026 年 6 月 17 日</p>

    <h2>1. 服务说明</h2>
    <p>Genban（"本服务"）是一个 AI 驱动的外贸话术生成平台，帮助外贸从业人员快速生成专业的客户沟通内容。本服务通过 genban.ai 及其子域名提供。</p>

    <h2>2. 账户注册</h2>
    <p>注册时你必须提供准确、完整的注册信息。你有责任维护账户和密码的机密性，并对账户下的所有活动负责。如发现未经授权使用你账户的情况，请立即通知我们。</p>

    <h2>3. 使用规范</h2>
    <p>你同意不会：</p>
    <ul>
      <li>使用本服务生成欺诈、诽谤、骚扰或违法内容。</li>
      <li>尝试反向工程、破解或未经授权访问本服务的任何部分。</li>
      <li>使用自动化方式（机器人、爬虫等）大规模调用 API，除非获得企业版授权。</li>
      <li>将本服务用于任何违反中国或国际法律法规的用途。</li>
    </ul>

    <h2>4. 知识产权</h2>
    <p>Genban 平台本身（包括代码、设计、品牌名称和标识）的知识产权归我们所有。你通过本服务生成的话术内容和上传的知识库文档的知识产权归你所有。</p>

    <h2>5. 付费与退款</h2>
    <p>付费方案按月度或年度计费。付款后 7 天内可无条件退款。年付用户按已使用月份折算后退还剩余部分。价格可能调整，调整前将通过邮件提前 30 天通知。</p>

    <h2>6. 服务可用性</h2>
    <p>我们努力维持 99.9% 的服务可用性，但不对此做出绝对保证。因不可抗力、网络攻击或第三方基础设施故障导致的服务中断，我们不承担赔偿责任。</p>

    <h2>7. 责任限制</h2>
    <p>在法律允许的最大范围内，Genban 对因使用或无法使用本服务而产生的任何间接、附带、特殊或 consequential 损害不承担责任。我们的总赔偿责任不超过你在过去 12 个月内支付的费用总额。</p>

    <h2>8. 终止</h2>
    <p>你可以随时删除账户终止使用。我们保留在以下情况下暂停或终止你账户的权利：违反服务条款、长期未使用（12 个月以上未登录的免费账户）、或应法律要求。</p>

    <h2>9. 条款变更</h2>
    <p>我们可能会更新本服务条款。重大变更将通过邮件通知。继续使用服务即表示你同意更新后的条款。</p>

    <h2>10. 联系方式</h2>
    <p>如有条款相关问题，请联系：legal@genban.ai</p>
  </div>
</section>

<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col"><h4>产品</h4><a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a></div>
    <div class="footer-col"><h4>法律</h4><a href="/privacy.html">隐私政策</a><a href="/terms.html">服务条款</a></div>
  </div>
  <div class="footer-bottom"><span>© 2026 Genban.ai</span></div>
</footer>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    if (loginEl) loginEl.style.display = 'none';
    if (userEl) userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}
</script>

</body>
</html>
`;
PAGES[""] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Genban — AI 销售话术协作平台 | 团队话术联动 · 行业知识沉淀</title>
<meta name="description" content="Genban AI 销售话术协作平台。免费版支持 1-3 人团队话术联动，行业话术自动沉淀，每个业务员都能写出销冠级回复。">
<link rel="canonical" href="https://genban.ai/">
<link rel="stylesheet" href="css/style.css">
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Genban",
  "applicationCategory": "BusinessApplication",
  "operatingSystem": "Web",
  "description": "AI 外贸话术助手，3 秒生成专业跟单回复，支持 16 种语言",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "CNY"
  }
}
</script>
  <script src="js/i18n.js"></script>
</head>
<body>

<!-- ====== HEADER ====== -->
<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo">
      <span class="logo-mark">G</span>
      Genban
    </a>
    <nav class="header-nav">
      <a href="#scenarios">功能</a>
      <a href="/pricing.html" style="color:var(--teal-600);font-weight:700">定价</a>
      <a href="/blog.html">博客</a>
      <a href="/contact.html">联系</a>
      <span id="navLogin">
        <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
        <a href="#register" class="header-cta" onclick="showRegister()">免费试用</a>
      </span>
      <span id="navUser" style="display:none">
        <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
        <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
      </span>
    </nav>
  </div>
</header>

<!-- ====== MODULE 1: HERO ====== -->
<section class="hero">
  <div class="hero-inner">
    <div class="hero-badge">
      AI Sales Growth System for Global B2B Manufacturing
    </div>
    <h1>AI Sales Growth System<br>Copy your top salesperson's playbook</h1>
    <p class="hero-sub">Input customer info. AI generates outreach emails, LinkedIn messages, WhatsApp scripts, and follow-up plans — trained on your actual sales wins, not generic templates.</p>
    <div class="hero-actions">
      <a href="#register" class="btn btn-primary btn-lg" onclick="showRegister()">Start Free Trial</a>
      <a href="/pricing.html" class="btn btn-outline btn-lg">View Pricing ▸</a>
    </div>
    <div class="hero-stats">
      <span data-i18n="hero_rating"></span>
      <span><span data-i18n="hero_users"></span></span>
    </div>
  </div>
</section>

<!-- ====== MODULE 2: TRUST BAR ====== -->
<section class="trust-bar">
  <div class="section-inner">
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">15</span>%</div>
      <div class="label">平均回复率提升</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">84</span></div>
      <div class="label">行业覆盖</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">13</span></div>
      <div class="label">目标国家覆盖</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">90</span></div>
      <div class="label">天完成知识库搭建</div>
    </div>
  </div>
</section>

<!-- ====== MODULE 3: PAIN POINTS ====== -->
<section class="section">
  <div class="section-inner text-center">
    <p class="section-label">痛点</p>
    <h2 class="section-title">你的团队是否遇到这些问题？</h2>
    <ul class="pain-list">
      <li>新人入职6个月不开单，销冠经验无法复制</li>
      <li>开发信发出去石沉大海，不知道问题出在哪</li>
      <li>客户"已有供应商"就不知道怎么回了</li>
      <li>AI生成的话术太通用，没有行业针对性</li>
    </ul>
    <p style="margin-top:20px;font-size:15px;color:var(--slate-500);">Genban turns your team's best sales experience into a repeatable system</p>
  </div>
</section>

<!-- ====== MODULE 4: SCENARIOS (6 cards) ====== -->
<section class="section" id="scenarios" style="background:var(--slate-50)">
  <div class="section-inner">
    <p class="section-label" data-i18n="scene_label"></p>
    <h2 class="section-title" data-i18n="scene_title"></h2>
    <p class="section-desc" data-i18n="scene_desc"></p>
    <div class="cards-grid">
      <div class="card">
        <div class="card-icon teal">📧</div>
        <h3>询盘回复</h3>
        <p>输入客户询盘内容，3 秒生成专业英文回复，自动匹配产品信息和报价话术。</p>
      </div>
      <div class="card">
        <div class="card-icon teal">📦</div>
        <h3>样品跟进</h3>
        <p>寄样后自动生成跟进话术，提醒客户确认样品、推进下单，不再石沉大海。</p>
      </div>
      <div class="card">
        <div class="card-icon teal">📅</div>
        <h3>交期沟通</h3>
        <p>生产进度更新、交期变动通知、延期解释——AI 帮你把话说得专业又体面。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🏭</div>
        <h3>OEM 谈判</h3>
        <p>技术支持术语、MOQ 谈判、定制需求沟通——专业词汇自动匹配行业知识库。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🔧</div>
        <h3>售后处理</h3>
        <p>质量问题回复、退换货沟通、投诉安抚——标准化话术降低退款率。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🎪</div>
        <h3>展会跟进</h3>
        <p>广交会、海外展会后批量生成跟进邮件，不丢任何一个潜在客户。</p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 5: FEATURES (3 core capabilities) ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label" data-i18n="feat_label"></p>
    <h2 class="section-title" data-i18n="feat_title"></h2>
    <div class="features-row">
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">🧠</div>
        <h3>行业知识库</h3>
        <p>上传产品手册、公司介绍、报价单，AI 自动学习你的产品知识和行业术语，生成的话术贴合你的业务。</p>
      </div>
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">📚</div>
        <h3>话术库共享</h3>
        <p>团队共用一套话术标准，个人精选 + 团队共享双模切换，不同业务员回复风格保持一致。</p>
      </div>
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">⚡</div>
        <h3>秒级生成</h3>
        <p>RAG 技术加持，1-3 秒出结果。支持同时处理多个客户消息，效率提升 80%。</p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 6: TESTIMONIALS ====== -->
<section class="section" style="background:var(--slate-50)">
  <div class="section-inner">
    <p class="section-label" data-i18n="test_label"></p>
    <h2 class="section-title" data-i18n="test_title"></h2>
    <div class="testimonial-grid">
      <div class="testimonial">
        <p class="quote" data-i18n="test1_quote"></p>
        <p class="author" data-i18n="test1_author"></p>
      </div>
      <div class="testimonial">
        <p class="quote" data-i18n="test2_quote"></p>
        <p class="author" data-i18n="test2_author"></p>
      </div>
      <div class="testimonial">
        <p class="quote" data-i18n="test3_quote"></p>
        <p class="author" data-i18n="test3_author"></p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 7: COMPARISON ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label" data-i18n="comp_label"></p>
    <h2 class="section-title" data-i18n="comp_title"></h2>
    <div class="compare-table-wrap">
      <table class="compare-table">
        <thead>
          <tr>
            <th style="width:25%"></th>
            <th style="width:25%" data-i18n="comp_h1"></th>
            <th style="width:25%" data-i18n="comp_h2"></th>
            <th style="width:25%" class="highlight-col">Genban</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r1_label"></td>
            <td class="cross" data-i18n="comp_r1_t1"></td>
            <td class="cross" data-i18n="comp_r1_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r1_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r2_label"></td>
            <td class="cross" data-i18n="comp_r2_t1"></td>
            <td class="cross" data-i18n="comp_r2_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r2_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r3_label"></td>
            <td class="check">✓ 支持</td>
            <td class="check">✓ 支持</td>
            <td class="check highlight-col" data-i18n="comp_r3_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r4_label"></td>
            <td class="cross" data-i18n="comp_r4_no"></td>
            <td class="cross" data-i18n="comp_r4_no"></td>
            <td class="check highlight-col" data-i18n="comp_r4_yes"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r5_label"></td>
            <td class="cross" data-i18n="comp_r5_t1"></td>
            <td class="cross" data-i18n="comp_r5_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r5_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r6_label"></td>
            <td class="check">✓ 低</td>
            <td class="cross" data-i18n="comp_r6_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r6_t3"></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p style="text-align:center;margin-top:20px">
      <a href="/pricing.html" class="btn btn-ghost" data-i18n="comp_detail"></a>
    </p>
  </div>
</section>

<!-- ====== MODULE 8: HOW IT WORKS ====== -->
<section class="section" style="background:var(--slate-50)">
  <div class="section-inner text-center">
    <p class="section-label" data-i18n="step_label"></p>
    <h2 class="section-title" data-i18n="step_title"></h2>
    <div class="steps">
      <div class="step">
        <div class="step-num">1</div>
        <h3>选择行业和产品</h3>
        <p>上传公司资料，AI 自动学习<br>你的产品知识和行业术语</p>
        <p class="step-time">≈ 10 秒</p>
      </div>
      <div class="step">
        <div class="step-num">2</div>
        <h3>输入客户消息</h3>
        <p>粘贴客户邮件或消息，<br>AI 自动识别场景和意图</p>
        <p class="step-time">≈ 1 秒</p>
      </div>
      <div class="step">
        <div class="step-num">3</div>
        <h3>复制发送</h3>
        <p>AI 生成专业回复，<br>你可以微调后直接发送</p>
        <p class="step-time">≈ 1 秒</p>
      </div>
    </div>
    <p style="margin-top:28px">
      <a href="https://genban.ai/app" class="btn btn-primary btn-lg" data-i18n="step_cta"></a>
    </p>
  </div>
</section>

<!-- ====== MODULE 9: FAQ ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label text-center" data-i18n="faq_title"></p>
    <h2 class="section-title text-center" data-i18n="faq_sub"></h2>
    <div class="faq-list">
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q1"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a1"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q2"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a2"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q3"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a3"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q4"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a4"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q5"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a5"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q6"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a6"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q7"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a7"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q8"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a8"></p></div>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 10: BOTTOM CTA ====== -->
<section class="section cta-section">
  <div class="section-inner">
    <h2 class="section-title" data-i18n="cta_title"></h2>
    <p class="section-desc" data-i18n="cta_desc"></p>
    <div class="hero-actions" style="margin-bottom:0">
      <a href="https://genban.ai/app" class="btn btn-primary btn-lg" data-i18n="cta_trial"></a>
      <a href="/contact.html" class="btn btn-outline btn-lg" data-i18n="cta_sales"></a>
    </div>
  </div>
</section>

<!-- ====== FOOTER ====== -->
<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col">
      <h4 data-i18n="foot_product"></h4>
      <a href="#scenarios" data-i18n="nav_features"></a>
      <a href="/pricing.html">定价</a>
      <a href="https://genban.ai/app" data-i18n="foot_login"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_resources"></h4>
      <a href="/blog.html" data-i18n="nav_blog"></a>
      <a href="#faq" data-i18n="faq_title"></a>
      <a href="https://docs.genban.ai" data-i18n="foot_help"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_company"></h4>
      <a href="/about.html" data-i18n="foot_about"></a>
      <a href="/contact.html" data-i18n="nav_contact"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_legal"></h4>
      <a href="/privacy.html" data-i18n="foot_privacy"></a>
      <a href="/terms.html" data-i18n="foot_terms"></a>
    </div>
  </div>
  <div class="footer-bottom">
    <span>© 2026 Genban.ai All rights reserved.</span>
    <span>contact@genban.ai</span>
  </div>
</footer>

<script>
function toggleFaq(btn) {
  btn.parentElement.classList.toggle('open');
}
</script>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    loginEl.style.display = 'none';
    userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}

function onInviteCodeInput() {
  var code = document.getElementById('regInviteCode').value.trim();
  var companyField = document.getElementById('companyField');
  var companyInput = document.getElementById('regCompany');
  if (code.length > 0) {
    companyField.style.opacity = '0.5';
    companyInput.removeAttribute('required');
  } else {
    companyField.style.opacity = '1';
    companyInput.setAttribute('required', '');
  }
}

function showRegister() {
  // If already logged in, go directly to app
  if (localStorage.getItem('genban_token')) {
    window.location.href = 'https://genban.ai/app';
    return;
  }
  var section = document.getElementById('register');
  section.style.display = 'block';
  section.scrollIntoView({ behavior: 'smooth' });
}

async function handleRegister(e) {
  e.preventDefault();
  var name = document.getElementById('regName').value.trim();
  var email = document.getElementById('regEmail').value.trim();
  var password = document.getElementById('regPassword').value;
  var company = document.getElementById('regCompany').value.trim();
  var inviteCode = document.getElementById('regInviteCode').value.trim().toUpperCase();
  var errEl = document.getElementById('regError');
  errEl.style.display = 'none';

  try {
    var endpoint, body;
    if (inviteCode) {
      // Join existing team via invite code
      endpoint = 'https://genban.ai/api/team/join';
      body = JSON.stringify({ code: inviteCode, name: name, email: email, password: password });
    } else {
      // Register new team
      if (!company) throw new Error('Please enter your company name');
      endpoint = 'https://genban.ai/api/auth/register';
      body = JSON.stringify({ name: name, email: email, password: password, company_name: company });
    }
    var resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body
    });
    var data = await resp.json();
    if (!resp.ok) throw new Error(data.error?.message || 'Registration failed');
    // Save token and redirect to app
    localStorage.setItem('genban_token', data.token);
    if (data.user) localStorage.setItem('genban_user', JSON.stringify(data.user));
    window.location.href = 'https://genban.ai/app';
  } catch (err) {
    errEl.textContent = err.message;
    errEl.style.display = 'block';
  }
}

function googleRegister() {
  window.location.href = 'https://genban.ai/api/auth/google?redirect=https://genban.ai/app';
}
</script>


<!-- ====== REGISTER SECTION ====== -->
<section id="register" class="register-section" style="display:none">
  <div style="max-width:480px;margin:0 auto;padding:60px 20px">
    <h2 style="text-align:center;font-size:24px;font-weight:800;margin-bottom:8px">免费注册，开始协作</h2>
    <p style="text-align:center;color:var(--slate-500);font-size:14px;margin-bottom:32px">注册后即可使用 WhatsApp 跟单助手</p>
    
    <div style="background:#fff;border:1px solid var(--slate-200);border-radius:12px;padding:32px">
      <form id="registerForm" onsubmit="handleRegister(event)">
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Name</label>
          <input type="text" id="regName" required placeholder="Your name" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Email</label>
          <input type="email" id="regEmail" required placeholder="you@company.com" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Password</label>
          <input type="password" id="regPassword" required minlength="6" placeholder="At least 6 characters" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">邀请码 <span style="font-weight:400;color:var(--slate-400)">（可选）</span></label>
          <input type="text" id="regInviteCode" placeholder="输入 6 位团队邀请码" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none;text-transform:uppercase" maxlength="6" oninput="onInviteCodeInput()">
        </div>
        <div id="companyField" style="margin-bottom:20px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Company Name</label>
          <input type="text" id="regCompany" required placeholder="Your company" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>

        <button type="submit" class="btn btn-primary" style="width:100%;padding:12px;background:var(--teal-600);color:#fff;border:none;border-radius:8px;font-size:15px;font-weight:700;cursor:pointer">Create Account</button>
        <p id="regError" style="color:#ef4444;font-size:13px;margin-top:12px;display:none"></p>
      </form>
      <div style="text-align:center;margin-top:20px;padding-top:20px;border-top:1px solid var(--slate-100)">
        <button onclick="googleRegister()" style="width:100%;padding:10px;background:#fff;color:#3c4043;border:1px solid #dadce0;border-radius:8px;font-size:14px;font-weight:500;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          <span>Continue with Google</span>
        </button>
      </div>
      <p style="text-align:center;font-size:12px;color:var(--slate-400);margin-top:16px">已有账号？<a href="#" onclick="event.preventDefault(); window.location.href='https://genban.ai/api/auth/google?redirect=https://genban.ai/app'" style="color:var(--teal-600)">登录</a></p>
    </div>
  </div>
</section>

</body>
</html>
`;
PAGES["index.html"] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Genban — AI 销售话术协作平台 | 团队话术联动 · 行业知识沉淀</title>
<meta name="description" content="Genban AI 销售话术协作平台。免费版支持 1-3 人团队话术联动，行业话术自动沉淀，每个业务员都能写出销冠级回复。">
<link rel="canonical" href="https://genban.ai/">
<link rel="stylesheet" href="css/style.css">
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Genban",
  "applicationCategory": "BusinessApplication",
  "operatingSystem": "Web",
  "description": "AI 外贸话术助手，3 秒生成专业跟单回复，支持 16 种语言",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "CNY"
  }
}
</script>
  <script src="js/i18n.js"></script>
</head>
<body>

<!-- ====== HEADER ====== -->
<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo">
      <span class="logo-mark">G</span>
      Genban
    </a>
    <nav class="header-nav">
      <a href="#scenarios">功能</a>
      <a href="/pricing.html" style="color:var(--teal-600);font-weight:700">定价</a>
      <a href="/blog.html">博客</a>
      <a href="/contact.html">联系</a>
      <span id="navLogin">
        <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
        <a href="#register" class="header-cta" onclick="showRegister()">免费试用</a>
      </span>
      <span id="navUser" style="display:none">
        <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
        <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
      </span>
    </nav>
  </div>
</header>

<!-- ====== MODULE 1: HERO ====== -->
<section class="hero">
  <div class="hero-inner">
    <div class="hero-badge">
      AI Sales Growth System for Global B2B Manufacturing
    </div>
    <h1>AI Sales Growth System<br>Copy your top salesperson's playbook</h1>
    <p class="hero-sub">Input customer info. AI generates outreach emails, LinkedIn messages, WhatsApp scripts, and follow-up plans — trained on your actual sales wins, not generic templates.</p>
    <div class="hero-actions">
      <a href="#register" class="btn btn-primary btn-lg" onclick="showRegister()">Start Free Trial</a>
      <a href="/pricing.html" class="btn btn-outline btn-lg">View Pricing ▸</a>
    </div>
    <div class="hero-stats">
      <span data-i18n="hero_rating"></span>
      <span><span data-i18n="hero_users"></span></span>
    </div>
  </div>
</section>

<!-- ====== MODULE 2: TRUST BAR ====== -->
<section class="trust-bar">
  <div class="section-inner">
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">15</span>%</div>
      <div class="label">平均回复率提升</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">84</span></div>
      <div class="label">行业覆盖</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">13</span></div>
      <div class="label">目标国家覆盖</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">90</span></div>
      <div class="label">天完成知识库搭建</div>
    </div>
  </div>
</section>

<!-- ====== MODULE 3: PAIN POINTS ====== -->
<section class="section">
  <div class="section-inner text-center">
    <p class="section-label">痛点</p>
    <h2 class="section-title">你的团队是否遇到这些问题？</h2>
    <ul class="pain-list">
      <li>新人入职6个月不开单，销冠经验无法复制</li>
      <li>开发信发出去石沉大海，不知道问题出在哪</li>
      <li>客户"已有供应商"就不知道怎么回了</li>
      <li>AI生成的话术太通用，没有行业针对性</li>
    </ul>
    <p style="margin-top:20px;font-size:15px;color:var(--slate-500);">Genban turns your team's best sales experience into a repeatable system</p>
  </div>
</section>

<!-- ====== MODULE 4: SCENARIOS (6 cards) ====== -->
<section class="section" id="scenarios" style="background:var(--slate-50)">
  <div class="section-inner">
    <p class="section-label" data-i18n="scene_label"></p>
    <h2 class="section-title" data-i18n="scene_title"></h2>
    <p class="section-desc" data-i18n="scene_desc"></p>
    <div class="cards-grid">
      <div class="card">
        <div class="card-icon teal">📧</div>
        <h3>询盘回复</h3>
        <p>输入客户询盘内容，3 秒生成专业英文回复，自动匹配产品信息和报价话术。</p>
      </div>
      <div class="card">
        <div class="card-icon teal">📦</div>
        <h3>样品跟进</h3>
        <p>寄样后自动生成跟进话术，提醒客户确认样品、推进下单，不再石沉大海。</p>
      </div>
      <div class="card">
        <div class="card-icon teal">📅</div>
        <h3>交期沟通</h3>
        <p>生产进度更新、交期变动通知、延期解释——AI 帮你把话说得专业又体面。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🏭</div>
        <h3>OEM 谈判</h3>
        <p>技术支持术语、MOQ 谈判、定制需求沟通——专业词汇自动匹配行业知识库。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🔧</div>
        <h3>售后处理</h3>
        <p>质量问题回复、退换货沟通、投诉安抚——标准化话术降低退款率。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🎪</div>
        <h3>展会跟进</h3>
        <p>广交会、海外展会后批量生成跟进邮件，不丢任何一个潜在客户。</p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 5: FEATURES (3 core capabilities) ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label" data-i18n="feat_label"></p>
    <h2 class="section-title" data-i18n="feat_title"></h2>
    <div class="features-row">
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">🧠</div>
        <h3>行业知识库</h3>
        <p>上传产品手册、公司介绍、报价单，AI 自动学习你的产品知识和行业术语，生成的话术贴合你的业务。</p>
      </div>
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">📚</div>
        <h3>话术库共享</h3>
        <p>团队共用一套话术标准，个人精选 + 团队共享双模切换，不同业务员回复风格保持一致。</p>
      </div>
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">⚡</div>
        <h3>秒级生成</h3>
        <p>RAG 技术加持，1-3 秒出结果。支持同时处理多个客户消息，效率提升 80%。</p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 6: TESTIMONIALS ====== -->
<section class="section" style="background:var(--slate-50)">
  <div class="section-inner">
    <p class="section-label" data-i18n="test_label"></p>
    <h2 class="section-title" data-i18n="test_title"></h2>
    <div class="testimonial-grid">
      <div class="testimonial">
        <p class="quote" data-i18n="test1_quote"></p>
        <p class="author" data-i18n="test1_author"></p>
      </div>
      <div class="testimonial">
        <p class="quote" data-i18n="test2_quote"></p>
        <p class="author" data-i18n="test2_author"></p>
      </div>
      <div class="testimonial">
        <p class="quote" data-i18n="test3_quote"></p>
        <p class="author" data-i18n="test3_author"></p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 7: COMPARISON ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label" data-i18n="comp_label"></p>
    <h2 class="section-title" data-i18n="comp_title"></h2>
    <div class="compare-table-wrap">
      <table class="compare-table">
        <thead>
          <tr>
            <th style="width:25%"></th>
            <th style="width:25%" data-i18n="comp_h1"></th>
            <th style="width:25%" data-i18n="comp_h2"></th>
            <th style="width:25%" class="highlight-col">Genban</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r1_label"></td>
            <td class="cross" data-i18n="comp_r1_t1"></td>
            <td class="cross" data-i18n="comp_r1_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r1_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r2_label"></td>
            <td class="cross" data-i18n="comp_r2_t1"></td>
            <td class="cross" data-i18n="comp_r2_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r2_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r3_label"></td>
            <td class="check">✓ 支持</td>
            <td class="check">✓ 支持</td>
            <td class="check highlight-col" data-i18n="comp_r3_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r4_label"></td>
            <td class="cross" data-i18n="comp_r4_no"></td>
            <td class="cross" data-i18n="comp_r4_no"></td>
            <td class="check highlight-col" data-i18n="comp_r4_yes"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r5_label"></td>
            <td class="cross" data-i18n="comp_r5_t1"></td>
            <td class="cross" data-i18n="comp_r5_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r5_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r6_label"></td>
            <td class="check">✓ 低</td>
            <td class="cross" data-i18n="comp_r6_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r6_t3"></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p style="text-align:center;margin-top:20px">
      <a href="/pricing.html" class="btn btn-ghost" data-i18n="comp_detail"></a>
    </p>
  </div>
</section>

<!-- ====== MODULE 8: HOW IT WORKS ====== -->
<section class="section" style="background:var(--slate-50)">
  <div class="section-inner text-center">
    <p class="section-label" data-i18n="step_label"></p>
    <h2 class="section-title" data-i18n="step_title"></h2>
    <div class="steps">
      <div class="step">
        <div class="step-num">1</div>
        <h3>选择行业和产品</h3>
        <p>上传公司资料，AI 自动学习<br>你的产品知识和行业术语</p>
        <p class="step-time">≈ 10 秒</p>
      </div>
      <div class="step">
        <div class="step-num">2</div>
        <h3>输入客户消息</h3>
        <p>粘贴客户邮件或消息，<br>AI 自动识别场景和意图</p>
        <p class="step-time">≈ 1 秒</p>
      </div>
      <div class="step">
        <div class="step-num">3</div>
        <h3>复制发送</h3>
        <p>AI 生成专业回复，<br>你可以微调后直接发送</p>
        <p class="step-time">≈ 1 秒</p>
      </div>
    </div>
    <p style="margin-top:28px">
      <a href="https://genban.ai/app" class="btn btn-primary btn-lg" data-i18n="step_cta"></a>
    </p>
  </div>
</section>

<!-- ====== MODULE 9: FAQ ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label text-center" data-i18n="faq_title"></p>
    <h2 class="section-title text-center" data-i18n="faq_sub"></h2>
    <div class="faq-list">
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q1"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a1"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q2"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a2"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q3"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a3"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q4"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a4"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q5"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a5"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q6"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a6"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q7"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a7"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q8"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a8"></p></div>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 10: BOTTOM CTA ====== -->
<section class="section cta-section">
  <div class="section-inner">
    <h2 class="section-title" data-i18n="cta_title"></h2>
    <p class="section-desc" data-i18n="cta_desc"></p>
    <div class="hero-actions" style="margin-bottom:0">
      <a href="https://genban.ai/app" class="btn btn-primary btn-lg" data-i18n="cta_trial"></a>
      <a href="/contact.html" class="btn btn-outline btn-lg" data-i18n="cta_sales"></a>
    </div>
  </div>
</section>

<!-- ====== FOOTER ====== -->
<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col">
      <h4 data-i18n="foot_product"></h4>
      <a href="#scenarios" data-i18n="nav_features"></a>
      <a href="/pricing.html">定价</a>
      <a href="https://genban.ai/app" data-i18n="foot_login"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_resources"></h4>
      <a href="/blog.html" data-i18n="nav_blog"></a>
      <a href="#faq" data-i18n="faq_title"></a>
      <a href="https://docs.genban.ai" data-i18n="foot_help"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_company"></h4>
      <a href="/about.html" data-i18n="foot_about"></a>
      <a href="/contact.html" data-i18n="nav_contact"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_legal"></h4>
      <a href="/privacy.html" data-i18n="foot_privacy"></a>
      <a href="/terms.html" data-i18n="foot_terms"></a>
    </div>
  </div>
  <div class="footer-bottom">
    <span>© 2026 Genban.ai All rights reserved.</span>
    <span>contact@genban.ai</span>
  </div>
</footer>

<script>
function toggleFaq(btn) {
  btn.parentElement.classList.toggle('open');
}
</script>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    loginEl.style.display = 'none';
    userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}

function onInviteCodeInput() {
  var code = document.getElementById('regInviteCode').value.trim();
  var companyField = document.getElementById('companyField');
  var companyInput = document.getElementById('regCompany');
  if (code.length > 0) {
    companyField.style.opacity = '0.5';
    companyInput.removeAttribute('required');
  } else {
    companyField.style.opacity = '1';
    companyInput.setAttribute('required', '');
  }
}

function showRegister() {
  // If already logged in, go directly to app
  if (localStorage.getItem('genban_token')) {
    window.location.href = 'https://genban.ai/app';
    return;
  }
  var section = document.getElementById('register');
  section.style.display = 'block';
  section.scrollIntoView({ behavior: 'smooth' });
}

async function handleRegister(e) {
  e.preventDefault();
  var name = document.getElementById('regName').value.trim();
  var email = document.getElementById('regEmail').value.trim();
  var password = document.getElementById('regPassword').value;
  var company = document.getElementById('regCompany').value.trim();
  var inviteCode = document.getElementById('regInviteCode').value.trim().toUpperCase();
  var errEl = document.getElementById('regError');
  errEl.style.display = 'none';

  try {
    var endpoint, body;
    if (inviteCode) {
      // Join existing team via invite code
      endpoint = 'https://genban.ai/api/team/join';
      body = JSON.stringify({ code: inviteCode, name: name, email: email, password: password });
    } else {
      // Register new team
      if (!company) throw new Error('Please enter your company name');
      endpoint = 'https://genban.ai/api/auth/register';
      body = JSON.stringify({ name: name, email: email, password: password, company_name: company });
    }
    var resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body
    });
    var data = await resp.json();
    if (!resp.ok) throw new Error(data.error?.message || 'Registration failed');
    // Save token and redirect to app
    localStorage.setItem('genban_token', data.token);
    if (data.user) localStorage.setItem('genban_user', JSON.stringify(data.user));
    window.location.href = 'https://genban.ai/app';
  } catch (err) {
    errEl.textContent = err.message;
    errEl.style.display = 'block';
  }
}

function googleRegister() {
  window.location.href = 'https://genban.ai/api/auth/google?redirect=https://genban.ai/app';
}
</script>


<!-- ====== REGISTER SECTION ====== -->
<section id="register" class="register-section" style="display:none">
  <div style="max-width:480px;margin:0 auto;padding:60px 20px">
    <h2 style="text-align:center;font-size:24px;font-weight:800;margin-bottom:8px">免费注册，开始协作</h2>
    <p style="text-align:center;color:var(--slate-500);font-size:14px;margin-bottom:32px">注册后即可使用 WhatsApp 跟单助手</p>
    
    <div style="background:#fff;border:1px solid var(--slate-200);border-radius:12px;padding:32px">
      <form id="registerForm" onsubmit="handleRegister(event)">
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Name</label>
          <input type="text" id="regName" required placeholder="Your name" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Email</label>
          <input type="email" id="regEmail" required placeholder="you@company.com" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Password</label>
          <input type="password" id="regPassword" required minlength="6" placeholder="At least 6 characters" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">邀请码 <span style="font-weight:400;color:var(--slate-400)">（可选）</span></label>
          <input type="text" id="regInviteCode" placeholder="输入 6 位团队邀请码" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none;text-transform:uppercase" maxlength="6" oninput="onInviteCodeInput()">
        </div>
        <div id="companyField" style="margin-bottom:20px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Company Name</label>
          <input type="text" id="regCompany" required placeholder="Your company" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>

        <button type="submit" class="btn btn-primary" style="width:100%;padding:12px;background:var(--teal-600);color:#fff;border:none;border-radius:8px;font-size:15px;font-weight:700;cursor:pointer">Create Account</button>
        <p id="regError" style="color:#ef4444;font-size:13px;margin-top:12px;display:none"></p>
      </form>
      <div style="text-align:center;margin-top:20px;padding-top:20px;border-top:1px solid var(--slate-100)">
        <button onclick="googleRegister()" style="width:100%;padding:10px;background:#fff;color:#3c4043;border:1px solid #dadce0;border-radius:8px;font-size:14px;font-weight:500;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          <span>Continue with Google</span>
        </button>
      </div>
      <p style="text-align:center;font-size:12px;color:var(--slate-400);margin-top:16px">已有账号？<a href="#" onclick="event.preventDefault(); window.location.href='https://genban.ai/api/auth/google?redirect=https://genban.ai/app'" style="color:var(--teal-600)">登录</a></p>
    </div>
  </div>
</section>

</body>
</html>
`;

// === Auto-embedded Marketing Content ===
PAGES["/root-content"] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Genban — AI 销售话术协作平台 | 团队话术联动 · 行业知识沉淀</title>
<meta name="description" content="Genban AI 销售话术协作平台。免费版支持 1-3 人团队话术联动，行业话术自动沉淀，每个业务员都能写出销冠级回复。">
<link rel="canonical" href="https://genban.ai/">
<link rel="stylesheet" href="css/style.css">
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Genban",
  "applicationCategory": "BusinessApplication",
  "operatingSystem": "Web",
  "description": "AI 外贸话术助手，3 秒生成专业跟单回复，支持 16 种语言",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "CNY"
  }
}
</script>
  <script src="js/i18n.js"></script>
</head>
<body>

<!-- ====== HEADER ====== -->
<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo">
      <svg class="logo-svg" width="34" height="34" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#128c7e"/><stop offset="100%" stop-color="#075e54"/></linearGradient></defs>
  <rect x="2" y="4" width="44" height="40" rx="10" fill="url(#g)"/>
  <text x="16" y="33" font-family="Arial,sans-serif" font-size="26" font-weight="bold" fill="#fff">G</text>
  <polyline points="30,30 38,30 38,20" fill="none" stroke="#a7f3d0" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  <line x1="30" y1="30" x2="40" y2="18" stroke="#a7f3d0" stroke-width="2.5" stroke-linecap="round"/>
</svg>
      Genban
    </a>
    <nav class="header-nav">
      <a href="#scenarios">功能</a>
      <a href="/pricing.html" style="color:var(--teal-600);font-weight:700">定价</a>
      <a href="/blog.html">博客</a>
      <a href="/contact.html">联系</a>
      <span id="navLogin">
        <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
        <a href="#register" class="header-cta" onclick="showRegister()">免费试用</a>
      </span>
      <span id="navUser" style="display:none">
        <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
        <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
      </span>
    </nav>
  </div>
</header>

<!-- ====== MODULE 1: HERO ====== -->
<section class="hero">
  <div class="hero-inner">
    <div class="hero-badge">
      AI Sales Growth System for Global B2B Manufacturing
    </div>
    <h1>AI Sales Growth System<br>Copy your top salesperson's playbook</h1>
    <p class="hero-sub">Input customer info. AI generates outreach emails, LinkedIn messages, WhatsApp scripts, and follow-up plans — trained on your actual sales wins, not generic templates.</p>
    <div class="hero-actions">
      <a href="#register" class="btn btn-primary btn-lg" onclick="showRegister()">Start Free Trial</a>
      <a href="/pricing.html" class="btn btn-outline btn-lg">View Pricing ▸</a>
    </div>
    <div class="hero-stats">
      <span data-i18n="hero_rating"></span>
      <span><span data-i18n="hero_users"></span></span>
    </div>
  </div>
</section>

<!-- ====== MODULE 2: TRUST BAR ====== -->
<section class="trust-bar">
  <div class="section-inner">
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">15</span>%</div>
      <div class="label">平均回复率提升</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">84</span></div>
      <div class="label">行业覆盖</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">13</span></div>
      <div class="label">目标国家覆盖</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">90</span></div>
      <div class="label">天完成知识库搭建</div>
    </div>
  </div>
</section>

<!-- ====== MODULE 3: PAIN POINTS ====== -->
<section class="section">
  <div class="section-inner text-center">
    <p class="section-label">痛点</p>
    <h2 class="section-title">你的团队是否遇到这些问题？</h2>
    <ul class="pain-list">
      <li>新人入职6个月不开单，销冠经验无法复制</li>
      <li>开发信发出去石沉大海，不知道问题出在哪</li>
      <li>客户"已有供应商"就不知道怎么回了</li>
      <li>AI生成的话术太通用，没有行业针对性</li>
    </ul>
    <p style="margin-top:20px;font-size:15px;color:var(--slate-500);">Genban turns your team's best sales experience into a repeatable system</p>
  </div>
</section>

<!-- ====== MODULE 4: SCENARIOS (6 cards) ====== -->
<section class="section" id="scenarios" style="background:var(--slate-50)">
  <div class="section-inner">
    <p class="section-label" data-i18n="scene_label"></p>
    <h2 class="section-title" data-i18n="scene_title"></h2>
    <p class="section-desc" data-i18n="scene_desc"></p>
    <div class="cards-grid">
      <div class="card">
        <div class="card-icon teal">📧</div>
        <h3>询盘回复</h3>
        <p>输入客户询盘内容，3 秒生成专业英文回复，自动匹配产品信息和报价话术。</p>
      </div>
      <div class="card">
        <div class="card-icon teal">📦</div>
        <h3>样品跟进</h3>
        <p>寄样后自动生成跟进话术，提醒客户确认样品、推进下单，不再石沉大海。</p>
      </div>
      <div class="card">
        <div class="card-icon teal">📅</div>
        <h3>交期沟通</h3>
        <p>生产进度更新、交期变动通知、延期解释——AI 帮你把话说得专业又体面。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🏭</div>
        <h3>OEM 谈判</h3>
        <p>技术支持术语、MOQ 谈判、定制需求沟通——专业词汇自动匹配行业知识库。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🔧</div>
        <h3>售后处理</h3>
        <p>质量问题回复、退换货沟通、投诉安抚——标准化话术降低退款率。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🎪</div>
        <h3>展会跟进</h3>
        <p>广交会、海外展会后批量生成跟进邮件，不丢任何一个潜在客户。</p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 5: FEATURES (3 core capabilities) ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label" data-i18n="feat_label"></p>
    <h2 class="section-title" data-i18n="feat_title"></h2>
    <div class="features-row">
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">🧠</div>
        <h3>行业知识库</h3>
        <p>上传产品手册、公司介绍、报价单，AI 自动学习你的产品知识和行业术语，生成的话术贴合你的业务。</p>
      </div>
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">📚</div>
        <h3>话术库共享</h3>
        <p>团队共用一套话术标准，个人精选 + 团队共享双模切换，不同业务员回复风格保持一致。</p>
      </div>
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">⚡</div>
        <h3>秒级生成</h3>
        <p>RAG 技术加持，1-3 秒出结果。支持同时处理多个客户消息，效率提升 80%。</p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 6: TESTIMONIALS ====== -->
<section class="section" style="background:var(--slate-50)">
  <div class="section-inner">
    <p class="section-label" data-i18n="test_label"></p>
    <h2 class="section-title" data-i18n="test_title"></h2>
    <div class="testimonial-grid">
      <div class="testimonial">
        <p class="quote" data-i18n="test1_quote"></p>
        <p class="author" data-i18n="test1_author"></p>
      </div>
      <div class="testimonial">
        <p class="quote" data-i18n="test2_quote"></p>
        <p class="author" data-i18n="test2_author"></p>
      </div>
      <div class="testimonial">
        <p class="quote" data-i18n="test3_quote"></p>
        <p class="author" data-i18n="test3_author"></p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 7: COMPARISON ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label" data-i18n="comp_label"></p>
    <h2 class="section-title" data-i18n="comp_title"></h2>
    <div class="compare-table-wrap">
      <table class="compare-table">
        <thead>
          <tr>
            <th style="width:25%"></th>
            <th style="width:25%" data-i18n="comp_h1"></th>
            <th style="width:25%" data-i18n="comp_h2"></th>
            <th style="width:25%" class="highlight-col">Genban</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r1_label"></td>
            <td class="cross" data-i18n="comp_r1_t1"></td>
            <td class="cross" data-i18n="comp_r1_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r1_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r2_label"></td>
            <td class="cross" data-i18n="comp_r2_t1"></td>
            <td class="cross" data-i18n="comp_r2_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r2_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r3_label"></td>
            <td class="check">✓ 支持</td>
            <td class="check">✓ 支持</td>
            <td class="check highlight-col" data-i18n="comp_r3_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r4_label"></td>
            <td class="cross" data-i18n="comp_r4_no"></td>
            <td class="cross" data-i18n="comp_r4_no"></td>
            <td class="check highlight-col" data-i18n="comp_r4_yes"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r5_label"></td>
            <td class="cross" data-i18n="comp_r5_t1"></td>
            <td class="cross" data-i18n="comp_r5_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r5_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r6_label"></td>
            <td class="check">✓ 低</td>
            <td class="cross" data-i18n="comp_r6_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r6_t3"></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p style="text-align:center;margin-top:20px">
      <a href="/pricing.html" class="btn btn-ghost" data-i18n="comp_detail"></a>
    </p>
  </div>
</section>

<!-- ====== MODULE 8: HOW IT WORKS ====== -->
<section class="section" style="background:var(--slate-50)">
  <div class="section-inner text-center">
    <p class="section-label" data-i18n="step_label"></p>
    <h2 class="section-title" data-i18n="step_title"></h2>
    <div class="steps">
      <div class="step">
        <div class="step-num">1</div>
        <h3>选择行业和产品</h3>
        <p>上传公司资料，AI 自动学习<br>你的产品知识和行业术语</p>
        <p class="step-time">≈ 10 秒</p>
      </div>
      <div class="step">
        <div class="step-num">2</div>
        <h3>输入客户消息</h3>
        <p>粘贴客户邮件或消息，<br>AI 自动识别场景和意图</p>
        <p class="step-time">≈ 1 秒</p>
      </div>
      <div class="step">
        <div class="step-num">3</div>
        <h3>复制发送</h3>
        <p>AI 生成专业回复，<br>你可以微调后直接发送</p>
        <p class="step-time">≈ 1 秒</p>
      </div>
    </div>
    <p style="margin-top:28px">
      <a href="https://genban.ai/app" class="btn btn-primary btn-lg" data-i18n="step_cta"></a>
    </p>
  </div>
</section>

<!-- ====== MODULE 9: FAQ ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label text-center" data-i18n="faq_title"></p>
    <h2 class="section-title text-center" data-i18n="faq_sub"></h2>
    <div class="faq-list">
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q1"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a1"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q2"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a2"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q3"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a3"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q4"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a4"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q5"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a5"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q6"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a6"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q7"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a7"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q8"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a8"></p></div>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 10: BOTTOM CTA ====== -->
<section class="section cta-section">
  <div class="section-inner">
    <h2 class="section-title" data-i18n="cta_title"></h2>
    <p class="section-desc" data-i18n="cta_desc"></p>
    <div class="hero-actions" style="margin-bottom:0">
      <a href="https://genban.ai/app" class="btn btn-primary btn-lg" data-i18n="cta_trial"></a>
      <a href="/contact.html" class="btn btn-outline btn-lg" data-i18n="cta_sales"></a>
    </div>
  </div>
</section>

<!-- ====== FOOTER ====== -->
<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col">
      <h4 data-i18n="foot_product"></h4>
      <a href="#scenarios" data-i18n="nav_features"></a>
      <a href="/pricing.html">定价</a>
      <a href="https://genban.ai/app" data-i18n="foot_login"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_resources"></h4>
      <a href="/blog.html" data-i18n="nav_blog"></a>
      <a href="#faq" data-i18n="faq_title"></a>
      <a href="https://docs.genban.ai" data-i18n="foot_help"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_company"></h4>
      <a href="/about.html" data-i18n="foot_about"></a>
      <a href="/contact.html" data-i18n="nav_contact"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_legal"></h4>
      <a href="/privacy.html" data-i18n="foot_privacy"></a>
      <a href="/terms.html" data-i18n="foot_terms"></a>
    </div>
  </div>
  <div class="footer-bottom">
    <span>© 2026 Genban.ai All rights reserved.</span>
    <span>contact@genban.ai</span>
  </div>
</footer>

<script>
function toggleFaq(btn) {
  btn.parentElement.classList.toggle('open');
}
</script>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    loginEl.style.display = 'none';
    userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}

function onInviteCodeInput() {
  var code = document.getElementById('regInviteCode').value.trim();
  var companyField = document.getElementById('companyField');
  var companyInput = document.getElementById('regCompany');
  if (code.length > 0) {
    companyField.style.opacity = '0.5';
    companyInput.removeAttribute('required');
  } else {
    companyField.style.opacity = '1';
    companyInput.setAttribute('required', '');
  }
}

function showRegister() {
  // If already logged in, go directly to app
  if (localStorage.getItem('genban_token')) {
    window.location.href = 'https://genban.ai/app';
    return;
  }
  var section = document.getElementById('register');
  section.style.display = 'block';
  section.scrollIntoView({ behavior: 'smooth' });
}

async function handleRegister(e) {
  e.preventDefault();
  var name = document.getElementById('regName').value.trim();
  var email = document.getElementById('regEmail').value.trim();
  var password = document.getElementById('regPassword').value;
  var company = document.getElementById('regCompany').value.trim();
  var inviteCode = document.getElementById('regInviteCode').value.trim().toUpperCase();
  var errEl = document.getElementById('regError');
  errEl.style.display = 'none';

  try {
    var endpoint, body;
    if (inviteCode) {
      // Join existing team via invite code
      endpoint = 'https://genban.ai/api/team/join';
      body = JSON.stringify({ code: inviteCode, name: name, email: email, password: password });
    } else {
      // Register new team
      if (!company) throw new Error('Please enter your company name');
      endpoint = 'https://genban.ai/api/auth/register';
      body = JSON.stringify({ name: name, email: email, password: password, company_name: company });
    }
    var resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body
    });
    var data = await resp.json();
    if (!resp.ok) throw new Error(data.error?.message || 'Registration failed');
    // Save token and redirect to app
    localStorage.setItem('genban_token', data.token);
    if (data.user) localStorage.setItem('genban_user', JSON.stringify(data.user));
    window.location.href = 'https://genban.ai/app';
  } catch (err) {
    errEl.textContent = err.message;
    errEl.style.display = 'block';
  }
}

function googleRegister() {
  window.location.href = 'https://genban.ai/api/auth/google?redirect=https://genban.ai/app';
}
</script>


<!-- ====== REGISTER SECTION ====== -->
<section id="register" class="register-section" style="display:none">
  <div style="max-width:480px;margin:0 auto;padding:60px 20px">
    <h2 style="text-align:center;font-size:24px;font-weight:800;margin-bottom:8px">免费注册，开始协作</h2>
    <p style="text-align:center;color:var(--slate-500);font-size:14px;margin-bottom:32px">注册后即可使用 WhatsApp 跟单助手</p>
    
    <div style="background:#fff;border:1px solid var(--slate-200);border-radius:12px;padding:32px">
      <form id="registerForm" onsubmit="handleRegister(event)">
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Name</label>
          <input type="text" id="regName" required placeholder="Your name" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Email</label>
          <input type="email" id="regEmail" required placeholder="you@company.com" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Password</label>
          <input type="password" id="regPassword" required minlength="6" placeholder="At least 6 characters" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">邀请码 <span style="font-weight:400;color:var(--slate-400)">（可选）</span></label>
          <input type="text" id="regInviteCode" placeholder="输入 6 位团队邀请码" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none;text-transform:uppercase" maxlength="6" oninput="onInviteCodeInput()">
        </div>
        <div id="companyField" style="margin-bottom:20px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Company Name</label>
          <input type="text" id="regCompany" required placeholder="Your company" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>

        <button type="submit" class="btn btn-primary" style="width:100%;padding:12px;background:var(--teal-600);color:#fff;border:none;border-radius:8px;font-size:15px;font-weight:700;cursor:pointer">Create Account</button>
        <p id="regError" style="color:#ef4444;font-size:13px;margin-top:12px;display:none"></p>
      </form>
      <div style="text-align:center;margin-top:20px;padding-top:20px;border-top:1px solid var(--slate-100)">
        <button onclick="googleRegister()" style="width:100%;padding:10px;background:#fff;color:#3c4043;border:1px solid #dadce0;border-radius:8px;font-size:14px;font-weight:500;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          <span>Continue with Google</span>
        </button>
      </div>
      <p style="text-align:center;font-size:12px;color:var(--slate-400);margin-top:16px">已有账号？<a href="#" onclick="event.preventDefault(); window.location.href='https://genban.ai/api/auth/google?redirect=https://genban.ai/app'" style="color:var(--teal-600)">登录</a></p>
    </div>
  </div>
</section>

</body>
</html>
`;
PAGES["/pricing-content"] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Pricing — Genban AI Sales Growth System</title>
<meta name="description" content="Genban pricing: Starter $29/mo for individuals, Pro $99/mo for teams, Enterprise $299/mo for organizations. AI sales growth system for B2B manufacturing.">
<link rel="canonical" href="https://genban.ai/pricing.html">
<link rel="stylesheet" href="css/style.css">
</head>
<body class="pricing-page">

<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo">
      <svg class="logo-svg" class="logo-svg" width="34" height="34" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#128c7e"/><stop offset="100%" stop-color="#075e54"/></linearGradient></defs>
  <rect x="2" y="4" width="44" height="40" rx="10" fill="url(#g)"/>
  <text x="16" y="33" font-family="Arial,sans-serif" font-size="26" font-weight="bold" fill="#fff">G</text>
  <polyline points="30,30 38,30 38,20" fill="none" stroke="#a7f3d0" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  <line x1="30" y1="30" x2="40" y2="18" stroke="#a7f3d0" stroke-width="2.5" stroke-linecap="round"/>
</svg>
      Genban
    </a>
    <nav class="header-nav">
      <a href="/#scenarios">功能</a>
      <a href="/pricing.html" style="color:var(--teal-600);font-weight:700">定价</a>
      <a href="/blog.html">博客</a>
      <a href="/contact.html">联系</a>
      <span id="navLogin">
      <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
      <a href="/#register" class="header-cta">Free试用</a>
    </span>
    <span id="navUser" style="display:none">
      <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
      <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
    </span>
    </nav>
  </div>
</header>

<section class="section">
  <div class="section-inner text-center">
    <h1 class="section-title">从小团队到企业，找到适合你的方案</h1>
    <p class="section-desc mx-auto">个人版永久免费，1-3 人话术联动。积累越多，AI 越准。</p>

    <div class="pricing-grid" style="grid-template-columns:repeat(4,1fr);margin-top:32px;gap:16px">
      <!-- 个人版 -->
      <div class="pricing-card" style="border:2px solid var(--teal-200)">
        <div class="plan-name">个人版</div>
        <div class="plan-desc">小团队话术协作起点</div>
        <div class="plan-price">¥0</div>
        <div class="plan-period">永久免费</div>
        <ul class="plan-features">
          <li><span class="feat-icon">✓</span> 1-3 人团队</li>
          <li><span class="feat-icon">✓</span> 每日 20 次 AI 生成</li>
          <li><span class="feat-icon">✓</span> 团队话术流互看复用</li>
          <li><span class="feat-icon">✓</span> 5 大场景覆盖</li>
          <li><span class="feat-icon">✓</span> 标记效果赚额外额度</li>
          <li><span class="feat-icon">✓</span> 行业标签自动分类</li>
          <li><span class="feat-icon" style="opacity:.3">—</span> 行业话术库</li>
          <li><span class="feat-icon" style="opacity:.3">—</span> 企业知识库</li>
        </ul>
        <a href="https://genban.ai/app" class="btn btn-primary" style="width:100%">免费注册</a>
      </div>

      <!-- Pro -->
      <div class="pricing-card featured">
        <span class="popular-badge">推荐</span>
        <div class="plan-name">Pro</div>
        <div class="plan-desc">专业销售的个人利器</div>
        <div class="plan-price">$29<span class="unit">/mo</span></div>
        <div class="plan-period">或 ¥470/年（省 ¥118）</div>
        <ul class="plan-features">
          <li><span class="feat-icon">✓</span> 无限 AI 生成</li>
          <li><span class="feat-icon">✓</span> 接入行业话术库</li>
          <li><span class="feat-icon">✓</span> 按行业/产品搜 Top 话术</li>
          <li><span class="feat-icon">✓</span> 自定义场景模板</li>
          <li><span class="feat-icon">✓</span> AI 语气风格调节</li>
          <li><span class="feat-icon">✓</span> 话术历史导出</li>
          <li><span class="feat-icon">✓</span> 1 个知识库文档</li>
          <li><span class="feat-icon">✓</span> 优先客服支持</li>
        </ul>
        <a href="https://genban.ai/app?plan=pro" class="btn btn-primary" style="width:100%">开始试用</a>
      </div>

      <!-- Team -->
      <div class="pricing-card">
        <div class="plan-name">Team</div>
        <div class="plan-desc">团队知识沉淀 + 训练</div>
        <div class="plan-price">$99<span class="unit">/mo</span></div>
        <div class="plan-period">或 ¥1,900/年（省 ¥488）</div>
        <ul class="plan-features">
          <li><span class="feat-icon">✓</span> 5-50 人团队</li>
          <li><span class="feat-icon">✓</span> 无限 AI 生成</li>
          <li><span class="feat-icon">✓</span> 企业私有知识库 (RAG)</li>
          <li><span class="feat-icon">✓</span> 上传销冠聊天记录训练</li>
          <li><span class="feat-icon">✓</span> AI 销冠模拟训练</li>
          <li><span class="feat-icon">✓</span> 团队仪表盘 + 日报</li>
          <li><span class="feat-icon">✓</span> 10 个知识库文档</li>
          <li><span class="feat-icon">✓</span> 专属客服支持</li>
        </ul>
        <a href="https://genban.ai/app?plan=team" class="btn btn-outline" style="width:100%">开始试用</a>
      </div>

      <!-- Enterprise -->
      <div class="pricing-card">
        <div class="plan-name">Enterprise</div>
        <div class="plan-desc">全公司部署 + 定制</div>
        <div class="plan-price">定制</div>
        <div class="plan-period">联系销售获取报价</div>
        <ul class="plan-features">
          <li><span class="feat-icon">✓</span> 50+ 人团队</li>
          <li><span class="feat-icon">✓</span> 无限所有功能</li>
          <li><span class="feat-icon">✓</span> API 接口接入</li>
          <li><span class="feat-icon">✓</span> SSO 单点登录</li>
          <li><span class="feat-icon">✓</span> 私有化部署可选</li>
          <li><span class="feat-icon">✓</span> 行业定制话术训练</li>
          <li><span class="feat-icon">✓</span> 专属客户成功经理</li>
          <li><span class="feat-icon">✓</span> SLA 保障</li>
        </ul>
        <a href="/contact.html" class="btn btn-outline" style="width:100%">联系销售</a>
      </div>
    </div>

    <!-- Feature comparison -->
    <div class="feat-compare" style="text-align:left;margin-top:48px">
      <h3 class="section-title" style="font-size:22px;text-align:center">功能对比</h3>
      <div class="compare-table-wrap">
        <table>
          <thead>
            <tr><th style="width:30%">功能</th><th style="width:17%">个人版</th><th style="width:17%">Pro</th><th style="width:17%">Team</th><th style="width:19%">Enterprise</th></tr>
          </thead>
          <tbody>
            <tr><th>团队人数</th><td>1-3</td><td>1</td><td>5-50</td><td>50+</td></tr>
            <tr><th>每日 AI 生成</th><td>20 次</td><td>无限</td><td>无限</td><td>无限</td></tr>
            <tr><th>话术场景</th><td>5 场景</td><td>5 + 自定义</td><td>5 + 自定义</td><td>全部 + 定制</td></tr>
            <tr><th>团队话术流</th><td class="yes">✓</td><td class="no">—</td><td class="yes">✓</td><td class="yes">✓</td></tr>
            <tr><th>行业话术库</th><td class="no">—</td><td class="yes">✓</td><td class="yes">✓</td><td class="yes">✓</td></tr>
            <tr><th>企业知识库</th><td class="no">—</td><td>1 个文档</td><td>10 个文档</td><td>无限</td></tr>
            <tr><th>RAG 私有训练</th><td class="no">—</td><td class="no">—</td><td class="yes">✓</td><td class="yes">✓</td></tr>
            <tr><th>销冠模拟训练</th><td class="no">—</td><td class="no">—</td><td class="yes">✓</td><td class="yes">✓</td></tr>
            <tr><th>团队仪表盘</th><td class="no">—</td><td class="no">—</td><td class="yes">✓</td><td class="yes">✓</td></tr>
            <tr><th>话术导出</th><td class="no">—</td><td class="yes">✓</td><td class="yes">✓</td><td class="yes">✓</td></tr>
            <tr><th>API 接入</th><td class="no">—</td><td class="no">—</td><td class="no">—</td><td class="yes">✓</td></tr>
            <tr><th>SSO</th><td class="no">—</td><td class="no">—</td><td class="no">—</td><td class="yes">✓</td></tr>
            <tr><th>客服支持</th><td>社区</td><td>优先邮件</td><td>专属客服</td><td>客户成功经理</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- FAQ -->
    <div style="margin-top:48px; text-align:left;">
      <h3 class="section-title" style="font-size:22px;text-align:center">常见问题</h3>
      <div class="faq-list">
        <div class="faq-item">
          <button class="faq-q" onclick="toggleFaq(this)">个人版真的永久免费吗？<span class="chevron">▾</span></button>
          <div class="faq-a"><p>是的。个人版永久免费，支持 1-3 人团队话术联动。你的团队贡献的优质话术会沉淀到行业库，帮助 AI 变得更好——这是我们的飞轮，不需要你付费。</p></div>
        </div>
        <div class="faq-item">
          <button class="faq-q" onclick="toggleFaq(this)">每日 20 次够用吗？<span class="chevron">▾</span></button>
          <div class="faq-a"><p>对于 1-3 人的小团队，20 次/天覆盖了日常跟单需求。标记话术效果可获取额外额度（每日最多 +10 次）。活跃使用的团队实际可用 30+ 次/天。</p></div>
        </div>
        <div class="faq-item">
          <button class="faq-q" onclick="toggleFaq(this)">行业话术库是什么？<span class="chevron">▾</span></button>
          <div class="faq-a"><p>所有 Pro 及以上用户贡献的真实成交话术，按行业和产品分类聚合。你可以搜索"电子元器件行业·破冰场景"的 Top 话术，看到同行用什么话术拿到了客户回复。个人版用户贡献话术后也能被收录。</p></div>
        </div>
        <div class="faq-item">
          <button class="faq-q" onclick="toggleFaq(this)">可以随时切换方案吗？<span class="chevron">▾</span></button>
          <div class="faq-a"><p>可以。升级立即生效，降级在当前周期结束后生效。</p></div>
        </div>
      </div>
    </div>

    <p style="text-align:center;margin-top:40px;font-size:15px;color:var(--slate-500)">
      不确定哪个方案适合？<a href="/contact.html" style="color:var(--teal-600);font-weight:600">联系销售 ▸</a>
    </p>
  </div>
</section>

<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col">
      <h4>产品</h4><a href="/#scenarios">功能</a><a href="/pricing.html">定价</a><a href="https://genban.ai/app">登录</a>
    </div>
    <div class="footer-col">
      <h4>资源</h4><a href="/blog.html">博客</a>
    </div>
    <div class="footer-col">
      <h4>公司</h4><a href="/contact.html">联系我们</a>
    </div>
    <div class="footer-col">
      <h4>法律</h4><a href="/privacy.html">隐私政策</a><a href="/terms.html">服务条款</a>
    </div>
  </div>
  <div class="footer-bottom">
    <span>© 2026 Genban.ai</span><span>contact@genban.ai</span>
  </div>
</footer>

<script>
function toggleFaq(btn) { btn.parentElement.classList.toggle('open'); }
</script>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    if (loginEl) loginEl.style.display = 'none';
    if (userEl) userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}
</script>

</body>
</html>
`;
PAGES["/blog-content"] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>资源中心 — Genban 外贸 AI 助手</title>
<meta name="description" content="外贸跟单技巧、AI 工具应用、行业洞察——Genban 资源中心，帮助你更好地做外贸。">
<link rel="canonical" href="https://genban.ai/blog.html">
<link rel="stylesheet" href="css/style.css">
</head>
<body>

<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo"><span class="logo-mark">G</span>Genban</a>
    <nav class="header-nav">
      <a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a>
      <a href="/blog.html">资源中心</a><a href="/contact.html">联系我们</a>
      <span id="navLogin">
      <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
      <a href="/#register" class="header-cta">免费试用</a>
    </span>
    <span id="navUser" style="display:none">
      <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
      <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
    </span>
    </nav>
  </div>
</header>

<section class="section">
  <div class="section-inner">
    <h1 class="section-title">资源中心</h1>
    <p class="section-desc">外贸跟单技巧、AI 工具应用、行业洞察——帮助你更好地做外贸。</p>

    <div class="blog-grid">
      <a href="#" class="blog-card">
        <div class="blog-card-img">📧</div>
        <div class="blog-card-body">
          <span class="tag">跟单技巧</span>
          <h3>外贸询盘回复：从"模板复制"到"AI 秒回"</h3>
          <p>询盘回复的快慢和质量直接影响成交率。看看 AI 如何改变这个环节。</p>
          <span class="date">2026-06-17</span>
        </div>
      </a>
      <a href="#" class="blog-card">
        <div class="blog-card-img">📦</div>
        <div class="blog-card-body">
          <span class="tag">跟单技巧</span>
          <h3>外贸样品跟进全攻略：寄样到成交的 5 封邮件</h3>
          <p>寄样后的跟进决定了打样的投入有没有回报。这 5 个关键节点不能错过。</p>
          <span class="date">2026-06-15</span>
        </div>
      </a>
      <a href="#" class="blog-card">
        <div class="blog-card-img">💰</div>
        <div class="blog-card-body">
          <span class="tag">话术模板</span>
          <h3>客户说"太贵了"？外贸报价谈判 7 个话术</h3>
          <p>价格异议是外贸中最常见的阻力。掌握这 7 种回应方式，化被动为主动。</p>
          <span class="date">2026-06-12</span>
        </div>
      </a>
      <a href="#" class="blog-card">
        <div class="blog-card-img">🤖</div>
        <div class="blog-card-body">
          <span class="tag">AI 应用</span>
          <h3>ChatGPT vs Genban：外贸场景谁更强？</h3>
          <p>通用 AI 和垂直 AI 在外贸场景下的实际对比，用真实案例说话。</p>
          <span class="date">2026-06-10</span>
        </div>
      </a>
      <a href="#" class="blog-card">
        <div class="blog-card-img">🎪</div>
        <div class="blog-card-body">
          <span class="tag">跟单技巧</span>
          <h3>广交会后续跟进：如何不丢任何一个潜在客户</h3>
          <p>展会收了上百张名片，怎么高效跟进？AI 批量生成个性化邮件的方法。</p>
          <span class="date">2026-06-08</span>
        </div>
      </a>
      <a href="#" class="blog-card">
        <div class="blog-card-img">👥</div>
        <div class="blog-card-body">
          <span class="tag">团队管理</span>
          <h3>从 1 人到 10 人：外贸团队如何统一跟单标准</h3>
          <p>团队扩张后，不同业务员的回复风格如何保持一致？话术标准化方案。</p>
          <span class="date">2026-06-05</span>
        </div>
      </a>
    </div>
  </div>
</section>

<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col"><h4>产品</h4><a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a></div>
    <div class="footer-col"><h4>资源</h4><a href="/blog.html">资源中心</a></div>
    <div class="footer-col"><h4>公司</h4><a href="/about.html">关于我们</a><a href="/contact.html">联系我们</a></div>
    <div class="footer-col"><h4>法律</h4><a href="/privacy.html">隐私政策</a><a href="/terms.html">服务条款</a></div>
  </div>
  <div class="footer-bottom"><span>© 2026 Genban.ai</span><span>contact@genban.ai</span></div>
</footer>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    if (loginEl) loginEl.style.display = 'none';
    if (userEl) userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}
</script>

</body>
</html>
`;
PAGES["/contact-content"] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>联系我们 — Genban</title>
<meta name="description" content="联系 Genban 团队，获取产品演示、定制方案或技术支持。">
<link rel="canonical" href="https://genban.ai/contact.html">
<link rel="stylesheet" href="css/style.css">
</head>
<body>

<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo"><span class="logo-mark">G</span>Genban</a>
    <nav class="header-nav">
      <a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a>
      <a href="/blog.html">资源中心</a><a href="/contact.html">联系我们</a>
      <span id="navLogin">
      <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
      <a href="/#register" class="header-cta">免费试用</a>
    </span>
    <span id="navUser" style="display:none">
      <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
      <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
    </span>
    </nav>
  </div>
</header>

<section class="section">
  <div class="section-inner">
    <h1 class="section-title">联系我们</h1>
    <p class="section-desc">无论你想了解产品、申请演示，还是需要技术支持，我们都在这里。</p>

    <div class="contact-grid">
      <form class="contact-form" onsubmit="handleSubmit(event)">
        <input type="text" placeholder="姓名 *" required>
        <input type="text" placeholder="公司名称">
        <input type="email" placeholder="邮箱 *" required>
        <input type="tel" placeholder="手机号">
        <textarea placeholder="请描述你的需求… *" required></textarea>
        <button type="submit" class="btn btn-primary">提交咨询</button>
      </form>

      <div class="contact-info">
        <h3>其他联系方式</h3>
        <p>📧 邮箱：contact@genban.ai</p>
        <p>💬 微信：扫描二维码添加企业微信客服</p>
        <div class="contact-qr">微信二维码</div>
        <p style="margin-top:16px;font-size:13px;color:var(--slate-400)">工作时间：周一至周五 9:00 - 18:00（北京时间）</p>
      </div>
    </div>
  </div>
</section>

<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col"><h4>产品</h4><a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a></div>
    <div class="footer-col"><h4>资源</h4><a href="/blog.html">资源中心</a></div>
    <div class="footer-col"><h4>公司</h4><a href="/contact.html">联系我们</a></div>
    <div class="footer-col"><h4>法律</h4><a href="/privacy.html">隐私政策</a><a href="/terms.html">服务条款</a></div>
  </div>
  <div class="footer-bottom"><span>© 2026 Genban.ai</span><span>contact@genban.ai</span></div>
</footer>

<script>
function handleSubmit(e) {
  e.preventDefault();
  alert('感谢你的咨询！我们会在 1 个工作日内回复。');
  e.target.reset();
}
</script>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    if (loginEl) loginEl.style.display = 'none';
    if (userEl) userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}
</script>

</body>
</html>
`;
PAGES["/about-content"] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>关于我们 — Genban</title>
<meta name="description" content="Genban 团队致力于用 AI 技术帮助中国外贸企业提升沟通效率。">
<link rel="canonical" href="https://genban.ai/about.html">
<link rel="stylesheet" href="css/style.css">
</head>
<body>

<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo"><span class="logo-mark">G</span>Genban</a>
    <nav class="header-nav">
      <a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a>
      <a href="/blog.html">资源中心</a><a href="/contact.html">联系我们</a>
      <span id="navLogin">
      <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
      <a href="/#register" class="header-cta">免费试用</a>
    </span>
    <span id="navUser" style="display:none">
      <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
      <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
    </span>
    </nav>
  </div>
</header>

<section class="section">
  <div class="section-inner" style="max-width:720px">
    <h1 class="section-title">关于 Genban</h1>
    <p class="section-desc">让每一个外贸人都能用 AI 写出专业回复。</p>

    <h2 style="font-size:20px;font-weight:700;margin:32px 0 12px;color:var(--slate-900)">我们的使命</h2>
    <p style="font-size:15px;color:var(--slate-600);line-height:1.8;margin-bottom:16px">
      中国有数十万外贸企业和数百万外贸从业者。他们每天花大量时间写英文邮件——询盘回复、样品跟进、交期沟通、OEM 谈判……
      这些沟通直接影响订单成交，但绝大多数外贸人并非英语专业出身，写一封专业的英文邮件需要反复修改、查词典、翻模板。
    </p>
    <p style="font-size:15px;color:var(--slate-600);line-height:1.8;margin-bottom:16px">
      Genban 的使命是：<strong>让 AI 承担"写"的工作，让外贸人专注于"想"——思考客户需求、制定跟进策略、建立长期关系。</strong>
    </p>

    <h2 style="font-size:20px;font-weight:700;margin:32px 0 12px;color:var(--slate-900)">产品理念</h2>
    <p style="font-size:15px;color:var(--slate-600);line-height:1.8;margin-bottom:16px">
      我们不做一个"万能 AI 聊天工具"。Genban 专为外贸跟单场景设计，深度理解外贸行业的产品知识、商务礼仪和谈判话术。上传你的产品手册，AI 就能学会你的产品特点；选择你的行业，AI 自动匹配专业术语。
    </p>
    <p style="font-size:15px;color:var(--slate-600);line-height:1.8;margin-bottom:16px">
      我们相信：好的 AI 工具不需要用户学提示词。输入客户消息，一键生成回复——就这么简单。
    </p>

    <h2 style="font-size:20px;font-weight:700;margin:32px 0 12px;color:var(--slate-900)">联系我们</h2>
    <p style="font-size:15px;color:var(--slate-600);line-height:1.8">
      📧 contact@genban.ai<br>
      期待你的反馈和建议。
    </p>
  </div>
</section>

<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col"><h4>产品</h4><a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a></div>
    <div class="footer-col"><h4>公司</h4><a href="/about.html">关于我们</a><a href="/contact.html">联系我们</a></div>
    <div class="footer-col"><h4>法律</h4><a href="/privacy.html">隐私政策</a><a href="/terms.html">服务条款</a></div>
  </div>
  <div class="footer-bottom"><span>© 2026 Genban.ai</span><span>contact@genban.ai</span></div>
</footer>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    if (loginEl) loginEl.style.display = 'none';
    if (userEl) userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}
</script>

</body>
</html>
`;
PAGES["/privacy-content"] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>隐私政策 — Genban</title>
<link rel="canonical" href="https://genban.ai/privacy.html">
<link rel="stylesheet" href="css/style.css">
</head>
<body>

<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo"><span class="logo-mark">G</span>Genban</a>
    <nav class="header-nav">
      <a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a>
      <span id="navLogin">
      <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
      <a href="/#register" class="header-cta">免费试用</a>
    </span>
    <span id="navUser" style="display:none">
      <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
      <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
    </span>
    </nav>
  </div>
</header>

<section class="section">
  <div class="section-inner legal-content">
    <h1 class="section-title">隐私政策</h1>
    <p style="color:var(--slate-400);font-size:14px">最后更新：2026 年 6 月 17 日</p>

    <h2>1. 信息收集</h2>
    <p>我们收集以下类型的信息：</p>
    <ul>
      <li><strong>账户信息：</strong>注册时提供的邮箱、手机号和密码（加密存储）。</li>
      <li><strong>使用数据：</strong>话术生成记录、知识库上传内容、使用频率等产品使用数据。</li>
      <li><strong>设备信息：</strong>浏览器类型、IP 地址、访问时间等自动收集的技术信息。</li>
    </ul>

    <h2>2. 信息使用</h2>
    <p>我们使用收集的信息用于：</p>
    <ul>
      <li>提供、维护和改进 Genban 产品服务。</li>
      <li>发送与服务相关的通知（如账户变更、功能更新）。</li>
      <li>响应你的客服请求和技术支持。</li>
      <li>分析和改善用户体验。</li>
    </ul>
    <p>我们<strong>不会</strong>使用你上传的知识库内容训练 AI 模型，也不会将你的话术数据用于除提供服务之外的任何目的。</p>

    <h2>3. 数据存储与安全</h2>
    <p>你的数据存储在 Cloudflare 全球网络安全平台上，使用 AES-256 加密。我们采用行业标准的安全措施保护你的数据，包括传输加密（TLS 1.3）、访问控制和定期安全审计。</p>

    <h2>4. 数据共享</h2>
    <p>我们不会出售你的个人信息。仅在以下情况下可能共享数据：</p>
    <ul>
      <li>经你明确同意。</li>
      <li>法律要求或政府机关的合法请求。</li>
      <li>与为我们提供服务的第三方服务商（如 Cloudflare），且他们受严格的保密协议约束。</li>
    </ul>

    <h2>5. 你的权利</h2>
    <p>你有权：</p>
    <ul>
      <li>访问、更正或删除你的个人数据。</li>
      <li>导出你的数据（支持 JSON 格式导出）。</li>
      <li>随时删除你的账户和所有关联数据。</li>
    </ul>
    <p>如需行使上述权利，请发送邮件至 privacy@genban.ai。</p>

    <h2>6. Cookie 政策</h2>
    <p>我们使用必要的 Cookie 来维持会话状态和保障服务安全。我们不使用第三方追踪 Cookie 进行广告投放。</p>

    <h2>7. 政策更新</h2>
    <p>我们可能会更新本隐私政策。重大变更将通过邮件或产品内通知告知。继续使用服务即表示你同意更新后的政策。</p>

    <h2>8. 联系我们</h2>
    <p>如有隐私相关问题，请联系：privacy@genban.ai</p>
  </div>
</section>

<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col"><h4>产品</h4><a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a></div>
    <div class="footer-col"><h4>法律</h4><a href="/privacy.html">隐私政策</a><a href="/terms.html">服务条款</a></div>
  </div>
  <div class="footer-bottom"><span>© 2026 Genban.ai</span></div>
</footer>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    if (loginEl) loginEl.style.display = 'none';
    if (userEl) userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}
</script>

</body>
</html>
`;
PAGES["/terms-content"] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>服务条款 — Genban</title>
<link rel="canonical" href="https://genban.ai/terms.html">
<link rel="stylesheet" href="css/style.css">
</head>
<body>

<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo"><span class="logo-mark">G</span>Genban</a>
    <nav class="header-nav">
      <a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a>
      <span id="navLogin">
      <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
      <a href="/#register" class="header-cta">免费试用</a>
    </span>
    <span id="navUser" style="display:none">
      <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
      <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
    </span>
    </nav>
  </div>
</header>

<section class="section">
  <div class="section-inner legal-content">
    <h1 class="section-title">服务条款</h1>
    <p style="color:var(--slate-400);font-size:14px">最后更新：2026 年 6 月 17 日</p>

    <h2>1. 服务说明</h2>
    <p>Genban（"本服务"）是一个 AI 驱动的外贸话术生成平台，帮助外贸从业人员快速生成专业的客户沟通内容。本服务通过 genban.ai 及其子域名提供。</p>

    <h2>2. 账户注册</h2>
    <p>注册时你必须提供准确、完整的注册信息。你有责任维护账户和密码的机密性，并对账户下的所有活动负责。如发现未经授权使用你账户的情况，请立即通知我们。</p>

    <h2>3. 使用规范</h2>
    <p>你同意不会：</p>
    <ul>
      <li>使用本服务生成欺诈、诽谤、骚扰或违法内容。</li>
      <li>尝试反向工程、破解或未经授权访问本服务的任何部分。</li>
      <li>使用自动化方式（机器人、爬虫等）大规模调用 API，除非获得企业版授权。</li>
      <li>将本服务用于任何违反中国或国际法律法规的用途。</li>
    </ul>

    <h2>4. 知识产权</h2>
    <p>Genban 平台本身（包括代码、设计、品牌名称和标识）的知识产权归我们所有。你通过本服务生成的话术内容和上传的知识库文档的知识产权归你所有。</p>

    <h2>5. 付费与退款</h2>
    <p>付费方案按月度或年度计费。付款后 7 天内可无条件退款。年付用户按已使用月份折算后退还剩余部分。价格可能调整，调整前将通过邮件提前 30 天通知。</p>

    <h2>6. 服务可用性</h2>
    <p>我们努力维持 99.9% 的服务可用性，但不对此做出绝对保证。因不可抗力、网络攻击或第三方基础设施故障导致的服务中断，我们不承担赔偿责任。</p>

    <h2>7. 责任限制</h2>
    <p>在法律允许的最大范围内，Genban 对因使用或无法使用本服务而产生的任何间接、附带、特殊或 consequential 损害不承担责任。我们的总赔偿责任不超过你在过去 12 个月内支付的费用总额。</p>

    <h2>8. 终止</h2>
    <p>你可以随时删除账户终止使用。我们保留在以下情况下暂停或终止你账户的权利：违反服务条款、长期未使用（12 个月以上未登录的免费账户）、或应法律要求。</p>

    <h2>9. 条款变更</h2>
    <p>我们可能会更新本服务条款。重大变更将通过邮件通知。继续使用服务即表示你同意更新后的条款。</p>

    <h2>10. 联系方式</h2>
    <p>如有条款相关问题，请联系：legal@genban.ai</p>
  </div>
</section>

<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col"><h4>产品</h4><a href="/#scenarios">功能场景</a><a href="/pricing.html">定价</a></div>
    <div class="footer-col"><h4>法律</h4><a href="/privacy.html">隐私政策</a><a href="/terms.html">服务条款</a></div>
  </div>
  <div class="footer-bottom"><span>© 2026 Genban.ai</span></div>
</footer>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    if (loginEl) loginEl.style.display = 'none';
    if (userEl) userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}
</script>

</body>
</html>
`;
PAGES["/"] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Genban — AI 销售话术协作平台 | 团队话术联动 · 行业知识沉淀</title>
<meta name="description" content="Genban AI 销售话术协作平台。免费版支持 1-3 人团队话术联动，行业话术自动沉淀，每个业务员都能写出销冠级回复。">
<link rel="canonical" href="https://genban.ai/">
<link rel="stylesheet" href="css/style.css">
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Genban",
  "applicationCategory": "BusinessApplication",
  "operatingSystem": "Web",
  "description": "AI 外贸话术助手，3 秒生成专业跟单回复，支持 16 种语言",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "CNY"
  }
}
</script>
  <script src="js/i18n.js"></script>
</head>
<body>

<!-- ====== HEADER ====== -->
<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo">
      <svg class="logo-svg" width="34" height="34" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#128c7e"/><stop offset="100%" stop-color="#075e54"/></linearGradient></defs>
  <rect x="2" y="4" width="44" height="40" rx="10" fill="url(#g)"/>
  <text x="16" y="33" font-family="Arial,sans-serif" font-size="26" font-weight="bold" fill="#fff">G</text>
  <polyline points="30,30 38,30 38,20" fill="none" stroke="#a7f3d0" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  <line x1="30" y1="30" x2="40" y2="18" stroke="#a7f3d0" stroke-width="2.5" stroke-linecap="round"/>
</svg>
      Genban
    </a>
    <nav class="header-nav">
      <a href="#scenarios">功能</a>
      <a href="/pricing.html" style="color:var(--teal-600);font-weight:700">定价</a>
      <a href="/blog.html">博客</a>
      <a href="/contact.html">联系</a>
      <span id="navLogin">
        <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
        <a href="#register" class="header-cta" onclick="showRegister()">免费试用</a>
      </span>
      <span id="navUser" style="display:none">
        <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
        <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
      </span>
    </nav>
  </div>
</header>

<!-- ====== MODULE 1: HERO ====== -->
<section class="hero">
  <div class="hero-inner">
    <div class="hero-badge">
      AI Sales Growth System for Global B2B Manufacturing
    </div>
    <h1>AI Sales Growth System<br>Copy your top salesperson's playbook</h1>
    <p class="hero-sub">Input customer info. AI generates outreach emails, LinkedIn messages, WhatsApp scripts, and follow-up plans — trained on your actual sales wins, not generic templates.</p>
    <div class="hero-actions">
      <a href="#register" class="btn btn-primary btn-lg" onclick="showRegister()">Start Free Trial</a>
      <a href="/pricing.html" class="btn btn-outline btn-lg">View Pricing ▸</a>
    </div>
    <div class="hero-stats">
      <span data-i18n="hero_rating"></span>
      <span><span data-i18n="hero_users"></span></span>
    </div>
  </div>
</section>

<!-- ====== MODULE 2: TRUST BAR ====== -->
<section class="trust-bar">
  <div class="section-inner">
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">15</span>%</div>
      <div class="label">平均回复率提升</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">84</span></div>
      <div class="label">行业覆盖</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">13</span></div>
      <div class="label">目标国家覆盖</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">90</span></div>
      <div class="label">天完成知识库搭建</div>
    </div>
  </div>
</section>

<!-- ====== MODULE 3: PAIN POINTS ====== -->
<section class="section">
  <div class="section-inner text-center">
    <p class="section-label">痛点</p>
    <h2 class="section-title">你的团队是否遇到这些问题？</h2>
    <ul class="pain-list">
      <li>新人入职6个月不开单，销冠经验无法复制</li>
      <li>开发信发出去石沉大海，不知道问题出在哪</li>
      <li>客户"已有供应商"就不知道怎么回了</li>
      <li>AI生成的话术太通用，没有行业针对性</li>
    </ul>
    <p style="margin-top:20px;font-size:15px;color:var(--slate-500);">Genban turns your team's best sales experience into a repeatable system</p>
  </div>
</section>

<!-- ====== MODULE 4: SCENARIOS (6 cards) ====== -->
<section class="section" id="scenarios" style="background:var(--slate-50)">
  <div class="section-inner">
    <p class="section-label" data-i18n="scene_label"></p>
    <h2 class="section-title" data-i18n="scene_title"></h2>
    <p class="section-desc" data-i18n="scene_desc"></p>
    <div class="cards-grid">
      <div class="card">
        <div class="card-icon teal">📧</div>
        <h3>询盘回复</h3>
        <p>输入客户询盘内容，3 秒生成专业英文回复，自动匹配产品信息和报价话术。</p>
      </div>
      <div class="card">
        <div class="card-icon teal">📦</div>
        <h3>样品跟进</h3>
        <p>寄样后自动生成跟进话术，提醒客户确认样品、推进下单，不再石沉大海。</p>
      </div>
      <div class="card">
        <div class="card-icon teal">📅</div>
        <h3>交期沟通</h3>
        <p>生产进度更新、交期变动通知、延期解释——AI 帮你把话说得专业又体面。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🏭</div>
        <h3>OEM 谈判</h3>
        <p>技术支持术语、MOQ 谈判、定制需求沟通——专业词汇自动匹配行业知识库。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🔧</div>
        <h3>售后处理</h3>
        <p>质量问题回复、退换货沟通、投诉安抚——标准化话术降低退款率。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🎪</div>
        <h3>展会跟进</h3>
        <p>广交会、海外展会后批量生成跟进邮件，不丢任何一个潜在客户。</p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 5: FEATURES (3 core capabilities) ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label" data-i18n="feat_label"></p>
    <h2 class="section-title" data-i18n="feat_title"></h2>
    <div class="features-row">
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">🧠</div>
        <h3>行业知识库</h3>
        <p>上传产品手册、公司介绍、报价单，AI 自动学习你的产品知识和行业术语，生成的话术贴合你的业务。</p>
      </div>
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">📚</div>
        <h3>话术库共享</h3>
        <p>团队共用一套话术标准，个人精选 + 团队共享双模切换，不同业务员回复风格保持一致。</p>
      </div>
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">⚡</div>
        <h3>秒级生成</h3>
        <p>RAG 技术加持，1-3 秒出结果。支持同时处理多个客户消息，效率提升 80%。</p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 6: TESTIMONIALS ====== -->
<section class="section" style="background:var(--slate-50)">
  <div class="section-inner">
    <p class="section-label" data-i18n="test_label"></p>
    <h2 class="section-title" data-i18n="test_title"></h2>
    <div class="testimonial-grid">
      <div class="testimonial">
        <p class="quote" data-i18n="test1_quote"></p>
        <p class="author" data-i18n="test1_author"></p>
      </div>
      <div class="testimonial">
        <p class="quote" data-i18n="test2_quote"></p>
        <p class="author" data-i18n="test2_author"></p>
      </div>
      <div class="testimonial">
        <p class="quote" data-i18n="test3_quote"></p>
        <p class="author" data-i18n="test3_author"></p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 7: COMPARISON ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label" data-i18n="comp_label"></p>
    <h2 class="section-title" data-i18n="comp_title"></h2>
    <div class="compare-table-wrap">
      <table class="compare-table">
        <thead>
          <tr>
            <th style="width:25%"></th>
            <th style="width:25%" data-i18n="comp_h1"></th>
            <th style="width:25%" data-i18n="comp_h2"></th>
            <th style="width:25%" class="highlight-col">Genban</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r1_label"></td>
            <td class="cross" data-i18n="comp_r1_t1"></td>
            <td class="cross" data-i18n="comp_r1_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r1_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r2_label"></td>
            <td class="cross" data-i18n="comp_r2_t1"></td>
            <td class="cross" data-i18n="comp_r2_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r2_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r3_label"></td>
            <td class="check">✓ 支持</td>
            <td class="check">✓ 支持</td>
            <td class="check highlight-col" data-i18n="comp_r3_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r4_label"></td>
            <td class="cross" data-i18n="comp_r4_no"></td>
            <td class="cross" data-i18n="comp_r4_no"></td>
            <td class="check highlight-col" data-i18n="comp_r4_yes"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r5_label"></td>
            <td class="cross" data-i18n="comp_r5_t1"></td>
            <td class="cross" data-i18n="comp_r5_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r5_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r6_label"></td>
            <td class="check">✓ 低</td>
            <td class="cross" data-i18n="comp_r6_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r6_t3"></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p style="text-align:center;margin-top:20px">
      <a href="/pricing.html" class="btn btn-ghost" data-i18n="comp_detail"></a>
    </p>
  </div>
</section>

<!-- ====== MODULE 8: HOW IT WORKS ====== -->
<section class="section" style="background:var(--slate-50)">
  <div class="section-inner text-center">
    <p class="section-label" data-i18n="step_label"></p>
    <h2 class="section-title" data-i18n="step_title"></h2>
    <div class="steps">
      <div class="step">
        <div class="step-num">1</div>
        <h3>选择行业和产品</h3>
        <p>上传公司资料，AI 自动学习<br>你的产品知识和行业术语</p>
        <p class="step-time">≈ 10 秒</p>
      </div>
      <div class="step">
        <div class="step-num">2</div>
        <h3>输入客户消息</h3>
        <p>粘贴客户邮件或消息，<br>AI 自动识别场景和意图</p>
        <p class="step-time">≈ 1 秒</p>
      </div>
      <div class="step">
        <div class="step-num">3</div>
        <h3>复制发送</h3>
        <p>AI 生成专业回复，<br>你可以微调后直接发送</p>
        <p class="step-time">≈ 1 秒</p>
      </div>
    </div>
    <p style="margin-top:28px">
      <a href="https://genban.ai/app" class="btn btn-primary btn-lg" data-i18n="step_cta"></a>
    </p>
  </div>
</section>

<!-- ====== MODULE 9: FAQ ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label text-center" data-i18n="faq_title"></p>
    <h2 class="section-title text-center" data-i18n="faq_sub"></h2>
    <div class="faq-list">
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q1"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a1"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q2"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a2"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q3"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a3"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q4"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a4"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q5"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a5"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q6"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a6"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q7"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a7"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q8"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a8"></p></div>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 10: BOTTOM CTA ====== -->
<section class="section cta-section">
  <div class="section-inner">
    <h2 class="section-title" data-i18n="cta_title"></h2>
    <p class="section-desc" data-i18n="cta_desc"></p>
    <div class="hero-actions" style="margin-bottom:0">
      <a href="https://genban.ai/app" class="btn btn-primary btn-lg" data-i18n="cta_trial"></a>
      <a href="/contact.html" class="btn btn-outline btn-lg" data-i18n="cta_sales"></a>
    </div>
  </div>
</section>

<!-- ====== FOOTER ====== -->
<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col">
      <h4 data-i18n="foot_product"></h4>
      <a href="#scenarios" data-i18n="nav_features"></a>
      <a href="/pricing.html">定价</a>
      <a href="https://genban.ai/app" data-i18n="foot_login"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_resources"></h4>
      <a href="/blog.html" data-i18n="nav_blog"></a>
      <a href="#faq" data-i18n="faq_title"></a>
      <a href="https://docs.genban.ai" data-i18n="foot_help"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_company"></h4>
      <a href="/about.html" data-i18n="foot_about"></a>
      <a href="/contact.html" data-i18n="nav_contact"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_legal"></h4>
      <a href="/privacy.html" data-i18n="foot_privacy"></a>
      <a href="/terms.html" data-i18n="foot_terms"></a>
    </div>
  </div>
  <div class="footer-bottom">
    <span>© 2026 Genban.ai All rights reserved.</span>
    <span>contact@genban.ai</span>
  </div>
</footer>

<script>
function toggleFaq(btn) {
  btn.parentElement.classList.toggle('open');
}
</script>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    loginEl.style.display = 'none';
    userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}

function onInviteCodeInput() {
  var code = document.getElementById('regInviteCode').value.trim();
  var companyField = document.getElementById('companyField');
  var companyInput = document.getElementById('regCompany');
  if (code.length > 0) {
    companyField.style.opacity = '0.5';
    companyInput.removeAttribute('required');
  } else {
    companyField.style.opacity = '1';
    companyInput.setAttribute('required', '');
  }
}

function showRegister() {
  // If already logged in, go directly to app
  if (localStorage.getItem('genban_token')) {
    window.location.href = 'https://genban.ai/app';
    return;
  }
  var section = document.getElementById('register');
  section.style.display = 'block';
  section.scrollIntoView({ behavior: 'smooth' });
}

async function handleRegister(e) {
  e.preventDefault();
  var name = document.getElementById('regName').value.trim();
  var email = document.getElementById('regEmail').value.trim();
  var password = document.getElementById('regPassword').value;
  var company = document.getElementById('regCompany').value.trim();
  var inviteCode = document.getElementById('regInviteCode').value.trim().toUpperCase();
  var errEl = document.getElementById('regError');
  errEl.style.display = 'none';

  try {
    var endpoint, body;
    if (inviteCode) {
      // Join existing team via invite code
      endpoint = 'https://genban.ai/api/team/join';
      body = JSON.stringify({ code: inviteCode, name: name, email: email, password: password });
    } else {
      // Register new team
      if (!company) throw new Error('Please enter your company name');
      endpoint = 'https://genban.ai/api/auth/register';
      body = JSON.stringify({ name: name, email: email, password: password, company_name: company });
    }
    var resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body
    });
    var data = await resp.json();
    if (!resp.ok) throw new Error(data.error?.message || 'Registration failed');
    // Save token and redirect to app
    localStorage.setItem('genban_token', data.token);
    if (data.user) localStorage.setItem('genban_user', JSON.stringify(data.user));
    window.location.href = 'https://genban.ai/app';
  } catch (err) {
    errEl.textContent = err.message;
    errEl.style.display = 'block';
  }
}

function googleRegister() {
  window.location.href = 'https://genban.ai/api/auth/google?redirect=https://genban.ai/app';
}
</script>


<!-- ====== REGISTER SECTION ====== -->
<section id="register" class="register-section" style="display:none">
  <div style="max-width:480px;margin:0 auto;padding:60px 20px">
    <h2 style="text-align:center;font-size:24px;font-weight:800;margin-bottom:8px">免费注册，开始协作</h2>
    <p style="text-align:center;color:var(--slate-500);font-size:14px;margin-bottom:32px">注册后即可使用 WhatsApp 跟单助手</p>
    
    <div style="background:#fff;border:1px solid var(--slate-200);border-radius:12px;padding:32px">
      <form id="registerForm" onsubmit="handleRegister(event)">
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Name</label>
          <input type="text" id="regName" required placeholder="Your name" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Email</label>
          <input type="email" id="regEmail" required placeholder="you@company.com" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Password</label>
          <input type="password" id="regPassword" required minlength="6" placeholder="At least 6 characters" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">邀请码 <span style="font-weight:400;color:var(--slate-400)">（可选）</span></label>
          <input type="text" id="regInviteCode" placeholder="输入 6 位团队邀请码" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none;text-transform:uppercase" maxlength="6" oninput="onInviteCodeInput()">
        </div>
        <div id="companyField" style="margin-bottom:20px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Company Name</label>
          <input type="text" id="regCompany" required placeholder="Your company" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>

        <button type="submit" class="btn btn-primary" style="width:100%;padding:12px;background:var(--teal-600);color:#fff;border:none;border-radius:8px;font-size:15px;font-weight:700;cursor:pointer">Create Account</button>
        <p id="regError" style="color:#ef4444;font-size:13px;margin-top:12px;display:none"></p>
      </form>
      <div style="text-align:center;margin-top:20px;padding-top:20px;border-top:1px solid var(--slate-100)">
        <button onclick="googleRegister()" style="width:100%;padding:10px;background:#fff;color:#3c4043;border:1px solid #dadce0;border-radius:8px;font-size:14px;font-weight:500;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          <span>Continue with Google</span>
        </button>
      </div>
      <p style="text-align:center;font-size:12px;color:var(--slate-400);margin-top:16px">已有账号？<a href="#" onclick="event.preventDefault(); window.location.href='https://genban.ai/api/auth/google?redirect=https://genban.ai/app'" style="color:var(--teal-600)">登录</a></p>
    </div>
  </div>
</section>

</body>
</html>
`;
PAGES["/index.html"] = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Genban — AI 销售话术协作平台 | 团队话术联动 · 行业知识沉淀</title>
<meta name="description" content="Genban AI 销售话术协作平台。免费版支持 1-3 人团队话术联动，行业话术自动沉淀，每个业务员都能写出销冠级回复。">
<link rel="canonical" href="https://genban.ai/">
<link rel="stylesheet" href="css/style.css">
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Genban",
  "applicationCategory": "BusinessApplication",
  "operatingSystem": "Web",
  "description": "AI 外贸话术助手，3 秒生成专业跟单回复，支持 16 种语言",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "CNY"
  }
}
</script>
  <script src="js/i18n.js"></script>
</head>
<body>

<!-- ====== HEADER ====== -->
<header class="site-header">
  <div class="header-inner">
    <a href="/" class="header-logo">
      <svg class="logo-svg" width="34" height="34" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#128c7e"/><stop offset="100%" stop-color="#075e54"/></linearGradient></defs>
  <rect x="2" y="4" width="44" height="40" rx="10" fill="url(#g)"/>
  <text x="16" y="33" font-family="Arial,sans-serif" font-size="26" font-weight="bold" fill="#fff">G</text>
  <polyline points="30,30 38,30 38,20" fill="none" stroke="#a7f3d0" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  <line x1="30" y1="30" x2="40" y2="18" stroke="#a7f3d0" stroke-width="2.5" stroke-linecap="round"/>
</svg>
      Genban
    </a>
    <nav class="header-nav">
      <a href="#scenarios">功能</a>
      <a href="/pricing.html" style="color:var(--teal-600);font-weight:700">定价</a>
      <a href="/blog.html">博客</a>
      <a href="/contact.html">联系</a>
      <span id="navLogin">
        <a href="https://genban.ai/api/auth/google?redirect=https://genban.ai/app" style="color:var(--slate-600);font-weight:500;margin-right:12px">登录</a>
        <a href="#register" class="header-cta" onclick="showRegister()">免费试用</a>
      </span>
      <span id="navUser" style="display:none">
        <a href="https://genban.ai/app" class="header-cta" style="margin-right:8px">进入助手</a>
        <a href="#" onclick="logout();return false" style="color:var(--slate-600);font-weight:500">退出</a>
      </span>
    </nav>
  </div>
</header>

<!-- ====== MODULE 1: HERO ====== -->
<section class="hero">
  <div class="hero-inner">
    <div class="hero-badge">
      AI Sales Growth System for Global B2B Manufacturing
    </div>
    <h1>AI Sales Growth System<br>Copy your top salesperson's playbook</h1>
    <p class="hero-sub">Input customer info. AI generates outreach emails, LinkedIn messages, WhatsApp scripts, and follow-up plans — trained on your actual sales wins, not generic templates.</p>
    <div class="hero-actions">
      <a href="#register" class="btn btn-primary btn-lg" onclick="showRegister()">Start Free Trial</a>
      <a href="/pricing.html" class="btn btn-outline btn-lg">View Pricing ▸</a>
    </div>
    <div class="hero-stats">
      <span data-i18n="hero_rating"></span>
      <span><span data-i18n="hero_users"></span></span>
    </div>
  </div>
</section>

<!-- ====== MODULE 2: TRUST BAR ====== -->
<section class="trust-bar">
  <div class="section-inner">
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">15</span>%</div>
      <div class="label">平均回复率提升</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">84</span></div>
      <div class="label">行业覆盖</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">13</span></div>
      <div class="label">目标国家覆盖</div>
    </div>
    <div class="trust-item">
      <div class="num"><span style="font-size:18px;font-weight:600">90</span></div>
      <div class="label">天完成知识库搭建</div>
    </div>
  </div>
</section>

<!-- ====== MODULE 3: PAIN POINTS ====== -->
<section class="section">
  <div class="section-inner text-center">
    <p class="section-label">痛点</p>
    <h2 class="section-title">你的团队是否遇到这些问题？</h2>
    <ul class="pain-list">
      <li>新人入职6个月不开单，销冠经验无法复制</li>
      <li>开发信发出去石沉大海，不知道问题出在哪</li>
      <li>客户"已有供应商"就不知道怎么回了</li>
      <li>AI生成的话术太通用，没有行业针对性</li>
    </ul>
    <p style="margin-top:20px;font-size:15px;color:var(--slate-500);">Genban turns your team's best sales experience into a repeatable system</p>
  </div>
</section>

<!-- ====== MODULE 4: SCENARIOS (6 cards) ====== -->
<section class="section" id="scenarios" style="background:var(--slate-50)">
  <div class="section-inner">
    <p class="section-label" data-i18n="scene_label"></p>
    <h2 class="section-title" data-i18n="scene_title"></h2>
    <p class="section-desc" data-i18n="scene_desc"></p>
    <div class="cards-grid">
      <div class="card">
        <div class="card-icon teal">📧</div>
        <h3>询盘回复</h3>
        <p>输入客户询盘内容，3 秒生成专业英文回复，自动匹配产品信息和报价话术。</p>
      </div>
      <div class="card">
        <div class="card-icon teal">📦</div>
        <h3>样品跟进</h3>
        <p>寄样后自动生成跟进话术，提醒客户确认样品、推进下单，不再石沉大海。</p>
      </div>
      <div class="card">
        <div class="card-icon teal">📅</div>
        <h3>交期沟通</h3>
        <p>生产进度更新、交期变动通知、延期解释——AI 帮你把话说得专业又体面。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🏭</div>
        <h3>OEM 谈判</h3>
        <p>技术支持术语、MOQ 谈判、定制需求沟通——专业词汇自动匹配行业知识库。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🔧</div>
        <h3>售后处理</h3>
        <p>质量问题回复、退换货沟通、投诉安抚——标准化话术降低退款率。</p>
      </div>
      <div class="card">
        <div class="card-icon amber">🎪</div>
        <h3>展会跟进</h3>
        <p>广交会、海外展会后批量生成跟进邮件，不丢任何一个潜在客户。</p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 5: FEATURES (3 core capabilities) ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label" data-i18n="feat_label"></p>
    <h2 class="section-title" data-i18n="feat_title"></h2>
    <div class="features-row">
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">🧠</div>
        <h3>行业知识库</h3>
        <p>上传产品手册、公司介绍、报价单，AI 自动学习你的产品知识和行业术语，生成的话术贴合你的业务。</p>
      </div>
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">📚</div>
        <h3>话术库共享</h3>
        <p>团队共用一套话术标准，个人精选 + 团队共享双模切换，不同业务员回复风格保持一致。</p>
      </div>
      <div class="card" style="text-align:center">
        <div class="card-icon teal" style="margin:0 auto 16px">⚡</div>
        <h3>秒级生成</h3>
        <p>RAG 技术加持，1-3 秒出结果。支持同时处理多个客户消息，效率提升 80%。</p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 6: TESTIMONIALS ====== -->
<section class="section" style="background:var(--slate-50)">
  <div class="section-inner">
    <p class="section-label" data-i18n="test_label"></p>
    <h2 class="section-title" data-i18n="test_title"></h2>
    <div class="testimonial-grid">
      <div class="testimonial">
        <p class="quote" data-i18n="test1_quote"></p>
        <p class="author" data-i18n="test1_author"></p>
      </div>
      <div class="testimonial">
        <p class="quote" data-i18n="test2_quote"></p>
        <p class="author" data-i18n="test2_author"></p>
      </div>
      <div class="testimonial">
        <p class="quote" data-i18n="test3_quote"></p>
        <p class="author" data-i18n="test3_author"></p>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 7: COMPARISON ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label" data-i18n="comp_label"></p>
    <h2 class="section-title" data-i18n="comp_title"></h2>
    <div class="compare-table-wrap">
      <table class="compare-table">
        <thead>
          <tr>
            <th style="width:25%"></th>
            <th style="width:25%" data-i18n="comp_h1"></th>
            <th style="width:25%" data-i18n="comp_h2"></th>
            <th style="width:25%" class="highlight-col">Genban</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r1_label"></td>
            <td class="cross" data-i18n="comp_r1_t1"></td>
            <td class="cross" data-i18n="comp_r1_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r1_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r2_label"></td>
            <td class="cross" data-i18n="comp_r2_t1"></td>
            <td class="cross" data-i18n="comp_r2_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r2_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r3_label"></td>
            <td class="check">✓ 支持</td>
            <td class="check">✓ 支持</td>
            <td class="check highlight-col" data-i18n="comp_r3_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r4_label"></td>
            <td class="cross" data-i18n="comp_r4_no"></td>
            <td class="cross" data-i18n="comp_r4_no"></td>
            <td class="check highlight-col" data-i18n="comp_r4_yes"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r5_label"></td>
            <td class="cross" data-i18n="comp_r5_t1"></td>
            <td class="cross" data-i18n="comp_r5_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r5_t3"></td>
          </tr>
          <tr>
            <td style="font-weight:600" data-i18n="comp_r6_label"></td>
            <td class="check">✓ 低</td>
            <td class="cross" data-i18n="comp_r6_t2"></td>
            <td class="check highlight-col" data-i18n="comp_r6_t3"></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p style="text-align:center;margin-top:20px">
      <a href="/pricing.html" class="btn btn-ghost" data-i18n="comp_detail"></a>
    </p>
  </div>
</section>

<!-- ====== MODULE 8: HOW IT WORKS ====== -->
<section class="section" style="background:var(--slate-50)">
  <div class="section-inner text-center">
    <p class="section-label" data-i18n="step_label"></p>
    <h2 class="section-title" data-i18n="step_title"></h2>
    <div class="steps">
      <div class="step">
        <div class="step-num">1</div>
        <h3>选择行业和产品</h3>
        <p>上传公司资料，AI 自动学习<br>你的产品知识和行业术语</p>
        <p class="step-time">≈ 10 秒</p>
      </div>
      <div class="step">
        <div class="step-num">2</div>
        <h3>输入客户消息</h3>
        <p>粘贴客户邮件或消息，<br>AI 自动识别场景和意图</p>
        <p class="step-time">≈ 1 秒</p>
      </div>
      <div class="step">
        <div class="step-num">3</div>
        <h3>复制发送</h3>
        <p>AI 生成专业回复，<br>你可以微调后直接发送</p>
        <p class="step-time">≈ 1 秒</p>
      </div>
    </div>
    <p style="margin-top:28px">
      <a href="https://genban.ai/app" class="btn btn-primary btn-lg" data-i18n="step_cta"></a>
    </p>
  </div>
</section>

<!-- ====== MODULE 9: FAQ ====== -->
<section class="section">
  <div class="section-inner">
    <p class="section-label text-center" data-i18n="faq_title"></p>
    <h2 class="section-title text-center" data-i18n="faq_sub"></h2>
    <div class="faq-list">
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q1"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a1"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q2"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a2"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q3"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a3"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q4"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a4"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q5"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a5"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q6"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a6"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q7"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a7"></p></div>
      </div>
      <div class="faq-item">
        <button class="faq-q" onclick="toggleFaq(this)"><span data-i18n="faq_q8"></span><span class="chevron">▾</span></button>
        <div class="faq-a"><p data-i18n="faq_a8"></p></div>
      </div>
    </div>
  </div>
</section>

<!-- ====== MODULE 10: BOTTOM CTA ====== -->
<section class="section cta-section">
  <div class="section-inner">
    <h2 class="section-title" data-i18n="cta_title"></h2>
    <p class="section-desc" data-i18n="cta_desc"></p>
    <div class="hero-actions" style="margin-bottom:0">
      <a href="https://genban.ai/app" class="btn btn-primary btn-lg" data-i18n="cta_trial"></a>
      <a href="/contact.html" class="btn btn-outline btn-lg" data-i18n="cta_sales"></a>
    </div>
  </div>
</section>

<!-- ====== FOOTER ====== -->
<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-col">
      <h4 data-i18n="foot_product"></h4>
      <a href="#scenarios" data-i18n="nav_features"></a>
      <a href="/pricing.html">定价</a>
      <a href="https://genban.ai/app" data-i18n="foot_login"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_resources"></h4>
      <a href="/blog.html" data-i18n="nav_blog"></a>
      <a href="#faq" data-i18n="faq_title"></a>
      <a href="https://docs.genban.ai" data-i18n="foot_help"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_company"></h4>
      <a href="/about.html" data-i18n="foot_about"></a>
      <a href="/contact.html" data-i18n="nav_contact"></a>
    </div>
    <div class="footer-col">
      <h4 data-i18n="foot_legal"></h4>
      <a href="/privacy.html" data-i18n="foot_privacy"></a>
      <a href="/terms.html" data-i18n="foot_terms"></a>
    </div>
  </div>
  <div class="footer-bottom">
    <span>© 2026 Genban.ai All rights reserved.</span>
    <span>contact@genban.ai</span>
  </div>
</footer>

<script>
function toggleFaq(btn) {
  btn.parentElement.classList.toggle('open');
}
</script>

<script>
(function() {
  var token = localStorage.getItem('genban_token');
  var loginEl = document.getElementById('navLogin');
  var userEl = document.getElementById('navUser');
  if (token) {
    loginEl.style.display = 'none';
    userEl.style.display = '';
  }
})();
function logout() {
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.reload();
}

function onInviteCodeInput() {
  var code = document.getElementById('regInviteCode').value.trim();
  var companyField = document.getElementById('companyField');
  var companyInput = document.getElementById('regCompany');
  if (code.length > 0) {
    companyField.style.opacity = '0.5';
    companyInput.removeAttribute('required');
  } else {
    companyField.style.opacity = '1';
    companyInput.setAttribute('required', '');
  }
}

function showRegister() {
  // If already logged in, go directly to app
  if (localStorage.getItem('genban_token')) {
    window.location.href = 'https://genban.ai/app';
    return;
  }
  var section = document.getElementById('register');
  section.style.display = 'block';
  section.scrollIntoView({ behavior: 'smooth' });
}

async function handleRegister(e) {
  e.preventDefault();
  var name = document.getElementById('regName').value.trim();
  var email = document.getElementById('regEmail').value.trim();
  var password = document.getElementById('regPassword').value;
  var company = document.getElementById('regCompany').value.trim();
  var inviteCode = document.getElementById('regInviteCode').value.trim().toUpperCase();
  var errEl = document.getElementById('regError');
  errEl.style.display = 'none';

  try {
    var endpoint, body;
    if (inviteCode) {
      // Join existing team via invite code
      endpoint = 'https://genban.ai/api/team/join';
      body = JSON.stringify({ code: inviteCode, name: name, email: email, password: password });
    } else {
      // Register new team
      if (!company) throw new Error('Please enter your company name');
      endpoint = 'https://genban.ai/api/auth/register';
      body = JSON.stringify({ name: name, email: email, password: password, company_name: company });
    }
    var resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body
    });
    var data = await resp.json();
    if (!resp.ok) throw new Error(data.error?.message || 'Registration failed');
    // Save token and redirect to app
    localStorage.setItem('genban_token', data.token);
    if (data.user) localStorage.setItem('genban_user', JSON.stringify(data.user));
    window.location.href = 'https://genban.ai/app';
  } catch (err) {
    errEl.textContent = err.message;
    errEl.style.display = 'block';
  }
}

function googleRegister() {
  window.location.href = 'https://genban.ai/api/auth/google?redirect=https://genban.ai/app';
}
</script>


<!-- ====== REGISTER SECTION ====== -->
<section id="register" class="register-section" style="display:none">
  <div style="max-width:480px;margin:0 auto;padding:60px 20px">
    <h2 style="text-align:center;font-size:24px;font-weight:800;margin-bottom:8px">免费注册，开始协作</h2>
    <p style="text-align:center;color:var(--slate-500);font-size:14px;margin-bottom:32px">注册后即可使用 WhatsApp 跟单助手</p>
    
    <div style="background:#fff;border:1px solid var(--slate-200);border-radius:12px;padding:32px">
      <form id="registerForm" onsubmit="handleRegister(event)">
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Name</label>
          <input type="text" id="regName" required placeholder="Your name" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Email</label>
          <input type="email" id="regEmail" required placeholder="you@company.com" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Password</label>
          <input type="password" id="regPassword" required minlength="6" placeholder="At least 6 characters" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">邀请码 <span style="font-weight:400;color:var(--slate-400)">（可选）</span></label>
          <input type="text" id="regInviteCode" placeholder="输入 6 位团队邀请码" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none;text-transform:uppercase" maxlength="6" oninput="onInviteCodeInput()">
        </div>
        <div id="companyField" style="margin-bottom:20px">
          <label style="display:block;font-size:12px;font-weight:600;color:var(--slate-600);margin-bottom:4px">Company Name</label>
          <input type="text" id="regCompany" required placeholder="Your company" style="width:100%;padding:10px 14px;border:1px solid var(--slate-200);border-radius:8px;font-size:14px;outline:none">
        </div>

        <button type="submit" class="btn btn-primary" style="width:100%;padding:12px;background:var(--teal-600);color:#fff;border:none;border-radius:8px;font-size:15px;font-weight:700;cursor:pointer">Create Account</button>
        <p id="regError" style="color:#ef4444;font-size:13px;margin-top:12px;display:none"></p>
      </form>
      <div style="text-align:center;margin-top:20px;padding-top:20px;border-top:1px solid var(--slate-100)">
        <button onclick="googleRegister()" style="width:100%;padding:10px;background:#fff;color:#3c4043;border:1px solid #dadce0;border-radius:8px;font-size:14px;font-weight:500;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          <span>Continue with Google</span>
        </button>
      </div>
      <p style="text-align:center;font-size:12px;color:var(--slate-400);margin-top:16px">已有账号？<a href="#" onclick="event.preventDefault(); window.location.href='https://genban.ai/api/auth/google?redirect=https://genban.ai/app'" style="color:var(--teal-600)">登录</a></p>
    </div>
  </div>
</section>

</body>
</html>
`;
