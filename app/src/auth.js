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

const insertSessionStmt = db.prepare('INSERT INTO sessions (token, owner_id, created_at) VALUES (?, ?, ?)');

function createSession(ownerId) {
  const token = crypto.randomBytes(32).toString('hex');
  insertSessionStmt.run(token, ownerId, nowISO());
  return token;
}

function deleteSession(token) {
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

function ownerPublic(row) {
  return { id: row.id, email: row.email, name: row.name, business_name: row.business_name };
}

module.exports = { THIRTY_DAYS_MS, SALT_ROUNDS, hashPassword, verifyPassword, createSession, deleteSession, ownerPublic };
