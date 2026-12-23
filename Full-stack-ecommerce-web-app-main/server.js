const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const { initDatabase } = require('./services/dataEngine');
const { requestIdMiddleware } = require('./middlewares/adminSecurity');

const app = express();

// Security & request middleware (allow Google/Firebase OAuth popups cleanly)
app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: false,
  })
);
app.use(requestIdMiddleware);
app.use(morgan('dev'));
app.use(bodyParser.json({ limit: '15mb' }));
const ALLOWED_ORIGINS = new Set([
  'http://localhost:8000',
  'http://127.0.0.1:8000',
  'http://localhost:8001',
  'http://127.0.0.1:8001',
  'http://localhost:3000',
]);
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || ALLOWED_ORIGINS.has(origin)) return cb(null, true);
      return cb(new Error('Origin blocked by Vespera CORS policy'));
    },
    allowedHeaders: ['Content-Type', 'Authorization', 'authtoken', 'X-Request-ID'],
    exposedHeaders: ['X-Request-ID'],
    credentials: true,
  })
);

// Serve uploaded media
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Route Middlewares
fs.readdirSync(path.join(__dirname, 'routes')).forEach((file) => {
  if (file.endsWith('.js')) {
    app.use('/api', require(path.join(__dirname, 'routes', file)));
  }
});

// Serve built React client in production
const clientBuildPath = path.join(__dirname, 'client', 'build');
if (fs.existsSync(clientBuildPath)) {
  app.use(express.static(clientBuildPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientBuildPath, 'index.html'));
  });
}

// Global error fallback
app.use((err, req, res, next) => {
  console.error('Unhandled API error:', err);
  res.status(err.status || 500).json({ err: err.message || 'Internal server error' });
});

const port = process.env.PORT || 8000;

initDatabase()
  .then(({ mode }) => {
    app.listen(port, () => {
      console.log(`Maison Vespera Server running on port ${port} [engine: ${mode}]`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
