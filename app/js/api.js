// Genban API Client — uses Pages Functions proxy
const isDev = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const BASE = isDev ? 'http://localhost:8787' : '';

class ApiClient {
  constructor() {
    this.token = localStorage.getItem('genban_token') || null;
    this.lang = localStorage.getItem('genban_lang') || 'en';
  }

  setToken(token) {
    this.token = token;
    token ? localStorage.setItem('genban_token', token) : localStorage.removeItem('genban_token');
  }

  setLang(lang) {
    this.lang = lang;
    localStorage.setItem('genban_lang', lang);
  }

  get headers() {
    const h = { 'Content-Type': 'application/json', 'Accept-Language': this.lang };
    if (this.token) h['Authorization'] = `Bearer ${this.token}`;
    return h;
  }

  async request(method, path, body = null, isFormData = false) {
    const url = `${BASE}${path}`;
    const options = { method, headers: isFormData ? { Authorization: this.headers.Authorization } : this.headers };
    if (body && !isFormData) options.body = JSON.stringify(body);
    else if (body && isFormData) { options.body = body; delete options.headers['Content-Type']; }

    try {
      const resp = await fetch(url, options);
      if (resp.status === 401) { this.setToken(null); window.location.hash = '#login'; throw new Error('Session expired'); }
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error?.message || `Request failed: ${resp.status}`);
      return data;
    } catch (e) {
      if (e.message === 'Session expired') throw e;
      console.error('API Error:', e);
      throw e;
    }
  }

  // Auth
  async register(d) { return this.request('POST', '/api/auth/register', { ...d, language: this.lang }); }
  async login(email, password) { return this.request('POST', '/api/auth/login', { email, password }); }
  async me() { return this.request('GET', '/api/auth/me'); }

  // Scripts
  async generateScript(d) { return this.request('POST', '/api/scripts/generate', { ...d, language: d.language || this.lang }); }
  async getScriptHistory(q = {}) {
    const p = new URLSearchParams({ page: q.page || 1, page_size: q.page_size || 20 });
    if (q.scene) p.set('scene', q.scene);
    if (q.is_favorite) p.set('is_favorite', '1');
    if (q.is_team) p.set('is_team', '1');
    return this.request('GET', `/api/scripts/history?${p}`);
  }
  async getTeamFeed(q = {}) {
    const p = new URLSearchParams({ page: q.page || 1, page_size: q.page_size || 30 });
    return this.request('GET', `/api/scripts/team-feed?${p}`);
  }
  async rateScript(id, rating) { return this.request('POST', `/api/scripts/${id}/rate`, { rating }); }
  async favoriteScript(id, is_favorite) { return this.request('POST', `/api/scripts/${id}/favorite`, { is_favorite }); }
  async shareScript(id) { return this.request('POST', `/api/scripts/${id}/share`); }
  async markOutcome(id, usage_outcome) { return this.request('POST', `/api/scripts/${id}/outcome`, { usage_outcome }); }
  async reuseScript(id) { return this.request('POST', `/api/scripts/${id}/reuse`); }
  async getTemplates() { return this.request('GET', '/api/scripts/templates'); }
  async getIndustries() { return this.request('GET', '/api/scripts/industries'); }

  // Knowledge
  async uploadDocument(file, category) {
    const fd = new FormData(); fd.append('file', file); fd.append('category', category);
    return this.request('POST', '/api/knowledge/upload', fd, true);
  }
  async getDocuments(q = {}) {
    const p = new URLSearchParams({ page: q.page || 1, page_size: q.page_size || 20 });
    if (q.category) p.set('category', q.category);
    return this.request('GET', `/api/knowledge/documents?${p}`);
  }
  async deleteDocument(id) { return this.request('DELETE', `/api/knowledge/documents/${id}`); }
  async getKnowledgeStatus() { return this.request('GET', '/api/knowledge/status'); }
  async searchKnowledge(query) { return this.request('POST', '/api/knowledge/search', { query }); }

  // Team
  async getMembers() { return this.request('GET', '/api/team/members'); }
  async inviteMember(email, role) { return this.request('POST', '/api/team/invite', { email, role }); }
  async removeMember(id) { return this.request('DELETE', `/api/team/members/${id}`); }
  async joinWithCode(d) { return this.request('POST', '/api/team/join', d); }
  async generateJoinCode() { return this.request('POST', '/api/team/join-code'); }

  // Tenant
  async getTenantSettings() { return this.request('GET', '/api/tenant/settings'); }
  async updateTenantSettings(s) { return this.request('PUT', '/api/tenant/settings', s); }
  async getTenantStats() { return this.request('GET', '/api/tenant/stats'); }


  // Analytics
  async getAnalyticsDashboard(period) { const p = period ? `?period=${period}` : ''; return this.request('GET', `/api/analytics/dashboard${p}`); }
  async getDailyReport() { return this.request('GET', '/api/analytics/reports/daily'); }
  async getWeeklyReport() { return this.request('GET', '/api/analytics/reports/weekly'); }

  // Training
  async startTraining(scenario) { return this.request('POST', '/api/training/start', { scenario }); }
  async trainingRespond(sessionId, message) { return this.request('POST', `/api/training/${sessionId}/respond`, { message }); }
  async getTrainingResult(sessionId) { return this.request('GET', `/api/training/${sessionId}/result`); }
  async getTrainingScenarios() { return this.request('GET', '/api/training/scenarios'); }

  // Growth Advisor
  async getGrowthOverview() { return this.request('GET', '/api/growth/overview'); }
  async getGrowthProduct(period = '30d') { return this.request('GET', `/api/growth/product?period=${period}`); }
  async getGrowthCustomer(period = '30d') { return this.request('GET', `/api/growth/customer?period=${period}`); }
  async getGrowthChannel() { return this.request('GET', '/api/growth/channel'); }
  async refreshGrowthInsights(dimensions) { return this.request('POST', '/api/growth/refresh', { dimensions }); }
  async getGrowthInsights(category, limit = 10) {
    const p = new URLSearchParams({ limit });
    if (category) p.set('category', category);
    return this.request('GET', `/api/growth/insights?${p}`);
  }

  // Report History
  async getReportHistory(days = 7) { return this.request('GET', `/api/analytics/reports/history?days=${days}`); }

  // Billing
  async createCheckoutSession(planId, interval) { return this.request("POST", "/api/billing/create-checkout-session", { planId, interval }); }
  async getBillingPortal() { return this.request("GET", "/api/billing/portal"); }
  async getPlan() { return this.request('GET', '/api/billing/plan'); }
  async getPlans() { return this.request('GET', '/api/billing/plans'); }
}



export const api = new ApiClient();
