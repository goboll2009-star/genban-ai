#!/usr/bin/env node

/**
 * Genban Knowledge Base Batch Import Tool
 * 
 * Imports competitor data, case studies, and FAQs into Genban's knowledge base.
 * 
 * Usage:
 *   GENBAN_TOKEN=<token> node tools/import-knowledge.mjs
 *   GENBAN_TOKEN=<token> node tools/import-knowledge.mjs --preview-only
 *   GENBAN_TOKEN=<token> node tools/import-knowledge.mjs --filter=competitors
 * 
 * Examples:
 *   # Show preview of all data (no import):
 *   node tools/import-knowledge.mjs --preview-only
 *   # Import competitors only:
 *   GENBAN_TOKEN=xxx node tools/import-knowledge.mjs --filter=competitors
 *   # Full import:
 *   GENBAN_TOKEN=xxx node tools/import-knowledge.mjs
 */

import { readFileSync, existsSync } from 'fs';

const API_BASE = process.env.GENBAN_API || 'https://genban.ai';
const TOKEN = process.env.GENBAN_TOKEN;
const args = process.argv.slice(2);
const PREVIEW_ONLY = args.includes('--preview-only');
const FILTER = args.includes('--filter') ? args[args.indexOf('--filter') + 1] : 'all';
const DATA_DIR = '/Users/weup/Documents/Cable Ties';

// Load competitors
function loadCompetitors() {
  const path = DATA_DIR + '/全球Top50竞争对手档案.json';
  if (!existsSync(path)) return [];
  const data = JSON.parse(readFileSync(path, 'utf8'));
  return data.map(c => {
    const p = (c.products || []).join(', ');
    const text = [
      '# Competitor: ' + (c.name || '') + ' (' + (c.nameCN || '') + ')',
      '',
      'Tier: ' + c.tier + ' | Revenue: ' + (c.revenue || 'Unknown') + ' | Country: ' + c.country,
      'Threat: ' + c.threatLevel + ' | Parent: ' + (c.parent || 'N/A'),
      '',
      'Overview:',
      '  Website: ' + (c.website || 'N/A'),
      '  Global: ' + (c.globalPresence || 'N/A'),
      '',
      'Products: ' + p,
      'Markets: ' + (c.targetMarkets || []).join(', '),
      'Certifications: ' + (c.certifications || []).join(', '),
      '',
      'Strengths: ' + (c.strengths || []).join('; '),
      'Weaknesses: ' + (c.weaknesses || []).join('; '),
      'Strategy: ' + (c.strategy || 'N/A'),
    ].join('\n');
    return { generated_text: text, channel: 'competitor', scene: 'competitor', customer_msg: 'Competitor: ' + c.name, customer_company: c.name, country: c.country, customer_type: 'competitor', purpose: 'research', product_keyword: p.slice(0, 200) };
  });
}

// Load case studies
function loadCases() {
  const path = DATA_DIR + '/扎带成交案例_1000例.json';
  if (!existsSync(path)) return [];
  const data = JSON.parse(readFileSync(path, 'utf8'));
  return data.map(c => {
    const text = [
      '# Sales Case: ' + c.company,
      '',
      'Customer: ' + c.company + ' | Country: ' + c.country,
      'Industry: ' + (c.industry || 'N/A') + ' | Type: ' + (c.customer_type || 'N/A') + ' | Tier: ' + c.market_tier,
      '',
      'Product: ' + (c.product_category || 'N/A'),
      '  Name: ' + (c.product_name || 'N/A'),
      '  Spec: ' + (c.product_spec || 'N/A'),
      '',
      'Order: ' + ((c.quantity_pcs || 0)).toLocaleString() + ' pcs @ $' + ((c.order_value_usd || 0)).toLocaleString(),
      '  Annual: $' + ((c.annual_value_usd || 0)).toLocaleString(),
      '  Date: ' + (c.order_date || 'N/A'),
      '  Status: ' + (c.status || 'N/A') + ' | Repeat: ' + (c.repeat_orders || 0),
      '',
      'Pain Point: ' + (c.pain_point || 'N/A'),
      'Channel: ' + (c.acquisition_channel || 'N/A'),
      'Decision Maker: ' + (c.decision_maker || 'N/A') + ' (' + (c.title || 'N/A') + ')',
      'Closing Factor: ' + (c.closing_factor || 'N/A'),
      'Scenario: ' + (c.application_scenario || 'N/A'),
    ].join('\n');
    return { generated_text: text, channel: 'case_study', scene: 'sales_case', customer_msg: 'Case: ' + c.company, customer_company: c.company, country: c.country, customer_type: c.customer_type, purpose: 'reference', product_keyword: c.product_category || '' };
  });
}

// Load FAQs
function loadFaqs() {
  const path = DATA_DIR + '/扎带行业FAQ_100条.md';
  if (!existsSync(path)) return [];
  const content = readFileSync(path, 'utf8');
  const entries = [];
  const blocks = content.split(/^### /m).filter(Boolean);
  for (const block of blocks) {
    const lines = block.split('\n');
    const header = lines[0].trim();
    if (!header.match(/^Q\d+/)) continue;
    const question = header.replace(/^Q\d+[：:]\s*/, '').trim();
    const answer = lines.slice(1).join('\n').trim().replace(/##.*$/m, '').trim();
    if (question && answer && answer.length > 10) {
      entries.push({ generated_text: '# FAQ: ' + question + '\n\n' + answer, channel: 'knowledge', scene: 'faq', customer_msg: 'FAQ: ' + question.slice(0, 80), purpose: 'reference', product_keyword: 'cable ties' });
    }
  }
  return entries;
}

// Main
const competitors = loadCompetitors();
const cases = loadCases();
const faqs = loadFaqs();

console.log('\n========================================');
console.log('  Genban Knowledge Base Import Tool');
console.log('========================================\n');
console.log('Data found:');
console.log('  Competitors: ' + competitors.length + ' entries');
console.log('  Case Studies: ' + cases.length + ' entries');
console.log('  FAQs: ' + faqs.length + ' entries');
console.log('  Total: ' + (competitors.length + cases.length + faqs.length) + ' entries\n');

if (PREVIEW_ONLY || !TOKEN) {
  const samples = [competitors[0], cases[0], faqs[0]];
  for (const s of samples.filter(Boolean)) {
    console.log('\n--- [' + s.scene + '] ' + s.customer_msg + ' ---');
    console.log(s.generated_text.slice(0, 200) + '...');
  }
  console.log('\n---');
  console.log('Run with: GENBAN_TOKEN=xxx node tools/import-knowledge.mjs');
  if (!TOKEN) console.log('Get token: log into genban.ai, check localStorage.genban_token');
  process.exit(0);
}

async function importBatch(entries, label) {
  console.log('Importing ' + entries.length + ' ' + label + '...');
  const res = await fetch(API_BASE + '/api/knowledge/batch-import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
    body: JSON.stringify({ entries, auto_contribute: false }),
  });
  const result = await res.json();
  if (result.success) {
    console.log('  OK  Imported: ' + result.imported + ', Failed: ' + result.failed);
  } else {
    console.log('  FAIL: ' + (result.message || JSON.stringify(result)));
  }
  return result;
}

async function main() {
  let total = 0, success = 0;
  if (FILTER === 'all' || FILTER === 'competitors') {
    const r = await importBatch(competitors, 'competitors');
    total += r.total || 0; success += r.imported || 0;
  }
  if (FILTER === 'all' || FILTER === 'cases') {
    for (let i = 0; i < cases.length; i += 500) {
      const slice = cases.slice(i, i + 500);
      const r = await importBatch(slice, 'cases batch ' + ((i/500)+1) + ' (' + (i+1) + '-' + (i+slice.length) + ')');
      total += r.total || 0; success += r.imported || 0;
    }
  }
  if (FILTER === 'all' || FILTER === 'faqs') {
    const r = await importBatch(faqs, 'FAQs');
    total += r.total || 0; success += r.imported || 0;
  }
  console.log('\n========================================');
  console.log('  Import Summary');
  console.log('  Attempted: ' + total);
  console.log('  Success: ' + success);
  console.log('  Failed: ' + (total - success));
  console.log('========================================\n');
}

main().catch(e => { console.error('Error:', e.message); process.exit(1); });
