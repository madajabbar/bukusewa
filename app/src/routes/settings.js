'use strict';
// GET/PUT /api/settings (contract §6.17–6.18) — one row per owner.

const express = require('express');
const { db } = require('../db');
const { wrap } = require('../errors');
const { validationError } = require('../validate');

const router = express.Router();

const FIELDS = ['business_name', 'owner_name', 'phone', 'address', 'bank_account', 'qris_note'];

function settingsShape(row) {
  const out = {};
  for (const f of FIELDS) out[f] = row[f];
  return out;
}

function findSettings(ownerId) {
  let row = db.prepare('SELECT * FROM settings WHERE owner_id = ?').get(ownerId);
  if (!row) {
    // Defensive: every owner gets a settings row at creation; repair if missing.
    db.prepare("INSERT INTO settings (owner_id) VALUES (?)").run(ownerId);
    row = db.prepare('SELECT * FROM settings WHERE owner_id = ?').get(ownerId);
  }
  return row;
}

router.get('/', wrap((req, res) => {
  res.json(settingsShape(findSettings(req.ownerId)));
}));

router.put('/', wrap((req, res) => {
  const body = req.body || {};
  const updates = {};
  for (const f of FIELDS) {
    if (body[f] !== undefined) {
      if (typeof body[f] !== 'string') throw validationError(`${f} must be a string`);
      updates[f] = body[f];
    }
  }
  findSettings(req.ownerId);
  if (Object.keys(updates).length > 0) {
    const sets = Object.keys(updates).map((f) => `${f} = ?`).join(', ');
    db.prepare(`UPDATE settings SET ${sets} WHERE owner_id = ?`).run(...Object.values(updates), req.ownerId);
  }
  res.json(settingsShape(db.prepare('SELECT * FROM settings WHERE owner_id = ?').get(req.ownerId)));
}));

module.exports = router;
