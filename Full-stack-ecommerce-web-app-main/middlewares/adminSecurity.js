const crypto = require('crypto');

const JWT_SECRET = process.env.JWT_SECRET || 'vespera_atelier_private_vault_key_2026';
const DEFAULT_MFA_PIN = process.env.ADMIN_MFA_PIN || '202601';
const MFA_PIN_HASH = crypto.createHash('sha256').update(`vsp-mfa:${DEFAULT_MFA_PIN}`).digest('hex');

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const attemptStore = new Map();

function b64urlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function b64urlDecode(str) {
  let b64 = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  return Buffer.from(b64, 'base64').toString('utf8');
}

function signScopedToken(payloadObj, ttlSeconds) {
  const header = b64urlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = b64urlEncode(
    JSON.stringify({
      ...payloadObj,
      iat: nowSec,
      exp: nowSec + ttlSeconds,
      jti: crypto.randomBytes(12).toString('hex'),
    })
  );
  const sig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${header}.${payload}.${sig}`;
}

function verifyScopedToken(token, expectedScope) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('Malformed token');
  const [header, payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new Error('Invalid token signature');
  }
  const decoded = JSON.parse(b64urlDecode(payload));
  if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
    throw new Error('Token expired');
  }
  if (expectedScope && decoded.scope !== expectedScope) {
    throw new Error('Insufficient token scope');
  }
  return decoded;
}

function verifyMfaPin(pin) {
  const clean = String(pin || '').trim();
  if (!/^\d{6}$/.test(clean)) return false;
  const hash = crypto.createHash('sha256').update(`vsp-mfa:${clean}`).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(MFA_PIN_HASH, 'hex'));
}

function getAttemptKey(req, email) {
  const ip = (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  return `${ip}::${String(email || '').trim().toLowerCase()}`;
}

function checkLockout(req, email) {
  const key = getAttemptKey(req, email);
  const entry = attemptStore.get(key);
  if (!entry) return { locked: false, remainingMs: 0, attempts: 0 };
  if (entry.lockedUntil && entry.lockedUntil > Date.now()) {
    return {
      locked: true,
      remainingMs: entry.lockedUntil - Date.now(),
      attempts: entry.count,
    };
  }
  if (entry.lockedUntil && entry.lockedUntil <= Date.now()) {
    attemptStore.delete(key);
    return { locked: false, remainingMs: 0, attempts: 0 };
  }
  return { locked: false, remainingMs: 0, attempts: entry.count };
}

function recordFailure(req, email) {
  const key = getAttemptKey(req, email);
  const entry = attemptStore.get(key) || { count: 0, lockedUntil: 0, lastAt: Date.now() };
  entry.count += 1;
  entry.lastAt = Date.now();
  let newlyLocked = false;
  if (entry.count >= MAX_FAILED_ATTEMPTS) {
    entry.lockedUntil = Date.now() + LOCKOUT_MS;
    newlyLocked = true;
  }
  attemptStore.set(key, entry);
  return { count: entry.count, remaining: Math.max(0, MAX_FAILED_ATTEMPTS - entry.count), locked: newlyLocked };
}

function clearFailures(req, email) {
  attemptStore.delete(getAttemptKey(req, email));
}

function getLockoutSummary() {
  const now = Date.now();
  const active = [];
  for (const [key, entry] of attemptStore.entries()) {
    if (entry.lockedUntil && entry.lockedUntil > now) {
      const [ip, email] = key.split('::');
      active.push({
        ip,
        email,
        attempts: entry.count,
        unlocksInSec: Math.ceil((entry.lockedUntil - now) / 1000),
      });
    }
  }
  return active;
}

function requestIdMiddleware(req, res, next) {
  const rid = req.headers['x-request-id'] || `vsp_${crypto.randomBytes(6).toString('hex')}`;
  req.requestId = rid;
  res.setHeader('X-Request-ID', rid);
  next();
}

function requireAdminPortal(req, res, next) {
  try {
    const rawHeader = req.headers.authtoken || req.headers.authorization || '';
    const token = rawHeader.startsWith('Bearer ') ? rawHeader.slice(7).trim() : rawHeader.trim();
    if (!token) {
      return res.status(401).json({ err: 'Executive session token required' });
    }
    const decoded = verifyScopedToken(token, 'admin-portal');
    req.adminSession = decoded;
    req.user = {
      _id: decoded._id,
      email: decoded.email,
      name: decoded.name,
      role: decoded.role,
      provider: 'admin-portal',
    };
    return next();
  } catch (err) {
    return res.status(401).json({ err: 'Executive session invalid or expired. Please complete 2-step sign in.' });
  }
}

function escapeCsvCell(val) {
  let str = val === null || val === undefined ? '' : String(val);
  // Prevent CSV formula injection in Excel/Sheets
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsv(rows, columns) {
  const header = columns.map((c) => escapeCsvCell(c.label)).join(',');
  const lines = rows.map((row) =>
    columns.map((c) => escapeCsvCell(typeof c.value === 'function' ? c.value(row) : row[c.key])).join(',')
  );
  return [header, ...lines].join('\r\n');
}

function getClientIp(req) {
  return (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '127.0.0.1').split(',')[0].trim();
}

module.exports = {
  MAX_FAILED_ATTEMPTS,
  LOCKOUT_MS,
  signChallengeToken: (user) =>
    signScopedToken(
      { _id: user._id, email: user.email, name: user.name, role: user.role, scope: 'admin-mfa-challenge' },
      5 * 60
    ),
  signAdminPortalToken: (user) =>
    signScopedToken(
      { _id: user._id, email: user.email, name: user.name, role: user.role, scope: 'admin-portal' },
      8 * 60 * 60
    ),
  verifyChallengeToken: (token) => verifyScopedToken(token, 'admin-mfa-challenge'),
  verifyAdminPortalToken: (token) => verifyScopedToken(token, 'admin-portal'),
  verifyMfaPin,
  checkLockout,
  recordFailure,
  clearFailures,
  getLockoutSummary,
  requestIdMiddleware,
  requireAdminPortal,
  toCsv,
  getClientIp,
};
