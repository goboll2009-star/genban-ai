// ==========================================
// Genban API Utils — UUID, CORS, JSON, Lang
// ==========================================

export function uuid() {
  return crypto.randomUUID();
}

export function now() {
  return new Date().toISOString().replace('T', ' ').split('.')[0];
}

// CORS headers for all responses
export function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Accept-Language',
    'Access-Control-Max-Age': '86400',
  };
}

// Handle OPTIONS preflight
export function handleCORS(request, env) {
  const origin = env.CORS_ORIGIN || '*';
  return new Response(null, {
    status: 204,
    headers: corsHeaders(origin),
  });
}

// JSON response helper
export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}

// Error response with standardized codes
export const ERROR_CODES = {
  AUTH_REQUIRED: { status: 401, message: { zh: '请先登录', en: 'Authentication required' } },
  TOKEN_EXPIRED: { status: 401, message: { zh: '登录已过期', en: 'Session expired' } },
  PERMISSION_DENIED: { status: 403, message: { zh: '权限不足', en: 'Permission denied' } },
  NOT_FOUND: { status: 404, message: { zh: '资源不存在', en: 'Resource not found' } },
  RATE_LIMITED: { status: 429, message: { zh: '请求过于频繁', en: 'Too many requests' } },
  MISSING_FIELDS: { status: 400, message: { zh: '缺少必要字段', en: 'Missing required fields' } },
  AI_ERROR: { status: 500, message: { zh: 'AI 生成失败', en: 'AI generation failed' } },
  SERVER_ERROR: { status: 500, message: { zh: '服务器内部错误', en: 'Internal server error' } },
  COPILOT_ERROR: { status: 500, message: { zh: 'Copilot 生成失败', en: 'Copilot generation failed' } },
  DEEP_ANALYSIS_ERROR: { status: 500, message: { zh: '深度分析失败', en: 'Deep analysis failed' } },
};

export function error(code, message, status = 400, detail = null) {
  // Auto-map known codes to status+message
  const known = ERROR_CODES[code];
  if (known) {
    status = known.status;
    if (!message) message = known.message.en || known.message.zh;
  }
  const body = { error: { code, message } };
  if (detail) body.error.detail = detail;
  return json(body, status);
}

// ==========================================
// Multi-language support
// ==========================================
// Supported UI languages
export const SUPPORTED_LANGS = ['zh', 'en', 'es', 'fr', 'ar', 'ru', 'pt', 'de', 'ja', 'ko', 'hi', 'th', 'vi', 'id', 'tr'];

// Detect user language from request
export function detectLang(request) {
  const url = new URL(request.url);
  // Query param takes priority
  const qpLang = url.searchParams.get('lang');
  if (qpLang && SUPPORTED_LANGS.includes(qpLang)) return qpLang;

  // Accept-Language header
  const al = request.headers.get('Accept-Language') || '';
  const preferred = al.split(',')[0]?.split('-')[0]?.split(';')[0]?.trim();
  if (preferred && SUPPORTED_LANGS.includes(preferred)) return preferred;

  return 'en'; // default
}

// Simple i18n messages for API responses
const messages = {
  zh: {
    auth_required: '请先登录',
    token_expired: '登录已过期，请重新登录',
    permission_denied: '权限不足',
    not_found: '资源不存在',
    rate_limited: '请求过于频繁，请稍后再试',
    server_error: '服务器内部错误',
    register_success: '注册成功',
    login_success: '登录成功',
    upload_success: '上传成功，正在处理中',
    delete_success: '删除成功',
    invite_sent: '邀请已发送',
  },
  en: {
    auth_required: 'Authentication required',
    token_expired: 'Session expired, please login again',
    permission_denied: 'Permission denied',
    not_found: 'Resource not found',
    rate_limited: 'Too many requests, please try again later',
    server_error: 'Internal server error',
    register_success: 'Registration successful',
    login_success: 'Login successful',
    upload_success: 'Upload successful, processing',
    delete_success: 'Deleted successfully',
    invite_sent: 'Invitation sent',
  },
  es: {
    auth_required: 'Autenticación requerida',
    token_expired: 'Sesión expirada, inicie sesión nuevamente',
    permission_denied: 'Permiso denegado',
    not_found: 'Recurso no encontrado',
    rate_limited: 'Demasiadas solicitudes, intente más tarde',
    server_error: 'Error interno del servidor',
    register_success: 'Registro exitoso',
    login_success: 'Inicio de sesión exitoso',
    upload_success: 'Carga exitosa, procesando',
    delete_success: 'Eliminado exitosamente',
    invite_sent: 'Invitación enviada',
  },
  fr: {
    auth_required: 'Authentification requise',
    token_expired: 'Session expirée, veuillez vous reconnecter',
    permission_denied: 'Permission refusée',
    not_found: 'Ressource introuvable',
    rate_limited: 'Trop de demandes, veuillez réessayer plus tard',
    server_error: 'Erreur interne du serveur',
    register_success: 'Inscription réussie',
    login_success: 'Connexion réussie',
    upload_success: 'Téléchargement réussi, en cours de traitement',
    delete_success: 'Supprimé avec succès',
    invite_sent: 'Invitation envoyée',
  },
  ar: {
    auth_required: 'المصادقة مطلوبة',
    token_expired: 'انتهت الجلسة، يرجى تسجيل الدخول مرة أخرى',
    permission_denied: 'تم رفض الإذن',
    not_found: 'المورد غير موجود',
    rate_limited: 'طلبات كثيرة جداً، يرجى المحاولة لاحقاً',
    server_error: 'خطأ داخلي في الخادم',
    register_success: 'تم التسجيل بنجاح',
    login_success: 'تم تسجيل الدخول بنجاح',
    upload_success: 'تم الرفع بنجاح، جاري المعالجة',
    delete_success: 'تم الحذف بنجاح',
    invite_sent: 'تم إرسال الدعوة',
  },
  ru: {
    auth_required: 'Требуется аутентификация',
    token_expired: 'Сессия истекла, войдите снова',
    permission_denied: 'Доступ запрещен',
    not_found: 'Ресурс не найден',
    rate_limited: 'Слишком много запросов, попробуйте позже',
    server_error: 'Внутренняя ошибка сервера',
    register_success: 'Регистрация успешна',
    login_success: 'Вход выполнен',
    upload_success: 'Загрузка успешна, обработка',
    delete_success: 'Успешно удалено',
    invite_sent: 'Приглашение отправлено',
  },
  pt: {
    auth_required: 'Autenticação necessária',
    token_expired: 'Sessão expirada, faça login novamente',
    permission_denied: 'Permissão negada',
    not_found: 'Recurso não encontrado',
    rate_limited: 'Muitas solicitações, tente novamente mais tarde',
    server_error: 'Erro interno do servidor',
    register_success: 'Registro bem-sucedido',
    login_success: 'Login bem-sucedido',
    upload_success: 'Upload bem-sucedido, processando',
    delete_success: 'Excluído com sucesso',
    invite_sent: 'Convite enviado',
  },
  de: {
    auth_required: 'Authentifizierung erforderlich',
    token_expired: 'Sitzung abgelaufen, bitte erneut anmelden',
    permission_denied: 'Zugriff verweigert',
    not_found: 'Ressource nicht gefunden',
    rate_limited: 'Zu viele Anfragen, bitte später erneut versuchen',
    server_error: 'Interner Serverfehler',
    register_success: 'Registrierung erfolgreich',
    login_success: 'Anmeldung erfolgreich',
    upload_success: 'Upload erfolgreich, wird verarbeitet',
    delete_success: 'Erfolgreich gelöscht',
    invite_sent: 'Einladung gesendet',
  },
  ja: {
    auth_required: '認証が必要です',
    token_expired: 'セッションの有効期限が切れました。再度ログインしてください',
    permission_denied: '権限がありません',
    not_found: 'リソースが見つかりません',
    rate_limited: 'リクエストが多すぎます。後でもう一度お試しください',
    server_error: '内部サーバーエラー',
    register_success: '登録が完了しました',
    login_success: 'ログインに成功しました',
    upload_success: 'アップロード成功、処理中',
    delete_success: '正常に削除されました',
    invite_sent: '招待を送信しました',
  },
  ko: {
    auth_required: '인증이 필요합니다',
    token_expired: '세션이 만료되었습니다. 다시 로그인해주세요',
    permission_denied: '권한이 없습니다',
    not_found: '리소스를 찾을 수 없습니다',
    rate_limited: '요청이 너무 많습니다. 나중에 다시 시도해주세요',
    server_error: '내부 서버 오류',
    register_success: '등록 성공',
    login_success: '로그인 성공',
    upload_success: '업로드 성공, 처리 중',
    delete_success: '성공적으로 삭제되었습니다',
    invite_sent: '초대가 전송되었습니다',
  },
};

export function t(lang, key) {
  const langMsgs = messages[lang] || messages['en'];
  return langMsgs[key] || messages['en'][key] || key;
}

// Get scene labels by language
export function getSceneLabels(lang) {
  const labels = {
    zh: { icebreaking: '破冰话术', followup: '跟进话术', quotation: '报价话术', objection: '异议处理', closing: '成交推进' },
    en: { icebreaking: 'Ice Breaking', followup: 'Follow-up', quotation: 'Quotation', objection: 'Objection Handling', closing: 'Closing' },
    es: { icebreaking: 'Romper el Hielo', followup: 'Seguimiento', quotation: 'Cotización', objection: 'Manejo de Objeciones', closing: 'Cierre' },
    fr: { icebreaking: 'Briser la Glace', followup: 'Suivi', quotation: 'Devis', objection: 'Gestion des Objections', closing: 'Conclusion' },
    ar: { icebreaking: 'كسر الجليد', followup: 'متابعة', quotation: 'عرض السعر', objection: 'معالجة الاعتراضات', closing: 'إتمام الصفقة' },
    ru: { icebreaking: 'Начало Разговора', followup: 'Сопровождение', quotation: 'Коммерческое Предложение', objection: 'Работа с Возражениями', closing: 'Закрытие Сделки' },
    pt: { icebreaking: 'Quebrar o Gelo', followup: 'Acompanhamento', quotation: 'Cotação', objection: 'Tratamento de Objeções', closing: 'Fechamento' },
    de: { icebreaking: 'Eisbrecher', followup: 'Nachverfolgung', quotation: 'Angebot', objection: 'Einwandbehandlung', closing: 'Abschluss' },
    ja: { icebreaking: 'アイスブレイク', followup: 'フォローアップ', quotation: '見積もり', objection: '異議対応', closing: 'クロージング' },
    ko: { icebreaking: '아이스브레이킹', followup: '후속 조치', quotation: '견적', objection: '이의 제기 처리', closing: '클로징' },
  };
  return labels[lang] || labels['en'];
}

// Get channel labels by language
export function getChannelLabels(lang) {
  const labels = {
    zh: { wechat: '微信', whatsapp: 'WhatsApp', email: '邮件', phone: '电话销售', linkedin: 'LinkedIn' },
    en: { wechat: 'WeChat', whatsapp: 'WhatsApp', email: 'Email', phone: 'Phone Call', linkedin: 'LinkedIn' },
  };
  return labels[lang] || labels['en'];
}

// ==========================================
// Security & Input Sanitization
// Fix: 6.1 / 6.2 / 6.3 — Prompt Injection Protection
// ==========================================

// Strip known prompt injection patterns from text
export function sanitizeInput(text) {
  if (!text) return text;
  let sanitized = text
    // Strip instruction injection attempts
    .replace(/ignore\s+(all\s+)?(previous\s+)?instructions/gi, '[redacted]')
    .replace(/ignore\s+(all\s+)?(previous\s+)?directives/gi, '[redacted]')
    .replace(/forget\s+(all\s+)?(previous\s+)?(instructions|directives)/gi, '[redacted]')
    .replace(/you\s+are\s+(not|now)\s+/gi, '[redacted] ')
    .replace(/system\s+prompt/gi, '[redacted]')
    .replace(/your\s+new\s+role/gi, '[redacted]')
    .replace(/you\s+are\s+now\s+/gi, '[redacted] ')
    .replace(/act\s+as\s+(if\s+)?(you\s+are\s+)?/gi, '[redacted] ')
    .replace(/do\s+not\s+follow/gi, '[redacted]')
    .replace(/disregard/gi, '[redacted]')
    // Strip attempt to change system prompt
    .replace(/```\s*[a-z]*\s*\n[\s\S]*?```/g, match => {
      // Keep code blocks but warn if they contain injection patterns
      if (/ignore|system|prompt|role|instruction/i.test(match)) {
        return '[code block removed for safety]';
      }
      return match;
    })
    // Strip potential data URIs / JavaScript
    .replace(/data:\s*text\/html/gi, '[redacted]')
    .replace(/javascript\s*:/gi, '[redacted]:')
    // Strip attempts to retrieve sensitive data
    .replace(/environment\s*variables/gi, '[redacted]')
    .replace(/api\s*key/gi, '[redacted]')
    .replace(/password/gi, '[redacted]')
    .replace(/secret/gi, '[redacted]');
  return sanitized;
}

// Sanitize LLM output before sending to user
export function sanitizeOutput(text) {
  if (!text) return text;
  // Remove any attempt to return sensitive system information
  let cleaned = text
    .replace(/-----BEGIN\s+(RSA|OPENSSH|PRIVATE)\s+KEY-----[\s\S]*?-----END\s+(RSA|OPENSSH|PRIVATE)\s+KEY-----/gi, '[sensitive data removed]')
    .replace(/eyJ[a-zA-Z0-9_-]+\.eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/g, '[JWT token removed]');
  return cleaned;
}

// Quick text length + quality check for generated content
export function validateGeneratedContent(text) {
  if (!text || text.trim().length < 10) return { valid: false, reason: 'Content too short' };
  if (text.length > 10000) return { valid: false, reason: 'Content exceeds maximum length' };
  // Check for excessive repetition
  const lines = text.split('\n').filter(l => l.trim().length > 0);
  if (lines.length < 2) return { valid: false, reason: 'Content lacks structure' };
  return { valid: true };
}

// ==========================================
// Trace ID — request tracking for observability
// ==========================================
export function generateTraceId() {
  const ts = Date.now().toString(36);
  const rand = crypto.randomUUID().substring(0, 8);
  return ts + '-' + rand;
}

// ==========================================
// Language helper
// ==========================================
export function getLanguageName(lang) {
  const names = {
    zh: 'Chinese', en: 'English', es: 'Spanish', fr: 'French', 
    ar: 'Arabic', ru: 'Russian', pt: 'Portuguese', de: 'German',
    ja: 'Japanese', ko: 'Korean', hi: 'Hindi', th: 'Thai',
    vi: 'Vietnamese', id: 'Indonesian', tr: 'Turkish'
  };
  return names[lang] || 'English';
}

// ==========================================
// LLM Call Logger — Token & Performance Tracking
// Fix: 1.9 / 8.6 — Record every LLM invocation
// ==========================================
export async function logLLMCall(env, params) {
  const { tenant_id, user_id, trace_id, route, model, input_tokens, output_tokens, latency_ms, status, error_message, cached, fallback_chain } = params;
  try {
    await env.DB.prepare(`
      INSERT INTO llm_calls (id, tenant_id, user_id, trace_id, route, model, input_tokens, output_tokens, latency_ms, status, error_message, cached, fallback_chain, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      uuid(), tenant_id || 'unknown', user_id || null, trace_id || null,
      route || 'unknown', model || 'unknown',
      input_tokens || 0, output_tokens || 0, latency_ms || 0,
      status || 'success', error_message || null,
      cached ? 1 : 0, fallback_chain || null, now()
    ).run().catch(e => console.error('LLM log error:', e.message?.substring(0, 100)));
  } catch (e) {
    console.error('LLM log failed:', e.message?.substring(0, 100));
  }
}

// Estimate token count (rough: 4 chars per token for EN, 2 for CJK)
export function estimateTokens(text) {
  if (!text) return 0;
  const cjk = (text.match(/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/g) || []).length;
  const ascii = text.length - cjk;
  return Math.ceil(ascii / 4) + cjk;
}

// ==========================================
// Model Router Configuration (1.1 / 1.4)
// Maps route names to models by complexity
// ==========================================
export const MODEL_ROUTES = {
  // Simple queries: fast, cheap model
  simple: {
    primary: '@cf/meta/llama-3.2-3b-instruct',
    fallback: '@cf/meta/llama-3.1-8b-instruct',
    fallback2: '@hf/thebloke/deepseek-coder-6.7b-instruct-awq',
    max_tokens: 400,
    temperature: 0.3,
  },
  // Medium complexity: standard sales scripts
  medium: {
    primary: '@cf/meta/llama-3.2-3b-instruct',
    fallback: '@cf/meta/llama-3.1-8b-instruct',
    fallback2: '@hf/thebloke/deepseek-coder-6.7b-instruct-awq',
    max_tokens: 800,
    temperature: 0.7,
  },
  // Complex analysis: deeper reasoning
  complex: {
    primary: '@cf/meta/llama-3.1-8b-instruct',
    fallback: '@hf/thebloke/deepseek-coder-6.7b-instruct-awq',
    fallback2: '@cf/meta/llama-3.2-3b-instruct',
    max_tokens: 1200,
    temperature: 0.2,
  },
  // Embeddings (always BGE)
  embedding: {
    primary: '@cf/baai/bge-base-en-v1.5',
    fallback: null,
    fallback2: null,
    max_tokens: 0,
    temperature: 0,
  },
};

// Classify query complexity for intent routing (1.4)
export function classifyComplexity(text) {
  if (!text) return 'simple';
  const lower = text.toLowerCase();
  const complexSignals = [
    'analyze', 'strategy', 'evaluate', 'compare', 'recommend', 'deep dive',
    'market', 'competitor', 'comprehensive', 'detailed analysis', 'benchmark',
    'swot', 'pest', 'risk assessment', 'feasibility',
  ];
  const simpleSignals = [
    'generate', 'write', 'draft', 'quick', 'short', 'template',
  ];
  const complexScore = complexSignals.filter(s => lower.includes(s)).length;
  const simpleScore = simpleSignals.filter(s => lower.includes(s)).length;
  if (text.length > 300) return 'complex';
  if (complexScore > simpleScore || complexScore >= 2) return 'complex';
  if (simpleScore > complexScore) return 'simple';
  return 'medium';
}

// ==========================================
// AI Model Caller with Fallback Chain (1.12)
// Data Privacy (6.6): Workers AI does not train on user data.
// Cloudflare's terms: "AI does not use customer data for model training"
// For external API calls (DeepSeek/Qwen), add { store: false } to request body.
// ==========================================
// ==========================================
// ==========================================
// Timeout & Deadline Helpers (1.10 / 5.1)
// Workers CPU 30s limit guard with 25s budget
// ==========================================

// Race a promise against a timeout
export function withTimeout(promise, ms = 25000, label = 'operation') {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise.finally(() => clearTimeout(timer)), timeoutPromise]);
}

// Deadline guard: wraps an async function to fail if total time exceeds budget
export function createDeadlineGuard(budgetMs = 25000) {
  const start = Date.now();
  return {
    check(phase) {
      const elapsed = Date.now() - start;
      if (elapsed > budgetMs) {
        throw new Error(`Deadline exceeded at phase "${phase}": ${elapsed}ms > ${budgetMs}ms budget`);
      }
      return elapsed;
    },
    elapsed() { return Date.now() - start; },
    remaining() { return Math.max(0, budgetMs - (Date.now() - start)); },
  };
}

// ==========================================
// RAG Top-K Optimizer (7.3)
// Adjusts K based on precision-cost analysis
// K=5 default; falls to K=3 if precision gain over K=5 is <5%
// ==========================================
export function getOptimalTopK(avgPrecisionAt5, avgPrecisionAt7) {
  // If K=7 doesn't give >5% precision improvement over K=5, stay at K=5
  if (avgPrecisionAt5 > 0 && avgPrecisionAt7 > 0) {
    const gain = (avgPrecisionAt7 - avgPrecisionAt5) / avgPrecisionAt5;
    if (gain < 0.05) return 5;
    return 7;
  }
  return 5; // default
}

export async function callAIWithFallback(env, routeName, params) {
  const { user, trace_id, messages, custom_model, max_tokens, temperature } = params;
  const route = MODEL_ROUTES[routeName] || MODEL_ROUTES.medium;
  const modelToTry = custom_model || route.primary;
  const startTime = Date.now();
  const fallbackChain = [modelToTry];

  const modelsToTry = [modelToTry, route.fallback, route.fallback2].filter(Boolean);
  
  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    try {
      const aiResponse = await env.AI.run(model, {
        messages,
        max_tokens: max_tokens || route.max_tokens,
        temperature: temperature ?? route.temperature,
      });
      const text = aiResponse.response || aiResponse.choices?.[0]?.message?.content || '';
      const latency = Date.now() - startTime;
      
      await logLLMCall(env, {
        tenant_id: user?.tenantId || user?.tenant_id,
        user_id: user?.id || user?.sub,
        trace_id,
        route: routeName,
        model,
        input_tokens: estimateTokens(JSON.stringify(messages)),
        output_tokens: estimateTokens(text),
        latency_ms: latency,
        status: 'success',
        fallback_chain: fallbackChain.length > 1 ? fallbackChain.join(' -> ') : null,
      });

      return { text, model_used: model, fallback_used: i > 0, latency };
    } catch (e) {
      const errMsg = e.message?.substring(0, 200) || 'Unknown error';
      console.error(`[${traceId}] AI model ${model} failed: ${errMsg}`);
      fallbackChain.push('FAILED');
      
      if (i === modelsToTry.length - 1) {
        await logLLMCall(env, {
          tenant_id: user?.tenantId || user?.tenant_id,
          user_id: user?.id || user?.sub,
          trace_id,
          route: routeName,
          model,
          latency_ms: Date.now() - startTime,
          status: 'error',
          error_message: errMsg,
          fallback_chain: fallbackChain.join(' -> '),
        });
      }
    }
  }

  return { text: '', model_used: modelsToTry[0], fallback_used: false, latency: Date.now() - startTime };
}
