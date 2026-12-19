'use strict';
// BukuSewa Express app factory (contract §1, IOFI-20261219-10).
// Serves the JSON API under /api/* and the static SPA from ./public (SPA fallback for
// unknown non-API GET routes). No build step, no CORS (same origin).
// Used by server.js (`npm start`, local dev) and api/index.js (Vercel Function).
// Production never auto-seeds and runs no local backup scheduler: data lives
// in Neon Postgres, reached through DATABASE_URL (see src/db.js).

const path = require('node:path');
const express = require('express');

const { db, ROOT } = require('./db');
const { ApiError, wrap, sendError } = require('./errors');
const { authRequired } = require('./middleware');

const authRoutes = require('./routes/auth');
const { googleConfigured } = require('./google');
const itemsRoutes = require('./routes/items');
const bookingsRoutes = require('./routes/bookings');
const dashboardRoutes = require('./routes/dashboard');
const exportRoutes = require('./routes/export');
const settingsRoutes = require('./routes/settings');

const app = express();
app.disable('x-powered-by');

// JSON bodies; > 100 KB is rejected (mapped to 400 VALIDATION_ERROR in the error handler, §8.8).
app.use(express.json({ limit: '100kb' }));

// ------------------------------------------------------------- API routes
const api = express.Router();

// Optional health check (§8.8, exempt from the 18-endpoint budget, unauthenticated).
// Also proves the database answers, so a broken DATABASE_URL fails loudly here.
api.get('/health', wrap(async (req, res) => {
  await db.one('SELECT 1 AS ok');
  res.json({ ok: true });
}));

// Public runtime config for the SPA: the donation button only exists when the
// owner configured DONATION_URL (IOFI-20261219-10 irisan 3), and the Google
// button only when SSO env is configured (IOFI-20261219-SSO). Only a boolean
// flag is exposed — never the client secret or any credential.
api.get('/config', (req, res) => {
  const raw = (process.env.DONATION_URL || '').trim();
  let donationUrl = null;
  if (raw) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') donationUrl = parsed.href;
    } catch { /* invalid env value -> no button */ }
  }
  res.json({ donation_url: donationUrl, google_sso: googleConfigured() });
});

// Public auth endpoints (register, login).
api.use('/auth', authRoutes);

// Everything below requires a valid session token.
api.use(authRequired);
api.use('/items', itemsRoutes.router);
api.use('/bookings', bookingsRoutes.router);
api.get('/availability', bookingsRoutes.availabilityHandler);
api.use('/dashboard', dashboardRoutes);
api.use('/export', exportRoutes);
api.use('/settings', settingsRoutes);

// Unknown /api/* -> uniform 404 JSON, never the SPA fallback (§8.8).
api.use((req, res, next) => next(new ApiError(404, 'NOT_FOUND', 'Route not found')));

app.use('/api', api);

// ------------------------------------------------------- static + SPA fallback
const PUBLIC_DIR = path.join(ROOT, 'public');
app.use(express.static(PUBLIC_DIR));
app.get('*', wrap((req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
}));

// Non-API, non-GET fallthrough -> plain 404.
app.use((req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
});

// ------------------------------------------------------------ error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof ApiError) return sendError(res, err);

  // Body-limit violations are answered as 400 VALIDATION_ERROR (§8.8), not Express's 413.
  if (err.type === 'entity.too.large') {
    return sendError(res, new ApiError(400, 'VALIDATION_ERROR', 'Request body too large'));
  }
  // Malformed JSON -> 400 VALIDATION_ERROR (§8.8).
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400 && 'body' in err)) {
    return sendError(res, new ApiError(400, 'VALIDATION_ERROR', 'Invalid JSON body'));
  }
  console.error('[error]', err);
  return sendError(res, new ApiError(500, 'INTERNAL_ERROR', 'Internal server error'));
});

module.exports = app;
