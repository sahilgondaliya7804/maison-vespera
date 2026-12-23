const express = require('express');
const router = express.Router();
const { authCheck, adminCheck } = require('../middlewares/auth');
const {
  signChallengeToken,
  signAdminPortalToken,
  verifyChallengeToken,
  verifyMfaPin,
  checkLockout,
  recordFailure,
  clearFailures,
  getLockoutSummary,
  requireAdminPortal,
  toCsv,
  getClientIp,
  MAX_FAILED_ATTEMPTS,
} = require('../middlewares/adminSecurity');
const {
  orders,
  users,
  products,
  categories,
  subs,
  coupons,
  subscribers,
  audit,
  getMode,
} = require('../services/dataEngine');

/* ==================== 2-STEP EXECUTIVE AUTH ==================== */
router.post('/admin/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  const ip = getClientIp(req);
  const normalized = String(email || '').trim().toLowerCase();

  if (!normalized || !password) {
    return res.status(400).json({ err: 'Executive email and password are required.' });
  }

  const lock = checkLockout(req, normalized);
  if (lock.locked) {
    await audit.log({
      actorEmail: normalized,
      ip,
      action: 'AUTH_LOCKED_ATTEMPT',
      target: 'Admin Portal',
      severity: 'CRITICAL',
      details: `Blocked sign-in during lockout (${Math.ceil(lock.remainingMs / 1000)}s left)`,
      requestId: req.requestId,
    });
    return res.status(429).json({
      err: `Too many failed attempts. Account locked for ${Math.ceil(lock.remainingMs / 60000)} minute(s).`,
      locked: true,
      unlocksInSec: Math.ceil(lock.remainingMs / 1000),
    });
  }

  try {
    const user = await users.authenticate(normalized, password);
    if (!user || user.role !== 'admin' || user.suspended) {
      const fail = recordFailure(req, normalized);
      await audit.log({
        actorEmail: normalized,
        ip,
        action: fail.locked ? 'AUTH_ACCOUNT_LOCKED' : 'AUTH_LOGIN_FAILED',
        target: 'Admin Portal',
        severity: fail.locked ? 'CRITICAL' : 'WARN',
        details: user && user.role !== 'admin'
          ? 'Non-admin privilege escalation attempt rejected'
          : `Invalid executive credentials (attempt ${fail.count}/${MAX_FAILED_ATTEMPTS})`,
        requestId: req.requestId,
      });
      return res.status(fail.locked ? 429 : 401).json({
        err: fail.locked
          ? 'Security lockout activated for 15 minutes after 5 failed attempts.'
          : `Invalid executive credentials. ${fail.remaining} attempt(s) remaining before lockout.`,
        attemptsRemaining: fail.remaining,
        locked: fail.locked,
      });
    }

    const challengeToken = signChallengeToken(user);
    await audit.log({
      actorEmail: user.email,
      actorName: user.name,
      ip,
      action: 'AUTH_STEP1_VERIFIED',
      target: 'Admin MFA Gate',
      severity: 'INFO',
      details: 'Password verified; awaiting 6-digit Executive MFA PIN',
      requestId: req.requestId,
    });
    res.json({
      ok: true,
      mfaRequired: true,
      challengeToken,
      email: user.email,
      name: user.name,
      expiresInSec: 300,
    });
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

router.post('/admin/auth/mfa', async (req, res) => {
  const { challengeToken, pin } = req.body || {};
  const ip = getClientIp(req);
  if (!challengeToken || !pin) {
    return res.status(400).json({ err: 'MFA challenge token and 6-digit PIN are required.' });
  }

  let challenge;
  try {
    challenge = verifyChallengeToken(challengeToken);
  } catch (err) {
    return res.status(401).json({ err: 'MFA challenge expired. Please restart sign-in.' });
  }

  const lock = checkLockout(req, challenge.email);
  if (lock.locked) {
    return res.status(429).json({ err: 'Account locked due to repeated failed attempts.' });
  }

  if (!verifyMfaPin(pin)) {
    const fail = recordFailure(req, challenge.email);
    await audit.log({
      actorEmail: challenge.email,
      actorName: challenge.name,
      ip,
      action: fail.locked ? 'AUTH_MFA_LOCKED' : 'AUTH_MFA_FAILED',
      target: 'Admin MFA Gate',
      severity: fail.locked ? 'CRITICAL' : 'WARN',
      details: `Invalid 6-digit security PIN (attempt ${fail.count}/${MAX_FAILED_ATTEMPTS})`,
      requestId: req.requestId,
    });
    return res.status(fail.locked ? 429 : 401).json({
      err: fail.locked
        ? 'Security lockout activated for 15 minutes.'
        : `Invalid 6-digit MFA PIN. ${fail.remaining} attempt(s) left.`,
      attemptsRemaining: fail.remaining,
    });
  }

  clearFailures(req, challenge.email);
  const user = await users.findByEmail(challenge.email);
  if (!user || user.role !== 'admin' || user.suspended) {
    return res.status(403).json({ err: 'Executive privileges revoked.' });
  }

  const token = signAdminPortalToken(user);
  await audit.log({
    actorEmail: user.email,
    actorName: user.name,
    ip,
    action: 'AUTH_SESSION_ISSUED',
    target: 'Admin Portal',
    severity: 'INFO',
    details: '2-step authentication passed; 8h admin-portal JWT issued',
    requestId: req.requestId,
  });

  res.json({
    ok: true,
    token,
    expiresInSec: 8 * 60 * 60,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      tier: user.tier,
      phone: user.phone,
    },
  });
});

router.post('/admin/auth/logout', requireAdminPortal, async (req, res) => {
  await audit.log({
    actorEmail: req.adminSession.email,
    actorName: req.adminSession.name,
    ip: getClientIp(req),
    action: 'AUTH_LOGOUT',
    target: 'Admin Portal',
    severity: 'INFO',
    details: 'Executive session ended cleanly',
    requestId: req.requestId,
  });
  res.json({ ok: true });
});

router.get('/admin/auth/session', requireAdminPortal, async (req, res) => {
  const user = await users.findByEmail(req.adminSession.email);
  if (!user || user.role !== 'admin' || user.suspended) {
    return res.status(403).json({ err: 'Session revoked' });
  }
  res.json({
    ok: true,
    exp: req.adminSession.exp,
    scope: req.adminSession.scope,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      tier: user.tier,
      phone: user.phone,
    },
  });
});

/* ==================== ADMIN PROFILE & PASSWORD ==================== */
router.get('/admin/profile', requireAdminPortal, async (req, res) => {
  try {
    const user = await users.findByEmail(req.adminSession.email);
    if (!user) return res.status(404).json({ err: 'Admin profile not found' });
    const recentLogs = await audit.list({ search: req.adminSession.email, limit: 15 });
    res.json({
      user,
      session: {
        scope: req.adminSession.scope,
        iat: req.adminSession.iat,
        exp: req.adminSession.exp,
      },
      recentLogs,
    });
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

router.put('/admin/profile', requireAdminPortal, async (req, res) => {
  try {
    const { name, phone, tier, address } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ err: 'Executive name is required.' });
    }
    const existing = await users.findByEmail(req.adminSession.email);
    if (!existing) return res.status(404).json({ err: 'Admin profile not found' });

    const nextAddress = {
      ...(existing.address || {}),
      ...(address || {}),
      name: String(name).trim(),
      email: existing.email,
      number: phone !== undefined ? String(phone).trim() : (existing.phone || ''),
    };
    const updated = await users.updateProfile(existing.email, {
      name: String(name).trim(),
      phone: phone !== undefined ? String(phone).trim() : existing.phone,
      address: nextAddress,
    });
    if (tier && String(tier).trim()) {
      await users.updateAdminControls(existing._id, { tier: String(tier).trim() }, existing.email);
      updated.tier = String(tier).trim();
    }
    await audit.log({
      actorEmail: existing.email,
      actorName: updated.name,
      ip: getClientIp(req),
      action: 'PROFILE_UPDATED',
      target: existing.email,
      severity: 'INFO',
      details: `Updated executive profile (${updated.name}, ${updated.tier || 'Atelier Director'})`,
      requestId: req.requestId,
    });
    res.json({ ok: true, user: updated });
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
});

router.put('/admin/profile/password', requireAdminPortal, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ err: 'Current password and new password are required.' });
    }
    if (String(newPassword).length < 8) {
      return res.status(400).json({ err: 'New password must be at least 8 characters.' });
    }
    const verified = await users.authenticate(req.adminSession.email, currentPassword);
    if (!verified) {
      await audit.log({
        actorEmail: req.adminSession.email,
        actorName: req.adminSession.name,
        ip: getClientIp(req),
        action: 'PASSWORD_CHANGE_FAILED',
        target: req.adminSession.email,
        severity: 'WARN',
        details: 'Incorrect current master password supplied',
        requestId: req.requestId,
      });
      return res.status(401).json({ err: 'Current password is incorrect.' });
    }
    await users.updatePassword(req.adminSession.email, newPassword);
    await audit.log({
      actorEmail: req.adminSession.email,
      actorName: verified.name,
      ip: getClientIp(req),
      action: 'PASSWORD_CHANGED',
      target: req.adminSession.email,
      severity: 'WARN',
      details: 'Master executive password rotated successfully',
      requestId: req.requestId,
    });
    res.json({ ok: true, message: 'Master password updated securely.' });
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
});

/* ==================== EXECUTIVE DATA & OPERATIONS ==================== */
router.get('/admin/overview', requireAdminPortal, async (req, res) => {
  try {
    const data = await orders.getExecutiveOverview();
    res.json(data);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

router.get('/admin/analytics', requireAdminPortal, async (req, res) => {
  try {
    const metrics = await orders.getExecutiveOverview();
    res.json(metrics);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

router.get('/admin/orders', requireAdminPortal, async (req, res) => {
  try {
    const allOrders = await orders.listAll();
    res.json(allOrders);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

router.put('/admin/order-status', requireAdminPortal, async (req, res) => {
  try {
    const { orderId, orderStatus, note } = req.body || {};
    const updated = await orders.updateStatus(orderId, orderStatus);
    if (!updated) return res.status(404).json({ err: 'Order not found' });
    await audit.log({
      actorEmail: req.adminSession.email,
      actorName: req.adminSession.name,
      ip: getClientIp(req),
      action: 'ORDER_STATUS_UPDATED',
      target: updated.orderNumber || orderId,
      severity: orderStatus === 'Cancelled' ? 'WARN' : 'INFO',
      details: `Transitioned to ${orderStatus}${note ? ` — ${note}` : ''}`,
      requestId: req.requestId,
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
});

router.get('/admin/customers', requireAdminPortal, async (req, res) => {
  try {
    const [allUsers, allOrders] = await Promise.all([users.listAll(), orders.listAll()]);
    const enriched = allUsers.map((u) => {
      const userOrders = allOrders.filter(
        (o) =>
          (o.orderdBy?._id || o.orderdBy) === u._id ||
          (o.shippingAddress?.email || '').toLowerCase() === (u.email || '').toLowerCase()
      );
      const totalSpend = userOrders
        .filter((o) => o.orderStatus !== 'Cancelled')
        .reduce((s, o) => s + Number((o.paymentIntent?.amount || 0) / 100), 0);
      return {
        ...u,
        orderCount: userOrders.length,
        totalSpend,
        savedAddressesCount: (u.savedAddresses || []).length,
        savedPaymentMethodsCount: (u.savedPaymentMethods || []).length,
      };
    });
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

router.put('/admin/customers/:id', requireAdminPortal, async (req, res) => {
  try {
    const { role, tier, suspended } = req.body || {};
    const updated = await users.updateAdminControls(
      req.params.id,
      { role, tier, suspended },
      req.adminSession.email
    );
    await audit.log({
      actorEmail: req.adminSession.email,
      actorName: req.adminSession.name,
      ip: getClientIp(req),
      action: 'CUSTOMER_ACCESS_UPDATED',
      target: updated.email,
      severity: role === 'admin' || suspended ? 'WARN' : 'INFO',
      details: `role=${updated.role}, tier=${updated.tier}, suspended=${Boolean(updated.suspended)}`,
      requestId: req.requestId,
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
});

router.get('/admin/emails', requireAdminPortal, async (req, res) => {
  try {
    res.json(await orders.listAllEmails());
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

router.get('/admin/subscribers', requireAdminPortal, async (req, res) => {
  try {
    res.json(await subscribers.list());
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

router.get('/admin/audit-logs', requireAdminPortal, async (req, res) => {
  try {
    const logs = await audit.list({
      severity: req.query.severity,
      search: req.query.search,
      limit: req.query.limit || 200,
    });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

router.post('/admin/audit-logs', requireAdminPortal, async (req, res) => {
  try {
    const { action, target, severity, details } = req.body || {};
    const entry = await audit.log({
      actorEmail: req.adminSession.email,
      actorName: req.adminSession.name,
      ip: getClientIp(req),
      action: action || 'ADMIN_ACTION',
      target: target || '',
      severity: severity || 'INFO',
      details: details || '',
      requestId: req.requestId,
    });
    res.json(entry);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
});

router.get('/admin/security-status', requireAdminPortal, async (req, res) => {
  const mem = process.memoryUsage();
  res.json({
    engine: getMode(),
    nodeVersion: process.version,
    uptimeSec: Math.round(process.uptime()),
    memoryMb: Math.round(mem.rss / 1024 / 1024),
    activeLockouts: getLockoutSummary(),
    controls: [
      { id: 'mfa', label: '2-Step Executive MFA Gate', status: 'ENFORCED', detail: 'HS256 challenge (5m) + 6-digit PIN verification' },
      { id: 'scope', label: 'Isolated Admin Token Scope', status: 'ENFORCED', detail: 'scope: admin-portal (8h expiry, storefront tokens rejected)' },
      { id: 'bruteforce', label: 'Brute-Force Rate Lockout', status: 'ENFORCED', detail: '5 failed attempts trigger 15-minute IP+Email lock' },
      { id: 'cors', label: 'Origin Allowlist CORS', status: 'ENFORCED', detail: 'Restricted to localhost:8000 & localhost:8001' },
      { id: 'audit', label: 'Immutable Operations Audit Log', status: 'ACTIVE', detail: 'Captures actor, IP, request ID, severity & mutation details' },
      { id: 'csv', label: 'CSV Formula-Injection Shield', status: 'ENFORCED', detail: 'Sanitizes =, +, -, @ cells before export' },
    ],
    rbacMatrix: [
      { capability: 'View Executive KPIs & Analytics', admin: true, subscriber: false },
      { capability: 'Fulfill / Cancel Orders', admin: true, subscriber: false },
      { capability: 'Create / Edit / Delete Products', admin: true, subscriber: false },
      { capability: 'Manage Taxonomy & Coupons', admin: true, subscriber: false },
      { capability: 'Modify Roles & Suspend Accounts', admin: true, subscriber: false },
      { capability: 'Inspect Global Emails & Audit Logs', admin: true, subscriber: false },
      { capability: 'Browse Storefront & Checkout', admin: true, subscriber: true },
    ],
  });
});

router.get('/admin/export/:entity', requireAdminPortal, async (req, res) => {
  try {
    const entity = req.params.entity;
    let csv = '';
    if (entity === 'orders') {
      const list = await orders.listAll();
      csv = toCsv(list, [
        { label: 'Order #', key: 'orderNumber' },
        { label: 'Status', key: 'orderStatus' },
        { label: 'Customer', value: (r) => r.shippingAddress?.name || '' },
        { label: 'Email', value: (r) => r.shippingAddress?.email || '' },
        { label: 'City', value: (r) => r.shippingAddress?.city || '' },
        { label: 'Amount USD', value: (r) => ((r.paymentIntent?.amount || 0) / 100).toFixed(2) },
        { label: 'Method', value: (r) => (r.paymentIntent?.payment_method_types || ['card']).join('|') },
        { label: 'Coupon', key: 'couponCode' },
        { label: 'Created At', key: 'createdAt' },
      ]);
    } else if (entity === 'products') {
      const list = await products.listAll(500);
      csv = toCsv(list, [
        { label: 'SKU', key: 'sku' },
        { label: 'Title', key: 'title' },
        { label: 'Brand', key: 'brand' },
        { label: 'Gender', key: 'gender' },
        { label: 'Section', key: 'section' },
        { label: 'Price USD', key: 'price' },
        { label: 'Stock Qty', key: 'quantity' },
        { label: 'Sold', key: 'sold' },
        { label: 'Featured', key: 'featured' },
      ]);
    } else if (entity === 'customers') {
      const list = await users.listAll();
      csv = toCsv(list, [
        { label: 'Name', key: 'name' },
        { label: 'Email', key: 'email' },
        { label: 'Role', key: 'role' },
        { label: 'Tier', key: 'tier' },
        { label: 'Phone', key: 'phone' },
        { label: 'Suspended', value: (r) => Boolean(r.suspended) },
        { label: 'Joined', key: 'createdAt' },
      ]);
    } else if (entity === 'audit-logs') {
      const list = await audit.list({ limit: 500 });
      csv = toCsv(list, [
        { label: 'Timestamp', key: 'timestamp' },
        { label: 'Severity', key: 'severity' },
        { label: 'Action', key: 'action' },
        { label: 'Actor Email', key: 'actorEmail' },
        { label: 'IP', key: 'ip' },
        { label: 'Target', key: 'target' },
        { label: 'Details', key: 'details' },
        { label: 'Request ID', key: 'requestId' },
      ]);
    } else if (entity === 'subscribers') {
      const list = await subscribers.list();
      csv = toCsv(list, [
        { label: 'Email', key: 'email' },
        { label: 'Joined At', key: 'joinedAt' },
      ]);
    } else {
      return res.status(400).json({ err: 'Unknown export entity' });
    }

    await audit.log({
      actorEmail: req.adminSession.email,
      actorName: req.adminSession.name,
      ip: getClientIp(req),
      action: 'CSV_EXPORT_DOWNLOADED',
      target: entity,
      severity: 'INFO',
      details: `Exported ${entity}.csv`,
      requestId: req.requestId,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="vespera-${entity}-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
});

/* ==================== PUBLIC NEWSLETTER & HEALTH ==================== */
router.post('/newsletter', async (req, res) => {
  try {
    const result = await subscribers.add(req.body.email);
    res.json(result);
  } catch (err) {
    res.status(400).json({ err: err.message });
  }
});

router.get('/health', (req, res) => {
  res.json({ ok: true, service: 'Maison Vespera API', engine: getMode(), requestId: req.requestId });
});

module.exports = router;
