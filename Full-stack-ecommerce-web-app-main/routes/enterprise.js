const express = require('express');
const router = express.Router();
const { requireAdminPortal, getClientIp } = require('../middlewares/adminSecurity');
const dataEngine = require('../services/dataEngine');
const ent = require('../services/enterpriseEngine');

/* ==================== MULTI-REGION & TAX ==================== */
router.get('/admin/enterprise/regions', requireAdminPortal, (req, res) => {
  res.json(ent.loadState().regions);
});

router.put('/admin/enterprise/regions/:code', requireAdminPortal, async (req, res) => {
  try {
    const s = ent.loadState();
    const region = s.regions.find((r) => r.code === req.params.code.toUpperCase());
    if (!region) return res.status(404).json({ err: 'Region not found' });

    await ent.createSnapshot(`Before ${region.code} tax/region update`, req.adminSession.email);
    const { active, taxRate, taxType, taxBreakdown, fxRate, dutyFreeThresholdUsd } = req.body || {};
    if (typeof active === 'boolean') region.active = active;
    if (taxRate !== undefined) region.taxRate = Number(taxRate);
    if (typeof taxType === 'string' && taxType.trim()) region.taxType = taxType.trim();
    if (typeof taxBreakdown === 'string') region.taxBreakdown = taxBreakdown.trim();
    if (fxRate !== undefined && Number(fxRate) > 0) region.fxRate = Number(fxRate);
    if (dutyFreeThresholdUsd !== undefined) region.dutyFreeThresholdUsd = Number(dutyFreeThresholdUsd);
    ent.saveState();

    await dataEngine.audit.log({
      actorEmail: req.adminSession.email,
      actorName: req.adminSession.name,
      ip: getClientIp(req),
      action: 'REGION_TAX_UPDATED',
      target: region.code,
      severity: 'WARN',
      details: `${region.taxType} ${region.taxRate}%, FX=${region.fxRate}, active=${region.active}`,
      requestId: req.requestId,
    });
    res.json(region);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
});

/* ==================== OMS & WAREHOUSE ROUTING ==================== */
router.get('/admin/enterprise/oms', requireAdminPortal, async (req, res) => {
  try {
    const s = ent.loadState();
    const allOrders = await dataEngine.orders.listAll();
    const enriched = allOrders.map((o) => {
      const saved = s.orderRouting[o._id];
      const regionCode = saved?.region || ent.inferRegionForOrder(o);
      const wh = s.warehouses.find((w) => w.id === saved?.warehouseId) || ent.chooseWarehouseForRegion(regionCode);
      return {
        ...o,
        routing: {
          region: regionCode,
          warehouseId: wh.id,
          warehouseName: wh.name,
          courier: saved?.courier || wh.courier,
          slaHours: wh.slaHours,
          mode: saved?.mode || 'AUTO-RECOMMENDED',
          routedAt: saved?.routedAt || null,
        },
      };
    });
    res.json({ warehouses: s.warehouses, orders: enriched });
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

router.post('/admin/enterprise/oms/auto-route', requireAdminPortal, async (req, res) => {
  try {
    const s = ent.loadState();
    const allOrders = await dataEngine.orders.listAll();
    let count = 0;
    for (const o of allOrders) {
      if (o.orderStatus === 'Cancelled') continue;
      const region = ent.inferRegionForOrder(o);
      const wh = ent.chooseWarehouseForRegion(region);
      s.orderRouting[o._id] = {
        region,
        warehouseId: wh.id,
        courier: wh.courier,
        mode: 'AUTO-ROUTED',
        routedAt: new Date().toISOString(),
      };
      count += 1;
    }
    ent.saveState();
    await dataEngine.audit.log({
      actorEmail: req.adminSession.email,
      actorName: req.adminSession.name,
      ip: getClientIp(req),
      action: 'OMS_AUTO_ROUTE_EXECUTED',
      target: 'Global Hubs',
      severity: 'INFO',
      details: `Auto-routed ${count} active order(s) across ${s.warehouses.length} hubs`,
      requestId: req.requestId,
    });
    res.json({ ok: true, routedCount: count });
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

router.put('/admin/enterprise/oms/route/:orderId', requireAdminPortal, async (req, res) => {
  try {
    const s = ent.loadState();
    const { warehouseId } = req.body || {};
    const wh = s.warehouses.find((w) => w.id === warehouseId);
    if (!wh) return res.status(404).json({ err: 'Warehouse not found' });
    s.orderRouting[req.params.orderId] = {
      region: wh.region,
      warehouseId: wh.id,
      courier: wh.courier,
      mode: 'MANUAL OVERRIDE',
      routedAt: new Date().toISOString(),
    };
    ent.saveState();
    await dataEngine.audit.log({
      actorEmail: req.adminSession.email,
      actorName: req.adminSession.name,
      ip: getClientIp(req),
      action: 'OMS_MANUAL_OVERRIDE',
      target: req.params.orderId,
      severity: 'WARN',
      details: `Routed manually to ${wh.id} (${wh.name})`,
      requestId: req.requestId,
    });
    res.json({ ok: true, routing: s.orderRouting[req.params.orderId] });
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
});

/* ==================== PIM BULK OPERATIONS ==================== */
router.post('/admin/enterprise/pim/bulk', requireAdminPortal, async (req, res) => {
  try {
    const { slugs, operation, value } = req.body || {};
    if (!Array.isArray(slugs) || !slugs.length) {
      return res.status(400).json({ err: 'Select at least one SKU for bulk editing.' });
    }
    // Always snapshot before a bulk mutation for 1-click rollback!
    const snap = await ent.createSnapshot(`Pre-Bulk PIM: ${operation} (${slugs.length} SKUs)`, req.adminSession.email);
    let updated = 0;

    for (const slug of slugs) {
      const prod = await dataEngine.products.read(slug);
      if (!prod) continue;
      if (operation === 'price_pct') {
        const pct = Number(value || 0);
        const nextPrice = Math.max(1, Math.round(Number(prod.price) * (1 + pct / 100)));
        await dataEngine.products.update(slug, { price: nextPrice });
      } else if (operation === 'stock_delta') {
        const nextQty = Math.max(0, Number(prod.quantity || 0) + Number(value || 0));
        await dataEngine.products.update(slug, { quantity: nextQty });
      } else if (operation === 'set_featured') {
        await dataEngine.products.update(slug, { featured: Boolean(value) });
      } else if (operation === 'set_badge') {
        await dataEngine.products.update(slug, { badge: String(value || '') });
      } else {
        return res.status(400).json({ err: 'Unsupported bulk operation' });
      }
      updated += 1;
    }

    await dataEngine.audit.log({
      actorEmail: req.adminSession.email,
      actorName: req.adminSession.name,
      ip: getClientIp(req),
      action: 'PIM_BULK_EDIT',
      target: `${updated} SKUs`,
      severity: 'WARN',
      details: `${operation}=${value} (Rollback snapshot ${snap.id} saved)`,
      requestId: req.requestId,
    });
    res.json({ ok: true, updated, snapshotId: snap.id });
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
});

/* ==================== FINANCIAL RECONCILIATION ==================== */
router.get('/admin/enterprise/reconciliation', requireAdminPortal, async (req, res) => {
  try {
    res.json(await ent.computeReconciliation());
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

router.post('/admin/enterprise/reconciliation/run', requireAdminPortal, async (req, res) => {
  try {
    const rec = await ent.computeReconciliation();
    const s = ent.loadState();
    const run = {
      id: ent.uid('rec'),
      runAt: new Date().toISOString(),
      actor: req.adminSession.email,
      status: rec.summary.varianceUsd === 0 ? 'BALANCED' : 'PENDING COD',
      varianceUsd: rec.summary.varianceUsd,
      ordersChecked: rec.summary.ordersCount,
      note: `Checked ${rec.gateways.length} payment rails against ledger.`,
    };
    s.reconciliationRuns.unshift(run);
    s.reconciliationRuns = s.reconciliationRuns.slice(0, 20);
    ent.saveState();

    await dataEngine.audit.log({
      actorEmail: req.adminSession.email,
      actorName: req.adminSession.name,
      ip: getClientIp(req),
      action: 'FINANCE_RECON_RUN',
      target: 'Global Gateways',
      severity: 'INFO',
      details: `${run.status} (orders=${run.ordersChecked}, variance=$${run.varianceUsd})`,
      requestId: req.requestId,
    });
    res.json({ ok: true, run, reconciliation: await ent.computeReconciliation() });
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

/* ==================== AI CO-PILOT & FORECASTING ==================== */
router.get('/admin/enterprise/copilot', requireAdminPortal, async (req, res) => {
  try {
    res.json(await ent.computeCopilotBrief(''));
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

router.post('/admin/enterprise/copilot/ask', requireAdminPortal, async (req, res) => {
  try {
    const brief = await ent.computeCopilotBrief(req.body?.prompt || '');
    res.json(brief);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

/* ==================== NO-CODE WORKFLOW AUTOMATIONS ==================== */
router.get('/admin/enterprise/workflows', requireAdminPortal, (req, res) => {
  res.json(ent.loadState().workflows);
});

router.post('/admin/enterprise/workflows', requireAdminPortal, async (req, res) => {
  try {
    const { name, triggerType, threshold, actionLabel } = req.body || {};
    if (!name || !triggerType) return res.status(400).json({ err: 'Name and trigger type required.' });
    const s = ent.loadState();
    const wf = {
      id: ent.uid('wf'),
      name: String(name).trim(),
      enabled: true,
      triggerType,
      threshold: Number(threshold || 5),
      actionLabel: String(actionLabel || 'Log alert & notify War Room').trim(),
      executions: 0,
      lastTriggeredAt: null,
      createdAt: new Date().toISOString(),
    };
    s.workflows.unshift(wf);
    ent.saveState();
    await dataEngine.audit.log({
      actorEmail: req.adminSession.email,
      actorName: req.adminSession.name,
      ip: getClientIp(req),
      action: 'WORKFLOW_CREATED',
      target: wf.name,
      severity: 'INFO',
      details: `${wf.triggerType} >= ${wf.threshold}`,
      requestId: req.requestId,
    });
    res.status(201).json(wf);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
});

router.put('/admin/enterprise/workflows/:id', requireAdminPortal, async (req, res) => {
  const s = ent.loadState();
  const wf = s.workflows.find((w) => w.id === req.params.id);
  if (!wf) return res.status(404).json({ err: 'Workflow not found' });
  if (typeof req.body?.enabled === 'boolean') wf.enabled = req.body.enabled;
  if (req.body?.threshold !== undefined) wf.threshold = Number(req.body.threshold);
  ent.saveState();
  res.json(wf);
});

router.delete('/admin/enterprise/workflows/:id', requireAdminPortal, (req, res) => {
  const s = ent.loadState();
  s.workflows = s.workflows.filter((w) => w.id !== req.params.id);
  ent.saveState();
  res.json({ ok: true });
});

router.post('/admin/enterprise/workflows/run', requireAdminPortal, async (req, res) => {
  try {
    const results = await ent.runWorkflows();
    const triggered = results.filter((r) => r.status === 'TRIGGERED').length;
    await dataEngine.audit.log({
      actorEmail: req.adminSession.email,
      actorName: req.adminSession.name,
      ip: getClientIp(req),
      action: 'WORKFLOW_ENGINE_RUN',
      target: `${results.length} rules`,
      severity: triggered ? 'WARN' : 'INFO',
      details: `${triggered} rule(s) matched live telemetry`,
      requestId: req.requestId,
    });
    res.json({ ok: true, results });
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

/* ==================== ONE-CLICK ROLLBACK SANDBOX ==================== */
router.get('/admin/enterprise/snapshots', requireAdminPortal, (req, res) => {
  const s = ent.loadState();
  res.json(
    s.snapshots.map((x) => ({
      id: x.id,
      label: x.label,
      createdAt: x.createdAt,
      actorEmail: x.actorEmail,
      productCount: x.productCount,
      regionCount: x.regionCount,
      workflowCount: x.workflowCount,
    }))
  );
});

router.post('/admin/enterprise/snapshots', requireAdminPortal, async (req, res) => {
  const snap = await ent.createSnapshot(req.body?.label, req.adminSession.email);
  await dataEngine.audit.log({
    actorEmail: req.adminSession.email,
    actorName: req.adminSession.name,
    ip: getClientIp(req),
    action: 'SNAPSHOT_CREATED',
    target: snap.id,
    severity: 'INFO',
    details: snap.label,
    requestId: req.requestId,
  });
  res.status(201).json(snap);
});

router.get('/admin/enterprise/snapshots/:id/preview', requireAdminPortal, async (req, res) => {
  try {
    res.json(await ent.previewRollback(req.params.id));
  } catch (err) {
    res.status(404).json({ err: err.message });
  }
});

router.post('/admin/enterprise/snapshots/:id/rollback', requireAdminPortal, async (req, res) => {
  try {
    const result = await ent.executeRollback(req.params.id);
    await dataEngine.audit.log({
      actorEmail: req.adminSession.email,
      actorName: req.adminSession.name,
      ip: getClientIp(req),
      action: 'SANDBOX_ROLLBACK_EXECUTED',
      target: req.params.id,
      severity: 'CRITICAL',
      details: `Restored ${result.restoredProducts} products + regions + workflows from "${result.label}"`,
      requestId: req.requestId,
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
});

/* ==================== GRANULAR RBAC MATRIX ==================== */
router.get('/admin/enterprise/rbac', requireAdminPortal, (req, res) => {
  res.json(ent.loadState().rolesMatrix);
});

router.put('/admin/enterprise/rbac/:code', requireAdminPortal, async (req, res) => {
  const s = ent.loadState();
  const role = s.rolesMatrix.find((r) => r.code === req.params.code);
  if (!role) return res.status(404).json({ err: 'Role not found' });
  if (role.code === 'super_admin') return res.status(400).json({ err: 'Super Admin sovereign permissions cannot be reduced.' });
  const { permissions } = req.body || {};
  if (permissions && typeof permissions === 'object') {
    role.permissions = { ...role.permissions, ...permissions };
    ent.saveState();
    await dataEngine.audit.log({
      actorEmail: req.adminSession.email,
      actorName: req.adminSession.name,
      ip: getClientIp(req),
      action: 'RBAC_POLICY_UPDATED',
      target: role.role,
      severity: 'WARN',
      details: `Updated granular permissions for ${role.code}`,
      requestId: req.requestId,
    });
  }
  res.json(role);
});

/* ==================== LIVE WAR ROOM PULSE ==================== */
router.get('/admin/enterprise/warroom', requireAdminPortal, async (req, res) => {
  try {
    const s = ent.loadState();
    const [overview, copilot, recon, auditLogs] = await Promise.all([
      dataEngine.orders.getExecutiveOverview(),
      ent.computeCopilotBrief(''),
      ent.computeReconciliation(),
      dataEngine.audit.list({ limit: 15 }),
    ]);
    res.json({
      timestamp: new Date().toISOString(),
      overview,
      regions: s.regions,
      warehouses: s.warehouses,
      anomalies: copilot.anomalies,
      projected30dRevenueUsd: copilot.projected30dRevenueUsd,
      reconciliation: recon.summary,
      workflowsActive: s.workflows.filter((w) => w.enabled).length,
      snapshotsCount: s.snapshots.length,
      auditStream: auditLogs,
    });
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

module.exports = router;
