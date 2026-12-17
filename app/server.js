'use strict';
// BukuSewa MVP — single Express server on port 3000 (contract §1).
// Serves the JSON API under /api/* and the static SPA from ./public (SPA fallback for
// unknown non-API GET routes). No build step, no CORS (same origin), no HTTPS (§8.7).

const path = require('node:path');
const express = require('express');

const { ROOT } = require('./src/db');
const { ApiError, wrap, sendError } = require('./src/errors');
const { authRequired } = require('./src/middleware');
const { seedIfEmpty } = require('./src/seedData');
const { startBackupScheduler } = require('./src/backup');

const authRoutes = require('./src/routes/auth');
const itemsRoutes = require('./src/routes/items');
const bookingsRoutes = require('./src/routes/bookings');
const dashboardRoutes = require('./src/routes/dashboard');
const exportRoutes = require('./src/routes/export');
const settingsRoutes = require('./src/routes/settings');

const PORT = Number(process.env.PORT) || 3000;

// Auto-seed on first run when the DB is empty (contract §7).
const seeded = seedIfEmpty();
if (seeded.seeded) {
  console.log(`[seed] empty database — seeded demo dataset (owner ${seeded.ownerEmail}, today ${seeded.today})`);
}

const app = express();
app.disable('x-powered-by');

// JSON bodies; > 100 KB is rejected (mapped to 400 VALIDATION_ERROR in the error handler, §8.8).
app.use(express.json({ limit: '100kb' }));

// ------------------------------------------------------------- API routes
const api = express.Router();

// Optional health check (§8.8, exempt from the 18-endpoint budget, unauthenticated).
api.get('/health', (req, res) => res.json({ ok: true }));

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

startBackupScheduler();

app.listen(PORT, () => {
  console.log(`BukuSewa backend listening on http://localhost:${PORT}`);
});
