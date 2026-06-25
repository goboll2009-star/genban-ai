// Genban Marketing Site — i18n System
// 10 languages: zh en es pt fr de ru ar ja ko
(function() {
  'use strict';

  const LANGUAGES = {
    zh: { name: '中文', dir: 'ltr' },
    en: { name: 'English', dir: 'ltr' },
    es: { name: 'Español', dir: 'ltr' },
    pt: { name: 'Português', dir: 'ltr' },
    fr: { name: 'Français', dir: 'ltr' },
    de: { name: 'Deutsch', dir: 'ltr' },
    ru: { name: 'Русский', dir: 'ltr' },
    ar: { name: 'العربية', dir: 'rtl' },
    ja: { name: '日本語', dir: 'ltr' },
    ko: { name: '한국어', dir: 'ltr' },
  };

  const T = {
    // Nav
    nav_features:  { zh:'功能场景', en:'Features', es:'Funciones', pt:'Recursos', fr:'Fonctionnalités', de:'Funktionen', ru:'Возможности', ar:'الميزات', ja:'機能', ko:'기능' },
    nav_pricing:   { zh:'定价', en:'Pricing', es:'Precios', pt:'Preços', fr:'Tarifs', de:'Preise', ru:'Цены', ar:'الأسعار', ja:'価格', ko:'가격' },
    nav_blog:      { zh:'资源中心', en:'Resources', es:'Recursos', pt:'Recursos', fr:'Ressources', de:'Ressourcen', ru:'Ресурсы', ar:'المصادر', ja:'リソース', ko:'자료' },
    nav_contact:   { zh:'联系我们', en:'Contact', es:'Contacto', pt:'Contato', fr:'Contact', de:'Kontakt', ru:'Контакты', ar:'اتصل بنا', ja:'お問い合わせ', ko:'문의' },
    nav_trial:     { zh:'免费试用', en:'Free Trial', es:'Prueba gratis', pt:'Teste grátis', fr:'Essai gratuit', de:'Kostenlos testen', ru:'Бесплатно', ar:'تجربة مجانية', ja:'無料トライアル', ko:'무료 체험' },

    // Hero
    hero_badge:    { zh:'AI 外贸话术助手 · 全新上线', en:'AI Sales Messaging · Now Live', es:'Asistente de ventas IA · Disponible', pt:'Assistente de vendas IA · No ar', fr:'Assistant commercial IA · En ligne', de:'KI-Vertriebsassistent · Jetzt live', ru:'ИИ-помощник продаж · Запущен', ar:'مساعد مبيعات بالذكاء الاصطناعي · متاح الآن', ja:'AI営業アシスタント · 公開中', ko:'AI 영업 어시스턴트 · 출시' },
    hero_title1:   { zh:'外贸邮件写到半夜？', en:'Still writing emails late at night?', es:'¿Escribiendo correos hasta tarde?', pt:'Escrevendo e-mails até tarde?', fr:'Encore des e-mails tard le soir ?', de:'Noch spät abends E-Mails schreiben?', ru:'Пишете письма до поздней ночи?', ar:'هل ما زلت تكتب رسائل البريد في وقت متأخر؟', ja:'深夜までメールを書いていませんか？', ko:'아직도 밤늦게 이메일 쓰시나요?' },
    hero_title2:   { zh:'Genban 帮你 <span class="highlight">3 秒生成专业回复</span>', en:'Genban generates <span class="highlight">professional replies in 3 seconds</span>', es:'Genban genera <span class="highlight">respuestas profesionales en 3 segundos</span>', pt:'Genban gera <span class="highlight">respostas profissionais em 3 segundos</span>', fr:'Genban génère <span class="highlight">des réponses pro en 3 secondes</span>', de:'Genban erstellt <span class="highlight">professionelle Antworten in 3 Sekunden</span>', ru:'Genban создаёт <span class="highlight">профессиональные ответы за 3 секунды</span>', ar:'Genban ينشئ <span class="highlight">ردوداً احترافية في 3 ثوانٍ</span>', ja:'Genbanが<span class="highlight">3秒でプロの返信を生成</span>', ko:'Genban이 <span class="highlight">3초 만에 전문 답변을 생성</span>합니다' },
    hero_sub:      { zh:'16 种语言 · 7 大外贸场景 · AI 驱动话术生成 · 500+ 外贸企业信赖', en:'16 languages · 7 trade scenarios · AI-powered · Trusted by 500+ exporters', es:'16 idiomas · 7 escenarios · IA · 500+ empresas confían', pt:'16 idiomas · 7 cenários · IA · 500+ empresas confiam', fr:'16 langues · 7 scénarios · IA · 500+ entreprises', de:'16 Sprachen · 7 Szenarien · KI · 500+ Unternehmen', ru:'16 языков · 7 сценариев · ИИ · 500+ компаний', ar:'16 لغة · 7 سيناريوهات · ذكاء اصطناعي · 500+ شركة', ja:'16言語 · 7つの商談シーン · AI · 500社以上が信頼', ko:'16개 언어 · 7개 무역 시나리오 · AI · 500개 이상 기업 신뢰' },
    hero_cta1:     { zh:'免费试用，无需注册', en:'Try Free — No Signup', es:'Probar gratis, sin registro', pt:'Teste grátis, sem cadastro', fr:'Essayer gratuitement', de:'Kostenlos testen', ru:'Бесплатно без регистрации', ar:'جرب مجاناً بدون تسجيل', ja:'無料トライアル', ko:'무료 체험하기' },
    hero_cta2:     { zh:'了解功能 ▸', en:'See Features ▸', es:'Ver funciones ▸', pt:'Ver recursos ▸', fr:'Voir les fonctions ▸', de:'Funktionen ansehen ▸', ru:'Возможности ▸', ar:'الميزات ▸', ja:'機能を見る ▸', ko:'기능 보기 ▸' },
    hero_rating:   { zh:'⭐ 4.9 / 5 用户评分', en:'⭐ 4.9 / 5 User Rating', es:'⭐ 4.9 / 5 Calificación', pt:'⭐ 4.9 / 5 Avaliação', fr:'⭐ 4.9 / 5 Note', de:'⭐ 4.9 / 5 Bewertung', ru:'⭐ 4.9 / 5 Оценка', ar:'⭐ 4.9 / 5 تقييم', ja:'⭐ 4.9 / 5 評価', ko:'⭐ 4.9 / 5 평점' },
    hero_users:    { zh:'已有 <strong>500+</strong> 外贸企业使用', en:'Used by <strong>500+</strong> export companies', es:'Usado por <strong>500+</strong> empresas', pt:'Usado por <strong>500+</strong> empresas', fr:'Utilisé par <strong>500+</strong> entreprises', de:'Genutzt von <strong>500+</strong> Unternehmen', ru:'Используют <strong>500+</strong> компаний', ar:'مستخدم من قبل <strong>500+</strong> شركة', ja:'<strong>500社以上</strong>が利用中', ko:'<strong>500개 이상</strong> 기업 사용' },

    // Trust Bar
    trust_companies: { zh:'外贸企业信赖', en:'Export Companies', es:'Empresas', pt:'Empresas', fr:'Entreprises', de:'Unternehmen', ru:'Компаний', ar:'شركة', ja:'企業が信頼', ko:'기업 신뢰' },
    trust_messages:  { zh:'日均消息处理', en:'Daily Messages', es:'Mensajes/día', pt:'Mensagens/dia', fr:'Messages/jour', de:'Nachrichten/Tag', ru:'Сообщений/день', ar:'رسالة/يوم', ja:'日次メッセージ', ko:'일일 메시지' },
    trust_languages: { zh:'语言覆盖', en:'Languages', es:'Idiomas', pt:'Idiomas', fr:'Langues', de:'Sprachen', ru:'Языков', ar:'لغة', ja:'対応言語', ko:'언어 지원' },
    trust_speed:     { zh:'平均生成速度', en:'Avg. Speed', es:'Velocidad', pt:'Velocidade', fr:'Vitesse', de:'Geschwindigkeit', ru:'Скорость', ar:'سرعة', ja:'生成速度', ko:'생성 속도' },

    // Pain Points
    pain_label:   { zh:'痛点共鸣', en:'We Feel Your Pain', es:'Entendemos tu dolor', pt:'Entendemos sua dor', fr:'On comprend', de:'Wir verstehen', ru:'Мы понимаем', ar:'نفهم معاناتك', ja:'共感ポイント', ko:'공감 포인트' },
    pain_title:   { zh:'你是不是也…', en:'Do you also…', es:'¿Tú también…', pt:'Você também…', fr:'Vous aussi…', de:'Geht es Ihnen auch so…', ru:'Вам тоже знакомо…', ar:'هل تعاني أيضاً من…', ja:'こんなお悩みありませんか？', ko:'이런 고민 없으신가요?' },
    pain1: { zh:'每天花 2-3 小时写各种英文邮件，加班到深夜？', en:'Spend 2-3 hours daily writing emails, working late?', es:'¿2-3 horas al día escribiendo correos hasta tarde?', pt:'Gasta 2-3h/dia escrevendo e-mails até tarde?', fr:'2-3h par jour à écrire des e-mails, tard le soir ?', de:'2-3 Stunden täglich E-Mails schreiben, bis spät?', ru:'Тратите 2-3 часа в день на письма допоздна?', ar:'تقضي 2-3 ساعات يومياً في كتابة رسائل البريد؟', ja:'毎日2-3時間もメール作成に費やしていませんか？', ko:'매일 2-3시간 이메일 쓰느라 야근하시나요?' },
    pain2: { zh:'客户半夜发来询盘，第二天才能回复，怕客户跑了？', en:'Inquiries come at night, reply next day — worried about losing them?', es:'¿Consultas de noche, respondes al día siguiente?', pt:'Consultas à noite, responde no dia seguinte?', fr:'Des demandes la nuit, réponse le lendemain ?', de:'Anfragen nachts — Antwort erst am nächsten Tag?', ru:'Запросы ночью, ответ только на следующий день?', ar:'استفسارات في الليل والرد في اليوم التالي؟', ja:'夜間の問い合わせに翌日返信で機会損失が心配？', ko:'밤에 온 문의를 다음 날에야 답장하시나요?' },
    pain3: { zh:'新来的业务员写不好英文，老业务员没时间教？', en:'New staff struggle with English, seniors too busy to train?', es:'¿Nuevos empleados no escriben bien, los seniors no tienen tiempo?', pt:'Novatos não escrevem bem, seniores sem tempo para ensinar?', fr:'Les nouveaux galèrent en anglais, les seniors pas le temps ?', de:'Neue Mitarbeiter können kein Englisch, keine Zeit zum Anlernen?', ru:'Новички не пишут на английском, старшие заняты?', ar:'الموظفون الجدد لا يجيدون الإنجليزية والمخضرمون مشغولون؟', ja:'新人は英語が苦手、ベテランは教える時間がない？', ko:'신입은 영어가 서툴고, 베테랑은 가르칠 시간이 없나요?' },
    pain4: { zh:'同一个客户，不同业务员回复风格完全不一样？', en:'Same client, different reps — completely different tone?', es:'¿Mismo cliente, diferente estilo según el vendedor?', pt:'Mesmo cliente, estilos diferentes por vendedor?', fr:'Même client, style différent selon le commercial ?', de:'Gleicher Kunde, völlig anderer Schreibstil?', ru:'Один клиент — разный стиль у разных менеджеров?', ar:'نفس العميل وأساليب رد مختلفة من كل موظف؟', ja:'同じ顧客なのに担当者ごとに返信スタイルがバラバラ？', ko:'같은 고객인데 담당자마다 답변 스타일이 제각각?' },
    pain_footer:  { zh:'每天有 <strong style="color:var(--slate-700);">50,000+</strong> 条客户消息通过 Genban 生成回复。<br>你的同行已经开始提速了。', en:'<strong style="color:var(--slate-700);">50,000+</strong> messages generated daily via Genban.<br>Your competitors are already speeding up.', es:'<strong style="color:var(--slate-700);">50,000+</strong> mensajes diarios con Genban.<br>Tus competidores ya aceleraron.', pt:'<strong style="color:var(--slate-700);">50,000+</strong> mensagens/dia com Genban.<br>Seus concorrentes já aceleraram.', fr:'<strong style="color:var(--slate-700);">50 000+</strong> messages/jour via Genban.<br>Vos concurrents accélèrent déjà.', de:'<strong style="color:var(--slate-700);">50.000+</strong> Nachrichten/Tag via Genban.<br>Ihre Konkurrenz ist schon schneller.', ru:'<strong style="color:var(--slate-700);">50 000+</strong> сообщений в день через Genban.<br>Конкуренты уже ускорились.', ar:'<strong style="color:var(--slate-700);">50,000+</strong> رسالة يومياً عبر Genban.<br>منافسوك بدأوا بالفعل.', ja:'Genban経由で<strong style="color:var(--slate-700);">毎日5万件以上</strong>のメッセージを生成。<br>競合他社はすでに加速しています。', ko:'Genban으로 <strong style="color:var(--slate-700);">매일 50,000건 이상</strong> 메시지 생성.<br>경쟁사들은 이미 속도를 내고 있습니다.' },

    // Scenarios
    scene_label:  { zh:'核心使用场景', en:'Core Use Cases', es:'Casos de uso', pt:'Casos de uso', fr:'Cas d\'usage', de:'Anwendungsfälle', ru:'Сценарии', ar:'حالات الاستخدام', ja:'主な利用シーン', ko:'주요 사용 사례' },
    scene_title:  { zh:'覆盖外贸跟单全流程', en:'Covers the Full Export Workflow', es:'Cubre todo el proceso', pt:'Cobre todo o fluxo', fr:'Couvre tout le processus', de:'Deckt den gesamten Exportprozess ab', ru:'Весь процесс экспорта', ar:'يغطي كامل عملية التصدير', ja:'輸出フォローアップ全工程をカバー', ko:'수출 전 과정 커버' },
    scene_desc:   { zh:'从询盘到成交，每一个环节都有 AI 帮你写', en:'From inquiry to deal — AI writes every step', es:'Desde consulta hasta cierre — IA en cada paso', pt:'Da consulta ao fechamento — IA em cada etapa', fr:'De la demande à la vente — l\'IA à chaque étape', de:'Von der Anfrage bis zum Abschluss — KI bei jedem Schritt', ru:'От запроса до сделки — ИИ на каждом шагу', ar:'من الاستفسار إلى الصفقة — الذكاء الاصطناعي في كل خطوة', ja:'問い合わせから成約まで、AIがすべての段階をサポート', ko:'문의부터 계약까지, AI가 모든 단계 작성' },
    s1_title:     { zh:'询盘回复', en:'Inquiry Reply', es:'Respuesta a consultas', pt:'Resposta a consultas', fr:'Réponse aux demandes', de:'Anfragebeantwortung', ru:'Ответ на запрос', ar:'الرد على الاستفسارات', ja:'問い合わせ返信', ko:'문의 답변' },
    s1_desc:      { zh:'输入客户询盘内容，3 秒生成专业英文回复，自动匹配产品信息和报价话术。', en:'Paste the inquiry — get a pro reply in 3s with product info matched.', es:'Pega la consulta — respuesta pro en 3s con info del producto.', pt:'Cole a consulta — resposta pro em 3s com info do produto.', fr:'Collez la demande — réponse pro en 3s avec info produit.', de:'Anfrage einfügen — professionelle Antwort in 3s.', ru:'Вставьте запрос — проф. ответ за 3 сек.', ar:'الصق الاستفسار — رد احترافي في 3 ثوانٍ', ja:'問い合わせを貼り付けるだけ — 3秒でプロの返信', ko:'문의 붙여넣기 — 3초 만에 전문 답변' },
    s2_title:     { zh:'样品跟进', en:'Sample Follow-up', es:'Seguimiento de muestras', pt:'Acompanhamento de amostras', fr:'Suivi d\'échantillons', de:'Muster-Nachverfolgung', ru:'Отслеживание образцов', ar:'متابعة العينات', ja:'サンプルフォロー', ko:'샘플 후속 조치' },
    s2_desc:      { zh:'寄样后自动生成跟进话术，提醒客户确认样品、推进下单，不再石沉大海。', en:'Auto follow-up after samples sent — no more silence.', es:'Seguimiento automático tras envío de muestras.', pt:'Acompanhamento automático após envio de amostras.', fr:'Suivi automatique après envoi d\'échantillons.', de:'Automatische Nachverfolgung nach Muster- versand.', ru:'Авто-отслеживание после отправки образцов.', ar:'متابعة تلقائية بعد إرسال العينات.', ja:'サンプル発送後の自動フォローアップ。', ko:'샘플 발송 후 자동 후속 조치.' },
    s3_title:     { zh:'交期沟通', en:'Delivery Updates', es:'Actualización de entregas', pt:'Atualização de entregas', fr:'Mise à jour livraison', de:'Lieferupdates', ru:'Обновления доставки', ar:'تحديثات التسليم', ja:'納期連絡', ko:'납기 소통' },
    s3_desc:      { zh:'生产进度更新、交期变动通知、延期解释——AI 帮你把话说得专业又体面。', en:'Progress updates, delays — AI keeps it professional.', es:'Actualizaciones de producción, retrasos — IA profesional.', pt:'Atualizações de produção, atrasos — IA profissional.', fr:'Mises à jour de production, retards — l\'IA gère.', de:'Produktionsupdates, Verzögerungen — KI regelt das.', ru:'Обновления производства, задержки — ИИ помогает.', ar:'تحديثات الإنتاج والتأخيرات — الذكاء الاصطناعي يساعد.', ja:'生産進捗や遅延連絡もAIでプロフェッショナルに。', ko:'생산 진행, 지연 안내도 AI가 전문적으로.' },
    s4_title:     { zh:'OEM 谈判', en:'OEM Negotiation', es:'Negociación OEM', pt:'Negociação OEM', fr:'Négociation OEM', de:'OEM-Verhandlung', ru:'OEM переговоры', ar:'مفاوضات OEM', ja:'OEM交渉', ko:'OEM 협상' },
    s4_desc:      { zh:'技术支持术语、MOQ 谈判、定制需求沟通——专业词汇自动匹配行业知识库。', en:'Tech specs, MOQ, custom requests — auto-matched from your knowledge base.', es:'Especificaciones, MOQ, solicitudes — desde tu base de conocimiento.', pt:'Especificações, MOQ, pedidos — da sua base de conhecimento.', fr:'Spécifications, MOQ, demandes — depuis votre base de connaissances.', de:'Technische Daten, MOQ, Anfragen — aus Ihrer Wissensdatenbank.', ru:'Технические данные, MOQ, запросы — из базы знаний.', ar:'المواصفات الفنية والحد الأدنى للطلب — من قاعدة المعرفة.', ja:'技術仕様、MOQ、カスタム依頼もナレッジベースから自動照合。', ko:'기술 사양, MOQ, 맞춤 요청 — 지식 베이스에서 자동 매칭.' },
    s5_title:     { zh:'售后处理', en:'After-Sales', es:'Posventa', pt:'Pós-venda', fr:'Après-vente', de:'Kundendienst', ru:'Послепродажное обслуживание', ar:'خدمة ما بعد البيع', ja:'アフターサービス', ko:'애프터 서비스' },
    s5_desc:      { zh:'质量问题回复、退换货沟通、投诉安抚——标准化话术降低退款率。', en:'Quality issues, returns, complaints — standardized replies reduce refunds.', es:'Problemas de calidad, devoluciones — respuestas estándar.', pt:'Problemas de qualidade, devoluções — respostas padrão.', fr:'Problèmes qualité, retours — réponses standardisées.', de:'Qualitätsprobleme, Retouren — standardisierte Antworten.', ru:'Проблемы качества, возвраты — стандартные ответы.', ar:'مشاكل الجودة والمرتجعات — ردود موحدة.', ja:'品質問題、返品、クレーム対応を標準化。', ko:'품질 문제, 반품, 불만 — 표준화된 답변으로 환불률 감소.' },
    s6_title:     { zh:'展会跟进', en:'Trade Show Follow-up', es:'Seguimiento de ferias', pt:'Follow-up de feiras', fr:'Suivi de salon', de:'Messe-Follow-up', ru:'Работа после выставок', ar:'متابعة المعارض', ja:'展示会フォロー', ko:'전시회 후속 조치' },
    s6_desc:      { zh:'广交会、海外展会后批量生成跟进邮件，不丢任何一个潜在客户。', en:'Post-Canton Fair / trade show — bulk follow-up emails, no lead lost.', es:'Post-feria — seguimiento masivo, sin perder leads.', pt:'Pós-feira — follow-up em massa, sem perder leads.', fr:'Post-salon — suivi en masse, aucun lead perdu.', de:'Nach der Messe — Massen-Follow-up, kein Lead verloren.', ru:'После выставки — массовая рассылка, без потери лидов.', ar:'بعد المعرض — متابعة جماعية بدون فقدان أي عميل.', ja:'展示会後の一括フォローメールでリードを逃さない。', ko:'전시회 후 대량 후속 메일 — 리드 손실 제로.' },

    // Features
    feat_label:   { zh:'产品功能', en:'Core Capabilities', es:'Capacidades', pt:'Capacidades', fr:'Capacités', de:'Kernfunktionen', ru:'Возможности', ar:'القدرات الأساسية', ja:'コア機能', ko:'핵심 기능' },
    feat_title:   { zh:'三大核心能力，让回复又快又好', en:'Three Core Powers for Fast, Quality Replies', es:'Tres capacidades para respuestas rápidas', pt:'Três capacidades para respostas rápidas', fr:'Trois capacités pour des réponses rapides', de:'Drei Kernfähigkeiten für schnelle Antworten', ru:'Три возможности для быстрых ответов', ar:'ثلاث قدرات أساسية لردود سريعة', ja:'速くて質の高い返信のための3つのコア機能', ko:'빠르고 품질 높은 답변을 위한 3가지 핵심 기능' },
    f1_title:     { zh:'行业知识库', en:'Industry Knowledge Base', es:'Base de conocimiento', pt:'Base de conhecimento', fr:'Base de connaissances', de:'Wissensdatenbank', ru:'База знаний', ar:'قاعدة المعرفة', ja:'業界ナレッジベース', ko:'업계 지식 베이스' },
    f1_desc:      { zh:'上传产品手册、公司介绍、报价单，AI 自动学习你的产品知识和行业术语，生成的话术贴合你的业务。', en:'Upload catalogs, company profiles, quotes — AI learns your products and terms.', es:'Sube catálogos, perfiles — la IA aprende tus productos y términos.', pt:'Envie catálogos, perfis — a IA aprende seus produtos e termos.', fr:'Téléchargez catalogues, profils — l\'IA apprend vos produits.', de:'Laden Sie Kataloge hoch — die KI lernt Ihre Produkte.', ru:'Загрузите каталоги — ИИ изучит ваши продукты.', ar:'حمّل الكتالوجات — الذكاء الاصطناعي يتعلم منتجاتك.', ja:'カタログや会社概要をアップロード — AIが製品知識を学習。', ko:'카탈로그, 회사 소개 업로드 — AI가 제품 지식 학습.' },
    f2_title:     { zh:'话术库共享', en:'Script Library Sharing', es:'Biblioteca compartida', pt:'Biblioteca compartilhada', fr:'Bibliothèque partagée', de:'Geteilte Bibliothek', ru:'Общая библиотека', ar:'مكتبة مشتركة', ja:'スクリプト共有', ko:'스크립트 라이브러리 공유' },
    f2_desc:      { zh:'团队共用一套话术标准，个人精选 + 团队共享双模切换，不同业务员回复风格保持一致。', en:'Shared team scripts — consistent tone across all reps.', es:'Scripts compartidos — tono consistente en todo el equipo.', pt:'Scripts compartilhados — tom consistente em toda a equipe.', fr:'Scripts partagés — ton cohérent pour toute l\'équipe.', de:'Geteilte Skripte — einheitlicher Ton im Team.', ru:'Общие скрипты — единый стиль для всей команды.', ar:'نصوص مشتركة — نبرة متسقة لكل الفريق.', ja:'チーム共有スクリプト — 一貫したトーンで返信。', ko:'팀 공유 스크립트 — 일관된 톤으로 답변.' },
    f3_title:     { zh:'秒级生成', en:'Instant Generation', es:'Generación instantánea', pt:'Geração instantânea', fr:'Génération instantanée', de:'Sofortige Erstellung', ru:'Мгновенная генерация', ar:'توليد فوري', ja:'即時生成', ko:'즉시 생성' },
    f3_desc:      { zh:'RAG 技术加持，1-3 秒出结果。支持同时处理多个客户消息，效率提升 80%。', en:'RAG-powered, 1-3s results. Handle multiple clients at once — 80% faster.', es:'Con tecnología RAG, 1-3s. Múltiples clientes — 80% más rápido.', pt:'Tecnologia RAG, 1-3s. Múltiplos clientes — 80% mais rápido.', fr:'Propulsé par RAG, 1-3s. Multiples clients — 80% plus rapide.', de:'RAG-gestützt, 1-3s. Mehrere Kunden — 80% schneller.', ru:'На базе RAG, 1-3 сек. Несколько клиентов — на 80% быстрее.', ar:'مدعوم بتقنية RAG، 1-3 ثوانٍ. عدة عملاء — أسرع بنسبة 80%.', ja:'RAG技術で1-3秒のレスポンス。複数顧客の同時処理で効率80%向上。', ko:'RAG 기술로 1-3초 응답. 여러 고객 동시 처리 — 효율 80% 향상.' },

    // Testimonials
    test_label:   { zh:'客户评价', en:'Testimonials', es:'Testimonios', pt:'Depoimentos', fr:'Témoignages', de:'Kundenstimmen', ru:'Отзывы', ar:'آراء العملاء', ja:'お客様の声', ko:'고객 후기' },
    test_title:   { zh:'他们已经在用 Genban 提速', en:'They\'re Already Speeding Up with Genban', es:'Ellos ya aceleraron con Genban', pt:'Eles já aceleraram com Genban', fr:'Ils accélèrent déjà avec Genban', de:'Sie beschleunigen bereits mit Genban', ru:'Они уже ускорились с Genban', ar:'لقد بدأوا بالفعل مع Genban', ja:'Genbanで業務を加速している企業様', ko:'이미 Genban으로 속도를 내고 있습니다' },
    test1_quote:  { zh:'以前每天花 2 小时写英文邮件，现在 10 分钟搞定。业务员终于能专心开发新客户了。', en:'Used to spend 2h on emails — now 10 min. Finally free to find new clients.', es:'Antes 2h en correos — ahora 10 min. Por fin libres para nuevos clientes.', pt:'Antes 2h em e-mails — agora 10 min. Finalmente livres para novos clientes.', fr:'Avant 2h d\'e-mails — maintenant 10 min. Enfin libres pour de nouveaux clients.', de:'Früher 2h E-Mails — jetzt 10 Min. Endlich Zeit für neue Kunden.', ru:'Раньше 2 часа на письма — теперь 10 мин. Наконец-то время для новых клиентов.', ar:'كنت أقضي ساعتين — الآن 10 دقائق. أخيراً وقت للعملاء الجدد.', ja:'以前は2時間かかっていたメール作成が今は10分。新規開拓に集中できるようになりました。', ko:'예전엔 이메일에 2시간 — 지금은 10분. 드디어 신규 고객 발굴에 집중할 수 있어요.' },
    test1_author: { zh:'深圳某电子元器件外贸公司，业务经理 张先生', en:'Shenzhen Electronics Exporter, Sales Manager Mr. Zhang', es:'Exportador de electrónica en Shenzhen, Sr. Zhang', pt:'Exportador de eletrônicos em Shenzhen, Sr. Zhang', fr:'Exportateur électronique à Shenzhen, M. Zhang', de:'Elektronik-Exporteur Shenzhen, Herr Zhang', ru:'Экспортёр электроники Шэньчжэнь, г-н Чжан', ar:'مصدر إلكترونيات في شنتشن، السيد تشانغ', ja:'深圳の電子部品輸出企業、営業マネージャー 張氏', ko:'선전 전자부품 수출 기업, 영업 매니저 장씨' },
    test2_quote:  { zh:'新人入职第一周就能独立回复客户，培训成本降到零。话术库共享特别好用。', en:'New hires reply independently from week 1 — training cost down to zero.', es:'Nuevos empleados responden solos desde la semana 1.', pt:'Novatos respondem sozinhos desde a semana 1.', fr:'Les nouveaux répondent seuls dès la semaine 1.', de:'Neue antworten ab Woche 1 selbstständig.', ru:'Новички отвечают сами с первой недели.', ar:'الموظفون الجدد يردون بأنفسهم من الأسبوع الأول.', ja:'新人が入社1週間で独り立ち。研修コストがゼロに。', ko:'신입이 첫 주부터 독립 응대. 교육 비용 제로.' },
    test2_author: { zh:'宁波某五金工具出口企业，外贸主管 李女士', en:'Ningbo Hardware Exporter, Export Director Ms. Li', es:'Exportador de ferretería Ningbo, Sra. Li', pt:'Exportador de ferragens Ningbo, Sra. Li', fr:'Exportateur quincaillerie Ningbo, Mme Li', de:'Hardware-Exporteur Ningbo, Frau Li', ru:'Экспортёр метизов Нинбо, г-жа Ли', ar:'مصدر أدوات في نينغبو، السيدة لي', ja:'寧波の金物輸出企業、貿易部門責任者 李氏', ko:'닝보 공구 수출 기업, 무역 팀장 이씨' },
    test3_quote:  { zh:'展会收了 200 张名片，以前要花一周写跟进邮件，现在半天全搞定，而且每封都不一样。', en:'200 business cards at a fair — used to take a week, now half a day, all personalized.', es:'200 tarjetas en feria — antes una semana, ahora medio día.', pt:'200 cartões em feira — antes uma semana, agora meio dia.', fr:'200 cartes en salon — avant une semaine, maintenant une demi-journée.', de:'200 Karten auf Messe — früher eine Woche, jetzt ein halber Tag.', ru:'200 визиток на выставке — раньше неделя, теперь полдня.', ar:'200 بطاقة في معرض — كانت تستغرق أسبوعاً، الآن نصف يوم.', ja:'展示会で200枚の名刺、以前は1週間かかっていたフォローが半日で完了。', ko:'전시회 명함 200장 — 예전엔 일주일, 지금은 반나절. 모두 개인화.' },
    test3_author: { zh:'广州某家电出口公司，销售总监 王先生', en:'Guangzhou Home Appliance Exporter, Sales Director Mr. Wang', es:'Exportador electrodomésticos Guangzhou, Sr. Wang', pt:'Exportador eletrodomésticos Guangzhou, Sr. Wang', fr:'Exportateur électroménager Guangzhou, M. Wang', de:'Haushaltsgeräte-Exporteur Guangzhou, Herr Wang', ru:'Экспортёр бытовой техники Гуанчжоу, г-н Ван', ar:'مصدر أجهزة منزلية في قوانغتشو، السيد وانغ', ja:'広州の家電輸出企業、営業部長 王氏', ko:'광저우 가전 수출 기업, 영업 이사 왕씨' },

    // Comparison
    comp_label:   { zh:'为什么选择 Genban', en:'Why Genban', es:'Por qué Genban', pt:'Por que Genban', fr:'Pourquoi Genban', de:'Warum Genban', ru:'Почему Genban', ar:'لماذا Genban', ja:'Genbanを選ぶ理由', ko:'Genban을 선택하는 이유' },
    comp_title:   { zh:'Genban vs 传统方式', en:'Genban vs Traditional Tools', es:'Genban vs herramientas tradicionales', pt:'Genban vs ferramentas tradicionais', fr:'Genban vs outils traditionnels', de:'Genban vs traditionelle Tools', ru:'Genban против традиционных инструментов', ar:'Genban مقابل الأدوات التقليدية', ja:'Genban vs 従来のツール', ko:'Genban vs 기존 도구' },
    comp_h1:      { zh:'翻译工具', en:'Translators', es:'Traductores', pt:'Tradutores', fr:'Traducteurs', de:'Übersetzer', ru:'Переводчики', ar:'المترجمات', ja:'翻訳ツール', ko:'번역기' },
    comp_h2:      { zh:'通用 AI', en:'Generic AI', es:'IA genérica', pt:'IA genérica', fr:'IA générique', de:'Generische KI', ru:'Общий ИИ', ar:'ذكاء اصطناعي عام', ja:'汎用AI', ko:'범용 AI' },
    comp_r1_label:{ zh:'外贸场景适配', en:'Trade Scenario Fit', es:'Adaptación comercial', pt:'Adaptação comercial', fr:'Adaptation commerciale', de:'Handelsszenario', ru:'Адаптация к торговле', ar:'ملاءمة التجارة', ja:'貿易シーン適応', ko:'무역 시나리오 적합' },
    comp_r1_t1:   { zh:'✕ 直译生硬', en:'✕ Literal, awkward', es:'✕ Literal, rígido', pt:'✕ Literal, rígido', fr:'✕ Littéral, maladroit', de:'✕ Wörtlich, holprig', ru:'✕ Дословно, неестественно', ar:'✕ حرفي وغير طبيعي', ja:'✕ 直訳で不自然', ko:'✕ 직역으로 어색' },
    comp_r1_t2:   { zh:'✕ 需手动调教', en:'✕ Needs prompt tuning', es:'✕ Necesita ajuste', pt:'✕ Precisa de ajuste', fr:'✕ Nécessite des réglages', de:'✕ Benötigt Anpassung', ru:'✕ Требует настройки', ar:'✕ يحتاج ضبط', ja:'✕ プロンプト調整が必要', ko:'✕ 프롬프트 조정 필요' },
    comp_r1_t3:   { zh:'✓ 7 大场景开箱即用', en:'✓ 7 scenarios ready', es:'✓ 7 escenarios listos', pt:'✓ 7 cenários prontos', fr:'✓ 7 scénarios prêts', de:'✓ 7 Szenarien sofort', ru:'✓ 7 сценариев готовы', ar:'✓ 7 سيناريوهات جاهزة', ja:'✓ 7シーン即利用可', ko:'✓ 7개 시나리오 즉시 사용' },
    comp_r2_label:{ zh:'行业术语', en:'Industry Terms', es:'Terminología', pt:'Terminologia', fr:'Terminologie', de:'Fachbegriffe', ru:'Терминология', ar:'المصطلحات', ja:'業界用語', ko:'업계 용어' },
    comp_r2_t1:   { zh:'✕ 经常出错', en:'✕ Often wrong', es:'✕ A menudo mal', pt:'✕ Frequentemente errado', fr:'✕ Souvent faux', de:'✕ Oft falsch', ru:'✕ Часто неверно', ar:'✕ غالباً خاطئ', ja:'✕ よく間違う', ko:'✕ 자주 틀림' },
    comp_r2_t2:   { zh:'✕ 需要反复提示', en:'✕ Needs repeated prompts', es:'✕ Necesita repetir', pt:'✕ Precisa repetir', fr:'✕ Nécessite des répétitions', de:'✕ Benötigt Wiederholung', ru:'✕ Нужны повторы', ar:'✕ يحتاج تكرار', ja:'✕ 繰り返し指示が必要', ko:'✕ 반복 프롬프트 필요' },
    comp_r2_t3:   { zh:'✓ 知识库自动匹配', en:'✓ Auto-matched from KB', es:'✓ Auto desde la base', pt:'✓ Auto da base', fr:'✓ Auto depuis la base', de:'✓ Auto aus Wissensbasis', ru:'✓ Авто из базы знаний', ar:'✓ تلقائي من القاعدة', ja:'✓ ナレッジベースから自動照合', ko:'✓ 지식 베이스 자동 매칭' },
    comp_r3_label:{ zh:'多语言', en:'Multilingual', es:'Multilingüe', pt:'Multilíngue', fr:'Multilingue', de:'Mehrsprachig', ru:'Многоязычность', ar:'متعدد اللغات', ja:'多言語', ko:'다국어' },
    comp_r3_all:  { zh:'✓ 支持', en:'✓ Yes', es:'✓ Sí', pt:'✓ Sim', fr:'✓ Oui', de:'✓ Ja', ru:'✓ Да', ar:'✓ نعم', ja:'✓ 対応', ko:'✓ 지원' },
    comp_r3_t3:   { zh:'✓ 16 种语言 + 商务语气', en:'✓ 16 languages + biz tone', es:'✓ 16 idiomas + tono', pt:'✓ 16 idiomas + tom', fr:'✓ 16 langues + ton pro', de:'✓ 16 Sprachen + Ton', ru:'✓ 16 языков + стиль', ar:'✓ 16 لغة + نبرة', ja:'✓ 16言語 + ビジネストーン', ko:'✓ 16개 언어 + 비즈니스 톤' },
    comp_r4_label:{ zh:'团队协作', en:'Team Collab', es:'Colaboración', pt:'Colaboração', fr:'Collaboration', de:'Teamarbeit', ru:'Командная работа', ar:'تعاون الفريق', ja:'チーム連携', ko:'팀 협업' },
    comp_r4_no:   { zh:'✕ 无', en:'✕ None', es:'✕ No', pt:'✕ Não', fr:'✕ Non', de:'✕ Nein', ru:'✕ Нет', ar:'✕ لا', ja:'✕ なし', ko:'✕ 없음' },
    comp_r4_yes:  { zh:'✓ 话术库共享', en:'✓ Script sharing', es:'✓ Biblioteca compartida', pt:'✓ Biblioteca compartilhada', fr:'✓ Bibliothèque partagée', de:'✓ Geteilte Bibliothek', ru:'✓ Общая библиотека', ar:'✓ مكتبة مشتركة', ja:'✓ スクリプト共有', ko:'✓ 스크립트 공유' },
    comp_r5_label:{ zh:'产品知识', en:'Product Knowledge', es:'Conocimiento producto', pt:'Conhecimento produto', fr:'Connaissance produit', de:'Produktwissen', ru:'Знание продукта', ar:'معرفة المنتج', ja:'製品知識', ko:'제품 지식' },
    comp_r5_t1:   { zh:'✕ 不懂你的产品', en:'✕ Doesn\'t know your products', es:'✕ No conoce tu producto', pt:'✕ Não conhece seu produto', fr:'✕ Ne connaît pas votre produit', de:'✕ Kennt Ihr Produkt nicht', ru:'✕ Не знает ваш продукт', ar:'✕ لا يعرف منتجك', ja:'✕ 製品を知らない', ko:'✕ 제품을 모름' },
    comp_r5_t2:   { zh:'✕ 每次重新描述', en:'✕ Re-describe every time', es:'✕ Redescribir cada vez', pt:'✕ Redescrever toda vez', fr:'✕ Re-décrire à chaque fois', de:'✕ Jedes Mal neu beschreiben', ru:'✕ Описывать заново', ar:'✕ إعادة الوصف كل مرة', ja:'✕ 毎回再説明', ko:'✕ 매번 재설명' },
    comp_r5_t3:   { zh:'✓ 上传即学，永久使用', en:'✓ Upload once, use forever', es:'✓ Sube una vez, usa siempre', pt:'✓ Envie uma vez, use sempre', fr:'✓ Téléchargez une fois, utilisez toujours', de:'✓ Einmal hochladen, immer nutzen', ru:'✓ Загрузите один раз', ar:'✓ حمّل مرة واحدة', ja:'✓ 一度アップロードすれば永続利用', ko:'✓ 한 번 업로드, 영구 사용' },
    comp_r6_label:{ zh:'使用门槛', en:'Learning Curve', es:'Facilidad de uso', pt:'Facilidade de uso', fr:'Facilité d\'usage', de:'Einstiegshürde', ru:'Порог входа', ar:'سهولة الاستخدام', ja:'使いやすさ', ko:'사용 난이도' },
    comp_r6_t1:   { zh:'✓ 低', en:'✓ Low', es:'✓ Bajo', pt:'✓ Baixo', fr:'✓ Faible', de:'✓ Niedrig', ru:'✓ Низкий', ar:'✓ منخفض', ja:'✓ 低い', ko:'✓ 낮음' },
    comp_r6_t2:   { zh:'✕ 需要提示词技巧', en:'✕ Needs prompt skills', es:'✕ Necesita saber prompts', pt:'✕ Precisa saber prompts', fr:'✕ Nécessite des compétences', de:'✕ Benötigt Prompt-Kenntnisse', ru:'✕ Нужны навыки промптов', ar:'✕ يحتاج مهارات', ja:'✕ プロンプト技術が必要', ko:'✕ 프롬프트 기술 필요' },
    comp_r6_t3:   { zh:'✓ 输入客户消息即可', en:'✓ Just paste the message', es:'✓ Solo pega el mensaje', pt:'✓ Basta colar a mensagem', fr:'✓ Collez simplement le message', de:'✓ Einfach Nachricht einfügen', ru:'✓ Просто вставьте сообщение', ar:'✓ فقط الصق الرسالة', ja:'✓ メッセージを貼り付けるだけ', ko:'✓ 메시지만 붙여넣기' },
    comp_detail:  { zh:'查看详细对比 ▸', en:'See Full Comparison ▸', es:'Ver comparación ▸', pt:'Ver comparação ▸', fr:'Voir comparaison ▸', de:'Vollständiger Vergleich ▸', ru:'Полное сравнение ▸', ar:'المقارنة الكاملة ▸', ja:'詳細比較 ▸', ko:'전체 비교 ▸' },

    // Steps
    step_label:   { zh:'使用流程', en:'How It Works', es:'Cómo funciona', pt:'Como funciona', fr:'Comment ça marche', de:'So funktioniert\'s', ru:'Как это работает', ar:'كيف يعمل', ja:'使い方', ko:'사용 방법' },
    step_title:   { zh:'三步上手，30 秒完成第一次回复', en:'3 Steps — First Reply in 30 Seconds', es:'3 pasos — primera respuesta en 30s', pt:'3 passos — primeira resposta em 30s', fr:'3 étapes — première réponse en 30s', de:'3 Schritte — erste Antwort in 30s', ru:'3 шага — первый ответ за 30 сек', ar:'3 خطوات — أول رد في 30 ثانية', ja:'3ステップ — 30秒で初回返信', ko:'3단계 — 30초 만에 첫 답변' },
    st1_title:    { zh:'选择行业和产品', en:'Pick Industry & Product', es:'Elige industria y producto', pt:'Escolha setor e produto', fr:'Choisissez secteur et produit', de:'Branche und Produkt wählen', ru:'Выберите отрасль и продукт', ar:'اختر الصناعة والمنتج', ja:'業界と製品を選択', ko:'업종 및 제품 선택' },
    st1_desc:     { zh:'上传公司资料，AI 自动学习<br>你的产品知识和行业术语', en:'Upload company docs, AI learns<br>your products and terms', es:'Sube documentos, IA aprende<br>tus productos y términos', pt:'Envie docs, IA aprende<br>seus produtos e termos', fr:'Téléchargez des docs, l\'IA<br>apprend vos produits', de:'Dokumente hochladen, KI<br>lernt Ihre Produkte', ru:'Загрузите документы<br>ИИ изучит продукты', ar:'حمّل المستندات<br>الذكاء الاصطناعي يتعلم', ja:'資料をアップロード<br>AIが製品知識を学習', ko:'자료 업로드<br>AI가 제품 지식 학습' },
    st1_time:     { zh:'≈ 10 秒', en:'~10 sec', es:'~10 seg', pt:'~10 seg', fr:'~10 sec', de:'~10 Sek', ru:'~10 сек', ar:'~10 ثوانٍ', ja:'約10秒', ko:'약 10초' },
    st2_title:    { zh:'输入客户消息', en:'Paste Client Message', es:'Pega el mensaje', pt:'Cole a mensagem', fr:'Collez le message', de:'Nachricht einfügen', ru:'Вставьте сообщение', ar:'الصق الرسالة', ja:'顧客メッセージを貼付', ko:'고객 메시지 붙여넣기' },
    st2_desc:     { zh:'粘贴客户邮件或消息，<br>AI 自动识别场景和意图', en:'Paste the email — AI auto-detects<br>scenario and intent', es:'Pega el correo — IA detecta<br>escenario e intención', pt:'Cole o e-mail — IA detecta<br>cenário e intenção', fr:'Collez l\'e-mail — l\'IA détecte<br>le scénario', de:'E-Mail einfügen — KI erkennt<br>Szenario und Absicht', ru:'Вставьте письмо — ИИ<br>определит сценарий', ar:'الصق البريد — الذكاء<br>الاصطناعي يكتشف السيناريو', ja:'メールを貼付 — AIが<br>シーンと意図を自動判定', ko:'이메일 붙여넣기 — AI가<br>시나리오와 의도 자동 감지' },
    st2_time:     { zh:'≈ 1 秒', en:'~1 sec', es:'~1 seg', pt:'~1 seg', fr:'~1 sec', de:'~1 Sek', ru:'~1 сек', ar:'~1 ثانية', ja:'約1秒', ko:'약 1초' },
    st3_title:    { zh:'复制发送', en:'Copy & Send', es:'Copiar y enviar', pt:'Copiar e enviar', fr:'Copier et envoyer', de:'Kopieren & senden', ru:'Копировать и отправить', ar:'انسخ وأرسل', ja:'コピーして送信', ko:'복사 후 전송' },
    st3_desc:     { zh:'AI 生成专业回复，<br>你可以微调后直接发送', en:'AI generates pro reply —<br>tweak if needed, then send', es:'IA genera respuesta —<br>ajusta si quieres y envía', pt:'IA gera resposta —<br>ajuste se quiser e envie', fr:'L\'IA génère la réponse —<br>ajustez si besoin, envoyez', de:'KI erstellt Antwort —<br>bei Bedarf anpassen, senden', ru:'ИИ создаёт ответ —<br>поправьте и отправьте', ar:'الذكاء الاصطناعي يولد الرد —<br>عدّل إذا أردت وأرسل', ja:'AIが返信を生成 —<br>必要に応じて調整し送信', ko:'AI가 답변 생성 —<br>필요시 수정 후 전송' },
    st3_time:     { zh:'≈ 1 秒', en:'~1 sec', es:'~1 seg', pt:'~1 seg', fr:'~1 sec', de:'~1 Sek', ru:'~1 сек', ar:'~1 ثانية', ja:'約1秒', ko:'약 1초' },
    step_cta:     { zh:'立即免费试用', en:'Start Free Trial', es:'Comenzar prueba gratis', pt:'Começar teste grátis', fr:'Démarrer l\'essai gratuit', de:'Kostenlos starten', ru:'Начать бесплатно', ar:'ابدأ التجربة المجانية', ja:'無料トライアルを始める', ko:'무료 체험 시작하기' },

    // FAQ
    faq_title:    { zh:'常见问题', en:'FAQ', es:'Preguntas frecuentes', pt:'Perguntas frequentes', fr:'Questions fréquentes', de:'Häufige Fragen', ru:'Часто задаваемые вопросы', ar:'الأسئلة الشائعة', ja:'よくある質問', ko:'자주 묻는 질문' },
    faq_sub:      { zh:'你可能想了解', en:'You might wonder', es:'Quizás te preguntes', pt:'Você pode se perguntar', fr:'Vous vous demandez peut-être', de:'Sie fragen sich vielleicht', ru:'Возможно, вас интересует', ar:'ربما تتساءل', ja:'気になるポイント', ko:'궁금하실 수 있습니다' },
    faq_q1:       { zh:'支持哪些语言？', en:'Which languages are supported?', es:'¿Qué idiomas soportan?', pt:'Quais idiomas são suportados?', fr:'Quelles langues sont supportées ?', de:'Welche Sprachen werden unterstützt?', ru:'Какие языки поддерживаются?', ar:'ما اللغات المدعومة؟', ja:'対応言語は？', ko:'어떤 언어를 지원하나요?' },
    faq_a1:       { zh:'支持 16 种语言，包括英语、西班牙语、法语、德语、日语、韩语、俄语、阿拉伯语、葡萄牙语等。英语支持商务正式和专业口语两种语气。', en:'16 languages including English, Spanish, French, German, Japanese, Korean, Russian, Arabic, Portuguese. English supports formal and casual business tones.', es:'16 idiomas incluyendo inglés, español, francés, alemán, japonés, coreano, ruso, árabe, portugués.', pt:'16 idiomas incluindo inglês, espanhol, francês, alemão, japonês, coreano, russo, árabe, português.', fr:'16 langues dont anglais, espagnol, français, allemand, japonais, coréen, russe, arabe, portugais.', de:'16 Sprachen inkl. Englisch, Spanisch, Französisch, Deutsch, Japanisch, Koreanisch, Russisch, Arabisch, Portugiesisch.', ru:'16 языков включая английский, испанский, французский, немецкий, японский, корейский, русский, арабский, португальский.', ar:'16 لغة تشمل الإنجليزية والإسبانية والفرنسية والألمانية واليابانية والكورية والروسية والعربية والبرتغالية.', ja:'英語、スペイン語、フランス語、ドイツ語、日本語、韓国語、ロシア語、アラビア語、ポルトガル語など16言語に対応。', ko:'영어, 스페인어, 프랑스어, 독일어, 일본어, 한국어, 러시아어, 아랍어, 포르투갈어 등 16개 언어 지원.' },
    faq_q2:       { zh:'免费版有什么限制？', en:'What are the free plan limits?', es:'¿Límites del plan gratis?', pt:'Limites do plano grátis?', fr:'Limites du plan gratuit ?', de:'Grenzen des Gratisplans?', ru:'Ограничения бесплатного тарифа?', ar:'حدود الخطة المجانية؟', ja:'無料プランの制限は？', ko:'무료 플랜 제한은?' },
    faq_a2:       { zh:'免费版每月 100 条话术生成，支持 1 个知识库文档，50MB 存储空间，基础场景覆盖。适合个人业务员试用体验。', en:'Free: 100 scripts/month, 1 knowledge doc, 50MB storage, basic scenes. Great for individual trial.', es:'Gratis: 100 scripts/mes, 1 documento, 50MB, escenas básicas.', pt:'Grátis: 100 scripts/mês, 1 documento, 50MB, cenas básicas.', fr:'Gratuit : 100 scripts/mois, 1 document, 50 Mo, scènes de base.', de:'Gratis: 100 Skripte/Monat, 1 Dokument, 50 MB, Basisszenen.', ru:'Бесплатно: 100 скриптов/мес, 1 документ, 50 МБ.', ar:'مجاني: 100 نص/شهر، مستند واحد، 50 ميجابايت.', ja:'無料: 月100スクリプト、1文書、50MB。', ko:'무료: 월 100개 스크립트, 문서 1개, 50MB.' },
    faq_q3:       { zh:'我的数据安全吗？', en:'Is my data secure?', es:'¿Están seguros mis datos?', pt:'Meus dados estão seguros?', fr:'Mes données sont-elles sécurisées ?', de:'Sind meine Daten sicher?', ru:'Мои данные в безопасности?', ar:'هل بياناتي آمنة؟', ja:'データは安全ですか？', ko:'데이터는 안전한가요?' },
    faq_a3:       { zh:'数据存储于 Cloudflare D1 数据库（基于 SQLite），使用 AES-256 加密。用户上传的文档存储于 Cloudflare R2 对象存储。我们不使用你的数据训练 AI 模型，所有知识库内容仅属于你的团队。', en:'Data stored on Cloudflare\'s global secure platform with AES-256 encryption. We never use your data to train AI models.', es:'Datos en Cloudflare con cifrado AES-256. No usamos tus datos para entrenar IA.', pt:'Dados no Cloudflare com criptografia AES-256. Não usamos seus dados para treinar IA.', fr:'Données sur Cloudflare, chiffrement AES-256. Nous n\'utilisons pas vos données pour entraîner l\'IA.', de:'Daten auf Cloudflare mit AES-256-Verschlüsselung. Keine Nutzung für KI-Training.', ru:'Данные на Cloudflare, шифрование AES-256. Не используем для обучения ИИ.', ar:'البيانات على Cloudflare بتشفير AES-256. لا نستخدم بياناتك لتدريب الذكاء الاصطناعي.', ja:'データはCloudflareの安全なプラットフォームにAES-256暗号化で保存。AIの学習には使用しません。', ko:'Cloudflare 보안 플랫폼에 AES-256 암호화 저장. AI 학습에 데이터 사용 안 함.' },
    faq_q4:       { zh:'如何开始使用？', en:'How to get started?', es:'¿Cómo empezar?', pt:'Como começar?', fr:'Comment démarrer ?', de:'Wie starte ich?', ru:'Как начать?', ar:'كيف أبدأ؟', ja:'使い始め方は？', ko:'어떻게 시작하나요?' },
    faq_a4:       { zh:'注册后选择你的行业，上传产品资料（PDF/Word/文本），就可以开始生成话术了。全程不需要任何 AI 知识。', en:'Sign up, pick your industry, upload product docs (PDF/Word/text), and start generating. No AI knowledge needed.', es:'Regístrate, elige industria, sube documentos y empieza. Sin conocimientos de IA.', pt:'Cadastre-se, escolha setor, envie docs e comece. Sem conhecimento de IA.', fr:'Inscrivez-vous, choisissez votre secteur, téléchargez des docs et commencez.', de:'Registrieren, Branche wählen, Dokumente hochladen, loslegen.', ru:'Зарегистрируйтесь, выберите отрасль, загрузите документы.', ar:'سجل واختر صناعتك وحمّل المستندات وابدأ.', ja:'登録して業界を選び、資料をアップロードするだけ。AI知識不要。', ko:'가입 후 업종 선택, 자료 업로드하면 바로 시작. AI 지식 불필요.' },
    faq_q5:       { zh:'支持团队协作吗？', en:'Team collaboration?', es:'¿Colaboración en equipo?', pt:'Colaboração em equipe?', fr:'Collaboration d\'équipe ?', de:'Team-Zusammenarbeit?', ru:'Командная работа?', ar:'تعاون الفريق؟', ja:'チーム連携は？', ko:'팀 협업 가능?' },
    faq_a5:       { zh:'支持。专业版以上可以邀请团队成员，共享话术库和知识库，管理员可以设置权限。不同业务员对同一客户的消息风格保持一致。', en:'Yes. Pro+ plans support team invites, shared script library, knowledge base, and admin role management.', es:'Sí. Planes Pro+ permiten invitar al equipo, biblioteca compartida y gestión de roles.', pt:'Sim. Planos Pro+ permitem convidar equipe, biblioteca compartilhada.', fr:'Oui. Forfaits Pro+ : invitations d\'équipe, bibliothèque partagée, gestion des rôles.', de:'Ja. Pro+ Pläne: Team-Einladungen, geteilte Bibliothek, Rollenverwaltung.', ru:'Да. Тарифы Pro+: приглашения в команду, общая библиотека.', ar:'نعم. خطط Pro+: دعوات الفريق ومكتبة مشتركة.', ja:'はい。Pro以上でチーム招待、スクリプト共有、権限管理が可能。', ko:'네. Pro 이상에서 팀 초대, 스크립트 공유, 권한 관리 가능.' },
    faq_q6:       { zh:'可以定制行业术语吗？', en:'Can I customize industry terms?', es:'¿Puedo personalizar términos?', pt:'Posso personalizar termos?', fr:'Puis-je personnaliser les termes ?', de:'Kann ich Fachbegriffe anpassen?', ru:'Можно настроить термины?', ar:'هل يمكن تخصيص المصطلحات؟', ja:'業界用語のカスタマイズは？', ko:'업계 용어 맞춤 설정 가능?' },
    faq_a6:       { zh:'可以。上传你的产品手册、报价单、公司介绍后，AI 会自动学习你的行业术语和产品知识，生成的话术完全贴合你的业务。', en:'Yes. Upload your catalogs, quotes, company profile — AI learns your terms.', es:'Sí. Sube catálogos, cotizaciones — la IA aprende tus términos.', pt:'Sim. Envie catálogos, cotações — a IA aprende seus termos.', fr:'Oui. Téléchargez catalogues, devis — l\'IA apprend vos termes.', de:'Ja. Kataloge hochladen — KI lernt Ihre Begriffe.', ru:'Да. Загрузите каталоги — ИИ выучит ваши термины.', ar:'نعم. حمّل الكتالوجات — الذكاء الاصطناعي يتعلم مصطلحاتك.', ja:'はい。カタログや見積書をアップロードすればAIが用語を学習。', ko:'네. 카탈로그, 견적서 업로드하면 AI가 용어 학습.' },
    faq_q7:       { zh:'付费方案怎么选？', en:'Which paid plan to choose?', es:'¿Qué plan elegir?', pt:'Qual plano escolher?', fr:'Quel forfait choisir ?', de:'Welchen Plan wählen?', ru:'Какой тариф выбрать?', ar:'أي خطة أختار؟', ja:'どのプランを選べば？', ko:'어떤 유료 플랜을 골라야?' },
    faq_a7:       { zh:'个人业务员推荐专业版（¥99/月），团队使用推荐企业版（¥299/月）。支持年付 8 折。详见<a href="/pricing.html">定价页</a>。', en:'Individuals: Pro (¥99/mo). Teams: Enterprise (¥299/mo). 20% off yearly. See <a href="/pricing.html">pricing</a>.', es:'Individual: Pro. Equipos: Enterprise. 20% descuento anual.', pt:'Individual: Pro. Equipes: Enterprise. 20% desconto anual.', fr:'Individuel : Pro. Équipes : Enterprise. -20% à l\'année.', de:'Einzeln: Pro. Teams: Enterprise. 20% Rabatt jährlich.', ru:'Индивидуально: Pro. Команды: Enterprise. Скидка 20% за год.', ar:'فردي: Pro. فرق: Enterprise. خصم 20% سنوي.', ja:'個人: Pro。チーム: Enterprise。年間20%オフ。', ko:'개인: Pro. 팀: Enterprise. 연간 20% 할인.' },
    faq_q8:       { zh:'有使用培训吗？', en:'Is training available?', es:'¿Hay capacitación?', pt:'Tem treinamento?', fr:'Une formation est-elle disponible ?', de:'Gibt es Schulungen?', ru:'Есть обучение?', ar:'هل يوجد تدريب؟', ja:'トレーニングはありますか？', ko:'교육이 있나요?' },
    faq_a8:       { zh:'企业版包含一次线上团队培训。我们也会定期更新使用教程和外贸话术模板。个人用户可以参考帮助中心文档。', en:'Enterprise includes one online team training. Regular tutorials and templates available.', es:'Enterprise incluye capacitación en línea. Tutoriales regulares.', pt:'Enterprise inclui treinamento online. Tutoriais regulares.', fr:'Enterprise inclut une formation en ligne. Tutoriels réguliers.', de:'Enterprise beinhaltet Online-Schulung. Regelmäßige Tutorials.', ru:'Enterprise включает онлайн-обучение. Регулярные уроки.', ar:'Enterprise يشمل تدريباً عبر الإنترنت. دروس منتظمة.', ja:'Enterpriseにはオンラインチーム研修が含まれます。定期的なチュートリアルも。', ko:'Enterprise는 온라인 팀 교육 포함. 정기 튜토리얼 제공.' },

    // CTA
    cta_title:    { zh:'别再花 2 小时写邮件了', en:'Stop spending 2 hours on emails', es:'Deja de perder 2h en correos', pt:'Pare de gastar 2h em e-mails', fr:'Arrêtez de passer 2h sur les e-mails', de:'Hören Sie auf, 2h für E-Mails zu verschwenden', ru:'Хватит тратить 2 часа на письма', ar:'توقف عن قضاء ساعتين على البريد', ja:'メールに2時間かけるのはもうやめよう', ko:'이메일에 2시간 쓰는 건 그만' },
    cta_desc:     { zh:'让 Genban 帮你 3 秒生成专业回复。<br>免费试用，无需绑定信用卡。', en:'Let Genban generate pro replies in 3 seconds.<br>Free trial, no credit card.', es:'Deja que Genban genere respuestas en 3s.<br>Prueba gratis, sin tarjeta.', pt:'Deixe o Genban gerar respostas em 3s.<br>Teste grátis, sem cartão.', fr:'Laissez Genban générer des réponses en 3s.<br>Essai gratuit, sans carte.', de:'Lassen Sie Genban Antworten in 3s erstellen.<br>Kostenlos testen, ohne Kreditkarte.', ru:'Пусть Genban создаёт ответы за 3 сек.<br>Бесплатно, без карты.', ar:'دع Genban ينشئ الردود في 3 ثوانٍ.<br>تجربة مجانية بدون بطاقة.', ja:'Genbanに3秒で返信を生成させよう。<br>無料トライアル、クレカ不要。', ko:'Genban이 3초 만에 답변을 생성하게 하세요.<br>무료 체험, 신용카드 불필요.' },
    cta_trial:    { zh:'免费试用，无需注册', en:'Try Free — No Signup', es:'Probar gratis', pt:'Teste grátis', fr:'Essai gratuit', de:'Kostenlos testen', ru:'Бесплатно', ar:'تجربة مجانية', ja:'無料トライアル', ko:'무료 체험' },
    cta_sales:    { zh:'联系销售', en:'Contact Sales', es:'Contactar ventas', pt:'Falar com vendas', fr:'Contacter les ventes', de:'Vertrieb kontaktieren', ru:'Связаться с продажами', ar:'اتصل بالمبيعات', ja:'営業に問い合わせ', ko:'영업팀 문의' },

    // Footer
    foot_product: { zh:'产品', en:'Product', es:'Producto', pt:'Produto', fr:'Produit', de:'Produkt', ru:'Продукт', ar:'المنتج', ja:'製品', ko:'제품' },
    foot_resources:{ zh:'资源', en:'Resources', es:'Recursos', pt:'Recursos', fr:'Ressources', de:'Ressourcen', ru:'Ресурсы', ar:'المصادر', ja:'リソース', ko:'자료' },
    foot_company: { zh:'公司', en:'Company', es:'Empresa', pt:'Empresa', fr:'Entreprise', de:'Unternehmen', ru:'Компания', ar:'الشركة', ja:'会社', ko:'회사' },
    foot_legal:   { zh:'法律', en:'Legal', es:'Legal', pt:'Legal', fr:'Mentions légales', de:'Rechtliches', ru:'Правовая информация', ar:'قانوني', ja:'法務', ko:'법적 고지' },
    foot_login:   { zh:'登录', en:'Login', es:'Iniciar sesión', pt:'Entrar', fr:'Connexion', de:'Anmelden', ru:'Вход', ar:'تسجيل الدخول', ja:'ログイン', ko:'로그인' },
    foot_help:    { zh:'帮助文档', en:'Help Docs', es:'Ayuda', pt:'Ajuda', fr:'Aide', de:'Hilfe', ru:'Помощь', ar:'المساعدة', ja:'ヘルプ', ko:'도움말' },
    foot_about:   { zh:'关于我们', en:'About', es:'Sobre nosotros', pt:'Sobre', fr:'À propos', de:'Über uns', ru:'О нас', ar:'عنّا', ja:'会社概要', ko:'회사 소개' },
    foot_privacy: { zh:'隐私政策', en:'Privacy Policy', es:'Privacidad', pt:'Privacidade', fr:'Confidentialité', de:'Datenschutz', ru:'Конфиденциальность', ar:'سياسة الخصوصية', ja:'プライバシー', ko:'개인정보처리방침' },
    foot_terms:   { zh:'服务条款', en:'Terms of Service', es:'Términos', pt:'Termos', fr:'Conditions', de:'AGB', ru:'Условия', ar:'شروط الخدمة', ja:'利用規約', ko:'서비스 약관' },
  };

  // Detect language from URL path or browser
  function detectLang() {
    const path = window.location.pathname;
    const m = path.match(/^\/([a-z]{2})(?:\/|$)/);
    if (m && LANGUAGES[m[1]]) return m[1];
    const stored = localStorage.getItem('genban_mkt_lang');
    if (stored && LANGUAGES[stored]) return stored;
    // Default to Chinese
    return 'zh';
  }

  // Get translated string
  function t(key) {
    if (!T[key]) return key;
    return T[key][currentLang] || T[key]['zh'] || key;
  }

  let currentLang = 'zh';

  // Apply translations to DOM
  function applyTranslations(lang) {
    currentLang = lang;
    localStorage.setItem('genban_mkt_lang', lang);
    document.documentElement.lang = lang;

    // Handle RTL
    const dir = LANGUAGES[lang]?.dir || 'ltr';
    document.documentElement.dir = dir;

    // Update all data-i18n elements
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      if (T[key]) {
        el.innerHTML = T[key][lang] || T[key]['zh'] || key;
      }
    });

    // Update data-i18n-placeholder
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.dataset.i18nPlaceholder;
      if (T[key]) {
        el.placeholder = T[key][lang] || T[key]['zh'] || key;
      }
    });

    // Update data-i18n-href
    document.querySelectorAll('[data-i18n-href]').forEach(el => {
      const key = el.dataset.i18nHref;
      if (T[key]) {
        el.href = T[key][lang] || T[key]['zh'] || key;
      }
    });

    // Update lang switcher display
    const switcher = document.getElementById('langCurrent');
    if (switcher) {
      switcher.textContent = LANGUAGES[lang]?.name || lang;
    }

    // Update title and meta
    const titleMap = {
      zh: 'Genban — AI 外贸话术助手 | 3 秒生成专业跟单回复',
      en: 'Genban — AI Sales Messaging | Professional Replies in 3s',
      es: 'Genban — Asistente de Ventas IA | Respuestas Profesionales en 3s',
      pt: 'Genban — Assistente de Vendas IA | Respostas Profissionais em 3s',
      fr: 'Genban — Assistant Commercial IA | Réponses Pro en 3s',
      de: 'Genban — KI-Vertriebsassistent | Professionelle Antworten in 3s',
      ru: 'Genban — ИИ-помощник продаж | Профессиональные ответы за 3с',
      ar: 'Genban — مساعد مبيعات بالذكاء الاصطناعي | ردود احترافية في 3 ثوانٍ',
      ja: 'Genban — AI営業アシスタント | 3秒でプロの返信',
      ko: 'Genban — AI 영업 어시스턴트 | 3초 만에 전문 답변',
    };
    if (titleMap[lang]) document.title = titleMap[lang];
  }

  // Build language dropdown
  function buildLangSwitcher() {
    const container = document.getElementById('langSwitcher');
    if (!container) return;

    const langs = Object.entries(LANGUAGES);
    const options = langs.map(([code, info]) =>
      `<option value="${code}" ${code === currentLang ? 'selected' : ''}>${info.name}</option>`
    ).join('');

    container.innerHTML = `<select id="langSelect" onchange="window.genbanSwitchLang(this.value)">${options}</select>`;
    container.style.cssText = 'display:inline-flex;align-items:center';
  }

  // Initialize
  function init() {
    const lang = detectLang();
    applyTranslations(lang);
    buildLangSwitcher();
  }

  // Exports
  window.genbanSwitchLang = function(lang) {
    applyTranslations(lang);
    // Update URL without reload
    const path = window.location.pathname;
    const newPath = path.replace(/^\/([a-z]{2})\//, '/') === path
      ? `/${lang}${path === '/' ? '' : path}`
      : `/${lang}${path.replace(/^\/([a-z]{2})\//, '/')}`;
    window.history.pushState({}, '', newPath);
    // Rebuild dropdown to show current
    buildLangSwitcher();
  };
  window.genbanT = t;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
