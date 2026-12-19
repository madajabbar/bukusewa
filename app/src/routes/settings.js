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

async function findSettings(ownerId) {
  let row = await db.one('SELECT * FROM settings WHERE owner_id = ?', [ownerId]);
  if (!row) {
    // Defensive: every owner gets a settings row at creation; repair if missing.
    await db.query(
      'INSERT INTO settings (owner_id) VALUES (?) ON CONFLICT (owner_id) DO NOTHING',
      [ownerId]
    );
    row = await db.one('SELECT * FROM settings WHERE owner_id = ?', [ownerId]);
  }
  return row;
}

router.get('/', wrap(async (req, res) => {
  res.json(settingsShape(await findSettings(req.ownerId)));
}));

router.put('/', wrap(async (req, res) => {
  const body = req.body || {};
  const updates = {};
  for (const f of FIELDS) {
    if (body[f] !== undefined) {
      if (typeof body[f] !== 'string') throw validationError(`${f} must be a string`);
      updates[f] = body[f];
    }
  }
  await findSettings(req.ownerId);
  if (Object.keys(updates).length > 0) {
    const sets = Object.keys(updates).map((f) => `${f} = ?`).join(', ');
    await db.query(`UPDATE settings SET ${sets} WHERE owner_id = ?`, [...Object.values(updates), req.ownerId]);
  }
  res.json(settingsShape(await db.one('SELECT * FROM settings WHERE owner_id = ?', [req.ownerId])));
}));

module.exports = router;
