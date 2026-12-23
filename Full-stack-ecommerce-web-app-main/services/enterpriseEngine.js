const fs = require('fs');
const path = require('path');
const dataEngine = require('./dataEngine');

const STATE_FILE = path.join(__dirname, '..', 'data', 'enterprise-state.json');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function buildDefaultState() {
  const now = new Date().toISOString();
  return {
    version: 1,
    regions: [
      {
        code: 'IN',
        name: 'India Flagship',
        city: 'Ahmedabad',
        currency: 'INR',
        fxRate: 84,
        taxType: 'GST',
        taxRate: 18,
        taxBreakdown: 'CGST 9% + SGST 9% / IGST 18%',
        hsnDefault: '9101 / 6203',
        storefrontUrl: 'http://localhost:8000',
        active: true,
        sharePct: 44,
        dutyFreeThresholdUsd: 0,
      },
      {
        code: 'EU',
        name: 'European Union',
        city: 'Milan',
        currency: 'EUR',
        fxRate: 0.92,
        taxType: 'VAT',
        taxRate: 22,
        taxBreakdown: 'Italy Standard IVA 22% (Reverse-charge B2B)',
        hsnDefault: 'EU-CN 9101.21',
        storefrontUrl: 'https://eu.vespera.luxury',
        active: true,
        sharePct: 22,
        dutyFreeThresholdUsd: 165,
      },
      {
        code: 'UK',
        name: 'United Kingdom',
        city: 'London',
        currency: 'GBP',
        fxRate: 0.79,
        taxType: 'VAT',
        taxRate: 20,
        taxBreakdown: 'UK Standard VAT 20%',
        hsnDefault: 'UK-HS 9101.21',
        storefrontUrl: 'https://uk.vespera.luxury',
        active: true,
        sharePct: 14,
        dutyFreeThresholdUsd: 170,
      },
      {
        code: 'AE',
        name: 'Middle East',
        city: 'Dubai',
        currency: 'AED',
        fxRate: 3.67,
        taxType: 'VAT',
        taxRate: 5,
        taxBreakdown: 'UAE Federal VAT 5%',
        hsnDefault: 'GCC-9101',
        storefrontUrl: 'https://me.vespera.luxury',
        active: true,
        sharePct: 12,
        dutyFreeThresholdUsd: 270,
      },
      {
        code: 'US',
        name: 'North America',
        city: 'New York',
        currency: 'USD',
        fxRate: 1,
        taxType: 'Sales Tax',
        taxRate: 8.875,
        taxBreakdown: 'NY State 4% + NYC 4.5% + MCTD 0.375%',
        hsnDefault: 'HTS 9101.21.80',
        storefrontUrl: 'https://us.vespera.luxury',
        active: true,
        sharePct: 8,
        dutyFreeThresholdUsd: 800,
      },
    ],
    warehouses: [
      {
        id: 'AMD-01',
        name: 'Ahmedabad Flagship Vault',
        region: 'IN',
        city: 'Ahmedabad, India',
        courier: 'Blue Dart Apex Armored',
        slaHours: 24,
        capacity: 180,
        occupied: 124,
        temperatureControl: '20°C / 45% RH',
        status: 'OPERATIONAL',
      },
      {
        id: 'MIL-02',
        name: 'Milan Atelier Distribution',
        region: 'EU',
        city: 'Milan, Italy',
        courier: 'DHL Express Luxe',
        slaHours: 36,
        capacity: 220,
        occupied: 148,
        temperatureControl: '19°C / 42% RH',
        status: 'OPERATIONAL',
      },
      {
        id: 'LON-03',
        name: 'London Mayfair Bonded Hub',
        region: 'UK',
        city: 'London, UK',
        courier: 'Brink’s Global Services',
        slaHours: 24,
        capacity: 120,
        occupied: 74,
        temperatureControl: '19°C / 44% RH',
        status: 'OPERATIONAL',
      },
      {
        id: 'DXB-04',
        name: 'Dubai DIFC Freezone Vault',
        region: 'AE',
        city: 'Dubai, UAE',
        courier: 'FedEx Custom Critical',
        slaHours: 18,
        capacity: 150,
        occupied: 88,
        temperatureControl: '21°C / 40% RH',
        status: 'OPERATIONAL',
      },
    ],
    orderRouting: {},
    reconciliationRuns: [
      {
        id: uid('rec'),
        runAt: now,
        actor: 'system@vespera.luxury',
        status: 'BALANCED',
        varianceUsd: 0,
        ordersChecked: 0,
        note: 'Initial automated gateway ledger baseline established.',
      },
    ],
    workflows: [
      {
        id: 'wf_low_stock',
        name: 'Low-Stock Restock Escalation',
        enabled: true,
        triggerType: 'LOW_STOCK',
        threshold: 5,
        actionLabel: 'Flag SKU & log WARN audit alert',
        executions: 0,
        lastTriggeredAt: null,
        createdAt: now,
      },
      {
        id: 'wf_high_value_vip',
        name: 'High-Value Armored Courier Upgrade',
        enabled: true,
        triggerType: 'HIGH_VALUE_ORDER',
        threshold: 10000,
        actionLabel: 'Route via Armored Vault & tag VIP White-Glove',
        executions: 0,
        lastTriggeredAt: null,
        createdAt: now,
      },
      {
        id: 'wf_security_soc',
        name: 'SOC Brute-Force Anomaly Alert',
        enabled: true,
        triggerType: 'AUTH_ANOMALY',
        threshold: 2,
        actionLabel: 'Escalate CRITICAL SOC alert & review IP',
        executions: 0,
        lastTriggeredAt: null,
        createdAt: now,
      },
      {
        id: 'wf_sla_breach',
        name: '48h Fulfillment SLA Guard',
        enabled: true,
        triggerType: 'STALE_ORDER',
        threshold: 48,
        actionLabel: 'Highlight order in War Room escalation queue',
        executions: 0,
        lastTriggeredAt: null,
        createdAt: now,
      },
    ],
    rolesMatrix: [
      {
        role: 'Super Admin',
        code: 'super_admin',
        description: 'Full sovereign authority across global storefronts, security, rollbacks & tax.',
        permissions: { overview: true, warroom: true, oms: true, pim: true, tax: true, reconciliation: true, copilot: true, workflows: true, snapshots: true, rbac: true, audit: true },
      },
      {
        role: 'Regional Ops Manager',
        code: 'ops_manager',
        description: 'Manages fulfillment hubs, auto-routing, orders, and regional inventory.',
        permissions: { overview: true, warroom: true, oms: true, pim: true, tax: false, reconciliation: false, copilot: true, workflows: true, snapshots: false, rbac: false, audit: false },
      },
      {
        role: 'Finance Controller',
        code: 'finance',
        description: 'Controls GST/VAT rules, payment gateway reconciliation, and exports.',
        permissions: { overview: true, warroom: false, oms: false, pim: false, tax: true, reconciliation: true, copilot: true, workflows: false, snapshots: false, rbac: false, audit: true },
      },
      {
        role: 'PIM Merchandiser',
        code: 'merchandiser',
        description: 'Localized catalog edits, bulk pricing, imagery, and taxonomy.',
        permissions: { overview: true, warroom: false, oms: false, pim: true, tax: false, reconciliation: false, copilot: true, workflows: false, snapshots: true, rbac: false, audit: false },
      },
      {
        role: 'Security SOC Analyst',
        code: 'soc_analyst',
        description: 'Monitors audit streams, brute-force lockouts, RBAC drift, and rollback health.',
        permissions: { overview: true, warroom: true, oms: false, pim: false, tax: false, reconciliation: false, copilot: true, workflows: true, snapshots: true, rbac: true, audit: true },
      },
    ],
    snapshots: [],
  };
}

let state = null;

function loadState() {
  if (state) return state;
  ensureDir(path.dirname(STATE_FILE));
  if (fs.existsSync(STATE_FILE)) {
    try {
      state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
      return state;
    } catch (_) {}
  }
  state = buildDefaultState();
  saveState();
  return state;
}

function saveState() {
  ensureDir(path.dirname(STATE_FILE));
  const tmp = `${STATE_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmp, STATE_FILE);
}

function inferRegionForOrder(order) {
  const country = String(order.shippingAddress?.country || 'India').toLowerCase();
  if (country.includes('india')) return 'IN';
  if (country.includes('united kingdom') || country.includes('uk') || country.includes('england')) return 'UK';
  if (country.includes('uae') || country.includes('emirates') || country.includes('dubai')) return 'AE';
  if (country.includes('united states') || country.includes('usa')) return 'US';
  return 'EU';
}

function chooseWarehouseForRegion(regionCode) {
  const s = loadState();
  const exact = s.warehouses.find((w) => w.region === regionCode && w.status === 'OPERATIONAL');
  if (exact) return exact;
  return s.warehouses[0];
}

async function createSnapshot(label, actorEmail) {
  const s = loadState();
  const allProducts = await dataEngine.products.listAll(500);
  const snap = {
    id: uid('snap'),
    label: label || `Manual Snapshot ${new Date().toLocaleTimeString('en-IN')}`,
    createdAt: new Date().toISOString(),
    actorEmail: actorEmail || 'system',
    productCount: allProducts.length,
    regionCount: s.regions.length,
    workflowCount: s.workflows.length,
    data: {
      products: allProducts.map((p) => ({
        slug: p.slug,
        title: p.title,
        price: p.price,
        quantity: p.quantity,
        featured: Boolean(p.featured),
        badge: p.badge || '',
      })),
      regions: clone(s.regions),
      workflows: clone(s.workflows),
      warehouses: clone(s.warehouses),
    },
  };
  s.snapshots.unshift(snap);
  if (s.snapshots.length > 20) s.snapshots = s.snapshots.slice(0, 20);
  saveState();
  return {
    id: snap.id,
    label: snap.label,
    createdAt: snap.createdAt,
    actorEmail: snap.actorEmail,
    productCount: snap.productCount,
    regionCount: snap.regionCount,
    workflowCount: snap.workflowCount,
  };
}

async function previewRollback(snapshotId) {
  const s = loadState();
  const snap = s.snapshots.find((x) => x.id === snapshotId);
  if (!snap) throw new Error('Snapshot not found');
  const currentProducts = await dataEngine.products.listAll(500);
  let productDiffs = 0;
  for (const sp of snap.data.products) {
    const cur = currentProducts.find((c) => c.slug === sp.slug);
    if (!cur || cur.price !== sp.price || cur.quantity !== sp.quantity || Boolean(cur.featured) !== Boolean(sp.featured) || (cur.badge || '') !== (sp.badge || '')) {
      productDiffs += 1;
    }
  }
  const regionDiffs = JSON.stringify(s.regions) === JSON.stringify(snap.data.regions) ? 0 : 1;
  const workflowDiffs = JSON.stringify(s.workflows) === JSON.stringify(snap.data.workflows) ? 0 : 1;
  return {
    id: snap.id,
    label: snap.label,
    createdAt: snap.createdAt,
    productDiffs,
    regionDiffs,
    workflowDiffs,
    totalDiffs: productDiffs + regionDiffs + workflowDiffs,
  };
}

async function executeRollback(snapshotId) {
  const s = loadState();
  const snap = s.snapshots.find((x) => x.id === snapshotId);
  if (!snap) throw new Error('Snapshot not found');
  let restoredProducts = 0;
  for (const sp of snap.data.products) {
    try {
      await dataEngine.products.update(sp.slug, {
        price: sp.price,
        quantity: sp.quantity,
        featured: sp.featured,
        badge: sp.badge,
      });
      restoredProducts += 1;
    } catch (_) {}
  }
  s.regions = clone(snap.data.regions);
  s.workflows = clone(snap.data.workflows);
  if (snap.data.warehouses) s.warehouses = clone(snap.data.warehouses);
  saveState();
  return { ok: true, restoredProducts, label: snap.label, snapshotId };
}

async function computeReconciliation() {
  const allOrders = await dataEngine.orders.listAll();
  const feeRates = {
    'UPI Instant': 0,
    'Card Vault': 0.024,
    Wallet: 0.005,
    COD: 0.015,
  };
  const gateways = {};
  for (const key of Object.keys(feeRates)) {
    gateways[key] = { gateway: key, orders: 0, grossUsd: 0, feeRatePct: feeRates[key] * 100, feesUsd: 0, netUsd: 0, settledUsd: 0, status: 'MATCHED' };
  }
  for (const o of allOrders) {
    if (o.orderStatus === 'Cancelled') continue;
    const types = o.paymentIntent?.payment_method_types || ['card'];
    let key = 'Card Vault';
    if (types.includes('upi')) key = 'UPI Instant';
    else if (types.includes('wallet')) key = 'Wallet';
    else if (types.includes('cod') || o.paymentIntent?.status === 'Cash on Delivery') key = 'COD';

    const gross = Number((o.paymentIntent?.amount || 0) / 100);
    const fee = gross * feeRates[key];
    const net = gross - fee;
    gateways[key].orders += 1;
    gateways[key].grossUsd += gross;
    gateways[key].feesUsd += fee;
    gateways[key].netUsd += net;
    if (key === 'COD' && o.orderStatus !== 'Completed') {
      gateways[key].status = 'PENDING SETTLEMENT';
    } else {
      gateways[key].settledUsd += net;
    }
  }
  const s = loadState();
  const list = Object.values(gateways);
  const totalGross = list.reduce((a, g) => a + g.grossUsd, 0);
  const totalFees = list.reduce((a, g) => a + g.feesUsd, 0);
  const totalNet = list.reduce((a, g) => a + g.netUsd, 0);
  const totalSettled = list.reduce((a, g) => a + g.settledUsd, 0);
  return {
    gateways: list,
    summary: {
      totalGrossUsd: Math.round(totalGross * 100) / 100,
      totalFeesUsd: Math.round(totalFees * 100) / 100,
      totalNetUsd: Math.round(totalNet * 100) / 100,
      totalSettledUsd: Math.round(totalSettled * 100) / 100,
      varianceUsd: Math.round((totalNet - totalSettled) * 100) / 100,
      ordersCount: allOrders.filter((o) => o.orderStatus !== 'Cancelled').length,
    },
    runs: s.reconciliationRuns.slice(0, 12),
  };
}

async function computeCopilotBrief(promptText = '') {
  const allProducts = await dataEngine.products.listAll(500);
  const allOrders = await dataEngine.orders.listAll();
  const allLogs = await dataEngine.audit.list({ limit: 150 });
  const s = loadState();

  // Compute demand forecast per product
  const forecasts = allProducts
    .map((p) => {
      const qty = Number(p.quantity || 0);
      const dailyVelocity = Math.max(0.08, Number(p.sold || 0) / 90);
      const daysLeft = qty <= 0 ? 0 : Math.round(qty / dailyVelocity);
      const projected30dUnits = Math.max(1, Math.round(dailyVelocity * 30));
      const reorderQty = daysLeft < 30 ? Math.max(5, Math.ceil(projected30dUnits * 1.6 - qty)) : 0;
      const risk = qty === 0 ? 'STOCKOUT' : daysLeft <= 14 ? 'CRITICAL' : daysLeft <= 30 ? 'WATCH' : 'HEALTHY';
      return {
        _id: p._id,
        slug: p.slug,
        title: p.title,
        brand: p.brand,
        sku: p.sku,
        image: p.images?.[0]?.url || '',
        qty,
        sold: p.sold || 0,
        dailyVelocity: Math.round(dailyVelocity * 100) / 100,
        daysToStockout: daysLeft,
        projected30dUnits,
        projected30dRevenueUsd: Math.round(projected30dUnits * Number(p.price || 0)),
        recommendedReorder: reorderQty,
        risk,
      };
    })
    .sort((a, b) => a.daysToStockout - b.daysToStockout);

  // Real-time Anomaly Detection
  const anomalies = [];
  const criticalSkus = forecasts.filter((f) => f.risk === 'STOCKOUT' || f.risk === 'CRITICAL');
  if (criticalSkus.length) {
    anomalies.push({
      id: 'anom_stock',
      severity: 'CRITICAL',
      category: 'INVENTORY',
      title: `${criticalSkus.length} SKU(s) approaching stockout (<14 days)`,
      detail: criticalSkus.slice(0, 3).map((x) => `${x.title} (${x.qty} left)`).join(', '),
      recommendedAction: 'Run PIM Bulk Replenish (+10 units)',
      targetView: 'pim',
    });
  }
  const failAuths = allLogs.filter((l) => ['AUTH_LOGIN_FAILED', 'AUTH_MFA_FAILED', 'AUTH_LOCKED_ATTEMPT', 'AUTH_ACCOUNT_LOCKED'].includes(l.action));
  if (failAuths.length >= 2) {
    anomalies.push({
      id: 'anom_auth',
      severity: failAuths.length >= 5 ? 'CRITICAL' : 'WARN',
      category: 'SECURITY',
      title: `${failAuths.length} failed executive auth/MFA event(s) logged`,
      detail: `Latest from IP ${failAuths[0].ip || 'unknown'} targeting ${failAuths[0].actorEmail}`,
      recommendedAction: 'Inspect Security Audit Stream',
      targetView: 'security',
    });
  }
  const staleOrders = allOrders.filter(
    (o) => !['Completed', 'Cancelled', 'Dispatched'].includes(o.orderStatus) && (Date.now() - new Date(o.createdAt || 0).getTime()) > 48 * 3600 * 1000
  );
  if (staleOrders.length) {
    anomalies.push({
      id: 'anom_sla',
      severity: 'WARN',
      category: 'OMS SLA',
      title: `${staleOrders.length} open order(s) older than 48h SLA`,
      detail: staleOrders.slice(0, 2).map((o) => o.orderNumber).join(', '),
      recommendedAction: 'Open OMS Routing & Expedite',
      targetView: 'oms',
    });
  }
  const vipOrders = allOrders.filter((o) => Number((o.paymentIntent?.amount || 0) / 100) >= 10000 && o.orderStatus !== 'Cancelled');
  if (vipOrders.length) {
    anomalies.push({
      id: 'anom_vip',
      severity: 'INFO',
      category: 'VIP DEMAND',
      title: `${vipOrders.length} ultra-high-value order(s) ≥ $10K`,
      detail: `Recommend Brink’s / Blue Dart Apex armored white-glove confirmation.`,
      recommendedAction: 'Review High-Value Orders',
      targetView: 'orders',
    });
  }

  const totalProjected30dUsd = forecasts.reduce((acc, f) => acc + f.projected30dRevenueUsd, 0);
  const topBrandMap = {};
  for (const p of allProducts) {
    const b = p.brand || 'Other';
    topBrandMap[b] = (topBrandMap[b] || 0) + Number(p.sold || 0) * Number(p.price || 0);
  }
  const topBrand = Object.entries(topBrandMap).sort((a, b) => b[1] - a[1])[0] || ['Rolex', 0];

  // Dynamic NL response engine
  const q = String(promptText || '').toLowerCase();
  let answer = '';
  if (q) {
    if (q.includes('stock') || q.includes('out') || q.includes('reorder') || q.includes('inventory')) {
      const topRisk = forecasts.slice(0, 4);
      answer = `Forecast identifies ${criticalSkus.length} urgent SKUs under 14 days of cover. Priority reorders: ` +
        topRisk.map((r) => `${r.title} (${r.qty} left → order +${r.recommendedReorder || 5} units)`).join('; ') +
        `. I recommend creating a rollback snapshot before running a Bulk PIM restock.`;
    } else if (q.includes('revenue') || q.includes('forecast') || q.includes('sales') || q.includes('30')) {
      answer = `Based on trailing 90-day SKU sell-through across ${allProducts.length} real-brand items, projected 30-day catalog demand is $${totalProjected30dUsd.toLocaleString('en-US')}. Leading maison: ${topBrand[0]} ($${Math.round(topBrand[1]).toLocaleString('en-US')} cumulative catalog GMV).`;
    } else if (q.includes('security') || q.includes('alert') || q.includes('hack') || q.includes('auth') || q.includes('mfa')) {
      answer = `Security posture is ARMED. Observed ${failAuths.length} failed auth/MFA event(s) in the last ${allLogs.length} immutable audit records. Zero password hashes leaked; admin-portal JWT scope & 5-attempt lockout are active.`;
    } else if (q.includes('tax') || q.includes('gst') || q.includes('vat') || q.includes('region')) {
      answer = `All ${s.regions.filter((r) => r.active).length}/${s.regions.length} regional storefronts are active: ` +
        s.regions.map((r) => `${r.code} (${r.taxType} ${r.taxRate}% · ${r.currency})`).join(', ') +
        `. India Flagship (Ahmedabad, GST 18%) leads regional share at ${s.regions[0].sharePct}%.`;
    } else if (q.includes('order') || q.includes('warehouse') || q.includes('oms') || q.includes('route')) {
      answer = `OMS tracks ${allOrders.length} order(s) across ${s.warehouses.length} bonded hubs. ${staleOrders.length} order(s) exceed the 48h SLA window. Use the OMS Auto-Route action to assign optimal regional hubs.`;
    } else {
      answer = `Executive Brief: ${allProducts.length} SKUs active, ${criticalSkus.length} low-stock risks, ${staleOrders.length} SLA alerts, ${failAuths.length} auth warnings, and $${totalProjected30dUsd.toLocaleString('en-US')} projected 30-day demand led by ${topBrand[0]}. Ask about stockouts, revenue forecast, GST/VAT regions, OMS routing, or security anomalies.`;
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    projected30dRevenueUsd: totalProjected30dUsd,
    criticalSkuCount: criticalSkus.length,
    anomalyCount: anomalies.length,
    topBrand: topBrand[0],
    forecasts: forecasts.slice(0, 12),
    anomalies,
    answer,
  };
}

async function runWorkflows() {
  const s = loadState();
  const allProducts = await dataEngine.products.listAll(500);
  const allOrders = await dataEngine.orders.listAll();
  const allLogs = await dataEngine.audit.list({ limit: 150 });
  const results = [];
  const now = new Date().toISOString();

  for (const wf of s.workflows) {
    if (!wf.enabled) continue;
    let hits = 0;
    if (wf.triggerType === 'LOW_STOCK') {
      hits = allProducts.filter((p) => Number(p.quantity) <= Number(wf.threshold || 5)).length;
    } else if (wf.triggerType === 'HIGH_VALUE_ORDER') {
      hits = allOrders.filter((o) => Number((o.paymentIntent?.amount || 0) / 100) >= Number(wf.threshold || 10000) && o.orderStatus !== 'Cancelled').length;
    } else if (wf.triggerType === 'AUTH_ANOMALY') {
      hits = allLogs.filter((l) => ['AUTH_LOGIN_FAILED', 'AUTH_MFA_FAILED', 'AUTH_LOCKED_ATTEMPT'].includes(l.action)).length;
    } else if (wf.triggerType === 'STALE_ORDER') {
      hits = allOrders.filter((o) => !['Completed', 'Cancelled', 'Dispatched'].includes(o.orderStatus) && (Date.now() - new Date(o.createdAt || 0).getTime()) > Number(wf.threshold || 48) * 3600 * 1000).length;
    }
    if (hits > 0) {
      wf.executions += 1;
      wf.lastTriggeredAt = now;
    }
    results.push({ id: wf.id, name: wf.name, triggerType: wf.triggerType, matchedRecords: hits, status: hits > 0 ? 'TRIGGERED' : 'CLEAR' });
  }
  saveState();
  return results;
}

module.exports = {
  loadState,
  saveState,
  uid,
  inferRegionForOrder,
  chooseWarehouseForRegion,
  createSnapshot,
  previewRollback,
  executeRollback,
  computeReconciliation,
  computeCopilotBrief,
  runWorkflows,
};
