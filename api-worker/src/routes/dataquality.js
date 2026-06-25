// ==========================================
// Data Quality + Sample Data Loader
// The "Data Factory" engine — quality checks and seed data
// ==========================================

import { uuid, now, json, error } from '../utils.js';

export async function handleDataQualityRoutes(request, env, user, path, method) {
  if (path === '/api/data/quality' && method === 'GET') {
    return handleDataQuality(request, env, user);
  }
  if (path === '/api/data/seed' && method === 'POST') {
    return handleSeedData(request, env, user);
  }
  return null;
}

async function handleDataQuality(request, env, user) {
  try {
    const tid = user.tenantId;

    const [total, withCountry, withCtype, withPurpose, byScene, byCountry, recent] = await Promise.all([
      env.DB.prepare('SELECT COUNT(*) as n FROM scripts WHERE tenant_id = ?').bind(tid).first(),
      env.DB.prepare("SELECT COUNT(*) as n FROM scripts WHERE tenant_id = ? AND country IS NOT NULL AND country != ''").bind(tid).first(),
      env.DB.prepare("SELECT COUNT(*) as n FROM scripts WHERE tenant_id = ? AND customer_type IS NOT NULL AND customer_type != ''").bind(tid).first(),
      env.DB.prepare("SELECT COUNT(*) as n FROM scripts WHERE tenant_id = ? AND purpose IS NOT NULL AND purpose != ''").bind(tid).first(),
      env.DB.prepare('SELECT scene, COUNT(*) as n FROM scripts WHERE tenant_id = ? AND scene IS NOT NULL GROUP BY scene ORDER BY n DESC').bind(tid).all(),
      env.DB.prepare("SELECT country, COUNT(*) as n FROM scripts WHERE tenant_id = ? AND country IS NOT NULL AND country != '' GROUP BY country ORDER BY n DESC").bind(tid).all(),
      env.DB.prepare("SELECT DATE(created_at) as d, COUNT(*) as n FROM scripts WHERE tenant_id = ? AND created_at >= DATE('now', '-14 days') GROUP BY d ORDER BY d").bind(tid).all(),
    ]);

    const n = total?.n || 0;
    const completeness = n > 0 ? {
      country_pct: Math.round((withCountry?.n || 0) / n * 100),
      customer_type_pct: Math.round((withCtype?.n || 0) / n * 100),
      purpose_pct: Math.round((withPurpose?.n || 0) / n * 100),
      overall: Math.round(((withCountry?.n || 0) + (withCtype?.n || 0) + (withPurpose?.n || 0)) / (n * 3) * 100),
    } : { country_pct: 0, customer_type_pct: 0, purpose_pct: 0, overall: 0 };

    return json({
      total: n,
      missing_country: n - (withCountry?.n || 0),
      missing_customer_type: n - (withCtype?.n || 0),
      missing_purpose: n - (withPurpose?.n || 0),
      completeness,
      by_scene: byScene?.results || [],
      by_country: byCountry?.results || [],
      recent_activity: recent?.results || [],
    });
  } catch (e) {
    return error('DATA_ERROR', e.message, 500);
  }
}

const SEED_SCRIPTS = [
  {
    "scene": "icebreaking",
    "channel": "email",
    "country": "DE",
    "customer_type": "distributor",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nWe are a professional manufacturer of nylon cable ties with 15 years of experience serving the European market. Our factory is ISO 9001 certified and all products meet UL 94V-2 standards.\n\nWe currently supply to major distributors in Germany and would like to explore the possibility of cooperating with your company.\n\nWould you be interested in receiving our latest catalog and free samples for evaluation?\n\nBest regards,\n[Your Name]\nRUNBO Cable Ties MFG"
  },
  {
    "scene": "icebreaking",
    "channel": "email",
    "country": "US",
    "customer_type": "distributor",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Hi [Name],\n\nI came across [Company Name] while researching electrical distributors in the US market. We specialize in manufacturing stainless steel cable ties for demanding environments like solar farms and offshore installations.\n\nOur competitive advantages:\n- Direct factory pricing (30-50% below market)\n- Full UL, CE, RoHS certification\n- 50 million pieces/month capacity\n\nInterested in seeing our product range?\n\nBest,\n[Your Name]"
  },
  {
    "scene": "icebreaking",
    "channel": "email",
    "country": "FR",
    "customer_type": "distributor",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Bonjour [Name],\n\nNous sommes un fabricant chinois de colliers de serrage certifié ISO 9001. Notre usine produit 50 millions de pièces par mois avec des prix compétitifs et une qualité stable.\n\nNous recherchons un partenaire distributeur en France pour notre gamme de colliers de serrage en nylon et inox.\n\nSouhaitez-vous recevoir notre catalogue et des échantillons?\n\nCordialement,\n[Your Name]"
  },
  {
    "scene": "icebreaking",
    "channel": "linkedin",
    "country": "DE",
    "customer_type": "distributor",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Hi [Name], impressed by [Company]'s position in the German electrical market. We manufacture UL-certified cable ties at competitive prices. Would be great to connect and explore potential cooperation."
  },
  {
    "scene": "icebreaking",
    "channel": "linkedin",
    "country": "US",
    "customer_type": "oem",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Hi [Name], following [Company]'s work in wire harness assembly. We're a ISO 9001 factory specializing in cable ties for automotive and industrial applications. Would love to connect."
  },
  {
    "scene": "icebreaking",
    "channel": "whatsapp",
    "country": "AE",
    "customer_type": "distributor",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Hi [Name], we are a cable tie factory from China. We supply to distributors in UAE and GCC markets. Can I send you our product catalog and pricing for comparison?"
  },
  {
    "scene": "followup",
    "channel": "email",
    "country": "DE",
    "customer_type": "distributor",
    "purpose": "followup",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nFollowing up on my previous email. I understand you're busy, but I wanted to make sure you received our product catalog.\n\nWe recently helped a German distributor reduce their procurement cost by 35% while maintaining UL certification standards.\n\nWould you be open to a 15-minute call to discuss how we might bring similar value to [Company]?\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "followup",
    "channel": "whatsapp",
    "country": "DE",
    "customer_type": "distributor",
    "purpose": "followup",
    "customer_company": "",
    "generated_text": "Hi [Name], just checking if you saw my email about our cable ties. Happy to send samples for testing — we cover the shipping. Let me know!"
  },
  {
    "scene": "followup",
    "channel": "linkedin",
    "country": "US",
    "customer_type": "oem",
    "purpose": "followup",
    "customer_company": "",
    "generated_text": "Hi [Name], wanted to follow up on my previous message. We've been supplying cable ties to US manufacturers with great results. Happy to share a comparison vs your current supplier."
  },
  {
    "scene": "followup",
    "channel": "email",
    "country": "FR",
    "customer_type": "distributor",
    "purpose": "followup",
    "customer_company": "",
    "generated_text": "Bonjour [Name],\n\nJe fais suite à mon précédent email. Nous avons récemment commencé à travailler avec un distributeur à Lyon qui a augmenté sa marge de 15% grâce à nos prix compétitifs.\n\nPuis-je vous envoyer un échantillon gratuit pour évaluation?\n\nCordialement,\n[Your Name]"
  },
  {
    "scene": "quotation",
    "channel": "email",
    "country": "DE",
    "customer_type": "distributor",
    "purpose": "quote",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nThank you for your inquiry. Please find our quotation below:\n\nProduct: Nylon Cable Tie 4.8x300mm (PA66, UL 94V-2)\nQuantity: 100,000 pcs\nUnit Price: USD 0.025/pc FOB Shanghai\nPackaging: 100 pcs/bag, 100 bags/carton\nLead Time: 20 days after deposit\nPayment: T/T 30% deposit, 70% before shipment\n\nVolume discounts available:\n- 500,000+ pcs: USD 0.022/pc\n- 1,000,000+ pcs: USD 0.019/pc\n\nLooking forward to your feedback.\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "quotation",
    "channel": "whatsapp",
    "country": "AE",
    "customer_type": "distributor",
    "purpose": "quote",
    "customer_company": "",
    "generated_text": "Hi [Name], price for 4.8x300mm nylon cable ties: USD 0.025/pc FOB Shanghai. MOQ 100,000 pcs. Lead time 20 days. UL certified. Can you confirm quantity so I can prepare formal PI?"
  },
  {
    "scene": "objection",
    "channel": "email",
    "country": "DE",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nI understand price is a key concern. Let me share why our German distributor partners choose us despite not being the cheapest option:\n\n1. Consistent quality — every batch tested with mill certificate\n2. UL certification maintained across all production runs\n3. Reliable delivery — 98% on-time rate\n4. Direct factory support — no middleman\n\nTo help you evaluate risk-free, we can offer:\n- Free samples for testing\n- 5% discount on first order\n- 60-day payment terms after first order\n\nWould you be willing to test our samples and compare quality?\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "objection",
    "channel": "whatsapp",
    "country": "DE",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "I understand price is higher than expected. Our advantage is consistent UL quality and reliable delivery. Can we send free samples so you can test the quality yourself? Happy to match competitors' price on first trial order."
  },
  {
    "scene": "objection",
    "channel": "email",
    "country": "US",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "Hi [Name],\n\nI understand you're concerned about working with a new offshore supplier. This is a common concern, and here's how we address it:\n\n1. Third-party inspection before shipment (SGS/BV)\n2. Full product liability insurance\n3. References from US clients available\n4. Sample testing before any order\n\nWe're not asking for a large commitment — just start with a trial order of 50,000 pcs to evaluate our quality and service.\n\nBest,\n[Your Name]"
  },
  {
    "scene": "objection",
    "channel": "linkedin",
    "country": "DE",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "I understand you have an existing supplier. We're not asking you to switch completely — just let us quote on one product line and compare. Our UL-certified nylon ties at 30% less is worth a look."
  },
  {
    "scene": "closing",
    "channel": "email",
    "country": "DE",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nWe've discussed samples, pricing, and specifications. To move forward:\n\nWhat we offer:\n- Agreed price: USD 0.025/pc\n- Sample quality confirmed\n- UL certification valid\n\nNext step:\n- Trial order: 50,000 pcs\n- 30% deposit, 70% before shipment\n- Delivery: 20 days\n\nShall I prepare the Proforma Invoice?\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "closing",
    "channel": "whatsapp",
    "country": "AE",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "Hi [Name], samples tested ok? We can start with 50,000 pcs trial order. Ready to send PI whenever you confirm. Let's get this started!"
  },
  {
    "scene": "icebreaking",
    "channel": "email",
    "country": "IT",
    "customer_type": "distributor",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nWe are a Chinese cable tie manufacturer looking for a reliable distributor partner in Italy. Our products are UL, CE, and RoHS certified, used by automotive and electrical companies worldwide.\n\nWe offer:\n- Competitive factory pricing\n- Free samples for evaluation\n- Custom packaging and branding (OEM)\n\nWould you be interested in reviewing our product range?\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "icebreaking",
    "channel": "email",
    "country": "ES",
    "customer_type": "distributor",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Estimado [Name],\n\nSomos un fabricante chino de bridas para cables con certificación ISO 9001. Producimos 50 millones de unidades al mes y exportamos a más de 30 países.\n\nBuscamos un socio distribuidor en España para nuestra gama de productos.\n\n¿Le interesaría recibir nuestro catálogo y precios?\n\nSaludos cordiales,\n[Your Name]"
  },
  {
    "scene": "icebreaking",
    "channel": "linkedin",
    "country": "IT",
    "customer_type": "distributor",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Ciao [Name], seguo [Company] nel settore elettrico italiano. Siamo un produttore cinese di fascette fermacavi certificato UL. Sarebbe interessante collaborare? Posso inviare il catalogo."
  },
  {
    "scene": "followup",
    "channel": "whatsapp",
    "country": "IT",
    "customer_type": "distributor",
    "purpose": "followup",
    "customer_company": "",
    "generated_text": "Ciao [Name], hai ricevuto il mio email? Possiamo offrirti prezzi migliori del 30% rispetto ai fornitori attuali. Vuoi provare i nostri campioni gratuiti?"
  },
  {
    "scene": "quotation",
    "channel": "email",
    "country": "US",
    "customer_type": "distributor",
    "purpose": "quote",
    "customer_company": "",
    "generated_text": "Hi [Name],\n\nThanks for your interest. Here's our quotation:\n\nStainless Steel Cable Ties (304 SS)\nSize: 4.6 x 300mm\nPack: 100 pcs/bag\nMOQ: 10,000 pcs\nPrice: USD 0.35/pc FOB Shanghai\nLead Time: 25 days\n\nFor quantities above 100,000 pcs, price reduces to USD 0.28/pc.\n\nBest,\n[Your Name]"
  },
  {
    "scene": "objection",
    "channel": "email",
    "country": "DE",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nYou mentioned lead time concern. Our standard lead time is 20 days, but for urgent orders we can expedite to 12 days at no extra cost.\n\nWe maintain 3 months of raw material inventory to ensure stable production. Even during peak seasons, we've maintained 95% on-time delivery.\n\nWould a guaranteed delivery schedule help you feel more comfortable?\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "objection",
    "channel": "email",
    "country": "DE",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nYou mentioned you're satisfied with your current supplier. I respect that. However, many of our German distributor partners started with the same position and eventually added us as a second source.\n\nReasons they added us:\n- Competitive pricing for their margin\n- Backup supplier for peak seasons\n- Better terms for bulk orders\n\nNo need to switch — just add us as an option. Start with a small trial order.\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "closing",
    "channel": "email",
    "country": "US",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "Hi [Name],\n\nWe've gone through samples, pricing, and terms. Here's a summary of our agreed position:\n\nProduct: Stainless Steel 304 Cable Ties 4.6x300mm\nPrice: USD 0.32/pc FOB\nMOQ: 50,000 pcs per size\nPayment: T/T\n\nTo get started, I'll prepare a PI for 50,000 pcs. Once confirmed, production will take 20 days.\n\nShall I proceed?\n\nBest,\n[Your Name]"
  },
  {
    "scene": "icebreaking",
    "channel": "email",
    "country": "PL",
    "customer_type": "distributor",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nWe are an ISO 9001 certified manufacturer of cable ties looking to expand our distribution network in Poland. Our products meet all EU standards and are competitively priced.\n\nWe offer:\n- Full range: nylon, stainless steel, releasable, identification ties\n- OEM/OEM branding available\n- Free samples and catalog\n\nWould you be interested in discussing potential cooperation?\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "icebreaking",
    "channel": "whatsapp",
    "country": "TR",
    "customer_type": "distributor",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Merhaba [Name], we are a cable tie factory from China. We supply to Turkish distributors with good prices and quality. Can I send our catalog for review?"
  },
  {
    "scene": "icebreaking",
    "channel": "email",
    "country": "NL",
    "customer_type": "distributor",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nWe are a leading cable tie manufacturer seeking a reliable distribution partner in the Netherlands. Our factory has 15 years of export experience to European markets.\n\nKey points:\n- UL, CE, RoHS, REACH compliant\n- OEM branding available\n- 50 million pcs/month capacity\n- Competitive pricing\n\nWould you like to receive our product catalog and sample kit?\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "followup",
    "channel": "email",
    "country": "PL",
    "customer_type": "distributor",
    "purpose": "followup",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nFollowing up on my previous message. I understand you may be busy, but I wanted to share that we recently started supplying a distributor in Warsaw who reports 20% cost savings compared to their previous supplier.\n\nWould you be interested in a quick price comparison?\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "quotation",
    "channel": "email",
    "country": "PL",
    "customer_type": "distributor",
    "purpose": "quote",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nThank you for your inquiry. Please find our best offer:\n\nReleasable Cable Ties (PA66, UL)\nSize: 7.6 x 350mm\nPrice: USD 0.045/pc FOB\nMOQ: 50,000 pcs\nLead Time: 20 days\n\nFor orders above 200,000 pcs, price reduces to USD 0.038/pc.\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "objection",
    "channel": "email",
    "country": "PL",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nYou mentioned concerns about quality from Chinese suppliers. This is understandable. Here's how we address it:\n\n1. We provide ISO 9001 certification\n2. UL certification for all applicable products\n3. Each batch comes with inspection report\n4. SGS/BV third-party inspection available before shipment\n5. Full product liability insurance\n\nWe're confident in our quality — that's why we offer free samples for you to test before any order.\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "icebreaking",
    "channel": "linkedin",
    "country": "NL",
    "customer_type": "distributor",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Hi [Name], I see [Company] is active in electrical distribution in the Netherlands. We're a Chinese cable tie manufacturer with competitive UL-certified products. Interested in exploring cooperation?"
  },
  {
    "scene": "closing",
    "channel": "whatsapp",
    "country": "TR",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "Merhaba [Name], samples are ready to ship. Can you confirm your shipping address? We'll arrange free samples via DHL. After you test quality, we can discuss pricing."
  },
  {
    "scene": "icebreaking",
    "channel": "email",
    "country": "JP",
    "customer_type": "distributor",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nWe are a cable tie manufacturer from China writing to introduce our company to [Company Name]. We understand the Japanese market values quality and reliability — this aligns perfectly with our manufacturing philosophy.\n\nOur products:\n- Nylon cable ties (UL, RoHS)\n- Stainless steel ties (304/316)\n- Identification ties\n- All products tested before shipment\n\nWe would be honored to send samples for your evaluation.\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "icebreaking",
    "channel": "whatsapp",
    "country": "BR",
    "customer_type": "distributor",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Olá [Name], somos fabricante chinês de braçadeiras para cabos. Exportamos para distribuidores no Brasil. Posso enviar catálogo e preços para avaliação?"
  },
  {
    "scene": "followup",
    "channel": "email",
    "country": "JP",
    "customer_type": "distributor",
    "purpose": "followup",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nI hope this email finds you well. I'm following up on my previous introduction. We have sent samples to several Japanese trading companies who have given positive feedback on our quality.\n\nWe understand relationship-building takes time and are happy to proceed at your pace. In the meantime, I've attached our latest catalog for your reference.\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "quotation",
    "channel": "email",
    "country": "JP",
    "customer_type": "distributor",
    "purpose": "quote",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nThank you for your inquiry. Please find our quotation as requested:\n\nIdentification Cable Ties (PA66, printable)\nSize: 9.0 x 400mm\nColor: Yellow (RAL 1003)\nPrice: USD 0.055/pc FOB\nMOQ: 30,000 pcs per color\nLead Time: 25 days\n\nWe can also provide custom printing service if required.\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "objection",
    "channel": "whatsapp",
    "country": "BR",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "Olá [Name], entendo que o preço é importante. Nosso diferencial é qualidade consistente com certificação UL. Podemos enviar amostras grátis para você testar. Se a qualidade não for satisfatória, não insista."
  },
  {
    "scene": "closing",
    "channel": "email",
    "country": "JP",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nWe appreciate your thorough evaluation process. To support your decision:\n\nDocuments available:\n- ISO 9001 certificate\n- UL certification (file number available)\n- REACH/RoHS compliance reports\n- Client references from Asian markets\n\nWe are ready to proceed whenever you are. Please let us know the next steps from your side.\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "icebreaking",
    "channel": "email",
    "country": "AE",
    "customer_type": "distributor",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nGreetings from RUNBO Cable Ties MFG, a professional Chinese manufacturer of cable ties and fastening solutions.\n\nWe have been supplying to the Middle East market for over 8 years and our products are widely used in construction, electrical, and telecommunications projects across the GCC.\n\nWe are looking for a distributor partner in UAE to stock our products for local distribution.\n\nInterested in discussing this opportunity?\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "followup",
    "channel": "whatsapp",
    "country": "AE",
    "customer_type": "distributor",
    "purpose": "followup",
    "customer_company": "",
    "generated_text": "Hi [Name], following up on my email. We have several UAE clients who can provide references. Can I share our pricing for your commonly-used sizes?"
  },
  {
    "scene": "quotation",
    "channel": "email",
    "country": "AE",
    "customer_type": "distributor",
    "purpose": "quote",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nAs requested, please find our CIF Dubai pricing:\n\nNylon Cable Ties (PA66, UL)\n3.6x200mm: USD 0.012/pc CIF Dubai\n4.8x300mm: USD 0.028/pc CIF Dubai\n7.6x350mm: USD 0.048/pc CIF Dubai\n9.0x400mm: USD 0.065/pc CIF Dubai\n\nMOQ: 50,000 pcs per size\nLead Time: 20 days\nPayment: T/T\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "objection",
    "channel": "email",
    "country": "AE",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nYou mentioned payment terms are important. For first orders, we accept:\n\nOption A: 30% T/T deposit, 70% before shipment\nOption B: L/C at sight (for orders above USD 50,000)\nOption C: 50% deposit, 50% against BL copy (for qualified clients after reference check)\n\nWe are flexible for long-term partners.\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "closing",
    "channel": "whatsapp",
    "country": "AE",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "Hi [Name], samples sent via DHL. Tracking: [tracking]. Expected delivery 3-5 working days. After testing, let's discuss pricing for initial order. Looking forward to your feedback!"
  },
  {
    "scene": "icebreaking",
    "channel": "email",
    "country": "IN",
    "customer_type": "distributor",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nWe are a Chinese cable tie manufacturer looking to connect with distributors in India. Our factory has 15 years experience and capacity of 50 million pieces monthly.\n\nOur products are competitive in both quality and price, suitable for the Indian electrical and automotive markets.\n\nWould you be interested in exploring a partnership?\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "followup",
    "channel": "email",
    "country": "IN",
    "customer_type": "distributor",
    "purpose": "followup",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nFollowing up on my introduction. We understand the Indian market requires competitive pricing and reliable quality. We can offer both.\n\nWould you like to receive samples for testing? We will cover the shipping cost.\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "quotation",
    "channel": "email",
    "country": "IN",
    "customer_type": "distributor",
    "purpose": "quote",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nThank you for your interest. Our FOB Shanghai prices:\n\n4.8x300mm Nylon Cable Tie (PA66, UL): USD 0.022/pc\nMOQ: 100,000 pcs\n\nSpecial offer for first order: USD 0.020/pc\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "objection",
    "channel": "email",
    "country": "IN",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nI understand that import duties and logistics costs are concerns. Our CIF Mumbai pricing includes all ocean freight and insurance, so you know the exact landed cost upfront.\n\nWe can also assist with documentation for smooth customs clearance.\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "closing",
    "channel": "whatsapp",
    "country": "IN",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "Hi [Name], samples sent. Once you test and approve quality, we can process first order within 20 days. Ready to move forward when you are!"
  },
  {
    "scene": "icebreaking",
    "channel": "email",
    "country": "GB",
    "customer_type": "distributor",
    "purpose": "develop",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nWe are writing to introduce RUNBO Cable Ties MFG as a potential supplier for your company. We have been manufacturing cable ties for 15 years and export to over 30 countries including several in Europe.\n\nOur products meet all UK and EU standards:\n- UL 94V-2\n- CE marked\n- RoHS and REACH compliant\n- ISO 9001:2015 certified\n\nWould you be interested in reviewing our product range?\n\nBest regards,\n[Your Name]"
  },
  {
    "scene": "followup",
    "channel": "linkedin",
    "country": "GB",
    "customer_type": "distributor",
    "purpose": "followup",
    "customer_company": "",
    "generated_text": "Hi [Name], following up on my email. We have UK clients who can provide references. Worth a 10-minute chat to see if there's a fit?"
  },
  {
    "scene": "objection",
    "channel": "email",
    "country": "GB",
    "customer_type": "distributor",
    "purpose": "close",
    "customer_company": "",
    "generated_text": "Dear [Name],\n\nYou mentioned Brexit has made importing more complex. We have experience shipping to the UK post-Brexit and can handle:\n\n- UKCA marking requirements\n- Customs documentation\n- VAT handling\n\nOur UK clients report smooth clearance processes. We can connect you with them for reference.\n\nBest regards,\n[Your Name]"
  }
];

async function handleSeedData(request, env, user) {
  try {
    const tenant = await env.DB.prepare('SELECT industry_code, industry_sub, product_keyword FROM tenants WHERE id = ?').bind(user.tenantId).first();
    const now_iso = now();
    let imported = 0;

    for (const s of SEED_SCRIPTS) {
      try {
        await env.DB.prepare(`
          INSERT INTO scripts (id, tenant_id, user_id, scene, channel, customer_msg, generated_text,
            industry_code, industry_sub, product_keyword, country, customer_type, purpose, customer_company, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          uuid(), user.tenantId, user.id, s.scene, s.channel,
          `Sample: ${s.customer_company || s.country} - ${s.scene}/${s.channel}`,
          s.generated_text,
          tenant?.industry_code || null, tenant?.industry_sub || null, tenant?.product_keyword || null,
          s.country, s.customer_type, s.purpose, s.customer_company, now_iso
        ).run();
        imported++;
      } catch(e) { /* skip duplicates */ }
    }

    return json({ imported, total: SEED_SCRIPTS.length, message: `Imported ${imported} sample scripts` });
  } catch (e) {
    return error('SEED_ERROR', e.message, 500);
  }
}
