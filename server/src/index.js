/* global process */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import { initSchema } from './db.js';
import { syncFromCloud } from './store.js';
import { seedDatabase } from './seed.js';
import apiRouter from './routes/api.js';
import dotenv from 'dotenv';

dotenv.config();

const PORT = process.env.PORT || 3001;

const app = express();

// ── Security headers ──────────────────────────────────────────────────────────
app.use((_req, res, next) => {
  // Prevent MIME sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');
  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');
  // XSS protection for older browsers
  res.setHeader('X-XSS-Protection', '1; mode=block');
  // Remove fingerprinting header
  res.removeHeader('X-Powered-By');
  next();
});

// ── Simple in-memory rate limiter (no extra dependencies) ─────────────────────
const rateLimitWindows = new Map();

function rateLimit({ windowMs, max, message }) {
  return (req, res, next) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const windowStart = now - windowMs;

    const timestamps = (rateLimitWindows.get(key) || []).filter(
      (t) => t > windowStart
    );
    timestamps.push(now);
    rateLimitWindows.set(key, timestamps);

    if (timestamps.length > max) {
      return res.status(429).json({
        error: message || 'Too many requests. Please slow down.',
      });
    }
    next();
  };
}

// Periodically clear old rate-limit entries to avoid memory leak
setInterval(() => {
  const cutoff = Date.now() - 15 * 60 * 1000; // 15 minutes
  for (const [key, ts] of rateLimitWindows) {
    const fresh = ts.filter((t) => t > cutoff);
    if (fresh.length === 0) rateLimitWindows.delete(key);
    else rateLimitWindows.set(key, fresh);
  }
}, 5 * 60 * 1000); // run every 5 minutes

// Apply rate limiting:
//   - Auth endpoints: 10 requests per 15 minutes (brute-force protection)
//   - All other API routes: 200 requests per minute
app.use(
  '/api/auth',
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 min
    max: 50,
    message: 'Too many login attempts. Please wait 15 minutes before trying again.',
  })
);

app.use(
  '/api',
  rateLimit({
    windowMs: 60 * 1000, // 1 min
    max: 200,
    message: 'Too many requests. Please slow down.',
  })
);

// ── Core middleware ────────────────────────────────────────────────────────────
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '50mb' })); // Increased limit for potential base64 uploads, though we'll use multer

// ── Serve Uploads ──────────────────────────────────────────────────────────────
const uploadsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'ayed-erp-api' });
});

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api', apiRouter);

// ── Global error handler (must be before SPA catch-all) ───────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('[API Error]', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

// ── Serve Frontend in Production ──────────────────────────────────────────────
// When deployed, the built React app (dist/) is served by Express itself.
// This means ZERO CORS issues — everything runs on the same domain.
const distPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'dist');
if (fs.existsSync(distPath)) {
  console.log('📦 Serving frontend from:', distPath);
  app.use(express.static(distPath));
  // SPA fallback: any non-API route returns index.html for React Router
  // Express 5 uses '{*splat}' instead of '*' for catch-all routes
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// ── Boot Server ───────────────────────────────────────────────────────────────
(async () => {
  try {
    await syncFromCloud();
    initSchema();
    seedDatabase();
    
    // ── Start server (only if not imported as module) ─────────────────────────────────
    const PORT = process.env.PORT || 3001;
    
    if (process.argv[1] === fileURLToPath(import.meta.url)) {
      app.listen(PORT, () => {
        console.log(`✅ Ayed ERP API running on http://localhost:${PORT}`);
      });
    }
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
})();

export { app };
