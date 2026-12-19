'use strict';
// Seed data — contract §7 (MANDATORY, exact). Used ONLY by the explicit
// `npm run seed` (scripts/seed.js) for dev/test. Production never auto-seeds
// (IOFI-20261219-10): a fresh production database starts empty and the first
// owner registers normally.
//
// D = the Asia/Jakarta calendar date at seed time ("today").
// The demo account exists ONLY here (contract §3.5) — never surface it in any UI.

const bcrypt = require('bcryptjs');
const { db, tx } = require('./db');
const { todayJakarta, nowISO, jakartaToISO, addDays } = require('./tz');

const DEMO_EMAIL = 'demo@bukusewa.id';
const DEMO_PASSWORD = 'demo1234';

async function seedDatabase({ today } = {}) {
  const D = today || todayJakarta();
  const now = nowISO();
  const passwordHash = bcrypt.hashSync(DEMO_PASSWORD, 10);

  return tx(async (exec) => {
    const ownerRow = await exec.one(
      `INSERT INTO owners (email, password_hash, name, business_name, created_at) VALUES (?, ?, ?, ?, ?) RETURNING id`,
      [DEMO_EMAIL, passwordHash, 'Budi Santoso', 'Sewa Tenda Makmur Jaya', now]
    );
    const ownerId = ownerRow.id;

    await exec.query(
      `INSERT INTO settings (owner_id, business_name, owner_name, phone, address, bank_account, qris_note)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        ownerId,
        'Sewa Tenda Makmur Jaya',
        'Budi Santoso',
        '6281234567890',
        'Jl. Raya Timur No. 12, Kudus',
        'BCA 1234567890 a.n. Budi Santoso',
        'QRIS statis terpasang di warung / minta foto ke admin',
      ]
    );

    // Items — exactly the 10 from contract §7 (statuses exactly as the table: note item 1
    // is stored 'available' even though booking #1 covers today; the seed table is authoritative
    // for final seeded state. Any booking write via the API triggers recompute per §4).
    const items = [
      ['Tenda Pesta 4x6 m', 6, 150000, 'available', null],
      ['Tenda Pesta 3x4 m', 4, 100000, 'available', null],
      ['Kursi Plastik Merah', 200, 3000, 'available', null],
      ['Meja Plastik 120 cm', 30, 10000, 'available', null],
      ['Sound System Portable 10 inch', 3, 250000, 'available', null],
      ['Speaker Aktif 15 inch + Mic', 2, 350000, 'available', null],
      ['Panggung Modular 1x2 m (per keping)', 20, 25000, 'available', null],
      ['Kipas Angin Berdiri', 10, 15000, 'available', null],
      ['Genset 2000 Watt', 1, 400000, 'maintenance', 'Servis karburator'],
      ['Tirai Pelaminan Sederhana', 2, 200000, 'available', null],
    ];
    const itemIds = [];
    for (const it of items) {
      const row = await exec.one(
        `INSERT INTO items (owner_id, name, quantity_total, price_per_day, status, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
        [ownerId, it[0], it[1], it[2], it[3], it[4], now, now]
      );
      itemIds.push(row.id);
    }

    // Bookings — exactly the 5 from contract §7, relative to D.
    const bookings = [
      // id, item(ref), customer, phone, start, end, qty, total, status, payment_status, notes
      [1, 'Ibu Sari', '6281212345678', D, addDays(D, 1), 2, 600000, 'booked', 'dp', 'Wedding halaman rumah'],
      [5, 'Pak Joko', '6281377712345', addDays(D, 3), addDays(D, 3), 1, 250000, 'booked', 'belum_bayar', 'Hajatan RT 05'],
      [3, 'Bu Ratna', '6285700011122', addDays(D, -7), addDays(D, -5), 50, 150000, 'returned', 'lunas', null],
      [4, 'Pak Andi', '6281299988877', addDays(D, -2), addDays(D, -1), 5, 50000, 'cancelled', 'belum_bayar', null],
      [6, 'Pak Hendra', '6285612349876', addDays(D, -4), addDays(D, -2), 1, 350000, 'booked', 'dp', null],
    ];
    const bookingIds = [];
    for (let i = 0; i < bookings.length; i += 1) {
      const b = bookings[i];
      const createdAt = new Date(Date.parse(now) + i * 60 * 1000).toISOString();
      const row = await exec.one(
        `INSERT INTO bookings (owner_id, item_id, item_name, customer_name, customer_phone, start_date, end_date,
                               quantity, total_price, status, payment_status, notes, created_at, updated_at)
         VALUES (?, ?, (SELECT name FROM items WHERE id = ?), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
        [
          ownerId, itemIds[b[0] - 1], itemIds[b[0] - 1], b[1], b[2], b[3], b[4],
          b[5], b[6], b[7], b[8], b[9], createdAt, createdAt,
        ]
      );
      bookingIds.push(row.id);
    }

    // Payments — exactly the 3 from contract §7, with Jakarta local times.
    const payments = [
      [bookingIds[0], 300000, 'transfer', 'DP 50%', jakartaToISO(D, '10:00')],
      [bookingIds[2], 150000, 'tunai', 'Bayar penuh saat kembali', jakartaToISO(addDays(D, -5), '15:00')],
      [bookingIds[4], 150000, 'qris', 'DP via QRIS', jakartaToISO(addDays(D, -4), '19:30')],
    ];
    for (const pay of payments) {
      await exec.query(
        'INSERT INTO payments (owner_id, booking_id, amount, method, note, paid_at) VALUES (?, ?, ?, ?, ?, ?)',
        [ownerId, pay[0], pay[1], pay[2], pay[3], pay[4]]
      );
    }

    return { ownerId, ownerEmail: DEMO_EMAIL, today: D };
  });
}

async function ownerCount() {
  const row = await db.one('SELECT COUNT(*) AS n FROM owners');
  return row.n;
}

module.exports = { seedDatabase, ownerCount, DEMO_EMAIL, DEMO_PASSWORD };
