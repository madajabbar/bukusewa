'use strict';
// Anti-double-booking concurrency proof (IOFI-20261219-10): two parallel
// booking requests race for the LAST unit of an item. Exactly one must win
// (201) and the other must be rejected 409 BOOKING_CONFLICT, because the
// create path locks the item row (SELECT ... FOR UPDATE) inside the same
// transaction as the availability check + INSERT.
//
// Usage: VERIFY_BASE=http://localhost:3000 node scripts/verify-concurrency.js
// Run against a seeded TEST database (demo owner), never production. It
// creates its own item + one winning booking in that test database.

const BASE = process.env.VERIFY_BASE || 'http://localhost:3000';

async function req(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = null;
  try { json = await res.json(); } catch { /* non-JSON */ }
  return { status: res.status, json };
}

async function main() {
  const login = await req('POST', '/api/auth/login', {
    body: { email: 'demo@bukusewa.id', password: 'demo1234' },
  });
  if (login.status !== 200) throw new Error(`login failed: ${login.status}`);
  const token = login.json.token;

  const stamp = Date.now();
  const item = await req('POST', '/api/items', {
    token,
    body: { name: `Item Konkurensi ${stamp}`, quantity_total: 1, price_per_day: 100000 },
  });
  if (item.status !== 201) throw new Error(`create item failed: ${item.status}`);

  // Far-future dates so the race never collides with seed bookings.
  const start = '2030-01-10';
  const end = '2030-01-11';
  const mk = (name) => req('POST', '/api/bookings', {
    token,
    body: {
      item_id: item.json.id,
      customer_name: name,
      start_date: start,
      end_date: end,
      quantity: 1,
      total_price: 200000,
    },
  });

  const results = await Promise.all([mk('Perebut A'), mk('Perebut B')]);
  const statuses = results.map((r) => r.status).sort();
  const loser = results.find((r) => r.status === 409);
  console.log(`race results: ${results.map((r) => r.status).join(' + ')}`);
  const ok = statuses[0] === 201 && statuses[1] === 409 &&
    loser && loser.json.error.code === 'BOOKING_CONFLICT';
  console.log(ok
    ? 'PASS  exactly one booking wins the last unit, the other gets 409 BOOKING_CONFLICT'
    : `FAIL  expected 201 + 409 BOOKING_CONFLICT, got ${JSON.stringify(results)}`);
  process.exit(ok ? 0 : 1);
}

main().catch((err) => {
  console.error('FAIL  concurrency probe error:', err.message);
  process.exit(1);
});
