'use strict';
// POST /api/auth/register, /api/auth/login, /api/auth/logout (contract §6.1–6.3)
// + Google SSO (IOFI-20261219-SSO): GET /google, GET /google/callback,
// POST /google/exchange — all 404 while Google env is unset (dormant).

const express = require('express');
const { db, tx } = require('../db');
const { ApiError, wrap } = require('../errors');
const { hashPassword, verifyPassword, createSession, deleteSession, ownerPublic, seedOwnerDefaults } = require('../auth');
const google = require('../google');
const { authRequired, createRateLimiter, LOGIN_WINDOW_MS, LOGIN_MAX_ATTEMPTS, rateLimitError } = require('../middleware');
const { validationError, requireNonEmptyString, isEmail } = require('../validate');
const { nowISO } = require('../tz');

const router = express.Router();

// Rate limiters: login is BINDING (10 attempts / 15 min / IP). Register limiter is the
// recommended-but-not-binding twin — a separate bucket so login testing is unaffected.
const loginLimiter = createRateLimiter({ max: LOGIN_MAX_ATTEMPTS, windowMs: LOGIN_WINDOW_MS });
const registerLimiter = createRateLimiter({ max: LOGIN_MAX_ATTEMPTS, windowMs: LOGIN_WINDOW_MS });

// ------------------------------------------------------------- 6.1 register
router.post('/register', wrap(async (req, res) => {
  if (!registerLimiter(req).allowed) throw rateLimitError();

  const body = req.body || {};
  const businessName = requireNonEmptyString(body, 'business_name', 'business_name');
  const email = requireNonEmptyString(body, 'email', 'email').toLowerCase();
  if (!isEmail(email)) throw validationError('email is not valid');
  const password = body.password;
  if (typeof password !== 'string' || password.length < 8) {
    throw validationError('password must be at least 8 characters');
  }

  const existing = await db.one('SELECT id FROM owners WHERE email = ?', [email]);
  if (existing) throw new ApiError(409, 'EMAIL_TAKEN', 'Email already registered');

  // One transaction: owner + settings + exactly 3 starter items (contract §3.1, §8.2e).
  const passwordHash = hashPassword(password); // hash before opening the transaction
  let created;
  try {
    created = await tx(async (exec) => {
      const now = nowISO();
      const ownerRow = await exec.one(
        'INSERT INTO owners (email, password_hash, name, business_name, created_at) VALUES (?, ?, ?, ?, ?) RETURNING id',
        [email, passwordHash, '', businessName, now]
      );
      const ownerId = ownerRow.id;
      await seedOwnerDefaults(exec, ownerId, businessName, now);
      const owner = await exec.one('SELECT * FROM owners WHERE id = ?', [ownerId]);
      const token = await createSession(ownerId, exec);
      return { token, owner };
    });
  } catch (err) {
    // Concurrent registration with the same email: unique constraint -> same 409.
    if (err && err.code === '23505') throw new ApiError(409, 'EMAIL_TAKEN', 'Email already registered');
    throw err;
  }

  res.status(201).json({ token: created.token, owner: ownerPublic(created.owner) });
}));

// --------------------------------------------------------------- 6.2 login
router.post('/login', wrap(async (req, res) => {
  if (!loginLimiter(req).allowed) throw rateLimitError();

  const body = req.body || {};
  if (typeof body.email !== 'string' || body.email.trim() === '' || typeof body.password !== 'string') {
    throw validationError('email and password are required');
  }
  const email = body.email.trim().toLowerCase();
  const owner = await db.one('SELECT * FROM owners WHERE email = ?', [email]);
  if (!owner || !verifyPassword(body.password, owner.password_hash)) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Wrong email or password');
  }
  const token = await createSession(owner.id);
  res.json({ token, owner: ownerPublic(owner) });
}));

// ---------------------------------------------------------- Google SSO
// Dormant without GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET: every SSO route
// answers the uniform 404 and password auth is completely unchanged.
function ssoDormant(res) {
  return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
}

router.get('/google', wrap(async (req, res) => {
  if (!google.googleConfigured()) return ssoDormant(res);
  const state = await google.createState();
  res.redirect(302, google.buildAuthUrl(req, state));
}));

router.get('/google/callback', wrap(async (req, res) => {
  if (!google.googleConfigured()) return ssoDormant(res);
  // Errors go back to the SPA in the hash fragment (never sent to a server,
  // never in access logs) as a stable code the login view translates.
  const fail = (code) => res.redirect(302, `/#/login?sso_error=${code}`);
  if (req.query.error) return fail('GOOGLE_AUTH_FAILED');
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  if (!code || !(await google.consumeState(req.query.state))) {
    return fail('GOOGLE_AUTH_FAILED');
  }
  try {
    const profile = await google.fetchGoogleProfile(code, google.redirectUri(req));
    const { owner } = await google.resolveUser(profile);
    const exchange = await google.createExchange(owner.id);
    res.setHeader('Set-Cookie', google.exchangeCookie(exchange, req));
    // No token in the URL: the SPA exchanges the HttpOnly cookie via POST.
    return res.redirect(302, '/#/login?sso=1');
  } catch (err) {
    if (err instanceof ApiError) return fail(err.code);
    throw err;
  }
}));

router.post('/google/exchange', wrap(async (req, res) => {
  if (!google.googleConfigured()) return ssoDormant(res);
  const result = await google.consumeExchange(req);
  res.setHeader('Set-Cookie', google.clearExchangeCookie(req));
  if (!result) throw new ApiError(401, 'UNAUTHORIZED', 'Invalid or expired token');
  res.json(result);
}));

// -------------------------------------------------------------- 6.3 logout
router.post('/logout', authRequired, wrap(async (req, res) => {
  await deleteSession(req.token); // idempotent success
  res.json({ ok: true });
}));

module.exports = router;
