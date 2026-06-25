// ==========================================
// Genban App — WhatsApp 跟单助手
// Auth-checked, no login UI on this page
// ==========================================

import { api } from './api.js?v=3';

// ==========================================
// Auth Check (no UI — redirect if not logged in)
// ==========================================

async function checkAuth() {
  const token = localStorage.getItem('genban_token');
  if (!token) {
    window.location.href = 'https://genban.ai/';
    return false;
  }
  api.setToken(token);
  try {
    const data = await api.me();
    if (!data.user) throw new Error('Invalid session');
    // Save user info
    localStorage.setItem('genban_user', JSON.stringify(data.user));
    // Name is self-filled by user, not referenced from backend
    if (data.user.tenant_name) {
      const settings = loadSettings();
      if (!settings.company) {
        settings.company = data.user.tenant_name;
        saveSettingsToStorage(settings);
      }
    }
    return true;
  } catch (e) {
    api.setToken(null);
    localStorage.removeItem('genban_token');
    window.location.href = 'https://genban.ai/';
    return false;
  }
}

function logout() {
  api.setToken(null);
  localStorage.removeItem('genban_token');
  localStorage.removeItem('genban_user');
  window.location.href = 'https://genban.ai/';
}

// ==========================================
// Auth-aware fetch
// ==========================================
async function authFetch(url, options = {}) {
  const headers = { ...options.headers };
  if (api.token) headers['Authorization'] = 'Bearer ' + api.token;
  return fetch(url, { ...options, headers });
}

// ==========================================
// State
// ==========================================
let currentReply = '';
let editingLibIndex = -1;
let currentTagFilter = '';
let _autoFillingSearch = false;
let _autoMatchTimer = null;
let regenerateCount = 0;
let originalAiReply = '';
let replyEdited = false;
let currentTag = '通用';
let inviteCode = '';

// ==========================================
// Settings
// ==========================================
const SETTINGS_KEY = 'genban_settings';
const USER_KEY = 'salesperson_name';
const LIB_KEY = 'script_library';
const LANG_KEY = 'ui_language';
const AUTO_SCENARIOS_KEY = 'auto_scenarios';
const SCENE_THRESHOLD = 3;

function loadSettings() {
  try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); } catch(e) { return {}; }
}
function saveSettingsToStorage(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
function getCompanyKey() {
  const s = loadSettings();
  const key = (s.shortName || s.company || '').trim();
  if (key) return key;
  return getUserName() || 'default';
}

// ==========================================
// Language
// ==========================================
const LANG_MAP = {
  "zh": {
    "title": "📱 WhatsApp 跟单助手",
    "subtitle_suffix": "外贸专用",
    "salesperson": "业务员：",
    "name_placeholder": "输入名字",
    "stats_btn": "📊 统计",
    "settings_btn": "⚙️ 设置",
    "guide": "💡 客户发消息 → 你贴进来 → 生成回复 → 自己修改 → 点复制回复，自动保存到话术库",
    "input_label": "📥 粘贴客户的消息",
    "input_placeholder": "例如：Hi, what is your MOQ for nylon cable ties?",
    "gen_btn": "⚡ 生成回复",
    "gen_loading": "生成中...",
    "clear_btn": "清空",
    "reply_header": "📤 编辑回复（可直接修改）",
    "reply_hint": "点击文字直接改",
    "tag_label": "标签：",
    "copy_btn": "📋 复制回复",
    "copied": "✅ 已复制并保存",
    "regenerate_btn": "🔄 重新生成",
    "recommend_title": "📚 推荐话术（同类中使用最多的经典话术）",
    "scenarios_title": "📌 快捷场景（按使用频率排序）",
    "library_title": "📚 我的话术库",
    "library_count": "共 {count} 条话术",
    "library_search": "搜索话术内容、标签或客户原话...",
    "library_empty": "还没有保存话术<br>生成回复后点 复制回复 自动保存<br>⭐ = 使用次数，用得越多星级越高",
    "library_no_match": "没有匹配的话术",
    "clear_filter": "✕ 显示全部",
    "mobile_tab_input": "📝 输入 & 回复",
    "mobile_tab_library": "📚 话术库",
    "stats_title": "📊 使用统计（{count} 条话术）",
    "stats_user": "业务员",
    "stats_ai": "AI",
    "stats_human": "人工",
    "stats_uses": "使用",
    "toast_saved": "已复制到剪贴板，同时保存到话术库",
    "toast_copied": "已复制到剪贴板",
    "toast_deleted": "已删除",
    "toast_updated": "话术已更新",
    "toast_settings_saved": "行业设置已保存，编码已生成",
    "toast_settings_saved2": "行业设置已保存",
    "toast_matched": "已匹配并应用公司设置",
    "settings_title": "⚙️ 行业设置",
    "settings_join_title": "🔑 已有公司编码？直接加入",
    "settings_join_placeholder": "输入 6 位编码，如 A3K9X2",
    "settings_join_btn": "匹配加入",
    "settings_or": "—— 或者手动填写 ——",
    "settings_company": "公司 / 品牌名",
    "settings_company_placeholder": "如：ABC Electronics Co., Ltd.",
    "settings_shortname": "公司简称（用于标识和分享）",
    "settings_shortname_placeholder": "如：ABC",
    "settings_product": "产品关键词",
    "settings_product_placeholder": "如：LED strip light, nylon cable tie",
    "settings_desc": "产品简介 / 卖点",
    "settings_desc_placeholder": "如：工厂直销，CE/UL认证，接受OEM定制...",
    "settings_code_display": "✅ 公司已注册，编码发给同事即可加入",
    "settings_save": "💾 保存设置",
    "settings_close": "✕",
    "edit_title": "✏️ 编辑话术",
    "edit_tag_placeholder": "标签，如：报价/样品/OEM/通用",
    "edit_cancel": "取消",
    "edit_save": "💾 保存",
    "scenario_labels": {
      "询盘": "新客户来询盘",
      "报价": "客户问报价",
      "样品": "客户要样品",
      "交期": "客户问交期",
      "砍价": "客户嫌价高",
      "付款": "客户问付款",
      "OEM": "客户要 OEM",
      "自报家门": "客户自报家门",
      "通用": "客户只发关键词",
      "物流": "客户催物流",
      "逼单": "逼单催促下单"
    },
    "count_label": "复制 {count} 次"
  },
  "en": {
    "title": "📱 WhatsApp Sales Assistant",
    "subtitle_suffix": "Foreign Trade",
    "salesperson": "Salesperson:",
    "name_placeholder": "Enter name",
    "stats_btn": "📊 Stats",
    "settings_btn": "⚙️ Settings",
    "guide": "💡 Customer messages → Paste here → Generate reply → Edit → Click copy to save to library",
    "input_label": "📥 Paste customer message",
    "input_placeholder": "e.g. Hi, what is your MOQ for cable ties?",
    "gen_btn": "⚡ Generate Reply",
    "gen_loading": "Generating...",
    "clear_btn": "Clear",
    "reply_header": "📤 Edit Reply (click to edit)",
    "reply_hint": "Click text to edit",
    "tag_label": "Tag:",
    "copy_btn": "📋 Copy Reply",
    "copied": "✅ Copied & Saved",
    "regenerate_btn": "🔄 Regenerate",
    "recommend_title": "📚 Recommended Scripts (most used in this category)",
    "scenarios_title": "📌 Quick Scenarios (by frequency)",
    "library_title": "📚 My Script Library",
    "library_count": "{count} scripts",
    "library_search": "Search scripts, tags, or customer messages...",
    "library_empty": "No scripts yet<br>Generate a reply and click Copy Reply to save<br>⭐ = usage count, more stars = better",
    "library_no_match": "No matching scripts",
    "clear_filter": "✕ Show All",
    "mobile_tab_input": "📝 Input & Reply",
    "mobile_tab_library": "📚 Library",
    "stats_title": "📊 Usage Stats ({count} scripts)",
    "stats_user": "User",
    "stats_ai": "AI",
    "stats_human": "Human",
    "stats_uses": "Uses",
    "toast_saved": "Copied to clipboard & saved to library",
    "toast_copied": "Copied to clipboard",
    "toast_deleted": "Deleted",
    "toast_updated": "Script updated",
    "toast_settings_saved": "Settings saved, code generated",
    "toast_settings_saved2": "Settings saved",
    "toast_matched": "Company matched & applied",
    "settings_title": "⚙️ Industry Settings",
    "settings_join_title": "🔑 Have a company code? Join now",
    "settings_join_placeholder": "Enter 6-digit code, e.g. A3K9X2",
    "settings_join_btn": "Join",
    "settings_or": "—— Or fill in manually ——",
    "settings_company": "Company / Brand Name",
    "settings_company_placeholder": "e.g. ABC Electronics Co., Ltd.",
    "settings_shortname": "Short Name (for sharing)",
    "settings_shortname_placeholder": "e.g. ABC",
    "settings_product": "Product Keywords",
    "settings_product_placeholder": "e.g. LED strip light, nylon cable tie",
    "settings_desc": "Product Description / Selling Points",
    "settings_desc_placeholder": "e.g. Factory direct, CE/UL certified, OEM available...",
    "settings_code_display": "✅ Company registered. Share this code with colleagues.",
    "settings_save": "💾 Save Settings",
    "settings_close": "✕",
    "edit_title": "✏️ Edit Script",
    "edit_tag_placeholder": "Tag, e.g. Quote/Sample/OEM/General",
    "edit_cancel": "Cancel",
    "edit_save": "💾 Save",
    "scenario_labels": {
      "询盘": "New Inquiry",
      "报价": "Price Request",
      "样品": "Sample Request",
      "交期": "Lead Time",
      "砍价": "Price Too High",
      "付款": "Payment Terms",
      "OEM": "OEM Request",
      "自报家门": "Self Introduction",
      "通用": "Keyword Only",
      "物流": "Shipping Status",
      "逼单": "Closing Follow-up"
    },
    "count_label": "Copied {count} times"
  },
  "es": {
    "title": "📱 Asistente de Ventas WhatsApp",
    "subtitle_suffix": "Comercio Exterior",
    "salesperson": "Vendedor:",
    "name_placeholder": "Ingrese nombre",
    "stats_btn": "📊 Estadísticas",
    "settings_btn": "⚙️ Configuración",
    "guide": "💡 Mensaje del cliente → Pegar aquí → Generar respuesta → Editar → Copiar para guardar",
    "input_label": "📥 Pegar mensaje del cliente",
    "input_placeholder": "ej. Hola, ¿cuál es su MOQ?",
    "gen_btn": "⚡ Generar Respuesta",
    "gen_loading": "Generando...",
    "clear_btn": "Limpiar",
    "reply_header": "📤 Editar Respuesta",
    "reply_hint": "Clic para editar",
    "tag_label": "Etiqueta:",
    "copy_btn": "📋 Copiar Respuesta",
    "copied": "✅ Copiado y Guardado",
    "regenerate_btn": "🔄 Regenerar",
    "recommend_title": "📚 Scripts Recomendados",
    "scenarios_title": "📌 Escenarios Rápidos",
    "library_title": "📚 Mi Biblioteca",
    "library_count": "{count} scripts",
    "library_search": "Buscar scripts, etiquetas...",
    "library_empty": "Sin scripts aún<br>Genere una respuesta y haga clic en Copiar",
    "library_no_match": "Sin coincidencias",
    "clear_filter": "✕ Mostrar Todo",
    "mobile_tab_input": "📝 Entrada",
    "mobile_tab_library": "📚 Biblioteca",
    "stats_title": "📊 Estadísticas ({count} scripts)",
    "stats_user": "Usuario",
    "stats_ai": "IA",
    "stats_human": "Humano",
    "stats_uses": "Usos",
    "toast_saved": "Copiado y guardado en la biblioteca",
    "toast_copied": "Copiado al portapapeles",
    "toast_deleted": "Eliminado",
    "toast_updated": "Script actualizado",
    "toast_settings_saved": "Configuración guardada, código generado",
    "toast_settings_saved2": "Configuración guardada",
    "toast_matched": "Empresa emparejada",
    "settings_title": "⚙️ Configuración",
    "settings_join_title": "🔑 ¿Tiene un código? Únase",
    "settings_join_placeholder": "Ingrese código de 6 dígitos",
    "settings_join_btn": "Unirse",
    "settings_or": "—— O complete manualmente ——",
    "settings_company": "Empresa / Marca",
    "settings_company_placeholder": "ej. ABC Electronics Co., Ltd.",
    "settings_shortname": "Nombre Corto (para compartir)",
    "settings_shortname_placeholder": "ej. ABC",
    "settings_product": "Palabras Clave del Producto",
    "settings_product_placeholder": "ej. Tira LED, conector automotriz",
    "settings_desc": "Descripción del Producto",
    "settings_desc_placeholder": "ej. Fábrica directa, certificado CE/UL...",
    "settings_code_display": "✅ Empresa registrada. Comparta este código.",
    "settings_save": "💾 Guardar",
    "settings_close": "✕",
    "edit_title": "✏️ Editar Script",
    "edit_tag_placeholder": "Etiqueta, ej. Cotización/Muestra/OEM",
    "edit_cancel": "Cancelar",
    "edit_save": "💾 Guardar",
    "scenario_labels": {
      "询盘": "Nueva Consulta",
      "报价": "Solicitud Precio",
      "样品": "Muestra",
      "交期": "Plazo Entrega",
      "砍价": "Precio Alto",
      "付款": "Pago",
      "OEM": "Solicitud OEM",
      "自报家门": "Presentación",
      "通用": "Palabra Clave",
      "物流": "Envío",
      "逼单": "Seguimiento"
    },
    "count_label": "Copiado {count} veces"
  },
  "fr": {
    "title": "📱 Assistant Commercial WhatsApp",
    "subtitle_suffix": "Commerce International",
    "salesperson": "Commercial:",
    "name_placeholder": "Entrez le nom",
    "stats_btn": "📊 Statistiques",
    "settings_btn": "⚙️ Paramètres",
    "guide": "💡 Message client → Coller → Générer → Modifier → Copier pour sauvegarder",
    "input_label": "📥 Coller le message",
    "input_placeholder": "ex. Bonjour, quel est votre MOQ?",
    "gen_btn": "⚡ Générer",
    "gen_loading": "Génération...",
    "clear_btn": "Effacer",
    "reply_header": "📤 Modifier la réponse",
    "reply_hint": "Cliquez pour modifier",
    "tag_label": "Étiquette:",
    "copy_btn": "📋 Copier",
    "copied": "✅ Copié et Sauvegardé",
    "regenerate_btn": "🔄 Régénérer",
    "recommend_title": "📚 Scripts Recommandés",
    "scenarios_title": "📌 Scénarios Rapides",
    "library_title": "📚 Ma Bibliothèque",
    "library_count": "{count} scripts",
    "library_search": "Rechercher scripts, étiquettes...",
    "library_empty": "Aucun script<br>Générez une réponse et cliquez sur Copier",
    "library_no_match": "Aucun résultat",
    "clear_filter": "✕ Tout Afficher",
    "mobile_tab_input": "📝 Saisie",
    "mobile_tab_library": "📚 Bibliothèque",
    "stats_title": "📊 Stats ({count} scripts)",
    "stats_user": "Utilisateur",
    "stats_ai": "IA",
    "stats_human": "Humain",
    "stats_uses": "Utilisations",
    "toast_saved": "Copié et sauvegardé",
    "toast_copied": "Copié",
    "toast_deleted": "Supprimé",
    "toast_updated": "Script mis à jour",
    "toast_settings_saved": "Paramètres sauvegardés",
    "toast_settings_saved2": "Paramètres sauvegardés",
    "toast_matched": "Entreprise associée",
    "settings_title": "⚙️ Paramètres",
    "settings_join_title": "🔑 Vous avez un code? Rejoindre",
    "settings_join_placeholder": "Entrez le code à 6 chiffres",
    "settings_join_btn": "Rejoindre",
    "settings_or": "—— Ou remplir manuellement ——",
    "settings_company": "Entreprise / Marque",
    "settings_company_placeholder": "ex. ABC Electronics Co., Ltd.",
    "settings_shortname": "Nom Court (partage)",
    "settings_shortname_placeholder": "ex. ABC",
    "settings_product": "Mots-clés Produit",
    "settings_product_placeholder": "ex. Bande LED, connecteur auto",
    "settings_desc": "Description du Produit",
    "settings_desc_placeholder": "ex. Usine directe, certifié CE/UL...",
    "settings_code_display": "✅ Entreprise enregistrée. Partagez ce code.",
    "settings_save": "💾 Enregistrer",
    "settings_close": "✕",
    "edit_title": "✏️ Modifier",
    "edit_tag_placeholder": "Étiquette, ex. Devis/Échantillon/OEM",
    "edit_cancel": "Annuler",
    "edit_save": "💾 Sauvegarder",
    "scenario_labels": {
      "询盘": "Demande",
      "报价": "Prix",
      "样品": "Échantillon",
      "交期": "Délai",
      "砍价": "Négociation",
      "付款": "Paiement",
      "OEM": "OEM",
      "自报家门": "Présentation",
      "通用": "Général",
      "物流": "Livraison",
      "逼单": "Relance"
    },
    "count_label": "Copié {count} fois"
  },
  "ar": {
    "title": "📱 مساعد مبيعات واتساب",
    "subtitle_suffix": "تجارة خارجية",
    "salesperson": "مندوب:",
    "name_placeholder": "أدخل الاسم",
    "stats_btn": "📊 إحصائيات",
    "settings_btn": "⚙️ إعدادات",
    "guide": "💡 رسالة العميل → الصق هنا → إنشاء رد → تعديل → نسخ للحفظ",
    "input_label": "📥 الصق رسالة العميل",
    "input_placeholder": "مثال: مرحباً، ما هو الحد الأدنى للطلب؟",
    "gen_btn": "⚡ إنشاء رد",
    "gen_loading": "جارٍ...",
    "clear_btn": "مسح",
    "reply_header": "📤 تعديل الرد",
    "reply_hint": "انقر للتعديل",
    "tag_label": "تصنيف:",
    "copy_btn": "📋 نسخ الرد",
    "copied": "✅ تم النسخ والحفظ",
    "regenerate_btn": "🔄 إعادة",
    "recommend_title": "📚 نصوص موصى بها",
    "scenarios_title": "📌 سيناريوهات سريعة",
    "library_title": "📚 مكتبتي",
    "library_count": "{count} نص",
    "library_search": "بحث في النصوص...",
    "library_empty": "لا توجد نصوص بعد",
    "library_no_match": "لا توجد نتائج",
    "clear_filter": "✕ عرض الكل",
    "mobile_tab_input": "📝 إدخال",
    "mobile_tab_library": "📚 المكتبة",
    "stats_title": "📊 إحصائيات ({count})",
    "stats_user": "مستخدم",
    "stats_ai": "ذكاء",
    "stats_human": "بشري",
    "stats_uses": "استخدام",
    "toast_saved": "تم النسخ والحفظ",
    "toast_copied": "تم النسخ",
    "toast_deleted": "تم الحذف",
    "toast_updated": "تم التحديث",
    "toast_settings_saved": "تم الحفظ",
    "toast_settings_saved2": "تم الحفظ",
    "toast_matched": "تم المطابقة",
    "settings_title": "⚙️ إعدادات",
    "settings_join_title": "🔑 لديك رمز؟ انضم",
    "settings_join_placeholder": "أدخل الرمز المكون من 6 أحرف",
    "settings_join_btn": "انضمام",
    "settings_or": "—— أو املأ يدوياً ——",
    "settings_company": "الشركة / العلامة",
    "settings_company_placeholder": "مثال: ABC Electronics",
    "settings_shortname": "الاسم المختصر",
    "settings_shortname_placeholder": "مثال: ABC",
    "settings_product": "كلمات المنتج",
    "settings_product_placeholder": "مثال: شريط LED",
    "settings_desc": "وصف المنتج",
    "settings_desc_placeholder": "مثال: مصنع مباشر، معتمد CE...",
    "settings_code_display": "✅ تم التسجيل. شارك هذا الرمز.",
    "settings_save": "💾 حفظ",
    "settings_close": "✕",
    "edit_title": "✏️ تعديل",
    "edit_tag_placeholder": "تصنيف",
    "edit_cancel": "إلغاء",
    "edit_save": "💾 حفظ",
    "scenario_labels": {
      "询盘": "استفسار",
      "报价": "سعر",
      "样品": "عينة",
      "交期": "موعد",
      "砍价": "تفاوض",
      "付款": "دفع",
      "OEM": "تصنيع",
      "自报家门": "تعريف",
      "通用": "عام",
      "物流": "شحن",
      "逼单": "متابعة"
    },
    "count_label": "تم النسخ {count} مرة"
  },
  "ru": {
    "title": "📱 WhatsApp Ассистент Продаж",
    "subtitle_suffix": "Внешняя Торговля",
    "salesperson": "Менеджер:",
    "name_placeholder": "Введите имя",
    "stats_btn": "📊 Статистика",
    "settings_btn": "⚙️ Настройки",
    "guide": "💡 Сообщение → Вставить → Создать → Изменить → Копировать",
    "input_label": "📥 Вставить сообщение",
    "input_placeholder": "напр. Здравствуйте, какой у вас MOQ?",
    "gen_btn": "⚡ Создать Ответ",
    "gen_loading": "Создание...",
    "clear_btn": "Очистить",
    "reply_header": "📤 Редактировать ответ",
    "reply_hint": "Нажмите для редактирования",
    "tag_label": "Тег:",
    "copy_btn": "📋 Копировать",
    "copied": "✅ Скопировано",
    "regenerate_btn": "🔄 Обновить",
    "recommend_title": "📚 Рекомендации",
    "scenarios_title": "📌 Сценарии",
    "library_title": "📚 Библиотека",
    "library_count": "{count} скриптов",
    "library_search": "Поиск скриптов...",
    "library_empty": "Скриптов пока нет",
    "library_no_match": "Нет совпадений",
    "clear_filter": "✕ Все",
    "mobile_tab_input": "📝 Ввод",
    "mobile_tab_library": "📚 Библ.",
    "stats_title": "📊 Статистика ({count})",
    "stats_user": "Польз.",
    "stats_ai": "ИИ",
    "stats_human": "Чел.",
    "stats_uses": "Исп.",
    "toast_saved": "Скопировано и сохранено",
    "toast_copied": "Скопировано",
    "toast_deleted": "Удалено",
    "toast_updated": "Обновлено",
    "toast_settings_saved": "Сохранено",
    "toast_settings_saved2": "Сохранено",
    "toast_matched": "Компания найдена",
    "settings_title": "⚙️ Настройки",
    "settings_join_title": "🔑 Есть код? Войти",
    "settings_join_placeholder": "Введите 6-значный код",
    "settings_join_btn": "Войти",
    "settings_or": "—— Или заполните ——",
    "settings_company": "Компания",
    "settings_company_placeholder": "напр. ООО Техника",
    "settings_shortname": "Краткое название",
    "settings_shortname_placeholder": "напр. Tech",
    "settings_product": "Ключевые слова",
    "settings_product_placeholder": "напр. светодиодная лента",
    "settings_desc": "Описание продукта",
    "settings_desc_placeholder": "напр. Завод, сертификат CE...",
    "settings_code_display": "✅ Зарегистрировано. Поделитесь кодом.",
    "settings_save": "💾 Сохранить",
    "settings_close": "✕",
    "edit_title": "✏️ Редактировать",
    "edit_tag_placeholder": "Тег",
    "edit_cancel": "Отмена",
    "edit_save": "💾 Сохранить",
    "scenario_labels": {
      "询盘": "Запрос",
      "报价": "Цена",
      "样品": "Образец",
      "交期": "Срок",
      "砍价": "Торг",
      "付款": "Оплата",
      "OEM": "OEM",
      "自报家门": "Знакомство",
      "通用": "Общее",
      "物流": "Доставка",
      "逼单": "Закрытие"
    },
    "count_label": "{count} раз"
  },
  "pt": {
    "title": "📱 Assistente de Vendas WhatsApp",
    "subtitle_suffix": "Comércio Exterior",
    "salesperson": "Vendedor:",
    "name_placeholder": "Digite o nome",
    "stats_btn": "📊 Estatísticas",
    "settings_btn": "⚙️ Config.",
    "guide": "💡 Mensagem → Colar → Gerar → Editar → Copiar para salvar",
    "input_label": "📥 Colar mensagem",
    "input_placeholder": "ex. Olá, qual é o MOQ?",
    "gen_btn": "⚡ Gerar Resposta",
    "gen_loading": "Gerando...",
    "clear_btn": "Limpar",
    "reply_header": "📤 Editar Resposta",
    "reply_hint": "Clique para editar",
    "tag_label": "Tag:",
    "copy_btn": "📋 Copiar",
    "copied": "✅ Copiado",
    "regenerate_btn": "🔄 Regenerar",
    "recommend_title": "📚 Recomendados",
    "scenarios_title": "📌 Cenários",
    "library_title": "📚 Biblioteca",
    "library_count": "{count} scripts",
    "library_search": "Buscar scripts...",
    "library_empty": "Sem scripts ainda",
    "library_no_match": "Sem resultados",
    "clear_filter": "✕ Todos",
    "mobile_tab_input": "📝 Entrada",
    "mobile_tab_library": "📚 Biblioteca",
    "stats_title": "📊 Stats ({count})",
    "stats_user": "Usuário",
    "stats_ai": "IA",
    "stats_human": "Humano",
    "stats_uses": "Usos",
    "toast_saved": "Copiado e salvo",
    "toast_copied": "Copiado",
    "toast_deleted": "Excluído",
    "toast_updated": "Atualizado",
    "toast_settings_saved": "Salvo",
    "toast_settings_saved2": "Salvo",
    "toast_matched": "Empresa encontrada",
    "settings_title": "⚙️ Configurações",
    "settings_join_title": "🔑 Tem código? Entrar",
    "settings_join_placeholder": "Digite o código",
    "settings_join_btn": "Entrar",
    "settings_or": "—— Ou preencha ——",
    "settings_company": "Empresa",
    "settings_company_placeholder": "ex. ABC Ltda",
    "settings_shortname": "Nome Curto",
    "settings_shortname_placeholder": "ex. ABC",
    "settings_product": "Palavras-chave",
    "settings_product_placeholder": "ex. Fita LED",
    "settings_desc": "Descrição",
    "settings_desc_placeholder": "ex. Fábrica, certificado CE...",
    "settings_code_display": "✅ Registrado. Compartilhe este código.",
    "settings_save": "💾 Salvar",
    "settings_close": "✕",
    "edit_title": "✏️ Editar",
    "edit_tag_placeholder": "Tag",
    "edit_cancel": "Cancelar",
    "edit_save": "💾 Salvar",
    "scenario_labels": {
      "询盘": "Cotação",
      "报价": "Preço",
      "样品": "Amostra",
      "交期": "Prazo",
      "砍价": "Negociação",
      "付款": "Pagamento",
      "OEM": "OEM",
      "自报家门": "Apresentação",
      "通用": "Geral",
      "物流": "Envio",
      "逼单": "Fechamento"
    },
    "count_label": "{count} vezes"
  },
  "de": {
    "title": "📱 WhatsApp Vertriebsassistent",
    "subtitle_suffix": "Außenhandel",
    "salesperson": "Vertriebler:",
    "name_placeholder": "Name eingeben",
    "stats_btn": "📊 Statistik",
    "settings_btn": "⚙️ Einstellungen",
    "guide": "💡 Nachricht → Einfügen → Erstellen → Bearbeiten → Kopieren",
    "input_label": "📥 Nachricht einfügen",
    "input_placeholder": "z.B. Hallo, was ist Ihre MOQ?",
    "gen_btn": "⚡ Antwort Erstellen",
    "gen_loading": "Erstellen...",
    "clear_btn": "Löschen",
    "reply_header": "📤 Antwort Bearbeiten",
    "reply_hint": "Zum Bearbeiten klicken",
    "tag_label": "Tag:",
    "copy_btn": "📋 Kopieren",
    "copied": "✅ Kopiert",
    "regenerate_btn": "🔄 Neu",
    "recommend_title": "📚 Empfohlen",
    "scenarios_title": "📌 Szenarien",
    "library_title": "📚 Bibliothek",
    "library_count": "{count} Skripte",
    "library_search": "Skripte durchsuchen...",
    "library_empty": "Noch keine Skripte",
    "library_no_match": "Keine Treffer",
    "clear_filter": "✕ Alle",
    "mobile_tab_input": "📝 Eingabe",
    "mobile_tab_library": "📚 Bib.",
    "stats_title": "📊 Stats ({count})",
    "stats_user": "Nutzer",
    "stats_ai": "KI",
    "stats_human": "Manuell",
    "stats_uses": "Nutzung",
    "toast_saved": "Kopiert & gespeichert",
    "toast_copied": "Kopiert",
    "toast_deleted": "Gelöscht",
    "toast_updated": "Aktualisiert",
    "toast_settings_saved": "Gespeichert",
    "toast_settings_saved2": "Gespeichert",
    "toast_matched": "Firma gefunden",
    "settings_title": "⚙️ Einstellungen",
    "settings_join_title": "🔑 Code? Beitreten",
    "settings_join_placeholder": "6-stelligen Code eingeben",
    "settings_join_btn": "Beitreten",
    "settings_or": "—— Oder manuell ——",
    "settings_company": "Firma",
    "settings_company_placeholder": "z.B. ABC GmbH",
    "settings_shortname": "Kurzname",
    "settings_shortname_placeholder": "z.B. ABC",
    "settings_product": "Produkt Keywords",
    "settings_product_placeholder": "z.B. LED-Streifen",
    "settings_desc": "Produktbeschreibung",
    "settings_desc_placeholder": "z.B. Fabrik direkt, CE zertifiziert...",
    "settings_code_display": "✅ Registriert. Code teilen.",
    "settings_save": "💾 Speichern",
    "settings_close": "✕",
    "edit_title": "✏️ Bearbeiten",
    "edit_tag_placeholder": "Tag",
    "edit_cancel": "Abbrechen",
    "edit_save": "💾 Speichern",
    "scenario_labels": {
      "询盘": "Anfrage",
      "报价": "Preis",
      "样品": "Muster",
      "交期": "Lieferzeit",
      "砍价": "Verhandlung",
      "付款": "Zahlung",
      "OEM": "OEM",
      "自报家门": "Vorstellung",
      "通用": "Allgemein",
      "物流": "Versand",
      "逼单": "Abschluss"
    },
    "count_label": "{count} mal"
  },
  "ja": {
    "title": "📱 WhatsApp 営業アシスタント",
    "subtitle_suffix": "貿易",
    "salesperson": "担当者:",
    "name_placeholder": "名前を入力",
    "stats_btn": "📊 統計",
    "settings_btn": "⚙️ 設定",
    "guide": "💡 メッセージ→貼付→生成→編集→コピーで保存",
    "input_label": "📥 メッセージを貼付",
    "input_placeholder": "例: MOQはいくらですか？",
    "gen_btn": "⚡ 返信を生成",
    "gen_loading": "生成中...",
    "clear_btn": "クリア",
    "reply_header": "📤 返信を編集",
    "reply_hint": "クリックで編集",
    "tag_label": "タグ:",
    "copy_btn": "📋 コピー",
    "copied": "✅ コピー済",
    "regenerate_btn": "🔄 再生成",
    "recommend_title": "📚 おすすめ",
    "scenarios_title": "📌 クイックシナリオ",
    "library_title": "📚 スクリプト庫",
    "library_count": "{count}件",
    "library_search": "検索...",
    "library_empty": "まだ保存されていません",
    "library_no_match": "一致なし",
    "clear_filter": "✕ 全て表示",
    "mobile_tab_input": "📝 入力",
    "mobile_tab_library": "📚 ライブラリ",
    "stats_title": "📊 統計 ({count})",
    "stats_user": "ユーザー",
    "stats_ai": "AI",
    "stats_human": "手動",
    "stats_uses": "使用",
    "toast_saved": "コピーして保存しました",
    "toast_copied": "コピーしました",
    "toast_deleted": "削除しました",
    "toast_updated": "更新しました",
    "toast_settings_saved": "保存しました",
    "toast_settings_saved2": "保存しました",
    "toast_matched": "会社が見つかりました",
    "settings_title": "⚙️ 設定",
    "settings_join_title": "🔑 コードをお持ちですか？",
    "settings_join_placeholder": "6桁のコードを入力",
    "settings_join_btn": "参加",
    "settings_or": "—— または手動入力 ——",
    "settings_company": "会社名",
    "settings_company_placeholder": "例: ABC株式会社",
    "settings_shortname": "略称",
    "settings_shortname_placeholder": "例: ABC",
    "settings_product": "製品キーワード",
    "settings_product_placeholder": "例: LEDストリップ",
    "settings_desc": "製品説明",
    "settings_desc_placeholder": "例: 工場直販、CE認証...",
    "settings_code_display": "✅ 登録完了。このコードを共有してください。",
    "settings_save": "💾 保存",
    "settings_close": "✕",
    "edit_title": "✏️ 編集",
    "edit_tag_placeholder": "タグ",
    "edit_cancel": "キャンセル",
    "edit_save": "💾 保存",
    "scenario_labels": {
      "询盘": "問合せ",
      "报价": "価格",
      "样品": "サンプル",
      "交期": "納期",
      "砍价": "値引交渉",
      "付款": "支払",
      "OEM": "OEM",
      "自报家门": "自己紹介",
      "通用": "一般",
      "物流": "配送",
      "逼单": "クロージング"
    },
    "count_label": "{count}回"
  },
  "ko": {
    "title": "📱 WhatsApp 영업 도우미",
    "subtitle_suffix": "무역",
    "salesperson": "담당자:",
    "name_placeholder": "이름 입력",
    "stats_btn": "📊 통계",
    "settings_btn": "⚙️ 설정",
    "guide": "💡 메시지→붙여넣기→생성→편집→복사로 저장",
    "input_label": "📥 메시지 붙여넣기",
    "input_placeholder": "예: MOQ가 어떻게 되나요?",
    "gen_btn": "⚡ 답변 생성",
    "gen_loading": "생성 중...",
    "clear_btn": "지우기",
    "reply_header": "📤 답변 편집",
    "reply_hint": "클릭하여 편집",
    "tag_label": "태그:",
    "copy_btn": "📋 복사",
    "copied": "✅ 복사됨",
    "regenerate_btn": "🔄 재생성",
    "recommend_title": "📚 추천",
    "scenarios_title": "📌 빠른 시나리오",
    "library_title": "📚 스크립트",
    "library_count": "{count}개",
    "library_search": "검색...",
    "library_empty": "아직 저장되지 않음",
    "library_no_match": "일치 없음",
    "clear_filter": "✕ 모두 보기",
    "mobile_tab_input": "📝 입력",
    "mobile_tab_library": "📚 라이브러리",
    "stats_title": "📊 통계 ({count})",
    "stats_user": "사용자",
    "stats_ai": "AI",
    "stats_human": "수동",
    "stats_uses": "사용",
    "toast_saved": "복사 및 저장됨",
    "toast_copied": "복사됨",
    "toast_deleted": "삭제됨",
    "toast_updated": "업데이트됨",
    "toast_settings_saved": "저장됨",
    "toast_settings_saved2": "저장됨",
    "toast_matched": "회사 찾음",
    "settings_title": "⚙️ 설정",
    "settings_join_title": "🔑 코드가 있나요?",
    "settings_join_placeholder": "6자리 코드 입력",
    "settings_join_btn": "참여",
    "settings_or": "—— 또는 직접 입력 ——",
    "settings_company": "회사명",
    "settings_company_placeholder": "예: ABC전자",
    "settings_shortname": "약칭",
    "settings_shortname_placeholder": "예: ABC",
    "settings_product": "제품 키워드",
    "settings_product_placeholder": "예: LED 스트립",
    "settings_desc": "제품 설명",
    "settings_desc_placeholder": "예: 공장 직판, CE 인증...",
    "settings_code_display": "✅ 등록 완료. 이 코드를 공유하세요.",
    "settings_save": "💾 저장",
    "settings_close": "✕",
    "edit_title": "✏️ 편집",
    "edit_tag_placeholder": "태그",
    "edit_cancel": "취소",
    "edit_save": "💾 저장",
    "scenario_labels": {
      "询盘": "문의",
      "报价": "가격",
      "样品": "샘플",
      "交期": "납기",
      "砍价": "협상",
      "付款": "결제",
      "OEM": "OEM",
      "自报家门": "소개",
      "通用": "일반",
      "物流": "배송",
      "逼单": "클로징"
    },
    "count_label": "{count}회"
  },
  "th": {
    "title": "📱 ผู้ช่วยขาย WhatsApp",
    "subtitle_suffix": "การค้าต่างประเทศ",
    "salesperson": "พนักงานขาย:",
    "name_placeholder": "ใส่ชื่อ",
    "stats_btn": "📊 สถิติ",
    "settings_btn": "⚙️ ตั้งค่า",
    "guide": "💡 ข้อความลูกค้า → วาง → สร้าง → แก้ไข → คลิกคัดลอกเพื่อบันทึก",
    "input_label": "📥 วางข้อความลูกค้า",
    "input_placeholder": "เช่น: MOQ ของคุณคือเท่าไหร่?",
    "gen_btn": "⚡ สร้างคำตอบ",
    "gen_loading": "กำลังสร้าง...",
    "clear_btn": "ล้าง",
    "reply_header": "📤 แก้ไขคำตอบ",
    "reply_hint": "คลิกเพื่อแก้ไข",
    "tag_label": "แท็ก:",
    "copy_btn": "📋 คัดลอก",
    "copied": "✅ คัดลอกแล้ว",
    "regenerate_btn": "🔄 สร้างใหม่",
    "recommend_title": "📚 แนะนำ",
    "scenarios_title": "📌 สถานการณ์ด่วน",
    "library_title": "📚 คลังบทสนทนา",
    "library_count": "{count} รายการ",
    "library_search": "ค้นหา...",
    "library_empty": "ยังไม่มีบทสนทนา",
    "library_no_match": "ไม่พบบทสนทนา",
    "clear_filter": "✕ แสดงทั้งหมด",
    "mobile_tab_input": "📝 พิมพ์",
    "mobile_tab_library": "📚 คลัง",
    "stats_title": "📊 สถิติ ({count})",
    "stats_user": "ผู้ใช้",
    "stats_ai": "AI",
    "stats_human": "แก้ไขเอง",
    "stats_uses": "ใช้",
    "toast_saved": "คัดลอกและบันทึกแล้ว",
    "toast_copied": "คัดลอกแล้ว",
    "toast_deleted": "ลบแล้ว",
    "toast_updated": "อัปเดตแล้ว",
    "toast_settings_saved": "บันทึกการตั้งค่าแล้ว",
    "toast_settings_saved2": "บันทึกแล้ว",
    "toast_matched": "พบข้อมูลบริษัท",
    "settings_title": "⚙️ ตั้งค่า",
    "settings_join_title": "🔑 มีรหัสบริษัทหรือไม่?",
    "settings_join_placeholder": "ใส่รหัส 6 หลัก",
    "settings_join_btn": "เข้าร่วม",
    "settings_or": "—— หรือกรอกเอง ——",
    "settings_company": "ชื่อบริษัท",
    "settings_company_placeholder": "เช่น: ABC Electronics",
    "settings_shortname": "ชื่อย่อ",
    "settings_shortname_placeholder": "เช่น: ABC",
    "settings_product": "คีย์เวิร์ดสินค้า",
    "settings_product_placeholder": "เช่น: สายรัดไนลอน",
    "settings_desc": "รายละเอียดสินค้า",
    "settings_desc_placeholder": "เช่น: โรงงานขายตรง มีใบรับรอง CE...",
    "settings_code_display": "✅ ลงทะเบียนแล้ว แชร์รหัสนี้ให้เพื่อนร่วมงาน",
    "settings_save": "💾 บันทึก",
    "settings_close": "✕",
    "edit_title": "✏️ แก้ไข",
    "edit_tag_placeholder": "แท็ก",
    "edit_cancel": "ยกเลิก",
    "edit_save": "💾 บันทึก",
    "scenario_labels": {
      "询盘": "สอบถาม",
      "报价": "ราคา",
      "样品": "ตัวอย่าง",
      "交期": "กำหนดส่ง",
      "砍价": "ต่อรอง",
      "付款": "ชำระเงิน",
      "OEM": "OEM",
      "自报家门": "แนะนำตัว",
      "通用": "ทั่วไป",
      "物流": "จัดส่ง",
      "逼单": "ปิดการขาย"
    },
    "count_label": "คัดลอก {count} ครั้ง"
  },
  "vi": {
    "title": "📱 Trợ Lý WhatsApp",
    "subtitle_suffix": "Ngoại Thương",
    "salesperson": "Nhân viên:",
    "name_placeholder": "Nhập tên",
    "stats_btn": "📊 Thống kê",
    "settings_btn": "⚙️ Cài đặt",
    "guide": "💡 Tin nhắn → Dán → Tạo → Sửa → Nhấn sao chép để lưu",
    "input_label": "📥 Dán tin nhắn khách",
    "input_placeholder": "VD: MOQ của bạn là bao nhiêu?",
    "gen_btn": "⚡ Tạo phản hồi",
    "gen_loading": "Đang tạo...",
    "clear_btn": "Xóa",
    "reply_header": "📤 Sửa phản hồi",
    "reply_hint": "Nhấn để sửa",
    "tag_label": "Thẻ:",
    "copy_btn": "📋 Sao chép",
    "copied": "✅ Đã sao chép",
    "regenerate_btn": "🔄 Tạo lại",
    "recommend_title": "📚 Đề xuất",
    "scenarios_title": "📌 Tình huống nhanh",
    "library_title": "📚 Thư viện",
    "library_count": "{count} mục",
    "library_search": "Tìm kiếm...",
    "library_empty": "Chưa có kịch bản",
    "library_no_match": "Không tìm thấy",
    "clear_filter": "✕ Hiển thị tất cả",
    "mobile_tab_input": "📝 Nhập",
    "mobile_tab_library": "📚 Thư viện",
    "stats_title": "📊 Thống kê ({count})",
    "stats_user": "Người dùng",
    "stats_ai": "AI",
    "stats_human": "Thủ công",
    "stats_uses": "Lần dùng",
    "toast_saved": "Đã sao chép và lưu",
    "toast_copied": "Đã sao chép",
    "toast_deleted": "Đã xóa",
    "toast_updated": "Đã cập nhật",
    "toast_settings_saved": "Đã lưu cài đặt",
    "toast_settings_saved2": "Đã lưu",
    "toast_matched": "Đã tìm thấy công ty",
    "settings_title": "⚙️ Cài đặt",
    "settings_join_title": "🔑 Có mã công ty?",
    "settings_join_placeholder": "Nhập mã 6 ký tự",
    "settings_join_btn": "Tham gia",
    "settings_or": "—— Hoặc tự nhập ——",
    "settings_company": "Tên công ty",
    "settings_company_placeholder": "VD: ABC Electronics",
    "settings_shortname": "Tên viết tắt",
    "settings_shortname_placeholder": "VD: ABC",
    "settings_product": "Từ khóa sản phẩm",
    "settings_product_placeholder": "VD: dây rút nylon",
    "settings_desc": "Mô tả sản phẩm",
    "settings_desc_placeholder": "VD: Nhà máy bán trực tiếp, chứng nhận CE...",
    "settings_code_display": "✅ Đã đăng ký. Chia sẻ mã này với đồng nghiệp",
    "settings_save": "💾 Lưu",
    "settings_close": "✕",
    "edit_title": "✏️ Chỉnh sửa",
    "edit_tag_placeholder": "Thẻ",
    "edit_cancel": "Hủy",
    "edit_save": "💾 Lưu",
    "scenario_labels": {
      "询盘": "Hỏi hàng",
      "报价": "Báo giá",
      "样品": "Mẫu",
      "交期": "Giao hàng",
      "砍价": "Mặc cả",
      "付款": "Thanh toán",
      "OEM": "OEM",
      "自报家门": "Giới thiệu",
      "通用": "Chung",
      "物流": "Vận chuyển",
      "逼单": "Chốt đơn"
    },
    "count_label": "Sao chép {count} lần"
  },
  "id": {
    "title": "📱 Asisten WhatsApp",
    "subtitle_suffix": "Perdagangan",
    "salesperson": "Sales:",
    "name_placeholder": "Masukkan nama",
    "stats_btn": "📊 Statistik",
    "settings_btn": "⚙️ Pengaturan",
    "guide": "💡 Pesan → Tempel → Buat → Edit → Klik salin untuk menyimpan",
    "input_label": "📥 Tempel pesan pelanggan",
    "input_placeholder": "Contoh: Berapa MOQ Anda?",
    "gen_btn": "⚡ Buat Balasan",
    "gen_loading": "Membuat...",
    "clear_btn": "Hapus",
    "reply_header": "📤 Edit Balasan",
    "reply_hint": "Klik untuk edit",
    "tag_label": "Tag:",
    "copy_btn": "📋 Salin",
    "copied": "✅ Tersalin",
    "regenerate_btn": "🔄 Buat Ulang",
    "recommend_title": "📚 Rekomendasi",
    "scenarios_title": "📌 Skenario Cepat",
    "library_title": "📚 Perpustakaan",
    "library_count": "{count} item",
    "library_search": "Cari...",
    "library_empty": "Belum ada skrip",
    "library_no_match": "Tidak ditemukan",
    "clear_filter": "✕ Tampilkan semua",
    "mobile_tab_input": "📝 Input",
    "mobile_tab_library": "📚 Pustaka",
    "stats_title": "📊 Statistik ({count})",
    "stats_user": "Pengguna",
    "stats_ai": "AI",
    "stats_human": "Manual",
    "stats_uses": "Pakai",
    "toast_saved": "Disalin & disimpan",
    "toast_copied": "Disalin",
    "toast_deleted": "Dihapus",
    "toast_updated": "Diperbarui",
    "toast_settings_saved": "Pengaturan disimpan",
    "toast_settings_saved2": "Disimpan",
    "toast_matched": "Perusahaan ditemukan",
    "settings_title": "⚙️ Pengaturan",
    "settings_join_title": "🔑 Punya kode perusahaan?",
    "settings_join_placeholder": "Masukkan kode 6 digit",
    "settings_join_btn": "Gabung",
    "settings_or": "—— Atau isi sendiri ——",
    "settings_company": "Nama Perusahaan",
    "settings_company_placeholder": "Contoh: ABC Electronics",
    "settings_shortname": "Nama Singkat",
    "settings_shortname_placeholder": "Contoh: ABC",
    "settings_product": "Kata Kunci Produk",
    "settings_product_placeholder": "Contoh: cable ties",
    "settings_desc": "Deskripsi Produk",
    "settings_desc_placeholder": "Contoh: Pabrik langsung, sertifikat CE...",
    "settings_code_display": "✅ Terdaftar. Bagikan kode ini ke rekan",
    "settings_save": "💾 Simpan",
    "settings_close": "✕",
    "edit_title": "✏️ Edit",
    "edit_tag_placeholder": "Tag",
    "edit_cancel": "Batal",
    "edit_save": "💾 Simpan",
    "scenario_labels": {
      "询盘": "Permintaan",
      "报价": "Harga",
      "样品": "Sampel",
      "交期": "Pengiriman",
      "砍价": "Nego",
      "付款": "Pembayaran",
      "OEM": "OEM",
      "自报家门": "Perkenalan",
      "通用": "Umum",
      "物流": "Logistik",
      "逼单": "Closing"
    },
    "count_label": "Disalin {count} kali"
  },
  "tr": {
    "title": "📱 WhatsApp Asistanı",
    "subtitle_suffix": "Dış Ticaret",
    "salesperson": "Satış:",
    "name_placeholder": "İsim girin",
    "stats_btn": "📊 İstatistik",
    "settings_btn": "⚙️ Ayarlar",
    "guide": "💡 Mesaj → Yapıştır → Oluştur → Düzenle → Kopyala",
    "input_label": "📥 Müşteri mesajını yapıştır",
    "input_placeholder": "Örn: MOQ'unuz nedir?",
    "gen_btn": "⚡ Yanıt Oluştur",
    "gen_loading": "Oluşturuluyor...",
    "clear_btn": "Temizle",
    "reply_header": "📤 Yanıtı Düzenle",
    "reply_hint": "Düzenlemek için tıkla",
    "tag_label": "Etiket:",
    "copy_btn": "📋 Kopyala",
    "copied": "✅ Kopyalandı",
    "regenerate_btn": "🔄 Yeniden Oluştur",
    "recommend_title": "📚 Önerilen",
    "scenarios_title": "📌 Hızlı Senaryolar",
    "library_title": "📚 Komut Dosyaları",
    "library_count": "{count} öğe",
    "library_search": "Ara...",
    "library_empty": "Henüz kayıt yok",
    "library_no_match": "Eşleşme yok",
    "clear_filter": "✕ Tümünü göster",
    "mobile_tab_input": "📝 Giriş",
    "mobile_tab_library": "📚 Kütüphane",
    "stats_title": "📊 İstatistik ({count})",
    "stats_user": "Kullanıcı",
    "stats_ai": "AI",
    "stats_human": "Manuel",
    "stats_uses": "Kullanım",
    "toast_saved": "Kopyalandı ve kaydedildi",
    "toast_copied": "Kopyalandı",
    "toast_deleted": "Silindi",
    "toast_updated": "Güncellendi",
    "toast_settings_saved": "Ayarlar kaydedildi",
    "toast_settings_saved2": "Kaydedildi",
    "toast_matched": "Şirket bulundu",
    "settings_title": "⚙️ Ayarlar",
    "settings_join_title": "🔑 Şirket kodunuz var mı?",
    "settings_join_placeholder": "6 haneli kod girin",
    "settings_join_btn": "Katıl",
    "settings_or": "—— Veya manuel girin ——",
    "settings_company": "Şirket Adı",
    "settings_company_placeholder": "Örn: ABC Elektronik",
    "settings_shortname": "Kısa Ad",
    "settings_shortname_placeholder": "Örn: ABC",
    "settings_product": "Ürün Anahtar Kelimeleri",
    "settings_product_placeholder": "Örn: kablo bağı",
    "settings_desc": "Ürün Açıklaması",
    "settings_desc_placeholder": "Örn: Fabrika direkt, CE sertifikalı...",
    "settings_code_display": "✅ Kayıtlı. Bu kodu ekibinizle paylaşın",
    "settings_save": "💾 Kaydet",
    "settings_close": "✕",
    "edit_title": "✏️ Düzenle",
    "edit_tag_placeholder": "Etiket",
    "edit_cancel": "İptal",
    "edit_save": "💾 Kaydet",
    "scenario_labels": {
      "询盘": "Soruşturma",
      "报价": "Fiyat",
      "样品": "Numune",
      "交期": "Teslim",
      "砍价": "Pazarlık",
      "付款": "Ödeme",
      "OEM": "OEM",
      "自报家门": "Tanıtım",
      "通用": "Genel",
      "物流": "Lojistik",
      "逼单": "Kapanış"
    },
    "count_label": "{count} kez kopyalandı"
  },
  "hi": {
    "title": "📱 WhatsApp सहायक",
    "subtitle_suffix": "विदेश व्यापार",
    "salesperson": "विक्रेता:",
    "name_placeholder": "नाम दर्ज करें",
    "stats_btn": "📊 आंकड़े",
    "settings_btn": "⚙️ सेटिंग्स",
    "guide": "💡 संदेश → पेस्ट → बनाएं → संपादित → कॉपी करके सेव करें",
    "input_label": "📥 ग्राहक संदेश पेस्ट करें",
    "input_placeholder": "जैसे: आपका MOQ क्या है?",
    "gen_btn": "⚡ जवाब बनाएं",
    "gen_loading": "बन रहा है...",
    "clear_btn": "साफ़ करें",
    "reply_header": "📤 जवाब संपादित करें",
    "reply_hint": "संपादित करने के लिए क्लिक करें",
    "tag_label": "टैग:",
    "copy_btn": "📋 कॉपी करें",
    "copied": "✅ कॉपी हो गया",
    "regenerate_btn": "🔄 फिर से बनाएं",
    "recommend_title": "📚 अनुशंसित",
    "scenarios_title": "📌 त्वरित परिदृश्य",
    "library_title": "📚 स्क्रिप्ट लाइब्रेरी",
    "library_count": "{count} आइटम",
    "library_search": "खोजें...",
    "library_empty": "अभी तक कोई स्क्रिप्ट नहीं",
    "library_no_match": "कोई मिलान नहीं",
    "clear_filter": "✕ सभी दिखाएं",
    "mobile_tab_input": "📝 इनपुट",
    "mobile_tab_library": "📚 लाइब्रेरी",
    "stats_title": "📊 आंकड़े ({count})",
    "stats_user": "उपयोगकर्ता",
    "stats_ai": "AI",
    "stats_human": "मैनुअल",
    "stats_uses": "उपयोग",
    "toast_saved": "कॉपी और सेव हो गया",
    "toast_copied": "कॉपी हो गया",
    "toast_deleted": "हटा दिया गया",
    "toast_updated": "अपडेट हो गया",
    "toast_settings_saved": "सेटिंग्स सेव हो गई",
    "toast_settings_saved2": "सेव हो गया",
    "toast_matched": "कंपनी मिल गई",
    "settings_title": "⚙️ सेटिंग्स",
    "settings_join_title": "🔑 कंपनी कोड है?",
    "settings_join_placeholder": "6 अंकों का कोड दर्ज करें",
    "settings_join_btn": "जुड़ें",
    "settings_or": "—— या खुद भरें ——",
    "settings_company": "कंपनी का नाम",
    "settings_company_placeholder": "जैसे: ABC इलेक्ट्रॉनिक्स",
    "settings_shortname": "संक्षिप्त नाम",
    "settings_shortname_placeholder": "जैसे: ABC",
    "settings_product": "उत्पाद कीवर्ड",
    "settings_product_placeholder": "जैसे: केबल टाई",
    "settings_desc": "उत्पाद विवरण",
    "settings_desc_placeholder": "जैसे: फैक्ट्री डायरेक्ट, CE प्रमाणित...",
    "settings_code_display": "✅ पंजीकृत। यह कोड सहकर्मियों को शेयर करें",
    "settings_save": "💾 सेव करें",
    "settings_close": "✕",
    "edit_title": "✏️ संपादित करें",
    "edit_tag_placeholder": "टैग",
    "edit_cancel": "रद्द करें",
    "edit_save": "💾 सेव करें",
    "scenario_labels": {
      "询盘": "पूछताछ",
      "报价": "कीमत",
      "样品": "नमूना",
      "交期": "डिलीवरी",
      "砍价": "मोलभाव",
      "付款": "भुगतान",
      "OEM": "OEM",
      "自报家门": "परिचय",
      "通用": "सामान्य",
      "物流": "लॉजिस्टिक्स",
      "逼单": "क्लोजिंग"
    },
    "count_label": "{count} बार कॉपी किया"
  },
  "it": {
    "title": "📱 Assistente WhatsApp",
    "subtitle_suffix": "Commercio Estero",
    "salesperson": "Venditore:",
    "name_placeholder": "Inserisci nome",
    "stats_btn": "📊 Statistiche",
    "settings_btn": "⚙️ Impostazioni",
    "guide": "💡 Messaggio → Incolla → Genera → Modifica → Copia per salvare",
    "input_label": "📥 Incolla messaggio cliente",
    "input_placeholder": "Es: Qual è il vostro MOQ?",
    "gen_btn": "⚡ Genera Risposta",
    "gen_loading": "Generazione...",
    "clear_btn": "Cancella",
    "reply_header": "📤 Modifica Risposta",
    "reply_hint": "Clicca per modificare",
    "tag_label": "Tag:",
    "copy_btn": "📋 Copia",
    "copied": "✅ Copiato",
    "regenerate_btn": "🔄 Rigenera",
    "recommend_title": "📚 Consigliati",
    "scenarios_title": "📌 Scenari Rapidi",
    "library_title": "📚 Libreria Script",
    "library_count": "{count} elementi",
    "library_search": "Cerca...",
    "library_empty": "Nessuno script salvato",
    "library_no_match": "Nessun risultato",
    "clear_filter": "✕ Mostra tutti",
    "mobile_tab_input": "📝 Input",
    "mobile_tab_library": "📚 Libreria",
    "stats_title": "📊 Statistiche ({count})",
    "stats_user": "Utente",
    "stats_ai": "AI",
    "stats_human": "Manuale",
    "stats_uses": "Utilizzi",
    "toast_saved": "Copiato e salvato",
    "toast_copied": "Copiato",
    "toast_deleted": "Eliminato",
    "toast_updated": "Aggiornato",
    "toast_settings_saved": "Impostazioni salvate",
    "toast_settings_saved2": "Salvato",
    "toast_matched": "Azienda trovata",
    "settings_title": "⚙️ Impostazioni",
    "settings_join_title": "🔑 Hai un codice azienda?",
    "settings_join_placeholder": "Inserisci codice 6 cifre",
    "settings_join_btn": "Unisciti",
    "settings_or": "—— Oppure inserisci manualmente ——",
    "settings_company": "Nome Azienda",
    "settings_company_placeholder": "Es: ABC Elettronica",
    "settings_shortname": "Nome Breve",
    "settings_shortname_placeholder": "Es: ABC",
    "settings_product": "Parole chiave prodotto",
    "settings_product_placeholder": "Es: fascette nylon",
    "settings_desc": "Descrizione prodotto",
    "settings_desc_placeholder": "Es: Fabbrica diretta, certificato CE...",
    "settings_code_display": "✅ Registrato. Condividi questo codice con i colleghi",
    "settings_save": "💾 Salva",
    "settings_close": "✕",
    "edit_title": "✏️ Modifica",
    "edit_tag_placeholder": "Tag",
    "edit_cancel": "Annulla",
    "edit_save": "💾 Salva",
    "scenario_labels": {
      "询盘": "Richiesta",
      "报价": "Preventivo",
      "样品": "Campione",
      "交期": "Consegna",
      "砍价": "Trattativa",
      "付款": "Pagamento",
      "OEM": "OEM",
      "自报家门": "Presentazione",
      "通用": "Generale",
      "物流": "Logistica",
      "逼单": "Chiusura"
    },
    "count_label": "Copiato {count} volte"
  },
};

function getLang() {
  const saved = localStorage.getItem(LANG_KEY);
  if (saved && LANG_MAP[saved]) return saved;
  const nav = (navigator.language || 'en').split('-')[0];
  if (LANG_MAP[nav]) return nav;
  return 'zh';
}

function t(key) {
  const lang = getLang();
  const map = LANG_MAP[lang] || LANG_MAP['en'] || {};
  return map[key] || key;
}

function setLanguage(lang) {
  localStorage.setItem(LANG_KEY, lang);
  applyLanguage();
  showToast('Language: ' + lang.toUpperCase());
}

function applyLanguage() {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) el.placeholder = t(key);
  });
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    if (key) el.title = t(key);
  });
}

// ==========================================
// Toast
// ==========================================
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2000);
}

// ==========================================
// User name
// ==========================================
function getUserName() {
  return document.getElementById('userName').value.trim() || localStorage.getItem(USER_KEY) || '';
}
function saveUserName() {
  const name = document.getElementById('userName').value.trim();
  localStorage.setItem(USER_KEY, name);
}

// ==========================================
// Guess Tag
// ==========================================
function guessTag(msg) {
  if (!msg) return '通用';
  const m = msg.toLowerCase();
  if (m.includes('price') || m.includes('报价') || m.includes('how much')) return '报价';
  if (m.includes('sample') || m.includes('样品')) return '样品';
  if (m.includes('oem') || m.includes('logo') || m.includes('custom')) return 'OEM';
  if (m.includes('payment') || m.includes('paypal') || m.includes('付款')) return '付款';
  if (m.includes('lead time') || m.includes('交期') || m.includes('urgent')) return '交期';
  if (m.includes('cheap') || m.includes('discount') || m.includes('expensive') || m.includes('砍价')) return '砍价';
  if (m.includes('shipping') || m.includes('物流') || m.includes('delivery')) return '物流';
  if (m.includes('moq') || m.includes('inquiry') || m.includes('询盘') || m.includes('catalog')) return '询盘';
  if (m.includes('order') || m.includes('buy') || m.includes('interested') || m.includes('ready')) return '逼单';
  if (m.includes('who') || m.includes('introduce') || m.includes('hello') || m.includes('hi')) return '自报家门';
  return '通用';
}

// ==========================================
// Scenarios
// ==========================================
const SCENARIO_TEMPLATES = [
  { tag: '询盘',  label: '新客户来询盘', msg: "Hello, I'm interested in your {product}. Can you send me more details?" },
  { tag: '报价',  label: '客户问报价',   msg: "What is your best price for {product}? 5000 pcs." },
  { tag: '样品',  label: '客户要样品',   msg: "Can you send me free samples of {product}? I want to check quality first." },
  { tag: '交期',  label: '客户问交期',   msg: "What's your lead time for {product}? We need them urgently." },
  { tag: '砍价',  label: '客户嫌价高',   msg: "Your price for {product} is too high. I found cheaper elsewhere." },
  { tag: '付款',  label: '客户问付款',   msg: "Do you accept PayPal? What are your payment terms?" },
  { tag: 'OEM',   label: '客户要 OEM',   msg: "I need OEM with our logo on {product}. Can you do that?" },
  { tag: '自报家门', label: '客户自报家门', msg: "I found you on Google. We are a distributor in Dubai, looking for {product}." },
  { tag: '通用',  label: '客户只发关键词', msg: "{product}" },
  { tag: '物流',  label: '客户催物流',   msg: "I haven't received tracking number for my {product} order. When will you ship?" },
  { tag: '逼单',  label: '逼单催促下单',   msg: "I'm still thinking about it. I'll let you know later." },
];

// Get scenarios with product name filled in
function getScenarios() {
  const s = loadSettings();
  const product = s.product || 'your product';
  return SCENARIO_TEMPLATES.map(t => ({
    ...t,
    msg: t.msg.replace(/\{product\}/g, product)
  }));
}

function extractKeywords(msg) {
  if (!msg) return '';
  const words = msg.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length >= 4);
  if (words.length === 0) return '';
  return words.slice(0, 3).join(' ');
}

// ==========================================
// Generate Reply
// ==========================================
async function generateReply() {
  const msg = document.getElementById('customerMsg').value.trim();
  if (!msg) return;

  const genBtn = document.getElementById('genBtn');
  genBtn.disabled = true;
  genBtn.innerHTML = '<span class="loading"></span>' + t('gen_loading');
  document.getElementById('replyCard').classList.remove('show');

  try {
    regenerateCount = 0;
    const resp = await authFetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: msg, history: [], variant: 0, user_context: getUserContext()
      }),
    });
    if (resp.status === 401) { logout(); return; }
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error?.message || 'Generate failed');

    const reply = data.reply || data.text || '';
    document.getElementById('replyBody').value = reply;
    originalAiReply = reply;
    currentReply = reply;
    replyEdited = false;
    resetCopyBtn();
    document.getElementById('replyCard').classList.add('show');
    genBtn.textContent = t('gen_btn');
    genBtn.disabled = false;
  } catch (err) {
    alert(err.message);
    genBtn.textContent = t('gen_btn');
    genBtn.disabled = false;
  }
}

function getUserContext() {
  const s = loadSettings();
  if (!s.company && !s.product) return '';
  let ctx = '';
  if (s.company) ctx += 'Company: ' + s.company + '. ';
  if (s.product) ctx += 'Product: ' + s.product + '. ';
  if (s.country) ctx += 'Target Country: ' + s.country + '. ';
  if (s.customerType) ctx += 'Customer Type: ' + s.customerType + '. ';
  if (s.purpose) ctx += 'Purpose: ' + s.purpose + '. ';
  if (s.desc) ctx += s.desc;
  return ctx || '';
}

function onReplyEdited() {
  currentReply = document.getElementById('replyBody').value;
  if (currentReply !== originalAiReply) replyEdited = true;
  resetCopyBtn();
}

function resetCopyBtn() {
  const btn = document.getElementById('copyBtn');
  btn.textContent = t('copy_btn');
  btn.classList.remove('copied');
}

// ==========================================
// Copy & Save
// ==========================================
async function copyReply() {
  const text = document.getElementById('replyBody').value.trim();
  if (!text) return;
  const customerMsg = document.getElementById('customerMsg').value.trim();
  const tag = currentTag || guessTag(customerMsg);

  try { await navigator.clipboard.writeText(text); } catch(e) {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta);
    ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
  }

  try {
    await authFetch('/api/library', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, tag, customer: customerMsg.substring(0, 200) }),
    });
  } catch(e) {}

  const library = await loadLocalLibrary();
  library.unshift({ text, tag, customer: customerMsg.substring(0, 200), time: new Date().toISOString(), useCount: 1 });
  saveLocalLibrary(library);

  const btn = document.getElementById('copyBtn');
  btn.textContent = t('copied'); btn.classList.add('copied');
  showToast(t('toast_saved'));
  renderLibrary().catch(()=>{}); renderScenarios().catch(()=>{});
}

// ==========================================
// Regenerate
// ==========================================
async function regenerate() {
  const msg = document.getElementById('customerMsg').value.trim();
  if (!msg) return;
  regenerateCount++;
  const genBtn = document.getElementById('genBtn');
  genBtn.disabled = true;
  genBtn.innerHTML = '<span class="loading"></span>' + t('gen_loading');

  try {
    const resp = await authFetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: msg, history: [], variant: regenerateCount, regenerate: true, user_context: getUserContext() }),
    });
    if (resp.status === 401) { logout(); return; }
    const data = await resp.json();
    const reply = data.reply || data.text || '';
    document.getElementById('replyBody').value = reply;
    originalAiReply = reply; currentReply = reply; replyEdited = false;
    resetCopyBtn();
    genBtn.textContent = t('regenerate_btn'); genBtn.disabled = false;
  } catch (err) {
    alert(err.message); genBtn.textContent = t('regenerate_btn'); genBtn.disabled = false;
  }
}

// ==========================================
// Library
// ==========================================
async function loadLocalLibrary() {
  try { return JSON.parse(localStorage.getItem(LIB_KEY) || '[]'); } catch(e) { return []; }
}
function saveLocalLibrary(lib) { localStorage.setItem(LIB_KEY, JSON.stringify(lib)); }

async function loadLibrary() {
  let serverLib = [];
  try {
    const resp = await authFetch('/api/library');
    if (resp.status === 401) { logout(); return []; }
    if (resp.ok) { const data = await resp.json(); serverLib = data.library || []; }
  } catch(e) {}

  let localLib = await loadLocalLibrary();
  const merged = []; const seen = new Set();
  for (const item of serverLib) {
    const key = (item.text || '').substring(0, 100);
    seen.add(key);
    const local = localLib.find(l => (l.text || '').substring(0, 100) === key);
    merged.push({ ...item, useCount: Math.max(item.useCount || 0, local?.useCount || 0) });
  }
  for (const item of localLib) {
    const key = (item.text || '').substring(0, 100);
    if (!seen.has(key)) merged.push(item);
  }
  merged.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));
  return merged;
}

async function renderLibrary() {
  const library = await loadLibrary();
  const search = (document.getElementById('libSearch').value || '').toLowerCase();
  let filtered;
  if (search) {
    const searchWords = search.split(/\s+/).filter(w => w.length >= 2);
    filtered = library.filter(item => {
      const text = (item.text || '').toLowerCase();
      const tag = (item.tag || '').toLowerCase();
      const customer = (item.customer || '').toLowerCase();
      return searchWords.every(w => text.includes(w) || tag.includes(w) || customer.includes(w));
    });
  } else if (currentTagFilter) {
    filtered = library.filter(item => (item.tag || '通用') === currentTagFilter);
  } else { filtered = library; }

  document.getElementById('libCount').textContent = t('library_count').replace('{count}', library.length);
  document.getElementById('clearFilterBtn').style.display = (search || currentTagFilter) ? 'inline-block' : 'none';

  if (filtered.length === 0) {
    document.getElementById('libList').innerHTML = library.length === 0
      ? '<div class="lib-empty">' + t('library_empty') + '</div>'
      : '<div class="lib-empty">' + t('library_no_match') + '</div>';
    return;
  }

  document.getElementById('libList').innerHTML = filtered.map((item, i) => {
    const tag = item.tag || '通用';
    const text = (item.text || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const time = item.time ? new Date(item.time).toLocaleDateString('zh-CN') : '';
    const stars = '⭐'.repeat(Math.min((item.useCount || 0), 5));
    return `<div class="lib-item" onclick="useLibraryItem(${i})">
      <div class="lib-tag">${tag}</div>
      <div class="lib-text">${text.substring(0, 200)}</div>
      <div class="lib-time">${time} ${stars}</div>
      <div class="lib-actions">
        <button class="btn btn-sm btn-outline" onclick="event.stopPropagation();copyLibraryItem(${i})">📋</button>
        <button class="btn btn-sm btn-ghost" onclick="event.stopPropagation();deleteLibraryItem(${i})">🗑</button>
      </div>
    </div>`;
  }).join('');
}

function getFilteredLibrary(library) {
  const search = (document.getElementById('libSearch').value || '').toLowerCase();
  if (search) {
    const searchWords = search.split(/\s+/).filter(w => w.length >= 2);
    return library.filter(item => {
      const text = (item.text || '').toLowerCase();
      const tag = (item.tag || '').toLowerCase();
      const customer = (item.customer || '').toLowerCase();
      return searchWords.every(w => text.includes(w) || tag.includes(w) || customer.includes(w));
    });
  }
  if (currentTagFilter) return library.filter(item => (item.tag || '通用') === currentTagFilter);
  return library;
}

async function useLibraryItem(i) {
  const library = await loadLibrary();
  const filtered = getFilteredLibrary(library);
  if (i >= filtered.length) return;
  const item = filtered[i];
  document.getElementById('replyBody').value = item.text;
  document.getElementById('replyCard').classList.add('show');
  currentReply = item.text; replyEdited = true;
  currentTag = item.tag || '通用';
  document.getElementById('replyTag').value = currentTag;
  item.useCount = (item.useCount || 0) + 1;
  await saveLocalLibrary(library);
  showToast('已载入话术');
}

async function copyLibraryItem(i) {
  const library = await loadLibrary();
  const filtered = getFilteredLibrary(library);
  if (i >= filtered.length) return;
  try { await navigator.clipboard.writeText(filtered[i].text); } catch(e) {
    const ta = document.createElement('textarea'); ta.value = filtered[i].text;
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
  }
  showToast(t('toast_copied'));
}

async function deleteLibraryItem(i) {
  if (!confirm('确定删除这条话术？')) return;
  const library = await loadLocalLibrary();
  library.splice(i, 1); saveLocalLibrary(library);
  renderLibrary().catch(()=>{}); showToast(t('toast_deleted'));
}

// ==========================================
// Scenarios rendering
// ==========================================
async function getTagFrequency() {
  const library = await loadLibrary();
  const freq = {};
  for (const item of library) { const tag = item.tag || '通用'; freq[tag] = (freq[tag] || 0) + (item.useCount || 1); }
  return freq;
}

async function renderScenarios() {
  let freq = {}; try { freq = await getTagFrequency(); } catch(e) {}
  const container = document.getElementById('scenarios');
  if (!container) return;
  const baseScenarios = getScenarios();
  const allScenarios = baseScenarios.map(s => ({ ...s, count: freq[s.tag] || 0, isAuto: false }));
  allScenarios.sort((a, b) => b.count - a.count);
  container.innerHTML = allScenarios.map(s =>
    `<div class="scenario${s.isAuto ? ' auto' : ''}" onclick="useScenario('${s.tag}')" title="${s.count} 次使用">${s.label || s.tag}${s.isAuto ? ' ✨' : ''}</div>`
  ).join('');
}

async function useScenario(tag) {
  const scenarios = getScenarios();
  const scenario = scenarios.find(s => s.tag === tag);
  if (scenario) {
    document.getElementById('customerMsg').value = scenario.msg;
    currentTag = tag;
    document.getElementById('replyTag').value = tag;
    await generateReply();
  }
}

// ==========================================
// Auto match
// ==========================================
function autoMatchLibrary() {
  clearTimeout(_autoMatchTimer);
  _autoMatchTimer = setTimeout(() => {
    const msg = document.getElementById('customerMsg').value.trim();
    if (msg) {
      currentTagFilter = guessTag(msg);
      const kw = extractKeywords(msg);
      if (kw) { _autoFillingSearch = true; document.getElementById('libSearch').value = kw; }
      renderLibrary().catch(()=>{});
    }
  }, 400);
}

function clearTagFilter() {
  currentTagFilter = ''; document.getElementById('libSearch').value = '';
  renderLibrary().catch(()=>{}); renderScenarios().catch(()=>{});
}

// ==========================================
// Mobile tabs
// ==========================================
function switchMobileTab(tab) {
  const main = document.querySelector('.main-col');
  const side = document.querySelector('.side-col');
  const tabs = document.querySelectorAll('.mobile-tab');
  tabs.forEach(t => t.classList.remove('active'));
  if (tab === 'main') { main.classList.remove('hidden-mobile'); side.classList.add('hidden-mobile'); tabs[0].classList.add('active'); }
  else { main.classList.add('hidden-mobile'); side.classList.remove('hidden-mobile'); tabs[1].classList.add('active'); }
  if (tab === 'library') renderLibrary().catch(()=>{});
}

// ==========================================
// Stats
// ==========================================
async function toggleStats() {
  const panel = document.getElementById('statsPanel');
  if (panel.style.display === 'block') { panel.style.display = 'none'; return; }
  panel.style.display = 'block'; panel.innerHTML = '<span class="loading"></span> ...';
  try {
    const library = await loadLibrary();
    const totalScripts = library.length;
    const totalUses = library.reduce((s, i) => s + (i.useCount || 0), 0);
    const topTags = {};
    library.forEach(i => { const tag = i.tag || '通用'; topTags[tag] = (topTags[tag] || 0) + (i.useCount || 0); });
    const sorted = Object.entries(topTags).sort((a,b) => b[1] - a[1]).slice(0, 5);
    panel.innerHTML = `<div style="font-weight:600;margin-bottom:6px">📊 使用统计（${totalScripts} 条话术）</div>
      <div>总使用次数：${totalUses}</div>
      <div>常用标签：${sorted.map(([t,c]) => `${t}(${c})`).join(' ') || '暂无'}</div>`;
  } catch(e) { panel.innerHTML = '加载失败'; }
}

// ==========================================
// Settings modal
// ==========================================
async function fetchInviteCode() {
  try {
    const data = await api.generateJoinCode();
    inviteCode = data.invitation_code || '';
    // Update badge if visible
    const badge = document.getElementById('inviteBadge');
    const codeEl = document.getElementById('inviteCodeText');
    if (badge && inviteCode) badge.style.display = '';
    if (codeEl) codeEl.textContent = inviteCode;
    const bar = document.getElementById('inviteBar');
    const barCode = document.getElementById('inviteBarCode');
    if (bar && inviteCode) bar.style.display = '';
    if (barCode) barCode.textContent = inviteCode;
  } catch (e) {
    console.error('Failed to fetch invite code:', e);
  }
}

function copyInviteCode() {
  if (!inviteCode) return;
  navigator.clipboard.writeText(inviteCode).then(() => {
    showToast('邀请码已复制：' + inviteCode + '  — 发给同事注册时输入即可加入团队');
  }).catch(() => {
    showToast('邀请码：' + inviteCode + ' — 请手动复制');
  });
}

// Selling dimensions — user checks what their company actually offers
const SELLING_DIMENSIONS = [
  { key: 'factory', label: '🏭 自有工厂' },
  { key: 'capacity', label: '📦 大产能' },
  { key: 'export_years', label: '📅 多年出口' },
  { key: 'ce', label: 'CE 认证' },
  { key: 'ul', label: 'UL 认证' },
  { key: 'iso', label: 'ISO9001' },
  { key: 'rohs', label: 'RoHS/FDA' },
  { key: 'oem', label: '🔧 OEM' },
  { key: 'odm', label: '🎨 ODM' },
  { key: 'packaging', label: '包装定制' },
  { key: 'free_sample', label: '🎁 免费样品' },
  { key: 'fast_ship', label: '🚚 快交期' },
  { key: 'in_stock', label: '📋 现货' },
  { key: 'direct_price', label: '💰 工厂直供价' },
  { key: 'tier_price', label: '📊 阶梯报价' },
  { key: 'tech_support', label: '🛠 技术支持' },
];

function loadSellingPrefs() {
  try { return JSON.parse(localStorage.getItem('genban_selling_prefs') || '{}'); } catch(e) { return {}; }
}
function saveSellingPrefs(prefs) {
  localStorage.setItem('genban_selling_prefs', JSON.stringify(prefs));
}

function getCheckedDimensions() {
  const checked = [];
  document.querySelectorAll('.selling-dim-tag input:checked').forEach(cb => checked.push(cb.value));
  return checked;
}

function showSettings() {
  const s = loadSettings();
  const prefs = loadSellingPrefs();
  const existing = document.querySelector('.modal-overlay');
  if (existing) existing.remove();

  // Build dimension tag HTML with saved preferences
  const dimTags = SELLING_DIMENSIONS.map(d =>
    `<label class="selling-dim-tag${prefs[d.key] ? ' checked' : ''}">
      <input type="checkbox" value="${d.key}"${prefs[d.key] ? ' checked' : ''} onchange="saveDimPrefs()">${d.label}
    </label>`
  ).join('');

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.onclick = function(e) { if (e.target === overlay) overlay.remove(); };
  overlay.innerHTML = `<div class="modal" style="max-width:600px">
    <div class="modal-header"><span>⚙️ 行业设置</span><button class="btn btn-ghost" onclick="this.closest('.modal-overlay').remove()">&times;</button></div>
    <div style="padding:16px;display:flex;flex-direction:column;gap:12px;overflow-y:auto;max-height:70vh">
      <div><label style="font-size:12px;font-weight:600;color:var(--text2)">公司 / 品牌名 *</label><input id="setCompany" value="${s.company || ''}" style="width:100%;padding:8px 12px;border:1px solid var(--border);border-radius:6px;font-size:14px;margin-top:4px"></div>
      <div><label style="font-size:12px;font-weight:600;color:var(--text2)">公司简称 *</label><input id="setShortName" value="${s.shortName || ''}" style="width:100%;padding:8px 12px;border:1px solid var(--border);border-radius:6px;font-size:14px;margin-top:4px"></div>
      <div><label style="font-size:12px;font-weight:600;color:var(--text2)">产品关键词</label><input id="setProduct" value="${s.product || ''}"<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:2px">
      <div><label style="font-size:12px;font-weight:600;color:var(--text2)">目标市场</label>
        <select id="setCountry" style="width:100%;padding:8px 12px;border:1px solid var(--border);border-radius:6px;font-size:13px;margin-top:4px;background:#fff">
          <option value="" ${!s.country ? 'selected' : ''}>不限（全球）</option>
          <option value="DE" ${s.country === 'DE' ? 'selected' : ''}>🇩🇪 德国</option>
          <option value="US" ${s.country === 'US' ? 'selected' : ''}>🇺🇸 美国</option>
          <option value="GB" ${s.country === 'GB' ? 'selected' : ''}>🇬🇧 英国</option>
          <option value="FR" ${s.country === 'FR' ? 'selected' : ''}>🇫🇷 法国</option>
          <option value="IT" ${s.country === 'IT' ? 'selected' : ''}>🇮🇹 意大利</option>
          <option value="ES" ${s.country === 'ES' ? 'selected' : ''}>🇪🇸 西班牙</option>
          <option value="NL" ${s.country === 'NL' ? 'selected' : ''}>🇳🇱 荷兰</option>
          <option value="JP" ${s.country === 'JP' ? 'selected' : ''}>🇯🇵 日本</option>
          <option value="KR" ${s.country === 'KR' ? 'selected' : ''}>🇰🇷 韩国</option>
          <option value="AE" ${s.country === 'AE' ? 'selected' : ''}>🇦🇪 阿联酋</option>
          <option value="SA" ${s.country === 'SA' ? 'selected' : ''}>🇸🇦 沙特</option>
          <option value="BR" ${s.country === 'BR' ? 'selected' : ''}>🇧🇷 巴西</option>
          <option value="IN" ${s.country === 'IN' ? 'selected' : ''}>🇮🇳 印度</option>
          <option value="AU" ${s.country === 'AU' ? 'selected' : ''}>🇦🇺 澳大利亚</option>
        </select></div>
      <div><label style="font-size:12px;font-weight:600;color:var(--text2)">客户类型</label>
        <select id="setCustomerType" style="width:100%;padding:8px 12px;border:1px solid var(--border);border-radius:6px;font-size:13px;margin-top:4px;background:#fff">
          <option value="" ${!s.customerType ? 'selected' : ''}>不限</option>
          <option value="distributor" ${s.customerType === 'distributor' ? 'selected' : ''}>经销商</option>
          <option value="oem" ${s.customerType === 'oem' ? 'selected' : ''}>OEM 工厂</option>
          <option value="brand" ${s.customerType === 'brand' ? 'selected' : ''}>品牌商</option>
          <option value="contractor" ${s.customerType === 'contractor' ? 'selected' : ''}>工程商</option>
          <option value="end_user" ${s.customerType === 'end_user' ? 'selected' : ''}>终端用户</option>
        </select></div>
      <div><label style="font-size:12px;font-weight:600;color:var(--text2)">开发目的</label>
        <select id="setPurpose" style="width:100%;padding:8px 12px;border:1px solid var(--border);border-radius:6px;font-size:13px;margin-top:4px;background:#fff">
          <option value="" ${!s.purpose ? 'selected' : ''}>不限</option>
          <option value="develop" ${s.purpose === 'develop' ? 'selected' : ''}>首次开发</option>
          <option value="quote" ${s.purpose === 'quote' ? 'selected' : ''}>报价跟进</option>
          <option value="close" ${s.purpose === 'close' ? 'selected' : ''}>逼单成交</option>
          <option value="payment" ${s.purpose === 'payment' ? 'selected' : ''}>催款</option>
          <option value="referral" ${s.purpose === 'referral' ? 'selected' : ''}>转介绍</option>
          <option value="followup" ${s.purpose === 'followup' ? 'selected' : ''}>跟进</option>
        </select></div>
    </div> style="width:100%;padding:8px 12px;border:1px solid var(--border);border-radius:6px;font-size:14px;margin-top:4px"></div>

      <!-- Selling Points Section -->
      <div style="border:1px solid var(--border);border-radius:8px;overflow:hidden">
        <div style="padding:10px 14px;border-bottom:1px solid #f0f0f0;display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:13px;font-weight:600;color:var(--text2)">产品简介 / 卖点</span>
          <button id="genSellingBtn" class="btn btn-primary btn-sm" onclick="generateSellingPoints()" style="font-size:12px;padding:5px 14px">✨ AI 生成卖点</button>
        </div>
        <textarea id="setDesc" style="width:100%;padding:10px 14px;border:none;outline:none;font-size:13px;min-height:56px;resize:vertical;font-family:inherit;line-height:1.6" placeholder="输入产品简介或由 AI 智能生成…">${s.desc || ''}</textarea>

        <!-- Dimension Tags -->
        <div class="selling-dimensions" id="sellingDims" style="display:none;padding:8px 14px;border-top:1px solid #f0f0f0;background:#fafafa">
          <div style="font-size:11px;color:var(--text3);margin-bottom:6px">🎯 选择你具备的优势（AI 只基于勾选内容生成，避免编造）：</div>
          <div class="selling-dim-grid">${dimTags}</div>
          <div class="selling-gen-row" style="margin-top:10px;display:flex;gap:8px">
            <button class="btn btn-primary btn-sm" id="genSellingGo" onclick="doGenerateSelling()" style="font-size:12px">✨ 生成卖点</button>
            <button class="btn btn-outline btn-sm" id="genSellingShuffle" onclick="doGenerateSelling(true)" style="font-size:11px">🎲 换个风格</button>
          </div>
        </div>

        <!-- Results Cards -->
        <div class="selling-results" id="sellingResults" style="display:none"></div>
      </div>

      <div style="background:#f0fdf4;padding:12px;border-radius:6px"><div style="font-size:12px;font-weight:600;color:var(--accent);margin-bottom:6px">👥 团队邀请码</div><div style="display:flex;align-items:center;gap:8px"><strong id="inviteCodeDisplay" style="font-size:22px;letter-spacing:3px;color:var(--accent)">${inviteCode || '加载中...'}</strong><button class="btn btn-primary" onclick="copyInviteCode()" style="font-size:12px;padding:4px 12px">📋 复制</button></div><div style="font-size:11px;color:var(--text3);margin-top:6px">发给同事，注册时输入此码即可加入你的团队</div></div>
    </div>
    <div class="modal-footer"><button class="btn btn-primary" onclick="saveSettingsModal()">💾 保存设置</button></div>
  </div>`;
  document.body.appendChild(overlay);
}

function saveDimPrefs() {
  const prefs = {};
  document.querySelectorAll('.selling-dim-tag input').forEach(cb => {
    prefs[cb.value] = cb.checked;
    cb.closest('.selling-dim-tag').classList.toggle('checked', cb.checked);
  });
  saveSellingPrefs(prefs);
}

// ==========================================
// AI generate selling points
// ==========================================
function generateSellingPoints() {
  const product = document.getElementById('setProduct').value.trim();
  if (!product) { alert('请先填写产品关键词'); return; }

  const dims = document.getElementById('sellingDims');
  const results = document.getElementById('sellingResults');
  if (dims.style.display === 'none') {
    // First click: show dimension selection
    dims.style.display = 'block';
    results.style.display = 'none';
    document.getElementById('genSellingBtn').textContent = '▲ 收起';
    return;
  }
  // Second click: hide panel
  dims.style.display = 'none';
  results.style.display = 'none';
  document.getElementById('genSellingBtn').textContent = '✨ AI 生成卖点';
}

async function doGenerateSelling(shuffle = false) {
  const product = document.getElementById('setProduct').value.trim();
  const company = document.getElementById('setCompany').value.trim();
  const checked = getCheckedDimensions();

  const goBtn = document.getElementById('genSellingGo');
  const shuffleBtn = document.getElementById('genSellingShuffle');
  goBtn.disabled = true; shuffleBtn.disabled = true;
  goBtn.innerHTML = '<span class="loading"></span>生成中...';

  const dimLabels = SELLING_DIMENSIONS.filter(d => checked.includes(d.key)).map(d => d.label).join('、');
  const dimHint = checked.length > 0
    ? `\n公司具备以下优势：${dimLabels}\n请只基于以上优势生成卖点，不要编造不存在的认证或能力。`
    : '';

  const shuffleHint = shuffle ? '\n请使用与上次不同的表达方式和角度。' : '';

  const prompt = `你是外贸 B2B 产品卖点生成助手。请生成 3 个不同角度的产品简介，返回 JSON 数组。

公司：${company || '未填写'}
产品：${product}${dimHint}${shuffleHint}

要求：
- 每个版本 3-5 句英文，专业简洁，适合展示给海外客户
- 版本 1（factory）：强调工厂实力、产能、出货能力
- 版本 2（service）：强调定制、样品、交期、售后等服务优势
- 版本 3（compact）：综合简洁版，一句话点明核心价值
- 严格返回 JSON 格式，不要 Markdown 代码块：
[{"style":"factory","text":"..."},{"style":"service","text":"..."},{"style":"compact","text":"..."}]`;

  try {
    const resp = await authFetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: prompt, history: [], variant: 0, user_context: '' }),
    });
    if (resp.status === 401) { logout(); return; }
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error?.message || 'Generate failed');

    const raw = (data.reply || data.text || '').trim();
    let variants = parseSellingVariants(raw);
    if (!variants || variants.length === 0) {
      // Fallback: treat as single version
      variants = [{ style: 'compact', label: '📋 综合版', text: raw }];
    }
    renderSellingResults(variants);
  } catch (err) {
    alert('生成失败：' + (err.message || '请稍后重试'));
  }
  goBtn.innerHTML = '✨ 生成卖点';
  goBtn.disabled = false; shuffleBtn.disabled = false;
}

function parseSellingVariants(raw) {
  // Try direct JSON parse
  try {
    const arr = JSON.parse(raw);
    if (Array.isArray(arr) && arr.length > 0) {
      return arr.map(v => ({
        style: v.style || 'compact',
        label: v.style === 'factory' ? '🏭 工厂实力向' : v.style === 'service' ? '🎨 定制服务向' : '📋 综合简洁版',
        text: (v.text || '').trim()
      }));
    }
  } catch(e) {}

  // Try extracting JSON from code block
  const match = raw.match(/```(?:json)?\s*([\s\S]*?)```/) || raw.match(/\[[\s\S]*\]/);
  if (match) {
    try {
      const arr = JSON.parse(match[1] || match[0]);
      if (Array.isArray(arr) && arr.length > 0) {
        return arr.map(v => ({
          style: v.style || 'compact',
          label: v.style === 'factory' ? '🏭 工厂实力向' : v.style === 'service' ? '🎨 定制服务向' : '📋 综合简洁版',
          text: (v.text || '').trim()
        }));
      }
    } catch(e2) {}
  }
  return null;
}

function renderSellingResults(variants) {
  const container = document.getElementById('sellingResults');
  const dims = document.getElementById('sellingDims');
  dims.style.display = 'none';

  const styleLabels = { factory: '🏭 工厂实力向', service: '🎨 定制服务向', compact: '📋 综合简洁版' };

  container.innerHTML = variants.map((v, i) => `
    <div class="selling-result-card" id="sellingCard${i}">
      <div class="selling-result-label">${v.label || styleLabels[v.style] || '版本 ' + (i+1)}</div>
      <div class="selling-result-text">${v.text.replace(/</g,'&lt;')}</div>
      <div class="selling-result-actions">
        <button class="btn btn-primary btn-sm" onclick="selectSellingVariant(${i})">✅ 选用此版本</button>
      </div>
    </div>
  `).join('') + `
    <div style="padding:8px 14px;display:flex;gap:8px">
      <button class="btn btn-outline btn-sm" onclick="document.getElementById('sellingResults').style.display='none';document.getElementById('sellingDims').style.display='block'">🔄 重新选择 & 生成</button>
    </div>`;

  container.style.display = 'block';
  document.getElementById('genSellingBtn').textContent = '✨ AI 生成卖点';
}

function selectSellingVariant(index) {
  const cards = document.querySelectorAll('.selling-result-card');
  cards.forEach(c => c.classList.remove('selected'));
  cards[index].classList.add('selected');

  const text = cards[index].querySelector('.selling-result-text').textContent;
  document.getElementById('setDesc').value = text;
  showToast('✅ 卖点已填入，可继续编辑');
}


function saveSettingsModal() {
  const settings = {
    company: document.getElementById('setCompany').value.trim(),
    shortName: document.getElementById('setShortName').value.trim(),
    product: document.getElementById('setProduct').value.trim(),
    desc: document.getElementById('setDesc').value.trim(),
    country: document.getElementById('setCountry')?.value || '',
    customerType: document.getElementById('setCustomerType')?.value || '',
    purpose: document.getElementById('setPurpose')?.value || '',
  };
  saveSettingsToStorage(settings);
  document.querySelector('.modal-overlay')?.remove();
  showToast('行业设置已保存');
  renderScenarios().catch(()=>{});
}

// ==========================================
// Init
// ==========================================
async function init() {
  const ok = await checkAuth();
  if (!ok) return;

  // Set saved user name
  const saved = localStorage.getItem(USER_KEY);
  if (saved) document.getElementById('userName').value = saved;

  // Init language
  const langSelect = document.getElementById('langSelect');
  if (langSelect) {
    langSelect.value = getLang();
    langSelect.addEventListener('change', (e) => setLanguage(e.target.value));
  }

  applyLanguage();
  renderLibrary().catch(()=>{});
  renderScenarios().catch(()=>{});
  fetchInviteCode().catch(()=>{});
}

// Expose functions globally
window.logout = logout;
window.generateReply = generateReply;
window.copyReply = copyReply;
window.regenerate = regenerate;
window.showSettings = showSettings;
window.toggleStats = toggleStats;
window.switchMobileTab = switchMobileTab;
window.autoMatchLibrary = autoMatchLibrary;
window.clearTagFilter = clearTagFilter;
window.setLanguage = setLanguage;
window.onReplyEdited = onReplyEdited;
window.saveUserName = saveUserName;
window.useLibraryItem = useLibraryItem;
window.copyLibraryItem = copyLibraryItem;
window.deleteLibraryItem = deleteLibraryItem;
window.useScenario = useScenario;
window.generateSellingPoints = generateSellingPoints;
window.saveSettingsModal = saveSettingsModal;
window.saveDimPrefs = saveDimPrefs;
window.doGenerateSelling = doGenerateSelling;
window.selectSellingVariant = selectSellingVariant;
window.copyInviteCode = copyInviteCode;

document.addEventListener('DOMContentLoaded', () => init());
