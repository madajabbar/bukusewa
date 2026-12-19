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
  return bcrypt.compareSync(plain, hash);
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

module.exports = { THIRTY_DAYS_MS, SALT_ROUNDS, hashPassword, verifyPassword, createSession, deleteSession, ownerPublic };
