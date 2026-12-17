'use strict';
// GET /api/dashboard (contract §6.15). All "today"/"month" math uses Asia/Jakarta (§8.6).

const express = require('express');
const { db } = require('../db');
const { wrap } = require('../errors');
const { todayJakarta, monthStartOf, monthUTCBounds } = require('../tz');
const { remainingOf } = require('../logic');

const router = express.Router();

router.get('/', wrap((req, res) => {
  const today = todayJakarta();
  const ownerId = req.ownerId;

  // Bookings active today (status='booked', start <= today <= end).
  const todaysRows = db
    .prepare(
      `SELECT b.*,
              COALESCE((SELECT SUM(amount) FROM payments p WHERE p.booking_id = b.id), 0) AS total_paid
         FROM bookings b
        WHERE b.owner_id = ? AND b.status = 'booked' AND b.start_date <= ? AND ? <= b.end_date
     ORDER BY b.start_date ASC, b.id ASC`
    )
    .all(ownerId, today, today);

  const itemsOut = todaysRows.reduce((sum, b) => sum + b.quantity, 0);

  // Unpaid: payment_status != 'lunas' AND status != 'cancelled'.
  const unpaidRows = db
    .prepare(
      `SELECT b.*, 
              COALESCE((SELECT SUM(amount) FROM payments p WHERE p.booking_id = b.id), 0) AS total_paid
         FROM bookings b
        WHERE b.owner_id = ? AND b.payment_status != 'lunas' AND b.status != 'cancelled'`
    )
    .all(ownerId);

  const unpaid = unpaidRows
    .map((b) => ({
      id: b.id,
      customer_name: b.customer_name,
      item_name: b.item_name,
      remaining: remainingOf(b.total_price, b.total_paid),
      payment_status: b.payment_status,
    }))
    .sort((a, z) => z.remaining - a.remaining); // sorted by remaining DESC (§6.15)

  // Revenue: payments whose paid_at (ISO UTC) falls inside the current Jakarta calendar month.
  const { startUTC, endUTC } = monthUTCBounds(monthStartOf(today));
  const revenueThisMonth = db
    .prepare(
      `SELECT COALESCE(SUM(amount), 0) AS t FROM payments
        WHERE owner_id = ? AND paid_at >= ? AND paid_at < ?`
    )
    .get(ownerId, startUTC, endUTC).t;

  res.json({
    today,
    stats: {
      bookings_today: todaysRows.length,
      items_out: itemsOut,
      unpaid_count: unpaid.length,
      unpaid_total_remaining: unpaid.reduce((sum, u) => sum + u.remaining, 0),
      revenue_this_month: revenueThisMonth,
    },
    todays_bookings: todaysRows.map((b) => ({
      id: b.id,
      customer_name: b.customer_name,
      item_name: b.item_name,
      quantity: b.quantity,
      start_date: b.start_date,
      end_date: b.end_date,
      status: b.status,
      payment_status: b.payment_status,
      remaining: remainingOf(b.total_price, b.total_paid),
    })),
    unpaid_bookings: unpaid,
  });
}));

module.exports = router;
