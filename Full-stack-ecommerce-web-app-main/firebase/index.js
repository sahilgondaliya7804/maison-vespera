const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

const keyPath = path.join(__dirname, '..', 'config', 'fbServiceAccountKey.json');

if (!admin.apps.length) {
  try {
    if (fs.existsSync(keyPath)) {
      const serviceAccount = require(keyPath);
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    } else {
      console.warn('Firebase service account key not found; JWT auth active.');
    }
  } catch (err) {
    console.warn('Firebase admin initialization skipped:', err.message);
  }
}

module.exports = admin;
