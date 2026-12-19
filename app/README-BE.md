# BukuSewa — Backend (contract v1.1, Postgres/Neon + Vercel)

Node.js + Express 4 + `pg` (Postgres/Neon) + bcryptjs. Locally one process on **port 3000**;
in production the same app runs as a Vercel Function (`api/index.js`, Root Directory `app/`)
with the SPA in `./public` served statically. Implements `docs/04b-api-contract.md` (v1.1, BINDING)
exactly; `DATABASE_URL` comes from the environment only.

## How to run

```bash
cd app
npm install          # express, pg, bcryptjs (nothing else)
DATABASE_URL=postgres://... npm run seed   # demo dataset (contract §7), dev/test DB only
DATABASE_URL=postgres://... npm start      # http://localhost:3000
```

- `npm run seed -- --reset` — empties a **test** database and reseeds; requires
  `BUKUSEWA_SEED_RESET_CONFIRM=reset-test-db` and refuses in production.
- Production never auto-seeds; a fresh production database starts empty.
- Demo login (seed only, NEVER show in any UI): `demo@bukusewa.id` / `demo1234`.

## Layout

| Path | Purpose |
|---|---|
| `server.js` / `api/index.js` | Local entry / Vercel Function entry, both wrapping `src/app.js` |
| `src/app.js` | App factory: JSON body limit (100 KB), API mounting, static+SPA fallback, error handler, `/api/health`, `/api/config` (donation URL) |
| `src/db.js` | `pg` pool + idempotent Postgres schema migration (contract §4 tables/indexes), `DATABASE_URL` from env |
| `src/tz.js` | Single shared Asia/Jakarta (WIB) helper: "today", month bounds, ISO conversion (§8.6) |
| `src/logic.js` | Availability/conflict rule (§5, inclusive overlap), item-status & payment-status recompute |
| `src/auth.js`, `src/middleware.js` | Opaque tokens (32-byte hex), 30-day expiry, bcrypt(10), Bearer auth, in-memory login rate limiter |
| `src/routes/` | `auth.js`, `items.js`, `bookings.js` (+ availability + payments), `dashboard.js`, `export.js`, `settings.js` |
| `scripts/seed.js` | `npm run seed` / `npm run seed -- --reset` |
| `scripts/verify.js` | Full verification harness: curl-based assertions across all 18 endpoints (happy + error paths) against a seeded **test** Postgres. Run while the server is up with `DATABASE_URL` set. Exit 0 = all pass |
| `scripts/verify-concurrency.js` | Parallel last-unit race: exactly one booking wins, the other gets 409 |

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
| 9 | POST | `/api/bookings` | PASS | Conflict check + INSERT in ONE Postgres transaction with the item row locked `FOR UPDATE`; 409 `BOOKING_CONFLICT` (+`conflicts[]`), `ITEM_IN_MAINTENANCE`, `INSUFFICIENT_STOCK` (qty ≤ 0 or > stock); 400 validation; 404 cross-owner item; per-day per-unit stock math |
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

**Verification: `npm run verify` against a seeded test Postgres (see PR for the run count).** Covers every endpoint's happy path
plus 401 (no/bad/expired token), 404 (cross-owner everywhere, non-integer ids), 409 (double booking
incl. the inclusive-end overlap rule, maintenance, stock, delete-guard), 422-class 400s (validation),
429 (rate limit, incl. "valid logins count too"), token expiry at 30 days (expired row deleted on
access), isolation between two tenants, and WIB date derivation.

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
4. **FKs are enforced except `bookings.item_id`** (Postgres, see `src/db.js`). Required by §6.7:
   deleting an item with only historical bookings must succeed and those bookings' `item_id`
   "becomes inert" while `item_name` keeps history readable. All other relationships are
   FK-enforced; booking writes lock the item row `FOR UPDATE` inside their transaction.
5. **`GET /api/availability` includes `reason`** (`'maintenance'` per §6.12, plus additive
   `'insufficient_stock'`/`'conflict'`) so the frontend can show why. Extra response fields only;
   contract fields unchanged.
6. **Register is rate-limited too** (recommended by §3.3, not binding) — separate bucket from login, so
   login testing/limits are unaffected.


## Notes for integration / QA

- **Run only ONE server instance on port 3000.** Node binds `::` (dual-stack); a stray second server
  bound to the other stack can silently share the port and split traffic (this bit the developer
  during testing). `netstat -ano | findstr :3000` should show one LISTENING PID.
- The login rate limiter is in-memory (`Map<ip, …>`), fixed 15-minute windows, **restart resets it**.
  Tests hammering login will trip it — by design.
- All "today"/"this month" logic is **Asia/Jakarta** regardless of system timezone (`src/tz.js`).
- No local backup scheduler: data lives in Neon Postgres; use Neon's backup/branching. Export JSON remains the owner's own copy.
- Production HTTPS is provided by Vercel — no TLS code here.
- The demo dataset dates are relative to the seed day `D` (WIB): booking #1 is "today", #5 displays
  `overdue`. Reseed a test database (`npm run seed -- --reset`, guarded) to re-anchor demo data.
