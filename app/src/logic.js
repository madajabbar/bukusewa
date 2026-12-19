'use strict';
// Domain logic: availability/conflict rule (§5), item status recompute (§4), payment status recompute (§4).
// All functions are async (Postgres). Pass the transaction executor as the
// first argument so reads/writes join the caller's transaction; the pool
// executor is the default for read-only callers.

const { db } = require('./db');
const { todayJakarta, nowISO } = require('./tz');
const { ApiError } = require('./errors');

// ---------------------------------------------------------------- availability

// Overlap rule (contract §5): [s1,e1] and [s2,e2] overlap iff s1 <= e2 AND s2 <= e1
// (inclusive on BOTH ends; string comparison on YYYY-MM-DD).
function rangesOverlap(s1, e1, s2, e2) {
  return s1 <= e2 && s2 <= e1;
}

// Compute the availability of an item for a range + quantity, per contract §5.
// `item` must be an items row. Returns:
//   { available: true,  available_quantity, conflicts: [] }
//   { available: false, available_quantity, conflicts: [...], reason: 'maintenance' | 'insufficient_stock' | 'conflict' }
// NOTE: performs reads only — the caller (POST/PUT booking) is responsible for
// running it inside the same transaction as the INSERT/UPDATE, after locking
// the item row (SELECT ... FOR UPDATE), so two concurrent requests for the
// last unit cannot both pass (contract §5 BINDING, IOFI-20261219-10).
async function checkAvailability(exec, { ownerId, item, startDate, endDate, quantity, excludeBookingId }) {
  // 1. maintenance blocks everything, regardless of dates (§4).
  if (item.status === 'maintenance') {
    return { available: false, available_quantity: 0, conflicts: [], reason: 'maintenance' };
  }
  // 2. quantity <= 0 or > quantity_total -> not available (§2 INSUFFICIENT_STOCK, non-date reason).
  if (quantity <= 0 || quantity > item.quantity_total) {
    return { available: false, available_quantity: 0, conflicts: [], reason: 'insufficient_stock' };
  }

  // Active bookings of this owner for this item (booked only; overdue is derived from booked).
  const actives = await exec.all(
    `SELECT id, customer_name, start_date, end_date, quantity
       FROM bookings
      WHERE owner_id = ? AND item_id = ? AND status = 'booked' AND id != ?
   ORDER BY start_date ASC, id ASC`,
    [ownerId, item.id, excludeBookingId == null ? -1 : excludeBookingId]
  );

  const overlapping = actives.filter((b) => rangesOverlap(startDate, endDate, b.start_date, b.end_date));

  // bookedQty(d) is a step function: increases at each booking's start_date.
  // The max over [startDate, endDate] is therefore attained at startDate itself or at
  // some overlapping booking's start_date inside (startDate, endDate].
  const candidates = new Set([startDate]);
  for (const b of overlapping) {
    if (b.start_date > startDate && b.start_date <= endDate) candidates.add(b.start_date);
  }
  let maxBooked = 0;
  for (const d of candidates) {
    let qty = 0;
    for (const b of overlapping) {
      if (b.start_date <= d && d <= b.end_date) qty += b.quantity;
    }
    if (qty > maxBooked) maxBooked = qty;
  }

  // Contract formula §5.5; clamped at 0 (quantity_total may have been reduced below
  // historical active need — documented MVP limitation §6.6).
  const available_quantity = Math.max(0, item.quantity_total - maxBooked);

  if (maxBooked + quantity > item.quantity_total) {
    return {
      available: false,
      available_quantity,
      reason: 'conflict',
      conflicts: overlapping.map((b) => ({
        booking_id: b.id,
        customer_name: b.customer_name,
        start_date: b.start_date,
        end_date: b.end_date,
        quantity: b.quantity,
      })),
    };
  }
  return { available: true, available_quantity, conflicts: [] };
}

function maintenanceError() {
  return new ApiError(409, 'ITEM_IN_MAINTENANCE', 'Item is under maintenance');
}

function insufficientStockError(message) {
  return new ApiError(409, 'INSUFFICIENT_STOCK', message || 'Requested quantity exceeds total stock');
}

function conflictError(conflicts) {
  const first = conflicts[0];
  const message = first
    ? `Conflict with booking #${first.booking_id} (${first.customer_name}, ${first.start_date} s/d ${first.end_date})`
    : 'Booking conflicts with existing bookings';
  return new ApiError(409, 'BOOKING_CONFLICT', message, { conflicts });
}

// Turns a checkAvailability() result into the right thrown error (POST/PUT booking context).
function assertBookable(result) {
  if (result.available) return;
  if (result.reason === 'maintenance') throw maintenanceError();
  if (result.reason === 'insufficient_stock') throw insufficientStockError();
  throw conflictError(result.conflicts);
}

// ---------------------------------------------------------------- item status

// Server-maintained item status (§4): maintenance always wins and is never auto-overwritten;
// otherwise rented_out iff some booked booking covers today (Asia/Jakarta), else available.
async function recomputeItemStatus(exec, ownerId, itemId, today = todayJakarta()) {
  const row = await exec.one(
    `SELECT COUNT(*) AS n FROM bookings
      WHERE owner_id = ? AND item_id = ? AND status = 'booked' AND start_date <= ? AND ? <= end_date`,
    [ownerId, itemId, today, today]
  );
  const covered = row.n > 0;
  await exec.query(
    `UPDATE items SET status = ?, updated_at = ? WHERE id = ? AND status != 'maintenance'`,
    [covered ? 'rented_out' : 'available', nowISO(), itemId]
  );
}

// ---------------------------------------------------------------- payment status

// Recompute rule (§4): total_paid >= total_price -> lunas; > 0 -> dp; = 0 -> belum_bayar.
// Returns the new total_paid.
async function recomputePaymentStatus(exec, booking) {
  const row = await exec.one(
    'SELECT COALESCE(SUM(amount), 0) AS t FROM payments WHERE booking_id = ?',
    [booking.id]
  );
  const totalPaid = row.t;
  const paymentStatus = totalPaid >= booking.total_price ? 'lunas' : totalPaid > 0 ? 'dp' : 'belum_bayar';
  await exec.query('UPDATE bookings SET payment_status = ?, updated_at = ? WHERE id = ?', [
    paymentStatus, nowISO(), booking.id,
  ]);
  return totalPaid;
}

function remainingOf(totalPrice, totalPaid) {
  return Math.max(0, totalPrice - totalPaid);
}

module.exports = {
  rangesOverlap,
  checkAvailability,
  assertBookable,
  maintenanceError,
  insufficientStockError,
  conflictError,
  recomputeItemStatus,
  recomputePaymentStatus,
  remainingOf,
};
