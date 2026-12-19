'use strict';
// Sessions & auth (contract §3): opaque random tokens, 30-day expiry, bcryptjs hashing.

const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const { db } = require('./db');
const { nowISO } = require('./tz');

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const SALT_ROUNDS = 10;

function hashPassword(plain) {
  return bcrypt.hashSync(plain, bcrypt.genSaltSync(SALT_ROUNDS));
}

function verifyPassword(plain, hash) {
  // Google-only owners have password_hash NULL (IOFI-20261219-SSO): password
  // login must fail exactly like wrong credentials, never throw/leak method.
  if (!hash) return false;
  return bcrypt.compareSync(plain, hash);
}

// Starter inventory every new owner gets (contract §3.1), shared by password
// registration and first-time Google SSO sign-in.
const STARTER_ITEMS = [
  ['Tenda Pesta 4x6 m', 4, 150000],
  ['Kursi Plastik Merah', 100, 3000],
  ['Sound System Portable 10 inch', 1, 250000],
];

// Settings row + starter items for a freshly created owner, inside the
// caller's transaction (`exec`).
async function seedOwnerDefaults(exec, ownerId, businessName, now) {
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
}

// `exec` lets registration create the session inside its transaction.
async function createSession(ownerId, exec = db) {
  const token = crypto.randomBytes(32).toString('hex');
  await exec.query('INSERT INTO sessions (token, owner_id, created_at) VALUES (?, ?, ?)', [
    token, ownerId, nowISO(),
  ]);
  return token;
}

async function deleteSession(token) {
  await db.query('DELETE FROM sessions WHERE token = ?', [token]);
}

function ownerPublic(row) {
  return { id: row.id, email: row.email, name: row.name, business_name: row.business_name };
}

module.exports = { THIRTY_DAYS_MS, SALT_ROUNDS, hashPassword, verifyPassword, createSession, deleteSession, ownerPublic, STARTER_ITEMS, seedOwnerDefaults };
