'use strict';
// Seed script — `npm run seed` (creates the exact demo dataset of contract §7 when the DB
// is empty) and `npm run seed -- --reset` (wipes the DB files and reseeds fresh).
// NOTE: --reset deletes the DB files BEFORE requiring src/db.js — on Windows an open
// better-sqlite3 handle makes unlink fail with EBUSY.

const fs = require('node:fs');
const path = require('node:path');

const RESET = process.argv.includes('--reset');
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'bukusewa.db');

function die(msg) {
  console.error(`[seed] ERROR: ${msg}`);
  process.exit(1);
}

if (RESET) {
  console.log('[seed] --reset: deleting existing database files...');
  for (const suffix of ['', '-wal', '-shm']) {
    const file = DB_PATH + suffix;
    if (fs.existsSync(file)) {
      try {
        fs.unlinkSync(file);
        console.log(`[seed] deleted ${path.relative(process.cwd(), file)}`);
      } catch (err) {
        die(`cannot delete ${file} (${err.code}). Stop the running server first (it holds the DB open).`);
      }
    }
  }
}

// Requiring src/db.js (via src/seedData.js) opens the SQLite connection — only after deletion.
const { seedDatabase, ownerCount, DEMO_EMAIL, DEMO_PASSWORD } = require('../src/seedData');

if (RESET) {
  seedDatabase();
  console.log(`[seed] fresh demo dataset created (D = ${new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())})`);
} else if (ownerCount() > 0) {
  console.log('[seed] database already contains data — nothing to do.');
  console.log('[seed] use `npm run seed -- --reset` to wipe and reseed.');
  process.exit(0);
} else {
  const info = seedDatabase();
  console.log(`[seed] demo dataset created (D = ${info.today})`);
}

console.log(`[seed] demo login: ${DEMO_EMAIL} / ${DEMO_PASSWORD} (local dev/testing only — never show in the UI)`);
