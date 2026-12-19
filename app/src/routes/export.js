'use strict';
// GET /api/export (contract §6.16) — "datamu milikmu": one JSON download of the owner's
// complete dataset. No password hashes, no sessions, no other tenants' data.

const express = require('express');
const { db } = require('../db');
const { wrap } = require('../errors');
const { todayJakarta, nowISO } = require('../tz');

const router = express.Router();

router.get('/', wrap(async (req, res) => {
  const ownerId = req.ownerId;

  const owner = await db.one(
    'SELECT id, email, name, business_name, created_at FROM owners WHERE id = ?',
    [ownerId]
  ); // password_hash deliberately excluded
  const settings = (await db.one(
    'SELECT business_name, owner_name, phone, address, bank_account, qris_note FROM settings WHERE owner_id = ?',
    [ownerId]
  )) || {
    business_name: '', owner_name: '', phone: '', address: '', bank_account: '', qris_note: '',
  };
  const items = await db.all(
    'SELECT id, name, quantity_total, price_per_day, status, notes FROM items WHERE owner_id = ? ORDER BY id ASC',
    [ownerId]
  );
  const bookings = await db.all('SELECT * FROM bookings WHERE owner_id = ? ORDER BY id ASC', [ownerId]);
  const paymentsAll = await db.all(
    'SELECT id, booking_id, amount, method, note, paid_at FROM payments WHERE owner_id = ? ORDER BY id ASC',
    [ownerId]
  );

  const today = todayJakarta();
  const paymentsByBooking = new Map();
  for (const p of paymentsAll) {
    if (!paymentsByBooking.has(p.booking_id)) paymentsByBooking.set(p.booking_id, []);
    paymentsByBooking.get(p.booking_id).push({ id: p.id, amount: p.amount, method: p.method, note: p.note, paid_at: p.paid_at });
  }

  const payload = {
    exported_at: nowISO(),
    owner,
    settings,
    items,
    bookings: bookings.map((b) => ({
      id: b.id,
      item_id: b.item_id,
      item_name: b.item_name,
      customer_name: b.customer_name,
      customer_phone: b.customer_phone,
      start_date: b.start_date,
      end_date: b.end_date,
      quantity: b.quantity,
      total_price: b.total_price,
      status: b.status === 'booked' && b.end_date < today ? 'overdue' : b.status,
      payment_status: b.payment_status,
      notes: b.notes,
      payments: paymentsByBooking.get(b.id) || [],
    })),
  };

  res.setHeader('Content-Disposition', `attachment; filename="bukusewa-export-${today}.json"`);
  res.json(payload);
}));

module.exports = router;
