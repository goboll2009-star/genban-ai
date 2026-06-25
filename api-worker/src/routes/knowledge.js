// ==========================================
// Knowledge Routes — 企业知识库管理 (D1 Storage)
// ==========================================

import { uuid, now, json, error, t, detectLang, generateTraceId, callAIWithFallback, classifyComplexity } from '../utils.js';

const ALLOWED_EXTENSIONS = ['.txt', '.csv', '.json'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB for D1 text storage

export async function handleKnowledgeRoutes(request, env, user, path, method) {
  const lang = detectLang(request);

  if (path === '/api/knowledge/upload' && method === 'POST') {
    return handleUpload(request, env, user, lang);
  }
  if (path === '/api/knowledge/documents' && method === 'GET') {
    return handleListDocuments(request, env, user);
  }
  const delMatch = path.match(/^\/api\/knowledge\/documents\/([^\/]+)$/);
  if (delMatch && method === 'DELETE') {
    return handleDeleteDocument(request, env, user, delMatch[1], lang);
  }
  if (path === '/api/knowledge/status' && method === 'GET') {
    return handleStatus(request, env, user);
  }
  if (path === '/api/knowledge/search' && method === 'POST') {
    return handleSearch(request, env, user);
  }
  if (path === '/api/knowledge/relearn' && method === 'POST') {
    return handleRelearn(request, env, user, lang);
  }
  if (path === '/api/knowledge/batch-import' && method === 'POST') {
    return handleBatchImport(request, env, user, lang);
  }
  if (path === '/api/knowledge/sync-status' && method === 'GET') {
    return handleSyncStatus(request, env, user);
  }
  if (path === '/api/knowledge/sync' && method === 'POST') {
    return handleTriggerSync(request, env, user, lang);
  }
  return null;
}


async function handleBatchImport(request, env, user, lang) {
  try {
    const body = await request.json();
    const entries = body.entries || body.scripts || [];
    const auto_contribute = body.auto_contribute !== false;

    if (!entries.length) {
      return json({ success: false, message: 'No entries provided', imported: 0, failed: 1, errors: ['Empty payload'] });
    }

    const MAX_BATCH = 500;
    if (entries.length > MAX_BATCH) {
      return json({ success: false, message: `Batch too large (max ${MAX_BATCH})`, imported: 0, failed: 1, errors: [`Limit is ${MAX_BATCH} entries`] });
    }

    const tenant = await env.DB.prepare(
      'SELECT industry_code, industry_sub, product_keyword FROM tenants WHERE id = ?'
    ).bind(user.tenantId).first();

    let imported = 0;
    let errors = [];

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const id = uuid();
      const now_iso = now();

      if (!entry.generated_text || !entry.channel) {
        errors.push({ index: i, reason: 'Missing required field: generated_text or channel' });
        continue;
      }

      try {
        await env.DB.prepare(`
          INSERT INTO scripts (id, tenant_id, user_id, scene, channel, customer_msg, generated_text,
            industry_code, industry_sub, product_keyword, country, customer_type, purpose, customer_company, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          id, user.tenantId, user.id,
          entry.scene || 'general',
          entry.channel,
          entry.customer_msg || '',
          entry.generated_text,
          entry.industry_code || tenant?.industry_code || null,
          entry.industry_sub || tenant?.industry_sub || null,
          entry.product_keyword || tenant?.product_keyword || null,
          entry.country || null,
          entry.customer_type || null,
          entry.purpose || null,
          entry.customer_company || null,
          now_iso
        ).run();
        imported++;
      } catch (e) {
        errors.push({ index: i, reason: e.message });
      }
    }

    return json({
      success: true,
      imported,
      failed: entries.length - imported,
      total: entries.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (e) {
    return error('BATCH_IMPORT_ERROR', e.message, 500);
  }
}

// POST /api/knowledge/upload — Store in D1
async function handleUpload(request, env, user, lang) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const category = formData.get('category') || 'general';

    if (!file) return error('MISSING_FILE', 'No file provided', 400);

    const filename = file.name || 'upload';
    const ext = '.' + filename.split('.').pop().toLowerCase();
    
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return error('INVALID_FILE_TYPE', 
        `File type not supported. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}`, 400);
    }

    const text = await file.text();
    const fileSize = new TextEncoder().encode(text).length;

    if (fileSize > MAX_FILE_SIZE) {
      return error('FILE_TOO_LARGE', 'File size must be under 5MB', 400);
    }

    if (!text.trim()) {
      return error('EMPTY_FILE', 'File is empty', 400);
    }

    // Create DB records
    const docId = uuid();
    const contentId = uuid();

    // Insert document metadata
    await env.DB.prepare(`
      INSERT INTO knowledge_docs (id, tenant_id, uploaded_by, filename, file_type, file_size, status, category)
      VALUES (?, ?, ?, ?, ?, ?, 'processing', ?)
    `).bind(docId, user.tenantId, user.id, filename, ext.replace('.', ''), fileSize, category).run();

    // Insert file content
    await env.DB.prepare(`
      INSERT INTO knowledge_content (id, doc_id, content)
      VALUES (?, ?, ?)
    `).bind(contentId, docId, text).run();

    // Queue background processing task
    await env.SESSIONS.put(`task:${docId}`, JSON.stringify({
      docId,
      tenantId: user.tenantId,
      fileType: ext.replace('.', ''),
    }), { expirationTtl: 86400 });

    return json({
      id: docId,
      filename,
      status: 'processing',
      message: t(lang, 'upload_success'),
    }, 201);
  } catch (e) {
    console.error('Upload error:', e);
    return error('UPLOAD_FAILED', t(lang, 'server_error'), 500);
  }
}

// GET /api/knowledge/documents
async function handleListDocuments(request, env, user) {
  const url = new URL(request.url);
  const page = parseInt(url.searchParams.get('page')) || 1;
  const pageSize = parseInt(url.searchParams.get('page_size')) || 20;
  const category = url.searchParams.get('category');
  const offset = (page - 1) * pageSize;

  try {
    let whereClause = 'WHERE tenant_id = ?';
    const params = [user.tenantId];
    if (category) { whereClause += ' AND category = ?'; params.push(category); }

    const countResult = await env.DB.prepare(
      `SELECT COUNT(*) as total FROM knowledge_docs ${whereClause}`
    ).bind(...params).first();

    const { results } = await env.DB.prepare(`
      SELECT id, filename, file_type, file_size, status, chunk_count,
             token_count, category, created_at, updated_at
      FROM knowledge_docs ${whereClause}
      ORDER BY created_at DESC LIMIT ? OFFSET ?
    `).bind(...params, pageSize, offset).all();

    return json({ data: results, total: countResult?.total || 0, page, page_size: pageSize });
  } catch (e) {
    console.error('List docs error:', e);
    return error('QUERY_FAILED', 'Failed to list documents', 500);
  }
}

// DELETE /api/knowledge/documents/:id
async function handleDeleteDocument(request, env, user, docId, lang) {
  try {
    const doc = await env.DB.prepare(
      'SELECT id FROM knowledge_docs WHERE id = ? AND tenant_id = ?'
    ).bind(docId, user.tenantId).first();
    if (!doc) return error('NOT_FOUND', t(lang, 'not_found'), 404);

    // Delete vectors from Vectorize
    const { results: vectors } = await env.DB.prepare(
      'SELECT vectorize_id FROM knowledge_vectors WHERE doc_id = ? AND tenant_id = ?'
    ).bind(docId, user.tenantId).all();
    if (vectors?.length > 0) {
      try {
        await env.VECTORIZE_INDEX.deleteByIds(vectors.map(v => v.vectorize_id));
      } catch (e) { console.error('Vectorize delete error:', e); }
    }

    // Delete from D1 (cascade handles vectors + content)
    await env.DB.prepare('DELETE FROM knowledge_docs WHERE id = ? AND tenant_id = ?')
      .bind(docId, user.tenantId).run();

    return json({ success: true, message: t(lang, 'delete_success') });
  } catch (e) {
    console.error('Delete doc error:', e);
    return error('DELETE_FAILED', t(lang, 'server_error'), 500);
  }
}

// GET /api/knowledge/status
async function handleStatus(request, env, user) {
  try {
    const stats = await env.DB.prepare(`
      SELECT 
        COUNT(*) as total_docs,
        SUM(CASE WHEN status = 'ready' THEN 1 ELSE 0 END) as ready_docs,
        SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) as processing_docs,
        SUM(chunk_count) as total_chunks,
        SUM(token_count) as total_tokens
      FROM knowledge_docs WHERE tenant_id = ?
    `).bind(user.tenantId).first();

    const lastUpdated = await env.DB.prepare(
      'SELECT MAX(updated_at) as last_updated FROM knowledge_docs WHERE tenant_id = ?'
    ).bind(user.tenantId).first();

    const coverage = stats?.total_docs
      ? Math.round(((stats.ready_docs / stats.total_docs) * 0.5 + Math.min((stats.total_chunks || 0) / 50, 1) * 0.5) * 100)
      : 0;

    return json({
      total_docs: stats?.total_docs || 0,
      ready_docs: stats?.ready_docs || 0,
      processing_docs: stats?.processing_docs || 0,
      total_chunks: stats?.total_chunks || 0,
      total_tokens: stats?.total_tokens || 0,
      last_updated: lastUpdated?.last_updated || null,
      coverage_score: coverage,
    });
  } catch (e) {
    return error('STATUS_FAILED', 'Failed to get status', 500);
  }
}

// POST /api/knowledge/search
async function handleSearch(request, env, user) {
  try {
    const body = await request.json();
    const { query, category } = body;
    if (!query?.trim()) return error('MISSING_QUERY', 'Search query is required', 400);
    
    // Use category filter for domain isolation (2.7)
    // Supported categories: product, general, case_study, faq, industry_terms
    const categoryFilter = category && category !== 'all' ? category : null;

    const traceId = generateTraceId();
    const startTime = Date.now();

    // ==========================================
    // Query Expansion for B2B Foreign Trade Terminology
    // Expand query with industry synonyms to improve recall
    // ==========================================
    let expandedQuery = query.trim();
    let expansions = [];
    try {
      // Use small model for lightweight query expansion (best-effort)
      const expansionResult = await env.AI.run('@cf/meta/llama-3.2-3b-instruct', {
        prompt: `You are a B2B foreign trade search assistant. Expand this search query with 2-4 industry synonyms/alternate phrasings that foreign buyers might use. Return ONLY comma-separated terms, no explanation.\n\nOriginal query: "${'${query.substring(0, 150)}'}"\nSynonyms:`,
        max_tokens: 64,
        temperature: 0.1,
      });
      const expansionText = (typeof expansionResult === 'string' ? expansionResult : 
                            expansionResult?.response || expansionResult?.generated_text || '');
      if (expansionText) {
        expansions = expansionText.split(',').map(s => s.trim()).filter(s => s.length > 2 && s.length < 60);
        expansions = expansions.slice(0, 2);
        if (expansions.length > 0) {
          expandedQuery = [query.trim(), ...expansions].join(' ');
          console.log(`[${'${traceId}'}] Query expanded: "${'${query.substring(0, 40)}'}" + "${'${expansions.join('; ')}'}"`);
        }
      }
    } catch (e) {
      console.log(`[${'${traceId}'}] Query expansion skipped: ${'${e.message?.substring(0, 60)}'}`);
    }

    // ==========================================
    // Embedding with expanded query (fallback to original)
    // ==========================================
    let queryVector;
    try {
      const embeddingResult = await env.AI.run('@cf/baai/bge-base-en-v1.5', { texts: [expandedQuery] });
      const embedData = embeddingResult.data;
      if (Array.isArray(embedData) && embedData[0]) {
        queryVector = embedData[0];
      } else if (embedData && embedData.length !== undefined) {
        queryVector = embedData[0];
      } else {
        queryVector = Array.isArray(Object.values(embedData)[0]) ? Object.values(embedData)[0] : Object.values(embedData);
      }
    } catch (e) {
      console.log(`[${'${traceId}'}] Expanded embed failed: ${'${e.message?.substring(0, 60)}'}`);
    }

    if (!queryVector || !Array.isArray(queryVector)) {
      // Fallback: embed original query
      console.log(`[${'${traceId}'}] Falling back to original query embedding`);
      const fallbackResult = await env.AI.run('@cf/baai/bge-base-en-v1.5', { texts: [query] });
      const fd = fallbackResult.data;
      queryVector = Array.isArray(fd) ? fd[0] : (Array.isArray(Object.values(fd)[0]) ? Object.values(fd)[0] : Object.values(fd));
    }

    // ==========================================
    // Hybrid Search: Vector (semantic) + BM25 (keyword)
    // Fix 2.5: Weighted combination of both approaches
    // ==========================================
    
    const VECTOR_WEIGHT = 0.6;
    const BM25_WEIGHT = 0.4;

    const vectorResults = await env.VECTORIZE_INDEX.query(queryVector, {
      topK: 20,  // Increased from 10 to feed reranker
      namespace: `tenant_${user.tenantId}`,
      returnMetadata: true,
    });

    // 2. BM25 keyword search
    let bm25Results = [];
    try {
      const bm25Query = query.replace(/[^a-zA-Z0-9一-鿿\s]/g, ' ').trim();
      if (bm25Query.length > 2) {
        let bm25Sql = \`
          SELECT kv.id, kv.chunk_text, kv.doc_id, kv.chunk_index,
                 kd.filename as doc_name, kd.category, rank
          FROM knowledge_fts
          JOIN knowledge_vectors kv ON knowledge_fts.rowid = kv.rowid
          JOIN knowledge_docs kd ON kv.doc_id = kd.id
          WHERE knowledge_fts MATCH ? AND kv.tenant_id = ?\`;
      let bm25Params = [bm25Query.split(' ').filter(w => w.length > 1).map(w => w + '*').join(' '), user.tenantId];
      if (categoryFilter) {
        bm25Sql += ' AND kd.category = ?';
        bm25Params.push(categoryFilter);
      }
      bm25Sql += ' ORDER BY rank LIMIT 20';
      const { results: fts } = await env.DB.prepare(bm25Sql).bind(...bm25Params).all().catch(() => ({ results: [] }));
        bm25Results = fts || [];
      }
    } catch (e) {
      console.log('BM25 search unavailable:', e.message?.substring(0, 80));
    }

    // 3. Merge results with weighted scoring
    const mergedMap = new Map();
    
    // Add vector results
    if (vectorResults.matches?.length) {
      for (const m of vectorResults.matches) {
        mergedMap.set(m.id, { id: m.id, vector_score: m.score || 0, bm25_score: 0 });
      }
    }
    
    // Add BM25 results (normalize BM25 rank to 0-1 score)
    const maxBm25Rank = bm25Results.length > 0 ? Math.min(...bm25Results.map(r => r.rank || 999)) : 1;
    for (const r of bm25Results) {
      const existing = mergedMap.get(r.id);
      const bm25Score = maxBm25Rank > 0 ? Math.max(0, 1 - (r.rank || 0) / (maxBm25Rank * 2)) : 0.5;
      if (existing) {
        existing.bm25_score = Math.max(existing.bm25_score, bm25Score);
      } else {
        mergedMap.set(r.id, { id: r.id, vector_score: 0, bm25_score: bm25Score });
      }
    }

    // Compute hybrid scores with time decay (4.5)
    const merged = Array.from(mergedMap.values()).map(item => ({
      id: item.id,
      hybrid_score: item.vector_score * VECTOR_WEIGHT + item.bm25_score * BM25_WEIGHT,
      vector_score: item.vector_score,
      bm25_score: item.bm25_score,
    })).sort((a, b) => b.hybrid_score - a.hybrid_score);
    
    // Apply time decay: chunks older than 180 days lose 30% weight (4.5)
    // Fetch doc creation dates for time decay
    if (merged.length > 0) {
      try {
        const tIds = merged.slice(0, 10).map(m => m.id);
        const tP = tIds.map(() => '?').join(',');
        const { results: docAges } = await env.DB.prepare(`
          SELECT kv.id, kd.created_at FROM knowledge_vectors kv 
          JOIN knowledge_docs kd ON kv.doc_id = kd.id 
          WHERE kv.id IN (${tP})
        `).bind(...tIds).all();
        if (docAges?.length) {
          const now = Date.now();
          const decayThreshold = 180 * 86400000; // 180 days
          for (const item of merged) {
            const doc = docAges.find(d => d.id === item.id);
            if (doc?.created_at) {
              const age = now - new Date(doc.created_at + 'Z').getTime();
              if (age > decayThreshold) {
                const decayFactor = Math.max(0.5, 1 - (age - decayThreshold) / (365 * 86400000));
                item.hybrid_score *= decayFactor;
              }
            }
          }
          merged.sort((a, b) => b.hybrid_score - a.hybrid_score);
        }
      } catch (e) {
        console.log('Time decay unavailable:', e.message?.substring(0, 80));
      }
    }

    if (!merged.length) return json({ results: [] });

    // 4. Fetch full chunk data
    const topIds = merged.slice(0, 20).map(m => m.id);
    const placeholders = topIds.map(() => '?').join(',');
    let chunksSql = \`
      SELECT kv.id, kv.chunk_text, kv.doc_id, kv.chunk_index,
             kd.filename as doc_name, kd.category
      FROM knowledge_vectors kv
      JOIN knowledge_docs kd ON kv.doc_id = kd.id
      WHERE kv.id IN (\${placeholders}) AND kv.tenant_id = ?\`;
    let chunksParams = [...topIds, user.tenantId];
    if (categoryFilter) {
      chunksSql += ' AND kd.category = ?';
      chunksParams.push(categoryFilter);
    }
    const { results: chunks } = await env.DB.prepare(chunksSql).bind(...chunksParams).all();

    if (!chunks?.length) return json({ results: [] });

    const scoreMap = {};
    for (const m of merged) scoreMap[m.id] = m;

    // ==========================================
    // Semantic Dedup (4.3): Filter near-duplicate chunks
    // ==========================================
    if (chunks.length > 5) {
      const uniqueChunks = [];
      const seenTexts = new Set();
      for (const c of chunks) {
        // Generate a rough fingerprint: first 100 chars normalized
        const fp = (c.chunk_text || '').toLowerCase().replace(/\s+/g, ' ').substring(0, 100);
        if (!seenTexts.has(fp)) {
          seenTexts.add(fp);
          uniqueChunks.push(c);
        }
      }
      if (uniqueChunks.length > 0 && uniqueChunks.length < chunks.length * 0.95) {
        console.log(`Dedup: ${chunks.length} -> ${uniqueChunks.length} unique chunks`);
      }
      // Replace chunks with deduped, preserving original objects
      const dedupedIds = new Set(uniqueChunks.map(c => c.id));
      chunks = chunks.filter(c => dedupedIds.has(c.id));
    }

    // ==========================================
    // Cross-encoder Reranker (2.6)
    // Use Workers AI cross-encoder for pairwise relevance scoring
    // ==========================================
    let reranked = chunks.map(c => ({
      doc_name: c.doc_name, category: c.category,
      chunk_text: c.chunk_text, chunk_index: c.chunk_index,
      score: scoreMap[c.id]?.hybrid_score || 0,
      vector_score: scoreMap[c.id]?.vector_score || 0,
      bm25_score: scoreMap[c.id]?.bm25_score || 0,
      rerank_score: 0,
    }));

    // Apply cross-encoder reranking for top-10 candidates
    try {
      const rerankCandidates = reranked.slice(0, 10);
      const ceInputs = rerankCandidates.map(c => ({
        text: query.substring(0, 200),
        text_pair: c.chunk_text.substring(0, 500),
      }));
      
      const ceResult = await env.AI.run('@cf/huggingface/cross-encoder-mmarco-mmini-lm-l6', {
        inputs: ceInputs.filter((_, i) => i < 5),  // Batch size limit
      });
      
      if (ceResult?.scores?.length) {
        for (let i = 0; i < Math.min(ceResult.scores.length, rerankCandidates.length); i++) {
          rerankCandidates[i].rerank_score = ceResult.scores[i];
        }
        // Blend: 70% reranker + 30% original hybrid
        for (const r of rerankCandidates) {
          if (r.rerank_score > 0) {
            r.score = r.rerank_score * 0.7 + r.score * 0.3;
          }
        }
      }
    } catch (e) {
      console.log('Cross-encoder unavailable, falling back to hybrid scores:', e.message?.substring(0, 80));
    }

    reranked.sort((a, b) => b.score - a.score);

    console.log(`[${traceId}] Hybrid search: ${query.substring(0, 40)}... -> ${reranked.length} results (${Date.now() - startTime}ms)`);

    return json({ 
      results: reranked.slice(0, 10).map(r => ({
        doc_name: r.doc_name, category: r.category,
        chunk_text: r.chunk_text, chunk_index: r.chunk_index,
        score: Math.round(r.score * 1000) / 1000,
      }))
    });
  } catch (e) {
    console.error('Search error:', e);
    return error('SEARCH_FAILED', 'Search failed', 500);
  }
}

// POST /api/knowledge/relearn
async function handleRelearn(request, env, user, lang) {
  try {
    await env.DB.prepare(
      "UPDATE knowledge_docs SET status = 'processing' WHERE tenant_id = ? AND status = 'ready'"
    ).bind(user.tenantId).run();

    const { results: vectors } = await env.DB.prepare(
      'SELECT vectorize_id FROM knowledge_vectors WHERE tenant_id = ?'
    ).bind(user.tenantId).all();

    if (vectors?.length > 0) {
      try { await env.VECTORIZE_INDEX.deleteByIds(vectors.map(v => v.vectorize_id)); } catch (e) {}
      await env.DB.prepare('DELETE FROM knowledge_vectors WHERE tenant_id = ?').bind(user.tenantId).run();
    }

    const { results: docs } = await env.DB.prepare(
      'SELECT id, file_type FROM knowledge_docs WHERE tenant_id = ?'
    ).bind(user.tenantId).all();

    for (const doc of docs) {
      await env.SESSIONS.put(`task:${doc.id}`, JSON.stringify({
        docId: doc.id, tenantId: user.tenantId, fileType: doc.file_type,
      }), { expirationTtl: 86400 });
    }

    return json({ success: true, doc_count: docs.length });
  } catch (e) {
    return error('RELEARN_FAILED', t(lang, 'server_error'), 500);
  }
}

// GET /api/knowledge/sync-status — incremental sync status (2.12)
async function handleSyncStatus(request, env, user) {
  try {
    const { results: pending } = await env.DB.prepare(`
      SELECT COUNT(*) as pending FROM knowledge_docs 
      WHERE tenant_id = ? AND (status = 'uploaded' OR status = 'pending' OR status = 'processing')
    `).bind(user.tenantId).all();
    const { results: total } = await env.DB.prepare(`
      SELECT COUNT(*) as total, SUM(CASE WHEN status='ready' THEN 1 ELSE 0 END) as synced 
      FROM knowledge_docs WHERE tenant_id = ?
    `).bind(user.tenantId).all();
    return json({
      pending: pending?.[0]?.pending || 0,
      total_docs: total?.[0]?.total || 0,
      synced: total?.[0]?.synced || 0,
      last_sync: null, // Track via bg-worker
    });
  } catch(e) {
    return json({ pending: 0, total_docs: 0, synced: 0 });
  }
}

// POST /api/knowledge/sync — trigger incremental sync (2.12)
async function handleTriggerSync(request, env, user, lang) {
  try {
    const { results: pendingDocs } = await env.DB.prepare(`
      SELECT id, filename FROM knowledge_docs 
      WHERE tenant_id = ? AND (status = 'uploaded' OR status = 'pending')
      LIMIT 10
    `).bind(user.tenantId).all();
    
    if (!pendingDocs?.length) {
      return json({ synced: 0, message: 'No pending documents to sync' });
    }
    
    // Update status to processing — bg-worker will pick up
    const ids = pendingDocs.map(d => d.id);
    for (const doc of pendingDocs) {
      await env.DB.prepare(
        "UPDATE knowledge_docs SET status = 'processing', updated_at = datetime('now') WHERE id = ?"
      ).bind(doc.id).run();
    }
    
    return json({ 
      synced: 0, 
      pending: pendingDocs.length,
      message: `${pendingDocs.length} documents queued for processing`,
      doc_names: pendingDocs.map(d => d.filename),
    });
  } catch(e) {
    return error('SYNC_FAILED', t(lang, 'server_error'), 500);
  }
}
