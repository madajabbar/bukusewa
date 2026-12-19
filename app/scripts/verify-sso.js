'use strict';
// Google SSO unit/integration checks (IOFI-20261219-SSO) for resolveUser,
// one-time state and the exchange hand-off. Runs against a disposable TEST
// Postgres (DATABASE_URL) — never production. It creates its own owners with
// unique emails in that test database and leaves them there (the database is
// thrown away afterwards); nothing is deleted.
//
// Usage: DATABASE_URL=<test-db> node scripts/verify-sso.js
// (Google env must be UNSET: dormancy is part of what is asserted.)

delete process.env.GOOGLE_CLIENT_ID;
delete process.env.GOOGLE_CLIENT_SECRET;

const { db, pool } = require('../src/db');
const google = require('../src/google');
const { hashPassword, verifyPassword } = require('../src/auth');
const { nowISO } = require('../src/tz');

let pass = 0;
let fail = 0;
function check(name, cond, detail) {
  if (cond) { pass += 1; console.log(`PASS  ${name}`); }
  else { fail += 1; console.log(`FAIL  ${name}${detail ? ' :: ' + detail : ''}`); }
}

async function main() {
  const stamp = Date.now();

  check('sso dormant without env (googleConfigured false)', google.googleConfigured() === false);

  // 1. Unverified email is rejected and creates nothing.
  const unverifiedEmail = `sso-unverified-${stamp}@example.id`;
  let err = null;
  try {
    await google.resolveUser({ sub: `sub-unverified-${stamp}`, email: unverifiedEmail, email_verified: false, name: 'Belum Verif' });
  } catch (e) { err = e; }
  check('resolveUser rejects email_verified=false (403 GOOGLE_EMAIL_UNVERIFIED)',
    err && err.status === 403 && err.code === 'GOOGLE_EMAIL_UNVERIFIED', err && err.code);
  const ghost = await db.one('SELECT id FROM owners WHERE email = ?', [unverifiedEmail]);
  check('unverified attempt created no owner', ghost === null);

  // Missing email_verified entirely is also rejected (must be exactly true).
  err = null;
  try {
    await google.resolveUser({ sub: `sub-noflag-${stamp}`, email: `sso-noflag-${stamp}@example.id`, name: 'Tanpa Flag' });
  } catch (e) { err = e; }
  check('resolveUser rejects missing email_verified', err && err.code === 'GOOGLE_EMAIL_UNVERIFIED', err && err.code);

  // 2. New verified profile creates a Google-only owner with defaults.
  const newEmail = `sso-new-${stamp}@example.id`;
  const newSub = `sub-new-${stamp}`;
  const created = await google.resolveUser({ sub: newSub, email: newEmail, email_verified: true, name: 'Pemilik Google' });
  check('resolveUser creates new owner', created.created === true && created.owner.email === newEmail);
  check('new owner is Google-only (password_hash NULL, google_sub set)',
    created.owner.password_hash === null && created.owner.google_sub === newSub);
  const items = await db.all('SELECT id FROM items WHERE owner_id = ?', [created.owner.id]);
  const settings = await db.one('SELECT owner_id FROM settings WHERE owner_id = ?', [created.owner.id]);
  check('new owner gets settings + 3 starter items', Boolean(settings) && items.length === 3, `items=${items.length}`);
  check('password login check fails for Google-only owner (no throw)',
    verifyPassword('apa-pun-123', created.owner.password_hash) === false);

  // 3. Same sub again resolves to the same owner, no duplicate.
  const again = await google.resolveUser({ sub: newSub, email: newEmail, email_verified: true, name: 'Pemilik Google' });
  check('resolveUser same sub -> same owner, not created',
    again.created === false && again.owner.id === created.owner.id);

  // 4. Verified email matching a password owner links google_sub to it.
  const linkEmail = `sso-link-${stamp}@example.id`;
  const linkSub = `sub-link-${stamp}`;
  const pre = await db.one(
    'INSERT INTO owners (email, password_hash, name, business_name, created_at) VALUES (?, ?, ?, ?, ?) RETURNING id',
    [linkEmail, hashPassword('sandirahasia8'), '', 'Rental Taut', nowISO()]
  );
  const linked = await google.resolveUser({ sub: linkSub, email: linkEmail, email_verified: true, name: 'Penaut' });
  check('resolveUser links by verified email to existing owner',
    linked.linked === true && linked.owner.id === pre.id && linked.owner.google_sub === linkSub);
  check('linked owner keeps password login', verifyPassword('sandirahasia8', linked.owner.password_hash) === true);

  // 5. A different Google account for an already-linked email is refused.
  err = null;
  try {
    await google.resolveUser({ sub: `sub-other-${stamp}`, email: linkEmail, email_verified: true, name: 'Penyusup' });
  } catch (e) { err = e; }
  check('resolveUser refuses second Google account for linked email (409)',
    err && err.status === 409 && err.code === 'GOOGLE_ACCOUNT_CONFLICT', err && err.code);

  // 6. State is single-use.
  const state = await google.createState();
  check('state consumes once', (await google.consumeState(state)) === true);
  check('state replay rejected', (await google.consumeState(state)) === false);
  check('bogus state rejected', (await google.consumeState('deadbeef'.repeat(8))) === false);

  // 7. Exchange cookie code is single-use and mints a normal session.
  const code = await google.createExchange(created.owner.id);
  const req = { headers: { cookie: `${google.EXCHANGE_COOKIE}=${code}`, host: 'localhost' } };
  const exchanged = await google.consumeExchange(req);
  check('exchange returns token + owner (login shape)',
    Boolean(exchanged && exchanged.token && exchanged.owner.email === newEmail));
  const session = exchanged && await db.one('SELECT owner_id FROM sessions WHERE token = ?', [exchanged.token]);
  check('exchange session row exists for owner', Boolean(session) && session.owner_id === created.owner.id);
  check('exchange replay rejected', (await google.consumeExchange(req)) === null);

  console.log(`\n=== SSO: ${pass} passed, ${fail} failed ===`);
  await pool.end();
  process.exit(fail ? 1 : 0);
}

main().catch(async (e) => {
  console.error('FAIL  verify-sso error:', e.message);
  await pool.end().catch(() => {});
  process.exit(1);
});
