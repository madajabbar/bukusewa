'use strict';
// POST /api/auth/register, /api/auth/login, /api/auth/logout (contract §6.1–6.3).

const express = require('express');
const { db, tx } = require('../db');
const { ApiError, wrap } = require('../errors');
const { hashPassword, verifyPassword, createSession, deleteSession, ownerPublic } = require('../auth');
const { authRequired, createRateLimiter, LOGIN_WINDOW_MS, LOGIN_MAX_ATTEMPTS, rateLimitError } = require('../middleware');
const { validationError, requireNonEmptyString, isEmail } = require('../validate');
const { nowISO } = require('../tz');

const router = express.Router();

// Rate limiters: login is BINDING (10 attempts / 15 min / IP). Register limiter is the
// recommended-but-not-binding twin — a separate bucket so login testing is unaffected.
const loginLimiter = createRateLimiter({ max: LOGIN_MAX_ATTEMPTS, windowMs: LOGIN_WINDOW_MS });
const registerLimiter = createRateLimiter({ max: LOGIN_MAX_ATTEMPTS, windowMs: LOGIN_WINDOW_MS });

const STARTER_ITEMS = [
  ['Tenda Pesta 4x6 m', 4, 150000],
  ['Kursi Plastik Merah', 100, 3000],
  ['Sound System Portable 10 inch', 1, 250000],
];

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
      await exec.query(
        "INSERT INTO settings (owner_id, business_name, owner_name, phone, address, bank_account, qris_note) VALUES (?, ?, '', '', '', '', '')",
        [ownerId, businessName]
      );
      for (const [name, qty, price] of STARTER_ITEMS) {
        await exec.query(
          `INSERT INTO items (owner_id, name, quantity_total, price_per_day, status, notes, created_at, updated_at)
           VALUES (?, ?, ?, ?, 'available', NULL, ?, ?)`,
          [ownerId, name, qty, price, now, now]
        );
      }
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

// -------------------------------------------------------------- 6.3 logout
router.post('/logout', authRequired, wrap(async (req, res) => {
  await deleteSession(req.token); // idempotent success
  res.json({ ok: true });
}));

module.exports = router;
