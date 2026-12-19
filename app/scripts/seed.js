'use strict';
// Seed script — `npm run seed` creates the exact demo dataset of contract §7
// when the database is empty. Dev/test ONLY (IOFI-20261219-10): it refuses to
// run in production, and production never auto-seeds.
//
// `npm run seed -- --reset` empties a *test* database and reseeds. Because
// deleting rows is destructive, --reset additionally requires the explicit
// confirmation env BUKUSEWA_SEED_RESET_CONFIRM=reset-test-db, and still
// refuses in production. Point DATABASE_URL at a disposable test database
// (e.g. a Neon test branch) before using it.

const { db, tx, pool } = require('../src/db');
const { seedDatabase, ownerCount, DEMO_EMAIL, DEMO_PASSWORD } = require('../src/seedData');

const RESET = process.argv.includes('--reset');

function isProduction() {
  return process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
}

async function main() {
  if (isProduction()) {
    console.error('[seed] ERROR: seed demo menolak jalan di produksi.');
    process.exit(1);
  }

  if (RESET) {
    if (process.env.BUKUSEWA_SEED_RESET_CONFIRM !== 'reset-test-db') {
      console.error(
        '[seed] ERROR: --reset menghapus isi database test. Set ' +
          'BUKUSEWA_SEED_RESET_CONFIRM=reset-test-db dan pastikan DATABASE_URL ' +
          'menunjuk database test sekali pakai, bukan produksi.'
      );
      process.exit(1);
    }
    console.log('[seed] --reset: mengosongkan database test...');
    await tx(async (exec) => {
      // FK order: children first. Test database only (guarded above).
      for (const table of ['payments', 'bookings', 'sessions', 'settings', 'items', 'owners']) {
        await exec.query(`DELETE FROM ${table}`);
      }
      // Restart identities so the demo dataset gets the contract §7 ids again.
      for (const table of ['owners', 'items', 'bookings', 'payments', 'settings']) {
        await exec.query(`ALTER TABLE ${table} ALTER COLUMN id RESTART WITH 1`);
      }
    });
    const info = await seedDatabase();
    console.log(`[seed] fresh demo dataset created (D = ${info.today})`);
  } else if ((await ownerCount()) > 0) {
    console.log('[seed] database already contains data — nothing to do.');
    console.log('[seed] use `npm run seed -- --reset` (database test saja) to wipe and reseed.');
    await pool.end();
    return;
  } else {
    const info = await seedDatabase();
    console.log(`[seed] demo dataset created (D = ${info.today})`);
  }

  console.log(`[seed] demo login: ${DEMO_EMAIL} / ${DEMO_PASSWORD} (local dev/testing only — never show in the UI)`);
  await pool.end();
}

main().catch(async (err) => {
  console.error('[seed] ERROR:', err.message);
  await pool.end().catch(() => {});
  process.exit(1);
});
