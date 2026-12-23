const crypto = require('crypto');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { users } = require('../services/dataEngine');

const JWT_SECRET = process.env.JWT_SECRET || 'vespera_atelier_private_vault_key_2026';

let firebaseProjectId = process.env.FIREBASE_PROJECT_ID || 'ecommerce-82d33';
try {
  const keyPath = path.join(__dirname, '..', 'config', 'fbServiceAccountKey.json');
  if (fs.existsSync(keyPath)) {
    const svc = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
    if (svc.project_id) firebaseProjectId = svc.project_id;
  }
} catch (_) {}

let cachedCerts = null;
let certsExpiresAt = 0;

function fetchGoogleCerts() {
  if (cachedCerts && Date.now() < certsExpiresAt) {
    return Promise.resolve(cachedCerts);
  }
  return new Promise((resolve, reject) => {
    https
      .get(
        'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
        (res) => {
          let raw = '';
          res.on('data', (chunk) => (raw += chunk));
          res.on('end', () => {
            try {
              const certs = JSON.parse(raw);
              const cc = res.headers['cache-control'] || '';
              const match = cc.match(/max-age=(\d+)/);
              const maxAgeSec = match ? Number(match[1]) : 3600;
              cachedCerts = certs;
              certsExpiresAt = Date.now() + maxAgeSec * 1000;
              resolve(certs);
            } catch (err) {
              reject(err);
            }
          });
        }
      )
      .on('error', reject);
  });
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(str) {
  let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  return Buffer.from(b64, 'base64').toString('utf8');
}

function signVesperaToken(user) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = base64UrlEncode(
    JSON.stringify({
      _id: user._id,
      email: user.email,
      role: user.role || 'subscriber',
      name: user.name,
      iat: nowSec,
      exp: nowSec + 7 * 24 * 60 * 60,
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

function verifyVesperaToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('Malformed token');
  const [header, payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new Error('Invalid signature');
  }

  const decoded = JSON.parse(base64UrlDecode(payload));
  if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) {
    throw new Error('Token expired');
  }
  return decoded;
}

async function verifyFirebaseIdToken(idToken) {
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) throw new Error('Malformed Firebase token');
  const [headerB64, payloadB64, sigB64] = parts;

  const header = JSON.parse(base64UrlDecode(headerB64));
  const payload = JSON.parse(base64UrlDecode(payloadB64));

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported Firebase token header');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp < nowSec) {
    throw new Error('Firebase token expired');
  }
  if (payload.aud !== firebaseProjectId) {
    throw new Error('Invalid Firebase audience');
  }
  if (payload.iss !== `https://securetoken.google.com/${firebaseProjectId}`) {
    throw new Error('Invalid Firebase issuer');
  }
  if (!payload.sub) {
    throw new Error('Missing Firebase subject');
  }

  const certs = await fetchGoogleCerts();
  const cert = certs[header.kid];
  if (!cert) {
    throw new Error('Unknown Firebase key ID');
  }

  let sigNormal = sigB64.replace(/-/g, '+').replace(/_/g, '/');
  while (sigNormal.length % 4) sigNormal += '=';

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  const valid = verifier.verify(cert, Buffer.from(sigNormal, 'base64'));
  if (!valid) {
    throw new Error('Invalid Firebase token signature');
  }

  return {
    uid: payload.sub,
    email: payload.email,
    name: payload.name || (payload.email ? payload.email.split('@')[0] : 'Client'),
    picture: payload.picture || '',
    provider: 'firebase',
  };
}

exports.signVesperaToken = signVesperaToken;
exports.verifyVesperaToken = verifyVesperaToken;

exports.authCheck = async (req, res, next) => {
  try {
    const rawHeader = req.headers.authtoken || req.headers.authorization || '';
    const token = rawHeader.startsWith('Bearer ') ? rawHeader.slice(7).trim() : rawHeader.trim();

    if (!token) {
      return res.status(401).json({ err: 'Authentication token required' });
    }

    // 1. Try Vespera native HS256 JWT
    try {
      const decoded = verifyVesperaToken(token);
      req.user = {
        _id: decoded._id,
        email: decoded.email,
        name: decoded.name,
        role: decoded.role,
        provider: 'vespera-jwt',
      };
      return next();
    } catch (_) {
      // Fall through to native Firebase RS256 verification
    }

    // 2. Native Firebase RS256 ID token verification (zero SlowBuffer issues on Node 26)
    const firebaseUser = await verifyFirebaseIdToken(token);
    req.user = firebaseUser;
    return next();
  } catch (error) {
    console.error('Auth error:', error.message);
    return res.status(401).json({ err: 'Invalid or expired session. Please sign in again.' });
  }
};

exports.adminCheck = async (req, res, next) => {
  try {
    const { email } = req.user || {};
    if (!email) {
      return res.status(403).json({ err: 'Not authorized to access this resource' });
    }
    const adminUser = await users.findByEmail(email);
    if (!adminUser || adminUser.role !== 'admin') {
      return res.status(403).json({ err: 'Atelier Director privileges required' });
    }
    next();
  } catch (err) {
    return res.status(403).json({ err: 'Authorization failed' });
  }
};
