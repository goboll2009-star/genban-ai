// ==========================================
// Genban Background Worker (D1 Storage)
// 文档解析 → 分块 → Embedding → Vectorize
// Cron: 每日自动生成日报
// ==========================================

import { uuid, now } from './utils.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === '/process' && request.method === 'POST') {
      return handleProcess(request, env);
    }
    if (url.pathname === '/process-all' && request.method === 'POST') {
      return handleProcessAll(request, env);
    }
    // Manual trigger for daily report generation (testing / debugging)
    if (url.pathname === '/generate-reports' && request.method === 'POST') {
      const count = await generateDailyReports(env);
      return json({ generated: count, status: 'ok' });
    }

    return json({ error: 'Not found' }, 404);
  },

  async scheduled(event, env, ctx) {
    console.log(`[cron] ${event.cron} — starting scheduled tasks`);

    // Task 1: Process pending knowledge documents
    const docsProcessed = await processPendingDocs(env);
    console.log(`[cron] Documents processed: ${docsProcessed}`);

    // Task 2: Generate daily reports for all active tenants
    const reportsGenerated = await generateDailyReports(env);
    console.log(`[cron] Daily reports generated: ${reportsGenerated}`);
  },
};

// ==========================================
// Daily Report Generation
// ==========================================

async function generateDailyReports(env) {
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

  // Get all active tenants
  const { results: tenants } = await env.DB.prepare(
    "SELECT id, name FROM tenants WHERE status = 'active'"
  ).all();

  if (!tenants?.length) return 0;

  let generated = 0;

  for (const tenant of tenants) {
    try {
      // Check if report already exists for today
      const existing = await env.DB.prepare(
        "SELECT id FROM daily_reports WHERE tenant_id = ? AND report_date = ? AND report_type = 'daily'"
      ).bind(tenant.id, today).first();

      if (existing) continue; // Already generated

      // ---- Collect stats ----

      // Today's scripts
      const { todayScripts } = await env.DB.prepare(`
        SELECT COUNT(*) as cnt FROM scripts
        WHERE tenant_id = ? AND created_at >= ?
      `).bind(tenant.id, today + ' 00:00:00').first();

      // Active users today
      const { activeUsers } = await env.DB.prepare(`
        SELECT COUNT(DISTINCT user_id) as cnt FROM scripts
        WHERE tenant_id = ? AND created_at >= ?
      `).bind(tenant.id, today + ' 00:00:00').first();

      // New knowledge docs today
      const { newDocs } = await env.DB.prepare(`
        SELECT COUNT(*) as cnt FROM knowledge_docs
        WHERE tenant_id = ? AND created_at >= ?
      `).bind(tenant.id, today + ' 00:00:00').first();

      // Training sessions today
      const { trainingSessions } = await env.DB.prepare(`
        SELECT COUNT(*) as cnt FROM training_sessions
        WHERE tenant_id = ? AND created_at >= ?
      `).bind(tenant.id, today + ' 00:00:00').first();

      // Completed training sessions today
      const { completedTrainings } = await env.DB.prepare(`
        SELECT COUNT(*) as cnt FROM training_sessions
        WHERE tenant_id = ? AND status = 'completed' AND completed_at >= ?
      `).bind(tenant.id, today + ' 00:00:00').first();

      // Avg training score today
      const { avgScore } = await env.DB.prepare(`
        SELECT AVG(score_overall) as avg FROM training_sessions
        WHERE tenant_id = ? AND status = 'completed' AND completed_at >= ?
      `).bind(tenant.id, today + ' 00:00:00').first();

      // Top users by scripts today
      const { results: topUsers } = await env.DB.prepare(`
        SELECT u.name, COUNT(*) as script_count
        FROM scripts s JOIN users u ON s.user_id = u.id
        WHERE s.tenant_id = ? AND s.created_at >= ?
        GROUP BY u.name ORDER BY script_count DESC LIMIT 5
      `).bind(tenant.id, today + ' 00:00:00').all();

      // Scene breakdown today
      const { results: sceneBreakdown } = await env.DB.prepare(`
        SELECT scene, COUNT(*) as cnt FROM scripts
        WHERE tenant_id = ? AND created_at >= ?
        GROUP BY scene ORDER BY cnt DESC
      `).bind(tenant.id, today + ' 00:00:00').all();

      // Channel breakdown
      const { results: channelBreakdown } = await env.DB.prepare(`
        SELECT channel, COUNT(*) as cnt FROM scripts
        WHERE tenant_id = ? AND created_at >= ?
        GROUP BY channel ORDER BY cnt DESC
      `).bind(tenant.id, today + ' 00:00:00').all();

      // ---- Build summary ----
      const summary = `📊 ${tenant.name} 日报 ${today}

📝 话术生成：${todayScripts || 0} 条
👥 活跃用户：${activeUsers || 0} 人
📚 新增知识：${newDocs || 0} 篇
🎮 训练场次：${trainingSessions || 0} 次（完成 ${completedTrainings || 0}，均分 ${avgScore ? Math.round(avgScore * 10) / 10 : 'N/A'}）
🏆 TOP用户：${(topUsers || []).map(u => `${u.name}(${u.script_count})`).join(', ') || '无'}
📂 场景分布：${(sceneBreakdown || []).map(s => `${s.scene}:${s.cnt}`).join(', ') || '无'}
📡 渠道分布：${(channelBreakdown || []).map(c => `${c.channel}:${c.cnt}`).join(', ') || '无'}`;

      const detail = JSON.stringify({
        today_scripts: todayScripts || 0,
        active_users: activeUsers || 0,
        new_docs: newDocs || 0,
        training_sessions: trainingSessions || 0,
        completed_trainings: completedTrainings || 0,
        avg_score: avgScore ? Math.round(avgScore * 10) / 10 : null,
        top_users: topUsers || [],
        scene_breakdown: sceneBreakdown || [],
        channel_breakdown: channelBreakdown || [],
      });

      // Save to D1
      await env.DB.prepare(`
        INSERT INTO daily_reports (id, tenant_id, report_date, report_type, summary, detail)
        VALUES (?, ?, ?, 'daily', ?, ?)
      `).bind(uuid(), tenant.id, today, summary, detail).run();

      generated++;
    } catch (e) {
      console.error(`[report] Failed for tenant ${tenant.id}:`, e);
    }
  }

  return generated;
}

// ==========================================
// Document Processing (existing)
// ==========================================

async function handleProcess(request, env) {
  try {
    const { docId, tenantId, fileType } = await request.json();
    if (!docId || !tenantId) return json({ error: 'Missing fields' }, 400);
    const result = await processDocument(env, docId, tenantId, fileType);
    return json(result);
  } catch (e) {
    return json({ error: e.message }, 500);
  }
}

async function handleProcessAll(request, env) {
  const count = await processPendingDocs(env);
  return json({ processed: count });
}

async function processPendingDocs(env) {
  const { results: docs } = await env.DB.prepare(
    "SELECT id, tenant_id, file_type FROM knowledge_docs WHERE status = 'processing' LIMIT 20"
  ).all();

  let processed = 0;
  for (const doc of docs) {
    try {
      await processDocument(env, doc.id, doc.tenant_id, doc.file_type);
      processed++;
    } catch (e) {
      console.error(`Failed doc ${doc.id}:`, e);
      await env.DB.prepare(
        "UPDATE knowledge_docs SET status = 'failed', updated_at = datetime('now') WHERE id = ?"
      ).bind(doc.id).run();
    }
  }
  return processed;
}

async function processDocument(env, docId, tenantId, fileType) {
  const contentRow = await env.DB.prepare(
    'SELECT content FROM knowledge_content WHERE doc_id = ?'
  ).bind(docId).first();

  if (!contentRow?.content) {
    await env.DB.prepare(
      "UPDATE knowledge_docs SET status = 'failed', updated_at = datetime('now') WHERE id = ?"
    ).bind(docId).run();
    return { docId, status: 'failed', reason: 'Content not found' };
  }

  const rawText = contentRow.content;
  let text = rawText;
  if (fileType === 'csv') text = parseCSV(rawText);
  else if (fileType === 'json') text = parseJSON(rawText);

  if (!text?.trim()) {
    await env.DB.prepare(
      "UPDATE knowledge_docs SET status = 'failed', updated_at = datetime('now') WHERE id = ?"
    ).bind(docId).run();
    return { docId, status: 'failed', reason: 'Empty content' };
  }

  text = cleanText(text);
  // Content-type aware chunk sizing (2.1)
  // product: 512 chars (precise specs), case_study: 1024 (stories), 
  // script: 256 (short scripts), general: 500 (default)
  const contentType = doc.category || 'general';
  const chunkSizeMap = { 'product': 512, 'case_study': 1024, 'case': 1024, 'script': 256, 'faq': 384, 'industry_terms': 512 };
  const maxChars = chunkSizeMap[contentType] || 500;
  const overlapSize = Math.max(50, Math.floor(maxChars * 0.1)); // >= 10% overlap
  const chunks = chunkText(text, maxChars, overlapSize);
  let totalTokens = 0;

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    totalTokens += estimateTokens(chunk);

    try {
      const embeddingResult = await env.AI.run('@cf/baai/bge-base-en-v1.5', { text: chunk });
      const vector = embeddingResult.data[0];
      const vectorId = crypto.randomUUID();

      await env.VECTORIZE_INDEX.upsert([{
        id: vectorId,
        values: vector,
        namespace: `tenant_${tenantId}`,
        metadata: { doc_id: docId, chunk_index: i },
      }]);

      await env.DB.prepare(`
        INSERT INTO knowledge_vectors (id, tenant_id, doc_id, vectorize_id, chunk_index, chunk_text, token_count)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).bind(crypto.randomUUID(), tenantId, docId, vectorId, i, chunk, estimateTokens(chunk)).run();

    } catch (e) {
      console.error(`Chunk ${i} embedding failed:`, e);
    }
  }

  await env.DB.prepare(`
    UPDATE knowledge_docs SET status = 'ready', chunk_count = ?, token_count = ?, updated_at = datetime('now')
    WHERE id = ?
  `).bind(chunks.length, totalTokens, docId).run();

  return { docId, status: 'ready', chunks: chunks.length, tokens: totalTokens };
}

// ===== Text parsing =====

function parseCSV(raw) {
  const lines = raw.split('\n').filter(l => l.trim());
  if (lines.length < 2) return raw;
  return lines.slice(1).map(line => {
    const cols = parseCSVLine(line);
    return cols.filter(c => c).join(' | ');
  }).filter(l => l.trim()).join('\n');
}

function parseCSVLine(line) {
  const result = []; let current = ''; let inQuotes = false;
  for (const char of line) {
    if (char === '"') inQuotes = !inQuotes;
    else if (char === ',' && !inQuotes) { result.push(current.trim()); current = ''; }
    else current += char;
  }
  result.push(current.trim());
  return result;
}

function parseJSON(raw) {
  try {
    const data = JSON.parse(raw);
    if (Array.isArray(data)) {
      return data.map(item => {
        if (typeof item === 'string') return item;
        if (item.role && item.content) return `[${item.role}]: ${item.content}`;
        if (item.question && item.answer) return `Q: ${item.question}\nA: ${item.answer}`;
        return JSON.stringify(item);
      }).join('\n\n');
    }
    if (data.messages && Array.isArray(data.messages)) {
      return data.messages.map(m => `[${m.role || 'unknown'}]: ${m.content || ''}`).join('\n\n');
    }
    return raw;
  } catch { return raw; }
}

function cleanText(text) {
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
    .replace(/\n{3,}/g, '\n\n').replace(/[ \t]{2,}/g, ' ').trim();
}

function chunkText(text, maxChars = 500, overlap = 50) {
  const chunks = [];
  const paragraphs = text.split(/\n\n+/);
  let currentChunk = '';
  let currentHeaders = [];  // Track Markdown header hierarchy (2.3)
  const headerRegex = /^(#{1,6})\s+(.+)$/m;

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;

    // Track markdown headers (2.3: preserve header_path metadata)
    const headerMatch = trimmed.match(headerRegex);
    if (headerMatch) {
      const level = headerMatch[1].length;
      const title = headerMatch[2].trim();
      // Update current header stack
      currentHeaders = currentHeaders.filter(h => h.level < level);
      currentHeaders.push({ level, title });
    }

    // Use actual overlap parameter — fix 2.2: overlap >= 10% of maxChars
    const minOverlap = Math.max(overlap, Math.floor(maxChars * 0.1));
    const headerPath = currentHeaders.length > 0 ? '#' + currentHeaders.map(h => h.title).join('#') : '';

    if (currentChunk && (currentChunk.length + trimmed.length + 2) > maxChars) {
      // Append header path to chunk for provenance (2.3)
      const chunkWithHeader = headerPath ? currentChunk.trim() + '\n[来源: ' + headerPath + ']' : currentChunk.trim();
      chunks.push(chunkWithHeader);
      const words = currentChunk.split(/\s+/);
      const overlapText = words.slice(-Math.floor(minOverlap / 5)).join(' ');
      currentChunk = overlapText + '\n\n' + trimmed;
    } else {
      currentChunk = currentChunk ? currentChunk + '\n\n' + trimmed : trimmed;
    }

    while (currentChunk.length > maxChars * 1.5) {
      const splitPoint = findSplitPoint(currentChunk, maxChars);
      const splitText = currentChunk.substring(0, splitPoint).trim();
      const splitWithHeader = headerPath ? splitText + '\n[来源: ' + headerPath + ']' : splitText;
      chunks.push(splitWithHeader);
      currentChunk = currentChunk.substring(splitPoint).trim();
    }
  }

  if (currentChunk.trim()) chunks.push(currentChunk.trim());
  return chunks;
}

function findSplitPoint(text, maxChars) {
  const ends = ['. ', '。', '! ', '？', '? ', '\n'];
  for (const e of ends) {
    const idx = text.lastIndexOf(e, maxChars);
    if (idx > maxChars * 0.5) return idx + e.length;
  }
  const si = text.lastIndexOf(' ', maxChars);
  if (si > maxChars * 0.5) return si + 1;
  return maxChars;
}

function estimateTokens(text) {
  const cjk = (text.match(/[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/g) || []).length;
  return Math.ceil(cjk / 1.5 + (text.length - cjk) / 4);
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
