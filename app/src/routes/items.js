'use strict';
// /api/items — owner-scoped CRUD (contract §6.4–6.7).

const express = require('express');
const { db } = require('../db');
const { ApiError, wrap } = require('../errors');
const { validationError, requireInt, requireNonEmptyString, optionalString, likeEscape } = require('../validate');
const { nowISO } = require('../tz');

const router = express.Router();

function itemShape(row) {
  return {
    id: row.id,
    name: row.name,
    quantity_total: row.quantity_total,
    price_per_day: row.price_per_day,
    status: row.status,
    notes: row.notes,
  };
}

async function findOwnedItem(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw new ApiError(404, 'NOT_FOUND', 'Item not found'); // §8.8 non-integer :id -> 404
  const row = await db.one('SELECT * FROM items WHERE id = ? AND owner_id = ?', [id, req.ownerId]);
  if (!row) throw new ApiError(404, 'NOT_FOUND', 'Item not found'); // cross-owner -> 404, never 403 (§3.4)
  return row;
}

// ----------------------------------------------------------------- 6.4 list
router.get('/', wrap(async (req, res) => {
  const where = ['owner_id = ?'];
  const params = [req.ownerId];

  if (req.query.status !== undefined) {
    const status = String(req.query.status);
    if (!['available', 'rented_out', 'maintenance'].includes(status)) {
      throw validationError('status must be one of available|rented_out|maintenance');
    }
    where.push('status = ?');
    params.push(status);
  }
  if (req.query.q !== undefined && String(req.query.q).trim() !== '') {
    const q = String(req.query.q).trim();
    where.push("lower(name) LIKE ? ESCAPE '\\'");
    params.push(`%${likeEscape(q).toLowerCase()}%`);
  }

  const rows = await db.all(`SELECT * FROM items WHERE ${where.join(' AND ')} ORDER BY id ASC`, params);
  res.json({ items: rows.map(itemShape) });
}));

// ---------------------------------------------------------------- 6.5 create
router.post('/', wrap(async (req, res) => {
  const body = req.body || {};
  const name = requireNonEmptyString(body, 'name', 'name');
  const quantityTotal = requireInt(body, 'quantity_total', 'quantity_total', { min: 1 });
  const pricePerDay = requireInt(body, 'price_per_day', 'price_per_day', { min: 0 });
  const notes = optionalString(body, 'notes');

  const now = nowISO();
  const inserted = await db.one(
    `INSERT INTO items (owner_id, name, quantity_total, price_per_day, status, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'available', ?, ?, ?) RETURNING id`,
    [req.ownerId, name, quantityTotal, pricePerDay, notes, now, now]
  );
  const row = await db.one('SELECT * FROM items WHERE id = ?', [inserted.id]);
  res.status(201).json(itemShape(row));
}));

// ---------------------------------------------------------------- 6.6 update
router.put('/:id', wrap(async (req, res) => {
  const item = await findOwnedItem(req);
  const body = req.body || {};

  const next = {
    name: item.name,
    quantity_total: item.quantity_total,
    price_per_day: item.price_per_day,
    status: item.status,
    notes: item.notes,
  };
  if (body.name !== undefined) next.name = requireNonEmptyString(body, 'name', 'name');
  if (body.quantity_total !== undefined) {
    next.quantity_total = requireInt(body, 'quantity_total', 'quantity_total', { min: 1 });
  }
  if (body.price_per_day !== undefined) {
    next.price_per_day = requireInt(body, 'price_per_day', 'price_per_day', { min: 0 });
  }
  if (body.notes !== undefined) next.notes = optionalString(body, 'notes');
  if (body.status !== undefined) {
    // rented_out is server-managed (§6.6); unknown enum values are rejected.
    if (body.status === 'rented_out') {
      throw validationError("status 'rented_out' is server-managed and cannot be set directly");
    }
    if (!['available', 'maintenance'].includes(body.status)) {
      throw validationError('status must be one of available|maintenance');
    }
    next.status = body.status;
  }

  await db.query(
    `UPDATE items SET name = ?, quantity_total = ?, price_per_day = ?, status = ?, notes = ?, updated_at = ?
      WHERE id = ? AND owner_id = ?`,
    [next.name, next.quantity_total, next.price_per_day, next.status, next.notes, nowISO(), item.id, req.ownerId]
  );

  res.json(itemShape(await db.one('SELECT * FROM items WHERE id = ?', [item.id])));
}));

// ---------------------------------------------------------------- 6.7 delete
router.delete('/:id', wrap(async (req, res) => {
  const item = await findOwnedItem(req);
  const active = (await db.one(
    "SELECT COUNT(*) AS n FROM bookings WHERE owner_id = ? AND item_id = ? AND status = 'booked'",
    [req.ownerId, item.id]
  )).n;
  if (active > 0) {
    throw new ApiError(409, 'ITEM_HAS_ACTIVE_BOOKINGS', 'Item still has active bookings');
  }
  // Historical (returned/cancelled) bookings keep item_name and an inert item_id
  // (bookings.item_id deliberately has no FK; see db.js).
  await db.query('DELETE FROM items WHERE id = ? AND owner_id = ?', [item.id, req.ownerId]);
  res.json({ ok: true });
}));

module.exports = { router, itemShape };
