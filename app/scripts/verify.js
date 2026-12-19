'use strict';
// Endpoint verification harness — exercises every endpoint through curl (happy + error paths).
// Usage: DATABASE_URL=<test-db> node scripts/verify.js
// (server must be running with a fresh seed in a Postgres TEST database —
//  never production; DATABASE_URL here is only used for the expired-session
//  probe below, against that same test database.)

const { execFileSync } = require('node:child_process');

const BASE = process.env.VERIFY_BASE || 'http://localhost:3000';
const MARK = '___CURL_META___';
let pass = 0;
let fail = 0;
const failures = [];

function curl(method, path, { token, body, rawBody } = {}) {
  const args = ['-s', '-X', method, BASE + path, '-w', `\n${MARK}%{http_code}${MARK}%{header_json}`];
  if (token) args.push('-H', `Authorization: Bearer ${token}`);
  if (body !== undefined || rawBody !== undefined) {
    args.push('-H', 'Content-Type: application/json');
    args.push('-d', rawBody !== undefined ? rawBody : JSON.stringify(body));
  }
  const out = execFileSync('curl', args, { encoding: 'utf8' });
  const cut = out.indexOf(MARK); // first marker: <body>\n<MARK><status><MARK><headers-json>
  const text = out.slice(0, cut).replace(/\n$/, '');
  const meta = out.slice(cut + MARK.length);
  const sep = meta.indexOf(MARK);
  const status = Number(meta.slice(0, sep));
  let headers = {};
  try {
    const parsed = JSON.parse(meta.slice(sep + MARK.length));
    headers = Array.isArray(parsed) ? (parsed[0] || {}) : (parsed || {}); // curl >=8.x object form; older: array
  } catch { /* ignore */ }
  let json = null;
  try { json = JSON.parse(text); } catch { /* non-JSON body */ }
  return { status, text, json, headers };
}

function header(headers, name) {
  const key = Object.keys(headers).find((k) => k.toLowerCase() === name.toLowerCase());
  return key ? headers[key][0] : undefined;
}

function check(name, cond, detail) {
  if (cond) {
    pass += 1;
    console.log(`PASS  ${name}`);
  } else {
    fail += 1;
    failures.push(`${name}${detail ? ' :: ' + detail : ''}`);
    console.log(`FAIL  ${name}${detail ? ' :: ' + detail : ''}`);
  }
}

function eq(name, actual, expected) {
  check(name, JSON.stringify(actual) === JSON.stringify(expected), `got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`);
}

const D = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

console.log(`=== BukuSewa endpoint verification (today/WIB = ${D}) ===\n`);

// ---------------------------------------------------------------- health + config
let r0 = curl('GET', '/api/health');
check('0a health 200 ok:true (database answers)', r0.status === 200 && r0.json.ok === true, r0.text.slice(0, 200));
r0 = curl('GET', '/api/config');
check('0b config 200 + donation_url null when DONATION_URL unset', r0.status === 200 && r0.json.donation_url === null, r0.text.slice(0, 200));
// Google SSO dorman (IOFI-20261219-SSO): verify server runs WITHOUT Google
// env, so the flag is false and every SSO route is the uniform 404.
check('0c config google_sso false when Google env unset', r0.json.google_sso === false, r0.text.slice(0, 200));
r0 = curl('GET', '/api/auth/google');
check('0d GET /api/auth/google dormant -> 404 NOT_FOUND', r0.status === 404 && r0.json.error.code === 'NOT_FOUND', r0.text.slice(0, 200));
r0 = curl('GET', '/api/auth/google/callback?code=x&state=y');
check('0e GET /api/auth/google/callback dormant -> 404', r0.status === 404 && r0.json.error.code === 'NOT_FOUND', r0.text.slice(0, 200));
r0 = curl('POST', '/api/auth/google/exchange', { body: {} });
check('0f POST /api/auth/google/exchange dormant -> 404', r0.status === 404 && r0.json.error.code === 'NOT_FOUND', r0.text.slice(0, 200));

// ---------------------------------------------------------------- auth: register
let r = curl('POST', '/api/auth/register', { body: { business_name: 'Rental Cahaya Baru', email: `owner${Date.now()}@cahayabaru.id`, password: 'sandirahasia8' } });
check('1a register 201 + token + owner shape', r.status === 201 && r.json.token && r.json.owner && r.json.owner.name === '' && r.json.owner.business_name === 'Rental Cahaya Baru', r.text.slice(0, 200));
const tokenB = r.json && r.json.token;

r = curl('POST', '/api/auth/register', { body: { business_name: 'X', email: 'demo@bukusewa.id', password: 'sandirahasia8' } });
check('1b register duplicate email -> 409 EMAIL_TAKEN', r.status === 409 && r.json.error.code === 'EMAIL_TAKEN', r.text.slice(0, 200));

r = curl('POST', '/api/auth/register', { body: { business_name: 'X', email: `short${Date.now()}@x.id`, password: 'short' } });
check('1c register short password -> 400', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));

r = curl('POST', '/api/auth/register', { body: { business_name: 'X', email: 'not-an-email', password: 'sandirahasia8' } });
check('1d register invalid email -> 400', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));

r = curl('GET', '/api/items', { token: tokenB });
check('1e register seeds exactly 3 starter items', r.status === 200 && r.json.items.length === 3 &&
  r.json.items.map((i) => i.name).sort().join('|') === 'Kursi Plastik Merah|Sound System Portable 10 inch|Tenda Pesta 4x6 m', r.text.slice(0, 300));

// ---------------------------------------------------------------- auth: login
r = curl('POST', '/api/auth/login', { body: { email: 'demo@bukusewa.id', password: 'demo1234' } });
check('2a login 200 + token + owner', r.status === 200 && r.json.token && r.json.owner.email === 'demo@bukusewa.id' && r.json.owner.business_name === 'Sewa Tenda Makmur Jaya', r.text.slice(0, 200));
const tokenA = r.json.token;

r = curl('POST', '/api/auth/login', { body: { email: 'demo@bukusewa.id', password: 'wrongpass' } });
check('2b login wrong password -> 401 INVALID_CREDENTIALS', r.status === 401 && r.json.error.code === 'INVALID_CREDENTIALS', r.text.slice(0, 200));

r = curl('POST', '/api/auth/login', { body: { email: 'nobody@nowhere.id', password: 'demo1234' } });
check('2c login unknown email -> 401 INVALID_CREDENTIALS', r.status === 401 && r.json.error.code === 'INVALID_CREDENTIALS', r.text.slice(0, 200));

r = curl('POST', '/api/auth/login', { body: { email: 'demo@bukusewa.id' } });
check('2d login missing field -> 400 VALIDATION_ERROR', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));

r = curl('POST', '/api/auth/login', { rawBody: '{not json' });
check('2e malformed JSON -> 400 VALIDATION_ERROR', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));

// ---------------------------------------------------------------- auth: logout + 401s
r = curl('POST', '/api/auth/logout', {});
check('3a logout without token -> 401 UNAUTHORIZED', r.status === 401 && r.json.error.code === 'UNAUTHORIZED', r.text.slice(0, 200));

r = curl('GET', '/api/items', {});
check('3b protected endpoint without token -> 401', r.status === 401 && r.json.error.code === 'UNAUTHORIZED', r.text.slice(0, 200));

r = curl('GET', '/api/items', { token: 'deadbeef'.repeat(8) });
check('3c unknown token -> 401 UNAUTHORIZED', r.status === 401 && r.json.error.code === 'UNAUTHORIZED', r.text.slice(0, 200));

r = curl('POST', '/api/auth/logout', { token: tokenB });
check('3d logout 200 ok:true', r.status === 200 && r.json.ok === true, r.text.slice(0, 200));
r = curl('GET', '/api/items', { token: tokenB });
check('3e token invalid after logout -> 401', r.status === 401 && r.json.error.code === 'UNAUTHORIZED', r.text.slice(0, 200));

// login ownerB again for later isolation tests (fresh registration -> own limiter bucket, own tenant)
const regEmail = (curl('POST', '/api/auth/register', { body: { business_name: 'Rental Kedua', email: `owner2${Date.now()}@kedua.id`, password: 'password123' } }));
const tokenB2 = regEmail.json.token;

// ---------------------------------------------------------------- expired token (30-day, §3.2)
// Direct Postgres probe against the TEST database (DATABASE_URL env): plant an
// expired session for the demo owner, prove the API rejects it and deletes it.
const { execFileSync: execSyncPg } = require('node:child_process');
function pgProbe(mode, token) {
  const script = `
    const { Client } = require('pg');
    (async () => {
      const client = new Client({ connectionString: process.env.DATABASE_URL });
      await client.connect();
      if (process.env.PROBE_MODE === 'plant') {
        const owner = await client.query("SELECT id FROM owners WHERE email = 'demo@bukusewa.id'");
        const old = new Date(Date.now() - 31 * 24 * 3600 * 1000).toISOString();
        await client.query('INSERT INTO sessions (token, owner_id, created_at) VALUES ($1, $2, $3)',
          [process.env.PROBE_TOKEN, owner.rows[0].id, old]);
        console.log('planted');
      } else {
        const res = await client.query('SELECT COUNT(*)::int AS n FROM sessions WHERE token = $1',
          [process.env.PROBE_TOKEN]);
        console.log(res.rows[0].n);
      }
      await client.end();
    })().catch((e) => { console.error(e.message); process.exit(1); });`;
  return execSyncPg('node', ['-e', script], {
    encoding: 'utf8',
    env: { ...process.env, PROBE_MODE: mode, PROBE_TOKEN: token },
  }).trim();
}
const expToken = 'expired'.repeat(5);
pgProbe('plant', expToken);
r = curl('GET', '/api/items', { token: expToken });
check('4a 30-day expired token -> 401 UNAUTHORIZED', r.status === 401 && r.json.error.code === 'UNAUTHORIZED', r.text.slice(0, 200));
const gone = Number(pgProbe('count', expToken));
check('4b expired session row deleted on access', gone === 0, `rows=${gone}`);

// ---------------------------------------------------------------- items
r = curl('GET', '/api/items', { token: tokenA });
check('5a GET items -> 10 seed items', r.status === 200 && r.json.items.length === 10, `got ${r.json.items && r.json.items.length}`);
check('5b item shape has no owner_id/leaks', r.json.items[0] && !('owner_id' in r.json.items[0]) && !('password_hash' in r.json.items[0]), JSON.stringify(r.json.items[0]));
eq('5c item 9 is maintenance', r.json.items.find((i) => i.id === 9).status, 'maintenance');

r = curl('GET', '/api/items?status=maintenance', { token: tokenA });
check('5d filter status=maintenance -> only Genset', r.json.items.length === 1 && r.json.items[0].name === 'Genset 2000 Watt', r.text.slice(0, 200));

r = curl('GET', '/api/items?q=kursi', { token: tokenA });
check('5e filter q=kursi (case-insensitive) -> Kursi Plastik Merah', r.json.items.length === 1 && r.json.items[0].id === 3, r.text.slice(0, 200));

r = curl('GET', '/api/items?status=bogus', { token: tokenA });
check('5f bad status filter -> 400', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));

r = curl('POST', '/api/items', { token: tokenA, body: { name: 'Tenda Uji Coba', quantity_total: 2, price_per_day: 75000, notes: 'uji' } });
check('6a POST item 201 + available', r.status === 201 && r.json.status === 'available' && r.json.quantity_total === 2, r.text.slice(0, 200));
const testItemId = r.json.id;

r = curl('POST', '/api/items', { token: tokenA, body: { name: '', quantity_total: 2, price_per_day: 75000 } });
check('6b POST item empty name -> 400', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));
r = curl('POST', '/api/items', { token: tokenA, body: { name: 'X', quantity_total: 0, price_per_day: 75000 } });
check('6c POST item quantity 0 -> 400', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));
r = curl('POST', '/api/items', { token: tokenA, body: { name: 'X', quantity_total: 2, price_per_day: 1.5 } });
check('6d POST item float price -> 400', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));

r = curl('PUT', `/api/items/${testItemId}`, { token: tokenA, body: { price_per_day: 80000, notes: 'ubah harga' } });
check('7a PUT item partial 200', r.status === 200 && r.json.price_per_day === 80000 && r.json.notes === 'ubah harga', r.text.slice(0, 200));
r = curl('PUT', `/api/items/${testItemId}`, { token: tokenA, body: { status: 'maintenance' } });
check('7b PUT item maintenance 200', r.status === 200 && r.json.status === 'maintenance', r.text.slice(0, 200));
r = curl('PUT', `/api/items/${testItemId}`, { token: tokenA, body: { status: 'available' } });
check('7c PUT item back to available 200', r.status === 200 && r.json.status === 'available', r.text.slice(0, 200));
r = curl('PUT', `/api/items/${testItemId}`, { token: tokenA, body: { status: 'rented_out' } });
check('7d PUT item rented_out -> 400 (server-managed)', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));
r = curl('PUT', '/api/items/1', { token: tokenB2, body: { name: 'hack' } });
check('7e PUT cross-owner item -> 404 NOT_FOUND', r.status === 404 && r.json.error.code === 'NOT_FOUND', r.text.slice(0, 200));
r = curl('PUT', '/api/items/abc', { token: tokenA, body: { name: 'x' } });
check('7f PUT non-integer id -> 404', r.status === 404 && r.json.error.code === 'NOT_FOUND', r.text.slice(0, 200));

r = curl('DELETE', '/api/items/1', { token: tokenA });
check('8a DELETE item with active bookings -> 409 ITEM_HAS_ACTIVE_BOOKINGS', r.status === 409 && r.json.error.code === 'ITEM_HAS_ACTIVE_BOOKINGS', r.text.slice(0, 200));
r = curl('DELETE', '/api/items/1', { token: tokenB2 });
check('8b DELETE cross-owner item -> 404', r.status === 404 && r.json.error.code === 'NOT_FOUND', r.text.slice(0, 200));
r = curl('DELETE', `/api/items/${testItemId}`, { token: tokenA });
check('8c DELETE item 200 ok', r.status === 200 && r.json.ok === true, r.text.slice(0, 200));
r = curl('GET', `/api/items?q=uji`, { token: tokenA });
check('8d deleted item gone from list', r.json.items.length === 0, r.text.slice(0, 200));

// ---------------------------------------------------------------- dashboard (seed-only state)
r = curl('GET', '/api/dashboard', { token: tokenA });
check('9a dashboard 200 + today (WIB)', r.status === 200 && r.json.today === D, JSON.stringify(r.json).slice(0, 120));
// Seed payments land on D, D-5 and D-4; only those inside D's Jakarta month
// count as revenue, so the expectation depends on the day of the month.
const dayOfMonth = Number(D.slice(8, 10));
const expectedRevenue = 300000 + (dayOfMonth >= 6 ? 150000 : 0) + (dayOfMonth >= 5 ? 150000 : 0);
eq('9b dashboard stats (seed state)', r.json.stats, {
  bookings_today: 1, items_out: 2, unpaid_count: 3, unpaid_total_remaining: 750000, revenue_this_month: expectedRevenue,
});
check('9c todays_bookings = booking 1 (Ibu Sari, remaining 300000)', r.json.todays_bookings.length === 1 && r.json.todays_bookings[0].id === 1 && r.json.todays_bookings[0].remaining === 300000, r.text.slice(0, 300));
check('9d unpaid_bookings sorted remaining DESC', JSON.stringify(r.json.unpaid_bookings.map((u) => u.remaining)) === '[300000,250000,200000]', JSON.stringify(r.json.unpaid_bookings.map((u) => u.remaining)));
r = curl('GET', '/api/dashboard', {});
check('9e dashboard without token -> 401', r.status === 401 && r.json.error.code === 'UNAUTHORIZED', r.text.slice(0, 200));

// ---------------------------------------------------------------- bookings list
r = curl('GET', '/api/bookings', { token: tokenA });
check('10a GET bookings -> 5 seed bookings', r.status === 200 && r.json.bookings.length === 5, `got ${r.json.bookings && r.json.bookings.length}`);
eq('10b default order start_date DESC', r.json.bookings.map((b) => b.id), [2, 1, 4, 5, 3]);
const overdueRow = r.json.bookings.find((b) => b.id === 5);
check('10c booking 5 derived status overdue', overdueRow && overdueRow.status === 'overdue', JSON.stringify(overdueRow));
check('10d bookings include total_paid', r.json.bookings.every((b) => typeof b.total_paid === 'number'), r.text.slice(0, 100));
eq('10e total_paid values', r.json.bookings.map((b) => [b.id, b.total_paid]), [[2, 0], [1, 300000], [4, 0], [5, 150000], [3, 150000]]);

r = curl('GET', '/api/bookings?status=overdue', { token: tokenA });
check('10f filter status=overdue -> booking 5', r.json.bookings.length === 1 && r.json.bookings[0].id === 5, r.text.slice(0, 200));
r = curl('GET', '/api/bookings?status=booked', { token: tokenA });
eq('10g filter status=booked excludes overdue', r.json.bookings.map((b) => b.id), [2, 1]);
r = curl('GET', '/api/bookings?payment_status=dp', { token: tokenA });
eq('10h filter payment_status=dp', r.json.bookings.map((b) => b.id), [1, 5]);
r = curl('GET', `/api/bookings?from=${addDays(D, -2)}&to=${D}`, { token: tokenA });
eq('10i filter from/to on start_date', r.json.bookings.map((b) => b.id), [1, 4]);
r = curl('GET', '/api/bookings?q=sari', { token: tokenA });
check('10j filter q=sari -> booking 1', r.json.bookings.length === 1 && r.json.bookings[0].id === 1, r.text.slice(0, 200));
r = curl('GET', '/api/bookings?status=bogus', { token: tokenA });
check('10k bad status filter -> 400', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));
r = curl('GET', '/api/bookings', { token: tokenB2 });
check('10l ownerB sees zero bookings (isolation)', r.status === 200 && r.json.bookings.length === 0, r.text.slice(0, 200));

// ---------------------------------------------------------------- availability
r = curl('GET', `/api/availability?item_id=1&start_date=${D}&end_date=${addDays(D, 1)}&quantity=1`, { token: tokenA });
check('11a availability qty1 -> true, available_quantity 4, no conflicts', r.status === 200 && r.json.available === true && r.json.available_quantity === 4 && r.json.conflicts.length === 0, r.text.slice(0, 300));
r = curl('GET', `/api/availability?item_id=1&start_date=${D}&end_date=${addDays(D, 1)}&quantity=5`, { token: tokenA });
check('11b availability qty5 -> false + conflict detail', r.status === 200 && r.json.available === false && r.json.available_quantity === 4 &&
  r.json.conflicts.length === 1 && r.json.conflicts[0].booking_id === 1 && r.json.conflicts[0].customer_name === 'Ibu Sari', r.text.slice(0, 400));
r = curl('GET', `/api/availability?item_id=9&start_date=${addDays(D, 30)}&end_date=${addDays(D, 31)}`, { token: tokenA });
check('11c maintenance item -> 200 + available:false + reason maintenance', r.status === 200 && r.json.available === false && r.json.reason === 'maintenance' && !r.json.error, r.text.slice(0, 300));
r = curl('GET', `/api/availability?item_id=1&start_date=${D}&end_date=${addDays(D, 1)}&quantity=1&exclude_booking_id=1`, { token: tokenA });
check('11d exclude_booking_id -> available_quantity 6', r.json.available === true && r.json.available_quantity === 6, r.text.slice(0, 300));
r = curl('GET', `/api/availability?item_id=1&start_date=${addDays(D, 5)}&end_date=${addDays(D, 6)}&quantity=0`, { token: tokenA });
check('11e quantity 0 -> available false', r.json.available === false, r.text.slice(0, 300));
r = curl('GET', `/api/availability?start_date=${D}&end_date=${D}`, { token: tokenA });
check('11f missing item_id -> 400', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));
r = curl('GET', `/api/availability?item_id=999&start_date=${D}&end_date=${D}`, { token: tokenA });
check('11g unknown item -> 404', r.status === 404 && r.json.error.code === 'NOT_FOUND', r.text.slice(0, 200));
r = curl('GET', `/api/availability?item_id=1&start_date=${addDays(D, 2)}&end_date=${D}`, { token: tokenA });
check('11h start>end -> 400', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));
r = curl('GET', `/api/availability?item_id=1&start_date=${D}&end_date=${D}`, { token: tokenB2 });
check('11i availability cross-owner item -> 404', r.status === 404 && r.json.error.code === 'NOT_FOUND', r.text.slice(0, 200));

// ---------------------------------------------------------------- bookings create
r = curl('POST', '/api/bookings', { token: tokenA, body: { item_id: 2, customer_name: 'Bu Wati', customer_phone: '6281112223334', start_date: D, end_date: addDays(D, 1), quantity: 2, total_price: 200000, notes: 'Acara kelurahan' } });
check('12a POST booking 201 + defaults', r.status === 201 && r.json.status === 'booked' && r.json.payment_status === 'belum_bayar' && r.json.total_paid === 0 && r.json.item_name === 'Tenda Pesta 3x4 m', r.text.slice(0, 300));

r = curl('POST', '/api/bookings', { token: tokenA, body: { item_id: 1, customer_name: 'Pak Budi', start_date: D, end_date: addDays(D, 1), quantity: 5, total_price: 750000 } });
check('12b 2 booked + 5 requested = 7 > stock 6 -> 409 BOOKING_CONFLICT + conflicts array inside error (§6.9)', r.status === 409 && r.json.error.code === 'BOOKING_CONFLICT' &&
  Array.isArray(r.json.error.conflicts) && r.json.error.conflicts[0].booking_id === 1 && !('conflicts' in r.json) &&
  /Conflict with booking #1 \(Ibu Sari/.test(r.json.error.message), JSON.stringify(r.json).slice(0, 300));

r = curl('POST', '/api/bookings', { token: tokenA, body: { item_id: 1, customer_name: 'Pak Budi', start_date: D, end_date: addDays(D, 1), quantity: 4, total_price: 600000 } });
check('12c 2 existing + 4 new = 6 <= stock 6 -> 201 (per-unit math)', r.status === 201, r.text.slice(0, 300));

r = curl('POST', '/api/bookings', { token: tokenA, body: { item_id: 1, customer_name: 'Pak Cuma', start_date: addDays(D, 1), end_date: addDays(D, 2), quantity: 1, total_price: 150000 } });
check('12d inclusive-end overlap now fully booked -> 409', r.status === 409 && r.json.error.code === 'BOOKING_CONFLICT', JSON.stringify(r.json).slice(0, 300));

r = curl('POST', '/api/bookings', { token: tokenA, body: { item_id: 9, customer_name: 'Pak Genset', start_date: addDays(D, 30), end_date: addDays(D, 31), quantity: 1, total_price: 400000 } });
check('12e maintenance item -> 409 ITEM_IN_MAINTENANCE', r.status === 409 && r.json.error.code === 'ITEM_IN_MAINTENANCE', r.text.slice(0, 200));

r = curl('POST', '/api/bookings', { token: tokenA, body: { item_id: 1, customer_name: 'Pak Nol', start_date: addDays(D, 40), end_date: addDays(D, 41), quantity: 0, total_price: 0 } });
check('12f quantity 0 -> 409 INSUFFICIENT_STOCK', r.status === 409 && r.json.error.code === 'INSUFFICIENT_STOCK', r.text.slice(0, 200));
r = curl('POST', '/api/bookings', { token: tokenA, body: { item_id: 1, customer_name: 'Pak Banyak', start_date: addDays(D, 40), end_date: addDays(D, 41), quantity: 7, total_price: 0 } });
check('12g quantity 7 > stock 6 -> 409 INSUFFICIENT_STOCK', r.status === 409 && r.json.error.code === 'INSUFFICIENT_STOCK', r.text.slice(0, 200));

r = curl('POST', '/api/bookings', { token: tokenA, body: { item_id: 1, customer_name: 'Pak Terbalik', start_date: addDays(D, 2), end_date: D, quantity: 1, total_price: 150000 } });
check('12h start_date > end_date -> 400', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));
r = curl('POST', '/api/bookings', { token: tokenA, body: { item_id: 1, start_date: D, end_date: D, quantity: 1, total_price: 150000 } });
check('12i missing customer_name -> 400', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));
r = curl('POST', '/api/bookings', { token: tokenA, body: { item_id: 1, customer_name: 'X', start_date: D, end_date: D, quantity: 1, total_price: 150.5 } });
check('12j non-integer money -> 400', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));
r = curl('POST', '/api/bookings', { token: tokenA, body: { item_id: 999, customer_name: 'X', start_date: D, end_date: D, quantity: 1, total_price: 1 } });
check('12k unknown item -> 404', r.status === 404 && r.json.error.code === 'NOT_FOUND', r.text.slice(0, 200));
r = curl('POST', '/api/bookings', { token: tokenB2, body: { item_id: 1, customer_name: 'X', start_date: D, end_date: D, quantity: 1, total_price: 1 } });
check('12l booking on cross-owner item -> 404', r.status === 404 && r.json.error.code === 'NOT_FOUND', r.text.slice(0, 200));
r = curl('POST', '/api/bookings', { body: { item_id: 1, customer_name: 'X', start_date: D, end_date: D, quantity: 1, total_price: 1 } });
check('12m POST booking without token -> 401', r.status === 401 && r.json.error.code === 'UNAUTHORIZED', r.text.slice(0, 200));

r = curl('GET', '/api/items?status=rented_out', { token: tokenA });
check('12n item 1 recompute -> rented_out after today-booking', r.json.items.some((i) => i.id === 1), r.text.slice(0, 300));

// ---------------------------------------------------------------- booking detail
r = curl('GET', '/api/bookings/1', { token: tokenA });
check('13a GET booking detail 200 + payments + remaining', r.status === 200 && r.json.total_paid === 300000 && r.json.remaining === 300000 &&
  r.json.payments.length === 1 && r.json.payments[0].method === 'transfer' && r.json.booking.item_name === 'Tenda Pesta 4x6 m', r.text.slice(0, 400));
r = curl('GET', '/api/bookings/99999', { token: tokenA });
check('13b unknown booking -> 404', r.status === 404 && r.json.error.code === 'NOT_FOUND', r.text.slice(0, 200));
r = curl('GET', '/api/bookings/1', { token: tokenB2 });
check('13c cross-owner booking -> 404', r.status === 404 && r.json.error.code === 'NOT_FOUND', r.text.slice(0, 200));
r = curl('GET', '/api/bookings/abc', { token: tokenA });
check('13d non-integer id -> 404', r.status === 404 && r.json.error.code === 'NOT_FOUND', r.text.slice(0, 200));

// ---------------------------------------------------------------- booking edit (PUT)
r = curl('PUT', '/api/bookings/2', { token: tokenA, body: { start_date: addDays(D, 4), end_date: addDays(D, 5), notes: 'Geser 1 hari' } });
check('14a PUT booking shift dates 200', r.status === 200 && r.json.start_date === addDays(D, 4) && r.json.end_date === addDays(D, 5), r.text.slice(0, 300));

// conflict setup on item 2 (total 4): booking D (qty 2) from 12a + A (D+10..D+12 qty 2) + B (D+11..D+13 qty 2)
r = curl('POST', '/api/bookings', { token: tokenA, body: { item_id: 2, customer_name: 'A', start_date: addDays(D, 10), end_date: addDays(D, 12), quantity: 2, total_price: 200000 } });
const bookingA = r.json.id;
r = curl('POST', '/api/bookings', { token: tokenA, body: { item_id: 2, customer_name: 'B', start_date: addDays(D, 11), end_date: addDays(D, 13), quantity: 2, total_price: 200000 } });
check('14b adjacent fill to stock 2+2=4 OK -> 201', r.status === 201, r.text.slice(0, 300));
const bookingB = r.json.id;
r = curl('PUT', `/api/bookings/${bookingB}`, { token: tokenA, body: { quantity: 3 } });
check('14c PUT qty 3 would exceed stock -> 409 BOOKING_CONFLICT', r.status === 409 && r.json.error.code === 'BOOKING_CONFLICT', r.text.slice(0, 300));
r = curl('PUT', `/api/bookings/${bookingB}`, { token: tokenA, body: { start_date: addDays(D, 10), end_date: addDays(D, 12) } });
check('14d PUT dates onto booking A range with qty 2 -> 200 (2+2=4)', r.status === 200, r.text.slice(0, 300));
r = curl('GET', `/api/availability?item_id=2&start_date=${addDays(D, 10)}&end_date=${addDays(D, 12)}&quantity=1`, { token: tokenA });
check('14e item 2 range now full -> available false, available_quantity 0', r.json.available === false && r.json.available_quantity === 0, r.text.slice(0, 300));

r = curl('PUT', '/api/bookings/2', { token: tokenA, body: { status: 'cancelled' } });
check('14f booked -> cancelled 200', r.status === 200 && r.json.status === 'cancelled', r.text.slice(0, 200));
r = curl('PUT', '/api/bookings/2', { token: tokenA, body: { status: 'returned' } });
check('14g cancelled -> returned forbidden -> 400', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));
r = curl('PUT', '/api/bookings/2', { token: tokenA, body: { status: 'booked' } });
check('14h cancelled -> booked re-activation 200', r.status === 200 && r.json.status === 'booked', r.text.slice(0, 200));

r = curl('PUT', '/api/bookings/3', { token: tokenA, body: { status: 'booked' } });
check('14i returned -> booked 200 (re-check passed; derived overdue since end_date past)', r.status === 200 && ['booked', 'overdue'].includes(r.json.status), r.text.slice(0, 200));
r = curl('PUT', '/api/bookings/3', { token: tokenA, body: { status: 'returned' } });
check('14j restore booking 3 to returned', r.status === 200 && r.json.status === 'returned', r.text.slice(0, 200));

r = curl('PUT', '/api/bookings/5', { token: tokenA, body: { status: 'overdue' } });
check('14k manual overdue -> 400 VALIDATION_ERROR', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));

r = curl('PUT', '/api/bookings/5', { token: tokenA, body: { total_price: 150000 } });
check('14l total_price drop to paid amount -> payment_status lunas', r.status === 200 && r.json.payment_status === 'lunas' && r.json.total_paid === 150000, r.text.slice(0, 300));
r = curl('PUT', '/api/bookings/5', { token: tokenA, body: { total_price: 350000 } });
check('14m total_price restore -> payment_status dp again', r.status === 200 && r.json.payment_status === 'dp', r.text.slice(0, 300));

r = curl('PUT', '/api/bookings/1', { token: tokenB2, body: { notes: 'hacked' } });
check('14n PUT cross-owner booking -> 404', r.status === 404 && r.json.error.code === 'NOT_FOUND', r.text.slice(0, 200));

// ---------------------------------------------------------------- payments
r = curl('POST', '/api/bookings/2/payments', { token: tokenA, body: { amount: 100000, method: 'transfer', note: 'DP 40%' } });
check('15a payment 201 -> dp, remaining 150000', r.status === 201 && r.json.booking.payment_status === 'dp' && r.json.booking.total_paid === 100000 && r.json.booking.remaining === 150000 && r.json.payment.id, r.text.slice(0, 300));
const pay1 = r.json.payment.id;
r = curl('POST', '/api/bookings/2/payments', { token: tokenA, body: { amount: 150000, method: 'tunai' } });
check('15b second payment reaches lunas, remaining 0', r.json.booking.payment_status === 'lunas' && r.json.booking.total_paid === 250000 && r.json.booking.remaining === 0, r.text.slice(0, 300));
const pay2 = r.json.payment.id;
r = curl('POST', '/api/bookings/2/payments', { token: tokenA, body: { amount: 50000, method: 'qris', note: 'kelebihan/tips' } });
check('15c overpay allowed -> still lunas, remaining clamped 0', r.json.booking.payment_status === 'lunas' && r.json.booking.total_paid === 300000 && r.json.booking.remaining === 0, r.text.slice(0, 300));
const pay3 = r.json.payment.id;

r = curl('POST', '/api/bookings/2/payments', { token: tokenA, body: { amount: 0, method: 'tunai' } });
check('15d amount 0 -> 400', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));
r = curl('POST', '/api/bookings/2/payments', { token: tokenA, body: { amount: -5, method: 'tunai' } });
check('15e negative amount -> 400', r.status === 400, r.text.slice(0, 200));
r = curl('POST', '/api/bookings/2/payments', { token: tokenA, body: { amount: 100, method: 'bitcoin' } });
check('15f bad method -> 400', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));
r = curl('POST', '/api/bookings/99999/payments', { token: tokenA, body: { amount: 100, method: 'tunai' } });
check('15g payment on unknown booking -> 404', r.status === 404, r.text.slice(0, 200));
r = curl('POST', '/api/bookings/2/payments', { token: tokenB2, body: { amount: 100, method: 'tunai' } });
check('15h payment cross-owner booking -> 404', r.status === 404 && r.json.error.code === 'NOT_FOUND', r.text.slice(0, 200));

r = curl('DELETE', `/api/bookings/2/payments/${pay3}`, { token: tokenA });
check('16a void overpayment -> still lunas (250000 >= 250000)', r.status === 200 && r.json.ok === true && r.json.booking.payment_status === 'lunas' && r.json.booking.total_paid === 250000, r.text.slice(0, 300));
r = curl('DELETE', `/api/bookings/2/payments/${pay2}`, { token: tokenA });
check('16b void another -> dp (100000 of 250000)', r.json.booking.payment_status === 'dp' && r.json.booking.total_paid === 100000 && r.json.booking.remaining === 150000, r.text.slice(0, 300));
r = curl('DELETE', `/api/bookings/2/payments/${pay1}`, { token: tokenA });
check('16c void last payment -> belum_bayar', r.json.booking.payment_status === 'belum_bayar' && r.json.booking.total_paid === 0 && r.json.booking.remaining === 250000, r.text.slice(0, 300));
r = curl('DELETE', '/api/bookings/2/payments/1', { token: tokenA });
check('16d payment of another booking -> 404', r.status === 404 && r.json.error.code === 'NOT_FOUND', r.text.slice(0, 200));
r = curl('DELETE', '/api/bookings/2/payments/99999', { token: tokenA });
check('16e unknown payment -> 404', r.status === 404, r.text.slice(0, 200));
r = curl('DELETE', '/api/bookings/2/payments/abc', { token: tokenA });
check('16f non-integer pid -> 404', r.status === 404, r.text.slice(0, 200));
r = curl('DELETE', `/api/bookings/1/payments/1`, { token: tokenB2 });
check('16g void cross-owner -> 404', r.status === 404 && r.json.error.code === 'NOT_FOUND', r.text.slice(0, 200));
r = curl('GET', '/api/bookings/1', { token: tokenA });
check('16h seed payment 1 untouched after failed voids', r.json.total_paid === 300000 && r.json.payments.length === 1, r.text.slice(0, 200));

// ---------------------------------------------------------------- export
r = curl('GET', '/api/export', { token: tokenA });
const cd = header(r.headers, 'content-disposition') || '';
check('17a export 200 + attachment header', r.status === 200 && cd === `attachment; filename="bukusewa-export-${D}.json"`, cd);
check('17b export has no password_hash/sessions', !r.text.includes('password') && !r.text.includes('sessions'), 'leak found');
check('17c export owner + settings + items + nested payments', r.json.owner.email === 'demo@bukusewa.id' && r.json.settings.bank_account.startsWith('BCA') &&
  r.json.items.length >= 10 && r.json.bookings.length >= 5 && r.json.bookings.every((b) => Array.isArray(b.payments)), 'items=' + (r.json.items || []).length + ' bookings=' + (r.json.bookings || []).length);
check('17d export booking 1 has payment nested', (r.json.bookings.find((b) => b.id === 1).payments || [])[0] && r.json.bookings.find((b) => b.id === 1).payments[0].amount === 300000, r.text.slice(0, 100));
r = curl('GET', '/api/export', {});
check('17e export without token -> 401', r.status === 401 && r.json.error.code === 'UNAUTHORIZED', r.text.slice(0, 200));
r = curl('GET', '/api/export', { token: tokenB2 });
check('17f export isolation: ownerB has 3 items, 0 bookings, own email', r.json.owner.email.includes('owner2') && r.json.items.length === 3 && r.json.bookings.length === 0, 'items=' + (r.json.items || []).length);

// ---------------------------------------------------------------- settings
r = curl('GET', '/api/settings', { token: tokenA });
eq('18a GET settings = seed values', r.json, {
  business_name: 'Sewa Tenda Makmur Jaya', owner_name: 'Budi Santoso', phone: '6281234567890',
  address: 'Jl. Raya Timur No. 12, Kudus', bank_account: 'BCA 1234567890 a.n. Budi Santoso',
  qris_note: 'QRIS statis terpasang di warung / minta foto ke admin',
});
r = curl('PUT', '/api/settings', { token: tokenA, body: { bank_account: 'BRI 0456-01-234567-53-7 a.n. Budi Santoso', qris_note: 'Scan QRIS di duka' } });
check('18b PUT settings partial 200 + full object', r.status === 200 && r.json.bank_account.startsWith('BRI') && r.json.qris_note === 'Scan QRIS di duka' && r.json.business_name === 'Sewa Tenda Makmur Jaya', r.text.slice(0, 300));
r = curl('GET', '/api/settings', { token: tokenA });
check('18c GET reflects update', r.json.bank_account.startsWith('BRI'), r.text.slice(0, 200));
r = curl('PUT', '/api/settings', { token: tokenA, body: { phone: 123456 } });
check('18d PUT non-string field -> 400', r.status === 400 && r.json.error.code === 'VALIDATION_ERROR', r.text.slice(0, 200));
r = curl('GET', '/api/settings', { token: tokenB2 });
check('18e settings isolation (ownerB empty defaults + own business)', r.json.business_name === 'Rental Kedua' && r.json.bank_account === '', r.text.slice(0, 200));
r = curl('GET', '/api/settings', {});
check('18f settings without token -> 401', r.status === 401, r.text.slice(0, 200));

// ---------------------------------------------------------------- misc routing
r = curl('GET', '/api/nope', { token: tokenA });
check('19a unknown /api route -> 404 NOT_FOUND JSON', r.status === 404 && r.json.error.code === 'NOT_FOUND' && r.json.error.message === 'Route not found', r.text.slice(0, 200));
r = curl('GET', '/');
check('19b SPA root served (frontend index.html)', r.status === 200 && r.text.includes('BukuSewa'), r.text.slice(0, 80));
r = curl('GET', '/some/spa/route');
check('19c SPA fallback for non-API GET', r.status === 200 && r.text.includes('BukuSewa'), r.status + '');

// ---------------------------------------------------------------- rate limit (LAST — poisons the login bucket)
let limited = null;
let preLimitOk = true;
let attempt = 0;
for (; attempt < 40; attempt += 1) {
  const res = curl('POST', '/api/auth/login', { body: { email: 'demo@bukusewa.id', password: 'wrong' } });
  if (res.status === 429) { limited = res; break; }
  if (res.status !== 401) preLimitOk = false;
}
check('20a login rate limit hits 429 RATE_LIMITED', !!limited && limited.json.error.code === 'RATE_LIMITED', limited ? limited.text.slice(0, 200) : 'never 429 in 40 attempts');
check('20b all pre-limit attempts were 401 (window math deterministic)', preLimitOk, '');
// 4 earlier logins in this run + 6 wrong = 10 -> the 11th (7th loop attempt) is limited
check('20c 429 fired after exactly 6 loop attempts (10/window total)', limited && attempt === 6, `limited at loop attempt ${attempt + 1}`);
r = curl('POST', '/api/auth/login', { body: { email: 'demo@bukusewa.id', password: 'demo1234' } });
check('20d even VALID login is limited (counts all attempts)', r.status === 429 && r.json.error.code === 'RATE_LIMITED', r.text.slice(0, 200));

// ---------------------------------------------------------------- summary
console.log(`\n=== ${pass} passed, ${fail} failed ===`);
if (failures.length) {
  console.log('Failures:');
  for (const f of failures) console.log(' - ' + f);
  process.exit(1);
}
