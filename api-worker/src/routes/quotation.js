// ==========================================
// Quotation Routes — AI 报价助手 (Phase 4)
// FOB / CIF / DDP 精确计算 + 谈判策略
// ==========================================

import { uuid, now, json, error } from '../utils.js';

// ==========================================
// Reference Data — 国际贸易参考数据
// ==========================================

// Ocean freight rates (USD per CBM, China → destination, 2024-2026 avg)
const FREIGHT_RATES = {
  'CN-DE': { rate_per_cbm: 1200, transit_days: 28, route: 'Shanghai → Hamburg' },
  'CN-US': { rate_per_cbm: 1800, transit_days: 18, route: 'Shanghai → Los Angeles' },
  'CN-GB': { rate_per_cbm: 1100, transit_days: 30, route: 'Shanghai → Felixstowe' },
  'CN-FR': { rate_per_cbm: 1150, transit_days: 28, route: 'Shanghai → Le Havre' },
  'CN-IT': { rate_per_cbm: 1250, transit_days: 32, route: 'Shanghai → Genoa' },
  'CN-NL': { rate_per_cbm: 1100, transit_days: 28, route: 'Shanghai → Rotterdam' },
  'CN-JP': { rate_per_cbm: 400, transit_days: 5, route: 'Shanghai → Tokyo' },
  'CN-AE': { rate_per_cbm: 700, transit_days: 15, route: 'Shanghai → Dubai' },
  'CN-AU': { rate_per_cbm: 900, transit_days: 18, route: 'Shanghai → Sydney' },
  'CN-SG': { rate_per_cbm: 300, transit_days: 7, route: 'Shanghai → Singapore' },
  'CN-KR': { rate_per_cbm: 250, transit_days: 3, route: 'Shanghai → Busan' },
  'CN-RU': { rate_per_cbm: 600, transit_days: 10, route: 'Shanghai → Vladivostok' },
};

// Tariff & VAT for plastic fasteners (HS 3926.90)
const TARIFF_DATA = {
  'DE': { duty_rate: 0.065, vat_rate: 0.19, notes: 'EU common tariff 6.5% + 19% VAT' },
  'US': { duty_rate: 0.058, vat_rate: 0.00, notes: 'US 5.8% duty, no VAT (state sales tax separate)' },
  'GB': { duty_rate: 0.065, vat_rate: 0.20, notes: 'UK global tariff 6.5% + 20% VAT' },
  'FR': { duty_rate: 0.065, vat_rate: 0.20, notes: 'EU common tariff 6.5% + 20% VAT' },
  'IT': { duty_rate: 0.065, vat_rate: 0.22, notes: 'EU common tariff 6.5% + 22% VAT' },
  'NL': { duty_rate: 0.065, vat_rate: 0.21, notes: 'EU common tariff 6.5% + 21% VAT' },
  'JP': { duty_rate: 0.038, vat_rate: 0.10, notes: 'Japan 3.8% duty + 10% consumption tax' },
  'AE': { duty_rate: 0.050, vat_rate: 0.05, notes: 'UAE 5% duty + 5% VAT' },
  'AU': { duty_rate: 0.050, vat_rate: 0.10, notes: 'Australia 5% duty + 10% GST' },
  'SG': { duty_rate: 0.000, vat_rate: 0.09, notes: 'Singapore FTA — 0% duty + 9% GST' },
  'KR': { duty_rate: 0.080, vat_rate: 0.10, notes: 'Korea 8% duty + 10% VAT' },
  'RU': { duty_rate: 0.100, vat_rate: 0.20, notes: 'Russia 10% duty + 20% VAT' },
};

const COUNTRY_NAMES = {
  'DE': 'Germany', 'US': 'USA', 'GB': 'UK', 'FR': 'France',
  'IT': 'Italy', 'NL': 'Netherlands', 'JP': 'Japan', 'AE': 'UAE',
  'AU': 'Australia', 'SG': 'Singapore', 'KR': 'South Korea', 'RU': 'Russia',
  'CN': 'China',
};

function round(v) { return Math.round(v * 100) / 100; }

// ==========================================
// Core Calculation Engine
// ==========================================
function calculateExportPrice(params, refData) {
  const FREIGHT = refData?.freightRates || FREIGHT_RATES;
  const TARIFF = refData?.tariffData || TARIFF_DATA;
  const PORT_CHARGES = refData?.portCharges || 200;
  const CUSTOMS_CLEARANCE = refData?.customsClearance || 150;
  const LOCAL_LOGISTICS = refData?.localLogistics || 250;
  const {
    unit_cost = 0,           // USD per unit ex-works
    packaging_cost = 0,      // USD per unit
    quantity = 10000,
    units_per_carton = 5000,
    carton_cbm = 0.05,       // standard export carton CBM
    carton_weight_kg = 10,
    target_country = 'DE',
    origin_country = 'CN',
    profit_margin = 20,       // percent
  } = params;

  // 1. Basic costs
  const total_material = unit_cost * quantity;
  const total_packaging = packaging_cost * quantity;
  const num_cartons = Math.ceil(quantity / units_per_carton);
  const total_cbm = num_cartons * carton_cbm;
  const total_weight_kg = num_cartons * carton_weight_kg;

  // Overhead (management, QC, electricity, rent): ~8% of material
  const overhead = total_material * 0.08;

  // Processing cost: simplified per-unit estimate
  const processing_per_unit = 0.002;
  const total_processing = processing_per_unit * quantity;

  // Total ex-works cost
  const exworks_cost = total_material + total_packaging + overhead + total_processing;

  // Profit
  const profit = exworks_cost * (profit_margin / 100);

  // 2. FOB = exworks + port charges + customs clearance + profit
  const port_charges = 200;      // terminal handling, loading
  const customs_clearance = 150; // documentation, inspection
  const fob_total = exworks_cost + profit + port_charges + customs_clearance;
  const fob_per_unit = fob_total / quantity;

  // 3. CIF = FOB + freight + insurance
  const routeKey = `${origin_country}-${target_country}`;
  const freightInfo = FREIGHT[routeKey] || { rate_per_cbm: 1500, transit_days: 25, route: 'Unknown route' };
  const ocean_freight = freightInfo.rate_per_cbm * total_cbm;
  const insurance = fob_total * 0.003; // 0.3% of cargo value
  const cif_total = fob_total + ocean_freight + insurance;
  const cif_per_unit = cif_total / quantity;

  // 4. DDP = CIF + duty + VAT + local logistics
  const tariffInfo = TARIFF[target_country] || { duty_rate: 0.065, vat_rate: 0.20, notes: 'Default rates' };
  const duty = cif_total * tariffInfo.duty_rate;
  const vat = (cif_total + duty) * tariffInfo.vat_rate;
  const local_logistics = 250; // USD — local delivery
  const ddp_total = cif_total + duty + vat + local_logistics;
  const ddp_per_unit = ddp_total / quantity;

  return {
    summary: {
      exworks: { total: round(exworks_cost), per_unit: round(unit_cost + 0.002) },
      fob: { total: round(fob_total), per_unit: round(fob_per_unit) },
      cif: { total: round(cif_total), per_unit: round(cif_per_unit) },
      ddp: { total: round(ddp_total), per_unit: round(ddp_per_unit) },
    },
    breakdown: {
      material_cost: round(total_material),
      packaging_cost: round(total_packaging),
      processing_cost: round(total_processing),
      overhead: round(overhead),
      profit: round(profit),
      port_charges: round(port_charges),
      customs_clearance: round(customs_clearance),
      ocean_freight: round(ocean_freight),
      insurance: round(insurance),
      duty: round(duty),
      vat: round(vat),
      local_logistics: round(local_logistics),
    },
    shipping: {
      num_cartons,
      total_cbm: round(total_cbm),
      total_weight_kg: round(total_weight_kg),
      freight_rate_per_cbm: freightInfo.rate_per_cbm,
      transit_days: freightInfo.transit_days,
      route: freightInfo.route,
    },
    tariff: {
      duty_rate: tariffInfo.duty_rate,
      vat_rate: tariffInfo.vat_rate,
      notes: tariffInfo.notes,
      target_country_name: COUNTRY_NAMES[target_country] || target_country,
    },
  };
}

// ==========================================
// Negotiation Strategy — LLM generated
// ==========================================
async function generateStrategy(quoteResult, env) {
  try {
    const prompt = `Generate a B2B negotiation strategy based on this quotation. Return valid JSON only.

Product: cable ties / plastic fasteners
Target country: ${quoteResult.tariff.target_country_name}
Quantity: ${quoteResult.shipping.num_cartons} cartons / ${quoteResult.shipping.total_cbm} CBM
FOB price: $${quoteResult.summary.fob.per_unit} / unit ($${quoteResult.summary.fob.total} total)
CIF price: $${quoteResult.summary.cif.per_unit} / unit
DDP price: $${quoteResult.summary.ddp.per_unit} / unit
Transit time: ${quoteResult.shipping.transit_days} days
Duty rate: ${(quoteResult.tariff.duty_rate * 100).toFixed(1)}%
VAT rate: ${(quoteResult.tariff.vat_rate * 100).toFixed(1)}%

Return JSON (no markdown):
{
  "best_incoterm_for_seller": "recommended incoterm",
  "price_anchor": "what to anchor as list price",
  "concession_room": "how much discount to offer",
  "key_talking_points": ["point1", "point2"],
  "objection_handling": "how to handle 'too expensive'",
  "closing_strategy": "one sentence closing approach"
}`;

    const aiResp = await env.AI.run('@cf/meta/llama-3.2-3b-instruct', {
      messages: [
        { role: 'system', content: 'You are a B2B negotiation coach for Chinese manufacturers exporting industrial products. Output valid JSON only.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.3,
      max_tokens: 512,
    });

    let text = aiResp.response || aiResp.choices?.[0]?.message?.content || '{}';
    text = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    return JSON.parse(text);
  } catch (e) {
    return null;
  }
}

// ==========================================
// Routes
// ==========================================

// ==========================================
// Phase 4 Data Layer — Reference Data APIs
// ==========================================
async function handleGetFreightRates(env) {
  try {
    const { results } = await env.DB.prepare('SELECT * FROM freight_rates ORDER BY route_key').all();
    return json({ data: results || [] });
  } catch (e) { return json({ data: [], error: e.message }); }
}
async function handleGetTariffRates(env) {
  try {
    const { results } = await env.DB.prepare('SELECT * FROM tariff_rates ORDER BY country_code').all();
    return json({ data: results || [] });
  } catch (e) { return json({ data: [], error: e.message }); }
}
async function handleGetPackagingConfigs(env) {
  try {
    const { results } = await env.DB.prepare('SELECT * FROM packaging_configs ORDER BY name').all();
    return json({ data: results || [] });
  } catch (e) { return json({ data: [], error: e.message }); }
}

export async function handleQuotationRoutes(request, env, user, path, method) {
  if (path === '/api/quotations' && method === 'POST') return handleCreateQuotation(request, env, user);
  if (path === '/api/quotations' && method === 'GET') return handleListQuotations(request, env, user);
  if (path === '/api/quotations/calculate' && method === 'POST') return handleCalculateQuote(request, env);
  if (path === '/api/quotations/strategy' && method === 'POST') return handleStrategy(request, env);
  // Phase 4 data layer — reference data APIs
  if (path === '/api/quotations/rates/freight' && method === 'GET') return handleGetFreightRates(env);
  if (path === '/api/quotations/rates/tariff' && method === 'GET') return handleGetTariffRates(env);
  if (path === '/api/quotations/rates/packaging' && method === 'GET') return handleGetPackagingConfigs(env);
  if (path === '/api/products' && method === 'POST') return handleCreateProduct(request, env, user);
  if (path === '/api/products' && method === 'GET') return handleListProducts(request, env, user);
  return null;
}

// Load reference data from database, fall back to hardcoded
async function loadReferenceData(env) {
  if (!env?.DB) return null;
  try {
    const [freight, tariff] = await Promise.all([
      env.DB.prepare('SELECT * FROM freight_rates').all().catch(() => ({ results: [] })),
      env.DB.prepare('SELECT * FROM tariff_rates').all().catch(() => ({ results: [] })),
    ]);
    const freightRates = {};
    for (const r of (freight.results || [])) {
      if (r.route_key) freightRates[r.route_key] = { rate_per_cbm: r.rate_per_cbm, transit_days: r.transit_days, route: r.route_name };
    }
    const tariffData = {};
    for (const t of (tariff.results || [])) {
      if (t.country_code) tariffData[t.country_code] = { duty_rate: t.duty_rate, vat_rate: t.vat_rate, notes: t.notes };
    }
    return Object.keys(freightRates).length ? { freightRates, tariffData } : null;
  } catch (e) { return null; }
}

async function handleCalculateQuote(request, env) {
  try {
    const params = await request.json();
    const refData = await loadReferenceData(env);
    const result = calculateExportPrice(params, refData);
    return json({ ...result, type: 'full_quote' });
  } catch (e) {
    return error('CALC_ERROR', e.message, 500);
  }
}

async function handleStrategy(request, env) {
  try {
    const params = await request.json();
    const refData = await loadReferenceData(env);
    const calcResult = calculateExportPrice(params, refData);
    const strategy = await generateStrategy(calcResult, env);
    return json({ ...calcResult, strategy, type: 'quote_with_strategy' });
  } catch (e) {
    return error('STRATEGY_ERROR', e.message, 500);
  }
}

async function handleCreateQuotation(request, env, user) {
  try {
    const b = await request.json();
    const id = uuid();

    // If detailed product specs provided, do full calculation
    let fob_price = b.unit_price || 0;
    let cif_price = null;
    let ddp_price = null;

    if (b.unit_cost && b.quantity) {
      const refData = null;
      const calc = calculateExportPrice({
        unit_cost: b.unit_cost,
        packaging_cost: b.packaging_cost || 0,
        quantity: b.quantity,
        units_per_carton: b.units_per_carton || 5000,
        carton_cbm: b.carton_cbm || 0.05,
        target_country: b.customer_country || 'DE',
        profit_margin: b.profit_margin || 20,
      });
      fob_price = calc.summary.fob.per_unit;
      cif_price = calc.summary.cif.per_unit;
      ddp_price = calc.summary.ddp.per_unit;
    }

    const total = fob_price * (b.quantity || 0);
    await env.DB.prepare(`
      INSERT INTO quotations (id, tenant_id, user_id, customer_company, customer_country,
        product_name, quantity, unit_price, total_price, currency, incoterm,
        profit_margin, valid_until, status, notes, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).bind(
      id, user.tenantId, user.id,
      b.customer_company || null, b.customer_country || null,
      b.product_name || null, b.quantity || 0, fob_price, total,
      b.currency || 'USD', b.incoterm || 'FOB',
      b.profit_margin || 0, b.valid_until || null, 'draft',
      b.notes || null, now(), now()
    ).run();

    return json({
      id, total, fob_price, cif_price, ddp_price, created: true,
    });
  } catch (e) {
    return error('QUOTE_ERROR', e.message, 500);
  }
}

async function handleListQuotations(request, env, user) {
  try {
    const { results } = await env.DB.prepare(
      'SELECT * FROM quotations WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 50'
    ).bind(user.tenantId).all();
    return json({ data: results });
  } catch (e) {
    return error('LIST_ERROR', e.message, 500);
  }
}

async function handleCreateProduct(request, env, user) {
  try {
    const b = await request.json();
    const id = uuid();
    await env.DB.prepare(`
      INSERT INTO products (id, tenant_id, name, sku, category, specification, material,
        unit_cost, packaging_cost, moq, lead_time_days, notes, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).bind(
      id, user.tenantId, b.name, b.sku || null, b.category || null,
      b.specification || null, b.material || null, b.unit_cost || 0,
      b.packaging_cost || 0, b.moq || 1000, b.lead_time_days || 20,
      b.notes || null, now(), now()
    ).run();
    return json({ id, created: true });
  } catch (e) {
    return error('PROD_ERROR', e.message, 500);
  }
}

async function handleListProducts(request, env, user) {
  try {
    const { results } = await env.DB.prepare(
      'SELECT * FROM products WHERE tenant_id = ? ORDER BY name ASC'
    ).bind(user.tenantId).all();
    return json({ data: results });
  } catch (e) {
    return error('LIST_ERROR', e.message, 500);
  }
}
