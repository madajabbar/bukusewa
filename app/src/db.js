'use strict';
// SQLite database bootstrap — better-sqlite3, schema per contract §4.
// DB file lives at ./data/bukusewa.db (contract §1); directories are auto-created.

const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = process.env.BUKUSEWA_DATA_DIR || path.join(ROOT, 'data');
const DB_PATH = path.join(DATA_DIR, 'bukusewa.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

// NOTE: foreign keys are declared in the DDL but NOT enforced (SQLite default, PRAGMA off).
// This is required by contract §6.7: deleting an item that only has historical (returned/
// cancelled) bookings must succeed and those bookings' item_id "becomes inert" while the
// denormalized item_name snapshot keeps history readable.
db.exec(`
CREATE TABLE IF NOT EXISTS owners (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name          TEXT NOT NULL,
  business_name TEXT NOT NULL,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  owner_id   INTEGER NOT NULL REFERENCES owners(id),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS items (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id       INTEGER NOT NULL REFERENCES owners(id),
  name           TEXT NOT NULL,
  quantity_total INTEGER NOT NULL CHECK (quantity_total >= 1),
  price_per_day  INTEGER NOT NULL CHECK (price_per_day >= 0),
  status         TEXT NOT NULL DEFAULT 'available'
                 CHECK (status IN ('available','rented_out','maintenance')),
  notes          TEXT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id       INTEGER NOT NULL REFERENCES owners(id),
  item_id        INTEGER NOT NULL REFERENCES items(id),
  item_name      TEXT NOT NULL,
  customer_name  TEXT NOT NULL,
  customer_phone TEXT,
  start_date     TEXT NOT NULL,
  end_date       TEXT NOT NULL,
  quantity       INTEGER NOT NULL CHECK (quantity >= 1),
  total_price    INTEGER NOT NULL CHECK (total_price >= 0),
  status         TEXT NOT NULL DEFAULT 'booked'
                 CHECK (status IN ('booked','returned','cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'belum_bayar'
                 CHECK (payment_status IN ('belum_bayar','dp','lunas')),
  notes          TEXT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id   INTEGER NOT NULL REFERENCES owners(id),
  booking_id INTEGER NOT NULL REFERENCES bookings(id),
  amount     INTEGER NOT NULL CHECK (amount > 0),
  method     TEXT NOT NULL CHECK (method IN ('tunai','transfer','qris')),
  note       TEXT,
  paid_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id      INTEGER NOT NULL UNIQUE REFERENCES owners(id),
  business_name TEXT NOT NULL DEFAULT '',
  owner_name    TEXT NOT NULL DEFAULT '',
  phone         TEXT NOT NULL DEFAULT '',
  address       TEXT NOT NULL DEFAULT '',
  bank_account  TEXT NOT NULL DEFAULT '',
  qris_note     TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_items_owner        ON items(owner_id);
CREATE INDEX IF NOT EXISTS idx_bookings_owner     ON bookings(owner_id);
CREATE INDEX IF NOT EXISTS idx_bookings_conflict  ON bookings(owner_id, item_id, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_payments_booking   ON payments(booking_id);
`);

module.exports = { db, DB_PATH, ROOT };
