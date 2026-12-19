'use strict';
// /api/bookings + /api/availability + payment endpoints (contract §6.8–6.14).
// The booking conflict-check + INSERT/UPDATE runs inside ONE Postgres transaction
// with the item row locked FOR UPDATE (§5 BINDING, anti-double-booking).

const express = require('express');
const { db, tx } = require('../db');
const { ApiError, wrap } = require('../errors');
const { todayJakarta, nowISO } = require('../tz');
const {
  checkAvailability, assertBookable, recomputeItemStatus, recomputePaymentStatus, remainingOf,
} = require('../logic');
const {
  validationError, isValidDate, requireDate, requireInt, requireNonEmptyString, optionalString, likeEscape,
} = require('../validate');

const router = express.Router();

const BOOKING_STATUSES = ['booked', 'returned', 'cancelled'];
const PAYMENT_STATUSES = ['belum_bayar', 'dp', 'lunas'];
const PAYMENT_METHODS = ['tunai', 'transfer', 'qris'];

// ---------------------------------------------------------------- shaping

function bookingShape(row, today) {
  const status = row.status === 'booked' && row.end_date < today ? 'overdue' : row.status; // §4 derived
  return {
    id: row.id,
    item_id: row.item_id,
    item_name: row.item_name,
    customer_name: row.customer_name,
    customer_phone: row.customer_phone,
    start_date: row.start_date,
    end_date: row.end_date,
    quantity: row.quantity,
    total_price: row.total_price,
    status,
    payment_status: row.payment_status,
    notes: row.notes,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

const TOTAL_PAID_SUBQUERY = "COALESCE((SELECT SUM(amount) FROM payments p WHERE p.booking_id = b.id), 0)";

async function findOwnedBooking(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw new ApiError(404, 'NOT_FOUND', 'Booking not found'); // §8.8
  const row = await db.one('SELECT * FROM bookings WHERE id = ? AND owner_id = ?', [id, req.ownerId]);
  if (!row) throw new ApiError(404, 'NOT_FOUND', 'Booking not found'); // cross-owner -> 404 (§3.4)
  return row;
}

// ------------------------------------------------------- 6.8 GET /bookings
router.get('/', wrap(async (req, res) => {
  const today = todayJakarta();
  const where = ['b.owner_id = ?'];
  const params = [req.ownerId];

  if (req.query.status !== undefined) {
    const status = String(req.query.status);
    if (status === 'overdue') {
      where.push("b.status = 'booked' AND b.end_date < ?");
      params.push(today);
    } else if (status === 'booked') {
      where.push("b.status = 'booked' AND b.end_date >= ?"); // overdue bookings are excluded from 'booked'
      params.push(today);
    } else if (BOOKING_STATUSES.includes(status)) {
      where.push('b.status = ?');
      params.push(status);
    } else {
      throw validationError('status must be one of booked|returned|cancelled|overdue');
    }
  }
  if (req.query.payment_status !== undefined) {
    const ps = String(req.query.payment_status);
    if (!PAYMENT_STATUSES.includes(ps)) {
      throw validationError('payment_status must be one of belum_bayar|dp|lunas');
    }
    where.push('b.payment_status = ?');
    params.push(ps);
  }
  if (req.query.from !== undefined) {
    const from = String(req.query.from);
    if (!isValidDate(from)) throw validationError('from must be a valid date (YYYY-MM-DD)');
    where.push('b.start_date >= ?');
    params.push(from);
  }
  if (req.query.to !== undefined) {
    const to = String(req.query.to);
    if (!isValidDate(to)) throw validationError('to must be a valid date (YYYY-MM-DD)');
    where.push('b.start_date <= ?');
    params.push(to);
  }
  if (req.query.q !== undefined && String(req.query.q).trim() !== '') {
    const q = String(req.query.q).trim();
    where.push("lower(b.customer_name) LIKE ? ESCAPE '\\'");
    params.push(`%${likeEscape(q).toLowerCase()}%`);
  }

  const rows = await db.all(
    `SELECT b.*, ${TOTAL_PAID_SUBQUERY} AS total_paid
       FROM bookings b
      WHERE ${where.join(' AND ')}
   ORDER BY b.start_date DESC, b.id DESC`,
    params
  );

  res.json({ bookings: rows.map((r) => ({ ...bookingShape(r, today), total_paid: r.total_paid })) });
}));

// ------------------------------------------------------ 6.9 POST /bookings
router.post('/', wrap(async (req, res) => {
  const body = req.body || {};
  // Field validation first (400s) — then the transactional availability check + INSERT.
  if (typeof body.item_id !== 'number' || !Number.isInteger(body.item_id)) {
    throw validationError('item_id must be an integer');
  }
  const customerName = requireNonEmptyString(body, 'customer_name', 'customer_name');
  const customerPhone = optionalString(body, 'customer_phone');
  const startDate = requireDate(body, 'start_date', 'start_date');
  const endDate = requireDate(body, 'end_date', 'end_date');
  if (startDate > endDate) throw validationError('start_date must be <= end_date');
  if (typeof body.quantity !== 'number' || !Number.isInteger(body.quantity)) {
    throw validationError('quantity must be an integer');
  }
  const totalPrice = requireInt(body, 'total_price', 'total_price', { min: 0 });
  const notes = optionalString(body, 'notes');

  const today = todayJakarta();
  const created = await tx(async (exec) => {
    // Lock the item row first: concurrent booking requests for the same item
    // serialize here, so the availability check below sees every committed
    // booking and exactly one racer wins the last unit (the other gets 409).
    const item = await exec.one(
      'SELECT * FROM items WHERE id = ? AND owner_id = ? FOR UPDATE',
      [body.item_id, req.ownerId]
    );
    if (!item) throw new ApiError(404, 'NOT_FOUND', 'Item not found');

    // quantity <= 0 -> INSUFFICIENT_STOCK (contract §2 error table, non-date reason);
    // non-integer quantity was already rejected as 400 above.
    const result = await checkAvailability(exec, {
      ownerId: req.ownerId, item, startDate, endDate, quantity: body.quantity,
    });
    assertBookable(result);

    const now = nowISO();
    const inserted = await exec.one(
      `INSERT INTO bookings (owner_id, item_id, item_name, customer_name, customer_phone, start_date, end_date,
                             quantity, total_price, status, payment_status, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'booked', 'belum_bayar', ?, ?, ?) RETURNING id`,
      [req.ownerId, item.id, item.name, customerName, customerPhone, startDate, endDate,
        body.quantity, totalPrice, notes, now, now]
    );
    await recomputeItemStatus(exec, req.ownerId, item.id, today);
    return exec.one('SELECT * FROM bookings WHERE id = ?', [inserted.id]);
  });

  res.status(201).json({ ...bookingShape(created, today), total_paid: 0 });
}));

// --------------------------------------------------- 6.10 GET /bookings/:id
router.get('/:id', wrap(async (req, res) => {
  const booking = await findOwnedBooking(req);
  const payments = await db.all(
    'SELECT id, booking_id, amount, method, note, paid_at FROM payments WHERE booking_id = ? ORDER BY id ASC',
    [booking.id]
  );
  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  res.json({
    booking: bookingShape(booking, todayJakarta()),
    total_paid: totalPaid,
    remaining: remainingOf(booking.total_price, totalPaid),
    payments,
  });
}));

// ------------------------------------------------------ 6.11 PUT /bookings/:id
router.put('/:id', wrap(async (req, res) => {
  const booking = await findOwnedBooking(req);
  const body = req.body || {};
  const today = todayJakarta();

  // --- validate provided fields (400s before touching the DB writes)
  if (body.item_id !== undefined && (typeof body.item_id !== 'number' || !Number.isInteger(body.item_id))) {
    throw validationError('item_id must be an integer');
  }
  if (body.customer_name !== undefined) requireNonEmptyString(body, 'customer_name', 'customer_name');
  if (body.customer_phone !== undefined && body.customer_phone !== null && typeof body.customer_phone !== 'string') {
    throw validationError('customer_phone must be a string');
  }
  if (body.start_date !== undefined) requireDate(body, 'start_date', 'start_date');
  if (body.end_date !== undefined) requireDate(body, 'end_date', 'end_date');
  const effStart = body.start_date !== undefined ? body.start_date : booking.start_date;
  const effEnd = body.end_date !== undefined ? body.end_date : booking.end_date;
  if (effStart > effEnd) throw validationError('start_date must be <= end_date');
  if (body.quantity !== undefined && (typeof body.quantity !== 'number' || !Number.isInteger(body.quantity))) {
    throw validationError('quantity must be an integer');
  }
  if (body.total_price !== undefined) requireInt(body, 'total_price', 'total_price', { min: 0 });
  if (body.notes !== undefined) optionalString(body, 'notes');

  let newStatus = booking.status;
  if (body.status !== undefined) {
    if (body.status === 'overdue') throw validationError("'overdue' is derived and cannot be set"); // §6.11
    if (!BOOKING_STATUSES.includes(body.status)) {
      throw validationError('status must be one of booked|returned|cancelled');
    }
    // Transition rules (§4): booked->returned, booked->cancelled, cancelled->booked,
    // returned->booked. Anything else (except same status) is rejected.
    const from = booking.status;
    const to = body.status;
    const allowed =
      from === to ||
      (from === 'booked' && (to === 'returned' || to === 'cancelled')) ||
      ((from === 'cancelled' || from === 'returned') && to === 'booked');
    if (!allowed) throw validationError(`Cannot change status from '${from}' to '${to}'`);
    newStatus = to;
  }

  const touchesSchedule =
    body.item_id !== undefined || body.start_date !== undefined ||
    body.end_date !== undefined || body.quantity !== undefined;
  const reactivates = newStatus === 'booked' && booking.status !== 'booked';
  const totalPriceChanged = body.total_price !== undefined && body.total_price !== booking.total_price;

  const updated = await tx(async (exec) => {
    const effItemId = body.item_id !== undefined ? body.item_id : booking.item_id;
    const effQuantity = body.quantity !== undefined ? body.quantity : booking.quantity;

    // Lock item rows (old + new, in id order to avoid deadlocks) before the
    // availability check, same anti-double-booking discipline as POST.
    const itemIdsToLock = [...new Set([booking.item_id, effItemId])].sort((a, b) => a - b);
    const lockedItems = new Map();
    for (const itemId of itemIdsToLock) {
      const row = await exec.one(
        'SELECT * FROM items WHERE id = ? AND owner_id = ? FOR UPDATE',
        [itemId, req.ownerId]
      );
      if (row) lockedItems.set(itemId, row);
    }

    if (touchesSchedule || reactivates) {
      const item = lockedItems.get(effItemId);
      if (!item) throw new ApiError(404, 'NOT_FOUND', 'Item not found');
      const result = await checkAvailability(exec, {
        ownerId: req.ownerId,
        item,
        startDate: effStart,
        endDate: effEnd,
        quantity: effQuantity,
        excludeBookingId: booking.id, // a booking never conflicts with itself
      });
      assertBookable(result);
    }

    const now = nowISO();
    await exec.query(
      `UPDATE bookings SET
         item_id = ?, customer_name = ?, customer_phone = ?, start_date = ?, end_date = ?,
         quantity = ?, total_price = ?, status = ?, notes = ?, updated_at = ?
       WHERE id = ? AND owner_id = ?`,
      [
        effItemId,
        body.customer_name !== undefined ? body.customer_name.trim() : booking.customer_name,
        body.customer_phone !== undefined ? body.customer_phone : booking.customer_phone,
        effStart,
        effEnd,
        effQuantity,
        body.total_price !== undefined ? body.total_price : booking.total_price,
        newStatus,
        body.notes !== undefined ? body.notes : booking.notes,
        now,
        booking.id,
        req.ownerId,
      ]
    );

    if (totalPriceChanged) {
      await recomputePaymentStatus(exec, await exec.one('SELECT * FROM bookings WHERE id = ?', [booking.id]));
    }
    // Any write to status/dates/quantity/item recomputes item status (§4) — for both the
    // old and the new item when the item itself changed.
    if (booking.item_id !== effItemId) await recomputeItemStatus(exec, req.ownerId, booking.item_id, today);
    await recomputeItemStatus(exec, req.ownerId, effItemId, today);

    return exec.one('SELECT * FROM bookings WHERE id = ?', [booking.id]);
  });

  const totalPaid = (await db.one(
    'SELECT COALESCE(SUM(amount), 0) AS t FROM payments WHERE booking_id = ?',
    [updated.id]
  )).t;
  res.json({ ...bookingShape(updated, today), total_paid: totalPaid });
}));

// -------------------------------------------------- 6.13 POST /:id/payments
router.post('/:id/payments', wrap(async (req, res) => {
  const booking = await findOwnedBooking(req);
  const body = req.body || {};
  const amount = body.amount;
  if (typeof amount !== 'number' || !Number.isInteger(amount)) {
    throw validationError('amount must be an integer number');
  }
  if (amount <= 0) throw validationError('amount must be > 0');
  if (!PAYMENT_METHODS.includes(body.method)) {
    throw validationError('method must be one of tunai|transfer|qris');
  }
  const note = optionalString(body, 'note');

  const result = await tx(async (exec) => {
    // Lock the booking row so concurrent payments serialize their recompute.
    await exec.one('SELECT id FROM bookings WHERE id = ? FOR UPDATE', [booking.id]);
    const paidAt = nowISO();
    const inserted = await exec.one(
      'INSERT INTO payments (owner_id, booking_id, amount, method, note, paid_at) VALUES (?, ?, ?, ?, ?, ?) RETURNING id',
      [req.ownerId, booking.id, amount, body.method, note, paidAt]
    );
    const totalPaid = await recomputePaymentStatus(exec, booking); // same transaction (§8.2c)
    const payment = await exec.one(
      'SELECT id, booking_id, amount, method, note, paid_at FROM payments WHERE id = ?',
      [inserted.id]
    );
    return { payment, totalPaid };
  });

  res.status(201).json({
    payment: result.payment,
    booking: {
      payment_status: recomputeReadStatus(booking.total_price, result.totalPaid),
      total_paid: result.totalPaid,
      remaining: remainingOf(booking.total_price, result.totalPaid),
    },
  });
}));

function recomputeReadStatus(totalPrice, totalPaid) {
  return totalPaid >= totalPrice ? 'lunas' : totalPaid > 0 ? 'dp' : 'belum_bayar';
}

// -------------------------------------------------- 6.14 DELETE /:id/payments/:pid
router.delete('/:id/payments/:pid', wrap(async (req, res) => {
  const booking = await findOwnedBooking(req);
  const pid = Number(req.params.pid);
  if (!Number.isInteger(pid)) throw new ApiError(404, 'NOT_FOUND', 'Payment not found'); // §8.8
  const payment = await db.one(
    'SELECT * FROM payments WHERE id = ? AND booking_id = ?',
    [pid, booking.id]
  );
  if (!payment) throw new ApiError(404, 'NOT_FOUND', 'Payment not found');

  const result = await tx(async (exec) => {
    await exec.one('SELECT id FROM bookings WHERE id = ? FOR UPDATE', [booking.id]);
    await exec.query('DELETE FROM payments WHERE id = ?', [payment.id]);
    return recomputePaymentStatus(exec, booking); // same transaction (§8.2d)
  });

  res.json({
    ok: true,
    booking: {
      id: booking.id,
      payment_status: recomputeReadStatus(booking.total_price, result),
      total_paid: result,
      remaining: remainingOf(booking.total_price, result),
    },
  });
}));

// ------------------------------------------------- 6.12 GET /api/availability
// Read-only query; mounted by server.js at GET /api/availability.
const availabilityHandler = wrap(async (req, res) => {
  const q = req.query;
  if (q.item_id === undefined || !/^-?\d+$/.test(String(q.item_id))) {
    throw validationError('item_id is required and must be an integer');
  }
  if (q.start_date === undefined || !isValidDate(String(q.start_date))) {
    throw validationError('start_date is required and must be a valid date (YYYY-MM-DD)');
  }
  if (q.end_date === undefined || !isValidDate(String(q.end_date))) {
    throw validationError('end_date is required and must be a valid date (YYYY-MM-DD)');
  }
  const startDate = String(q.start_date);
  const endDate = String(q.end_date);
  if (startDate > endDate) throw validationError('start_date must be <= end_date');

  let quantity = 1;
  if (q.quantity !== undefined) {
    const parsed = Number(q.quantity);
    if (!Number.isInteger(parsed)) throw validationError('quantity must be an integer');
    quantity = parsed;
  }
  let excludeBookingId = null;
  if (q.exclude_booking_id !== undefined) {
    const parsed = Number(q.exclude_booking_id);
    if (!Number.isInteger(parsed)) throw validationError('exclude_booking_id must be an integer');
    excludeBookingId = parsed;
  }

  const item = await db.one(
    'SELECT * FROM items WHERE id = ? AND owner_id = ?',
    [Number(q.item_id), req.ownerId]
  );
  if (!item) throw new ApiError(404, 'NOT_FOUND', 'Item not found');

  const result = await checkAvailability(db, {
    ownerId: req.ownerId, item, startDate, endDate, quantity, excludeBookingId,
  });

  const payload = {
    item_id: item.id,
    start_date: startDate,
    end_date: endDate,
    quantity,
    available: result.available,
    available_quantity: result.available_quantity,
    conflicts: result.conflicts,
  };
  if (!result.available) payload.reason = result.reason; // 'maintenance' mandated by §6.12
  res.json(payload);
});

module.exports = { router, availabilityHandler, bookingShape };
