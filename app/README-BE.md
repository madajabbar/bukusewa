# BukuSewa — Backend (MVP, contract v1.1)

Node.js + Express 4 + better-sqlite3 + bcryptjs. One process, one server on **port 3000**, serving
the JSON API under `/api/*` and the static frontend SPA from `./public` (SPA fallback for unknown
non-API GET routes). Implements `docs/04b-api-contract.md` (v1.1, BINDING) exactly.

## How to run

```bash
cd app
npm install          # express, better-sqlite3, bcryptjs (nothing else)
npm run seed         # seeds the exact demo dataset (contract §7) when the DB is empty
npm start            # http://localhost:3000  (Windows Git Bash: fine as-is)
```

- `npm run seed -- --reset` — wipes `data/bukusewa.db*` and reseeds fresh. **Stop the server
  first** (Windows holds the file lock while the server runs; the script will say so otherwise).
- On first boot with an empty DB the server auto-seeds the demo dataset (contract §7).
- Demo login (seed only, NEVER show in any UI): `demo@bukusewa.id` / `demo1234`.

## Layout

| Path | Purpose |
|---|---|
| `server.js` | Entry: JSON body limit (100 KB), API mounting, static+SPA fallback, error handler, backup scheduler |
| `src/db.js` | better-sqlite3 connection + schema (contract §4 DDL + indexes), DB at `./data/bukusewa.db` |
| `src/tz.js` | Single shared Asia/Jakarta (WIB) helper: "today", month bounds, ISO conversion (§8.6) |
| `src/logic.js` | Availability/conflict rule (§5, inclusive overlap), item-status & payment-status recompute |
| `src/auth.js`, `src/middleware.js` | Opaque tokens (32-byte hex), 30-day expiry, bcrypt(10), Bearer auth, in-memory login rate limiter |
| `src/routes/` | `auth.js`, `items.js`, `bookings.js` (+ availability + payments), `dashboard.js`, `export.js`, `settings.js` |
| `src/backup.js` | Daily online backup via `db.backup()` into `./backups/bukusewa-YYYY-MM-DD.db`, hourly check, keeps last 14 |
| `scripts/seed.js` | `npm run seed` / `npm run seed -- --reset` |
| `scripts/verify.js` | Full verification harness: 130 curl-based assertions across all 18 endpoints (happy + error paths). Run while the server is up: `node scripts/verify.js`. Exit 0 = all pass |

## Endpoint status (18/18 implemented and verified)

| # | Method | Path | Status | Verified behaviour |
|---|---|---|---|---|
| 1 | POST | `/api/auth/register` | PASS | 201 + token; 1 transaction: owner + settings + exactly 3 starter items; 409 `EMAIL_TAKEN`; 400 weak password/bad email |
| 2 | POST | `/api/auth/login` | PASS | 200 + token; 401 `INVALID_CREDENTIALS`; 400 missing fields; 429 `RATE_LIMITED` after 10 attempts/15 min/IP (fixed window, counts all attempts, valid logins included) |
| 3 | POST | `/api/auth/logout` | PASS | 200 `{ok:true}`; deletes session; token dead afterwards; 401 without token |
| 4 | GET | `/api/items` | PASS | Owner-scoped; `status` + case-insensitive `q` filters; bad enum → 400 |
| 5 | POST | `/api/items` | PASS | 201 `available`; 400 on empty name, qty < 1, float/negative price |
| 6 | PUT | `/api/items/:id` | PASS | Partial; `maintenance`/`available` settable; writing `rented_out` → 400; cross-owner/non-integer id → 404 |
| 7 | DELETE | `/api/items/:id` | PASS | 409 `ITEM_HAS_ACTIVE_BOOKINGS` when booked bookings exist; history survives via `item_name` snapshot; cross-owner → 404 |
| 8 | GET | `/api/bookings` | PASS | Filters `status` (incl. derived `overdue`), `payment_status`, `from`/`to`, `q`; order `start_date DESC, id DESC`; includes `total_paid` |
| 9 | POST | `/api/bookings` | PASS | Conflict check + INSERT in ONE `db.transaction`; 409 `BOOKING_CONFLICT` (+`conflicts[]`), `ITEM_IN_MAINTENANCE`, `INSUFFICIENT_STOCK` (qty ≤ 0 or > stock); 400 validation; 404 cross-owner item; per-day per-unit stock math |
| 10 | GET | `/api/bookings/:id` | PASS | Booking + `total_paid` + `remaining` + payments; 404 cross-owner/unknown/non-integer |
| 11 | PUT | `/api/bookings/:id` | PASS | Date/qty/item edits re-check availability (excluding itself) in one transaction with the UPDATE; transitions per §4 (`cancelled→returned` etc. → 400; manual `overdue` → 400); `total_price` change recomputes `payment_status`; item-status recompute |
| 12 | GET | `/api/availability` | PASS | Read-only; `available`, `available_quantity`, `conflicts[]`; maintenance → 200 `available:false` + `reason:"maintenance"`; `exclude_booking_id` supported; 400/404 errors |
| 13 | POST | `/api/bookings/:id/payments` | PASS | Append + recompute in one transaction; overpay allowed → `lunas`; 400 on amount/method; 404 cross-owner |
| 14 | DELETE | `/api/bookings/:id/payments/:pid` | PASS | Hard delete + recompute in one transaction (`lunas→dp→belum_bayar` chain verified); wrong `:pid`/cross-owner → 404 |
| 15 | GET | `/api/dashboard` | PASS | WIB "today"; `bookings_today`, `items_out` (sum qty), unpaid (count + remaining total, sorted desc), `revenue_this_month` (Jakarta month bounds) |
| 16 | GET | `/api/export` | PASS | Full owner dataset JSON; `Content-Disposition: attachment; filename="bukusewa-export-<WIB-date>.json"`; no password hashes, no sessions, no other tenants |
| 17 | GET | `/api/settings` | PASS | Owner's row; isolated per tenant |
| 18 | PUT | `/api/settings` | PASS | Partial string fields; non-string → 400; returns full object |

Extras (explicitly allowed by §8.8): `GET /api/health` → `{"ok":true}` (unauthenticated, exempt from the 18 budget); unknown `/api/*` → 404 JSON `NOT_FOUND`, never the SPA fallback; malformed JSON and >100 KB bodies → 400 `VALIDATION_ERROR`.

**Verification: `node scripts/verify.js` → 130 passed, 0 failed.** Covers every endpoint's happy path
plus 401 (no/bad/expired token), 404 (cross-owner everywhere, non-integer ids), 409 (double booking
incl. the inclusive-end overlap rule, maintenance, stock, delete-guard), 422-class 400s (validation),
429 (rate limit, incl. "valid logins count too"), token expiry at 30 days (expired row deleted on
access), isolation between two tenants, WIB date derivation, and backup retention (14 files).

## Deviations from contract

**None functional.** Every path, field name, status code, enum value, and transactional guarantee of
`04b-api-contract.md` v1.1 is implemented as written. The following are documented judgment calls on
points where the contract is ambiguous or self-conflicting:

1. **`quantity ≤ 0` on booking create/edit → 409 `INSUFFICIENT_STOCK`** (not 400). §2's error table
   explicitly assigns "Requested quantity ≤ 0" to `INSUFFICIENT_STOCK`; §6.9's prose ("quantity >= 1"
   under field validation) would imply 400. Resolved in favor of the §2 error catalog. Non-integer
   quantity is still 400 `VALIDATION_ERROR`.
2. **`available_quantity` is clamped at 0.** §5.5's formula can go negative only when an owner reduced
   `quantity_total` below already-active bookings (documented MVP limitation, §6.6). The clamp keeps
   the reported "units free" sane; all other math is exactly §5.
3. **Seed stores item statuses exactly as the §7 table** — item 1 is `available` even though seed
   booking #1 covers today. The §7 table is the explicit, QA-testable final state; the §4 auto-recompute
   (`rented_out`) applies on every booking write through the API (verified: creating a today-booking
   flips the item to `rented_out`).
4. **FK constraints are declared but not enforced** (SQLite default, `PRAGMA foreign_keys` off — see
   `src/db.js`). Required by §6.7: deleting an item with only historical bookings must succeed and
   those bookings' `item_id` "becomes inert" while `item_name` keeps history readable. All scoping and
   integrity are enforced in code (better-sqlite3 is synchronous, so the transactional guarantees hold).
5. **`GET /api/availability` includes `reason`** (`'maintenance'` per §6.12, plus additive
   `'insufficient_stock'`/`'conflict'`) so the frontend can show why. Extra response fields only;
   contract fields unchanged.
6. **Register is rate-limited too** (recommended by §3.3, not binding) — separate bucket from login, so
   login testing/limits are unaffected.

Note (not a deviation): the build task mentioned `app/db/` for the SQLite file; contract §1 fixes the
path as `./data/bukusewa.db` — the contract wins, the directory auto-creates.

## Notes for integration / QA

- **Run only ONE server instance on port 3000.** Node binds `::` (dual-stack); a stray second server
  bound to the other stack can silently share the port and split traffic (this bit the developer
  during testing). `netstat -ano | findstr :3000` should show one LISTENING PID.
- The login rate limiter is in-memory (`Map<ip, …>`), fixed 15-minute windows, **restart resets it**.
  Tests hammering login will trip it — by design.
- All "today"/"this month" logic is **Asia/Jakarta** regardless of system timezone (`src/tz.js`).
- Backups land in `app/backups/`, one per WIB day, last 14 kept; restore is ops-only, not exposed.
- Production HTTPS is a reverse-proxy concern (nginx/Caddy in front of port 3000) — no TLS code here.
- The demo dataset dates are relative to the seed day `D` (WIB): booking #1 is "today", #5 displays
  `overdue`. Reseed (`npm run seed -- --reset`) to re-anchor the demo data to today.
