# 04b — API Contract: BukuSewa MVP

> Status: **BINDING**. Backend and Frontend agents implement **in parallel** against this document. Neither side may rename paths, fields, status codes, or enum values without a revision of this file.
> Consumers: Backend agent (implements), Frontend agent (consumes), QA (tests against seed data).
> Companion PRD: `docs/04-prd.md` (Bahasa Indonesia). PRD defines WHAT; this file defines the exact WIRE FORMAT.
>
> **v1.1 — revised per Advisor verdict GO-WITH-CONDITIONS (2026-11-01).** Changes: (1) multi-tenant via `POST /api/auth/register` + `owner_id` scoping on all data tables; (2) payment void endpoint `DELETE /api/bookings/:id/payments/:pid`; (3) trust floor — daily SQLite backup + `GET /api/export`, Asia/Jakarta timezone mandated; (4) transactions for conflict-check+insert, login rate limit, 30-day token expiry, `POST /api/auth/logout`, HTTPS deployment note; (5) endpoint count raised 14 → **18** (advisor-mandated additions; no endpoint was removed to compensate).

---

## 1. Stack (FIXED — not negotiable in this MVP)

- **Runtime:** Node.js ≥ 20, single process, single server.
- **Framework:** Express 4.
- **Database:** SQLite via `better-sqlite3`, DB file at `./data/bukusewa.db` (auto-created; directory auto-created).
- **Backups:** automatic daily SQLite backup into `./backups/` (details in §8.5) — uses `better-sqlite3`'s built-in online backup API; no extra dependency.
- **Password hashing:** `bcryptjs` (10 salt rounds).
- **Server layout:** ONE server on **port 3000**:
  - All API routes under `/api/*` respond with JSON.
  - Everything else serves static files from `./public`; unknown non-API GET routes fall back to `./public/index.html` (SPA routing).
  - No build step. Frontend = vanilla JS SPA (plain HTML/CSS/JS, ES modules allowed).
- **Dependencies (all):** `express`, `better-sqlite3`, `bcryptjs`. Nothing else (no JWT lib, no ORM, no CORS lib — same origin; no rate-limit lib — hand-rolled in-memory; no scheduler lib — `setInterval`).

## 2. Conventions

- **Base URL:** `http://localhost:3000`
- **Content-Type:** `application/json` for all API requests and responses (except static files and `GET /api/export`, which sets `Content-Disposition: attachment`).
- **Dates:** calendar dates as `YYYY-MM-DD` strings (e.g. `"2026-06-12"`). No times, no timezones in stored values. Comparisons are plain string comparisons (safe for ISO dates). Store as SQLite `TEXT`.
- **Timezone (MANDATORY):** all "today" calculations and every date-derived behavior (overdue derivation, item `rented_out` recompute, dashboard "today", revenue month boundaries, backup file dates) use **Asia/Jakarta (WIB, UTC+7)** on the server — regardless of the server's system timezone. Reference implementation: `new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())` → `YYYY-MM-DD`.
- **Money:** integer rupiah (e.g. `150000`). Never floats. Store as SQLite `INTEGER`.
- **Multi-tenancy:** `owner_id` is **internal**. It is resolved server-side from the session token; it never appears in request bodies and may be omitted from response examples below. Every endpoint returns ONLY the requesting owner's data (see §3.4).
- **Auth:** every endpoint except `POST /api/auth/register` and `POST /api/auth/login` requires header `Authorization: Bearer <token>`. Missing/malformed/unknown/expired token → `401` with code `UNAUTHORIZED`.
- **Success responses:** return the JSON payload directly — no `{ "data": ... }` wrapper.
- **Error responses (uniform, ALL endpoints):**
  ```json
  { "error": { "code": "MACHINE_READABLE_CODE", "message": "Human-readable message (may be in English; frontend will translate to Bahasa Indonesia)" } }
  ```

| HTTP | `error.code` | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Missing/invalid fields, `start_date > end_date`, non-integer money, weak password, unknown enum value, manual `overdue` set, etc. |
| 401 | `INVALID_CREDENTIALS` | Login with wrong email/password. |
| 401 | `UNAUTHORIZED` | Missing/invalid/expired token on a protected endpoint. |
| 404 | `NOT_FOUND` | Unknown `/api/*` route, or an existing `:id` that belongs to ANOTHER owner (never 403 — do not leak existence). |
| 409 | `BOOKING_CONFLICT` | Creating/updating a booking would overlap an active booking beyond available stock. |
| 409 | `ITEM_IN_MAINTENANCE` | Booking an item whose status is `maintenance`. |
| 409 | `INSUFFICIENT_STOCK` | Requested quantity ≤ 0 or exceeds the item's `quantity_total` (non-date reason). |
| 409 | `ITEM_HAS_ACTIVE_BOOKINGS` | Deleting an item that has any booking with status `booked`. |
| 409 | `EMAIL_TAKEN` | Registering with an email that already exists. |
| 429 | `RATE_LIMITED` | Login rate limit exceeded (§3.3). |
| 500 | `INTERNAL_ERROR` | Unhandled server error. |

## 3. Auth Model (decision, written as fixed)

**3.1 Registration EXISTS (advisor condition — overrides the v1.0 no-registration decision).** `POST /api/auth/register` creates a new tenant (owner): business name, email, password. Single short form; **no email verification, no password reset, no multi-step onboarding in MVP**. On success the new owner is immediately logged in (token returned). Onboarding seeds the new tenant with exactly **3 starter items** (Tenda Pesta 4x6 m; Kursi Plastik Merah; Sound System Portable 10 inch — see §6.1) and a settings row with `business_name` prefilled — **NOT the full demo dataset**.

**3.2 Sessions & token lifecycle.** Opaque random token (`crypto.randomBytes(32).toString("hex")`) stored in `sessions`. **Tokens expire after 30 days**: the auth middleware rejects (deletes the row, responds `401 UNAUTHORIZED`) any session whose `created_at` is older than 30 days (age computed with Asia/Jakarta calendar math or plain timestamp comparison — either is acceptable; 30 × 24h). `POST /api/auth/logout` deletes the session row. Frontend must also clear its stored token on logout and on any 401.

**3.3 Login rate limit (MANDATORY).** In-memory limiter on `POST /api/auth/login`: **max 10 attempts per 15-minute window per IP** (fixed window; counts all attempts, successful or not). Exceeding it → `429 { "error": { "code": "RATE_LIMITED", "message": "Too many login attempts. Try again in 15 minutes." } }`. Implementation: a `Map<ip, {count, windowStart}>`, no persistence; reset on server restart is acceptable. Applying the same limiter to `POST /api/auth/register` is recommended but not binding.

**3.4 Multi-tenant scoping (BINDING).** The auth middleware resolves `owner_id` from the token and attaches it to the request. Every SELECT/INSERT/UPDATE/DELETE on `items`, `bookings`, `payments`, and `settings` **MUST filter/scope by that `owner_id`**. A `:id` belonging to another owner responds `404 NOT_FOUND` (never 403). No endpoint may list or expose another tenant's data, and no request body field can override `owner_id`.

**3.5 Demo credentials — where they may and may not appear.** The demo account `demo@bukusewa.id` / `demo1234` exists **ONLY in the seed script** (§7) for local development and testing. The login screen must contain **no credential hints, autofills, or "try demo" buttons** — in production it shows only the Masuk/Daftar forms. Frontend and backend both enforce this; QA treats any demo hint on the login screen as a defect.

## 4. Data Model (SQLite)

```sql
CREATE TABLE owners (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,            -- bcryptjs
  name          TEXT NOT NULL,
  business_name TEXT NOT NULL,
  created_at    TEXT NOT NULL             -- ISO datetime
);

CREATE TABLE sessions (
  token      TEXT PRIMARY KEY,            -- opaque random hex
  owner_id   INTEGER NOT NULL REFERENCES owners(id),
  created_at TEXT NOT NULL                -- ISO datetime; expires after 30 days (§3.2)
);

CREATE TABLE items (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id       INTEGER NOT NULL REFERENCES owners(id),   -- tenant scope
  name           TEXT NOT NULL,
  quantity_total INTEGER NOT NULL CHECK (quantity_total >= 1),
  price_per_day  INTEGER NOT NULL CHECK (price_per_day >= 0),  -- rupiah/day
  status         TEXT NOT NULL DEFAULT 'available'
                 CHECK (status IN ('available','rented_out','maintenance')),
  notes          TEXT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

CREATE TABLE bookings (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id       INTEGER NOT NULL REFERENCES owners(id),   -- tenant scope
  item_id        INTEGER NOT NULL REFERENCES items(id),
  item_name      TEXT NOT NULL,           -- denormalized snapshot at creation (history survives item deletion)
  customer_name  TEXT NOT NULL,
  customer_phone TEXT,                    -- normalized "62..." when present
  start_date     TEXT NOT NULL,           -- YYYY-MM-DD (pickup / mulai sewa)
  end_date       TEXT NOT NULL,           -- YYYY-MM-DD (return / kembali), >= start_date
  quantity       INTEGER NOT NULL CHECK (quantity >= 1),
  total_price    INTEGER NOT NULL CHECK (total_price >= 0),
  status         TEXT NOT NULL DEFAULT 'booked'
                 CHECK (status IN ('booked','returned','cancelled')),  -- 'overdue' is DERIVED, never stored
  payment_status TEXT NOT NULL DEFAULT 'belum_bayar'
                 CHECK (payment_status IN ('belum_bayar','dp','lunas')),  -- recomputed by server on payment writes AND payment deletions
  notes          TEXT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

CREATE TABLE payments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id   INTEGER NOT NULL REFERENCES owners(id),       -- tenant scope (defense in depth; canonical scope = booking)
  booking_id INTEGER NOT NULL REFERENCES bookings(id),
  amount     INTEGER NOT NULL CHECK (amount > 0),
  method     TEXT NOT NULL CHECK (method IN ('tunai','transfer','qris')),
  note       TEXT,
  paid_at    TEXT NOT NULL                -- ISO datetime
);

CREATE TABLE settings (                   -- one row PER owner
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id      INTEGER NOT NULL UNIQUE REFERENCES owners(id),
  business_name TEXT NOT NULL DEFAULT '',
  owner_name    TEXT NOT NULL DEFAULT '',
  phone         TEXT NOT NULL DEFAULT '',  -- business WA number, format "628..."
  address       TEXT NOT NULL DEFAULT '',
  bank_account  TEXT NOT NULL DEFAULT '',  -- e.g. "BCA 1234567890 a.n. Budi Santoso"
  qris_note     TEXT NOT NULL DEFAULT ''   -- static QRIS reference shown on the nota
);

-- Recommended indexes (required in spirit: the conflict query must stay fast)
CREATE INDEX idx_items_owner        ON items(owner_id);
CREATE INDEX idx_bookings_owner     ON bookings(owner_id);
CREATE INDEX idx_bookings_conflict  ON bookings(owner_id, item_id, start_date, end_date);
CREATE INDEX idx_payments_booking   ON payments(booking_id);
```

### Status rules (authoritative)

**Booking `status`** — stored values `booked` | `returned` | `cancelled`; API responses may additionally show **`overdue`** (derived at read time when `status = 'booked' AND end_date < today`, with today = Asia/Jakarta). `overdue` can never be written.
- `booked` → `returned`: owner marks items back ("Barang Sudah Kembali").
- `booked` → `cancelled`: owner cancels; frees the date range immediately.
- `cancelled` → `booked` (re-activate): allowed, but MUST re-pass the availability check (excluding itself).
- `returned` → anything: allowed only back to `booked` with a re-run availability check.
- Any write to `status`/dates/quantity triggers item-status recompute (below).

**Item `status`** — stored values `available` | `rented_out` | `maintenance`.
- `maintenance` is owner-set (rusak/perawatan) and **blocks all new bookings** (409 `ITEM_IN_MAINTENANCE`) regardless of dates.
- `rented_out` / `available` are **server-maintained**: after any booking create/update-status, the server recomputes for the affected item: if any of the owner's bookings with `status = 'booked'` (incl. overdue) satisfies `start_date <= today <= end_date`, item status = `rented_out`, else `available` — **unless** the item is `maintenance` (maintenance always wins and is never auto-overwritten).
- Creating a booking for a future date does NOT set `rented_out` (item is still in the warehouse today).

**Booking `payment_status`** — recomputed by the server after every payment CREATE **and payment DELETE** and on booking `total_price` changes: `total_paid >= total_price` → `lunas`; `total_paid > 0` → `dp`; `total_paid = 0` → `belum_bayar`. Never written directly by clients.

## 5. Availability & Booking-Conflict Semantics (exact rule)

**Overlap condition (the rule):** two date ranges `[s1, e1]` and `[s2, e2]` overlap **iff**
`start1 <= end2 AND start2 <= end1` (string comparison on `YYYY-MM-DD`, **inclusive on both ends** — a booking ending June 12 and one starting June 12 DO conflict; deliberate, safer for owners).

**Availability of item `I` for range `[s, e]` with quantity `q`:**
1. If `I.status = 'maintenance'` → not available (`ITEM_IN_MAINTENANCE`).
2. If `q > I.quantity_total` → not available (`INSUFFICIENT_STOCK`).
3. Let `bookedQty(d)` = sum of `quantity` over all of the owner's bookings of item `I` with `status = 'booked'` (overdue included; `cancelled` and `returned` excluded) whose range satisfies the overlap rule with day `d` (i.e. `start_date <= d <= end_date`).
4. For every calendar day `d` in `[s, e]`: require `bookedQty(d) + q <= I.quantity_total`.
5. `available_quantity` reported = `I.quantity_total - max(bookedQty(d))` over days in `[s, e]`.

**Transaction requirement (BINDING):** on `POST /api/bookings` and on any `PUT /api/bookings/:id` that changes `item_id`/`start_date`/`end_date`/`quantity`, the **conflict check and the booking INSERT (or UPDATE) MUST run inside a single `better-sqlite3` transaction** (`db.transaction(...)`) — the check must not be able to race with a concurrent write between read and insert. The same transaction requirement applies to: payment create (insert + payment_status recompute), payment delete (delete + recompute), and register (owner + settings + starter items). `better-sqlite3` is synchronous, so this is straightforward; do not split these steps across awaits/requests.

The server enforces this rule on all booking writes — the frontend check is a convenience only.

## 6. Endpoints (exactly 18)

### 6.1 `POST /api/auth/register` — Auth: **no** (rate-limit recommended, not binding)
Request:
```json
{ "business_name": "Rental Cahaya Baru", "email": "owner@cahayabaru.id", "password": "sandirahasia8" }
```
Validation: `business_name` non-empty; `email` syntactically valid + globally unique (`409 EMAIL_TAKEN`); `password` ≥ 8 characters. Server, in ONE transaction: creates the owner (bcrypt hash), a settings row (with `business_name` prefilled, all other fields empty), and seeds exactly these **3 starter items** (all `available`) so the new tenant can try the app immediately — and nothing else:
- `Tenda Pesta 4x6 m` — quantity_total `4`, price_per_day `150000`
- `Kursi Plastik Merah` — quantity_total `100`, price_per_day `3000`
- `Sound System Portable 10 inch` — quantity_total `1`, price_per_day `250000`

Response `201` (immediately logged in; same shape as login):
```json
{
  "token": "3b7d9f1a5c2e8b4d6f0a1c3e5b7d9f1a3c5e7b9d1f3a5c7e9b1d3f5a7c9e1b3d",
  "owner": { "id": 7, "email": "owner@cahayabaru.id", "name": "", "business_name": "Rental Cahaya Baru" }
}
```
Errors: `400 VALIDATION_ERROR`, `409 EMAIL_TAKEN`, `500 INTERNAL_ERROR`.

### 6.2 `POST /api/auth/login` — Auth: **no** (rate-limited, §3.3)
Request:
```json
{ "email": "demo@bukusewa.id", "password": "demo1234" }
```
Response `200`:
```json
{
  "token": "9f1c3a7e8b2d4f6a0c5e1b9d7f3a5c8e2b4d6f8a0c1e3b5d7f9a1c3e5b7d9f1a",
  "owner": { "id": 1, "email": "demo@bukusewa.id", "name": "Budi Santoso", "business_name": "Sewa Tenda Makmur Jaya" }
}
```
Errors: `401 INVALID_CREDENTIALS`, `400 VALIDATION_ERROR` (missing fields), `429 RATE_LIMITED`.

### 6.3 `POST /api/auth/logout` — Auth: **yes**
Deletes the session row for the presented token (idempotent success; frontend also clears its stored token).
Response `200`: `{ "ok": true }`. Errors: `401 UNAUTHORIZED`.

### 6.4 `GET /api/items` — Auth: yes (owner-scoped)
Query params (all optional): `status` (`available`|`rented_out`|`maintenance`), `q` (substring of name, case-insensitive).
Response `200`:
```json
{
  "items": [
    { "id": 1, "name": "Tenda Pesta 4x6 m", "quantity_total": 6, "price_per_day": 150000, "status": "available", "notes": null },
    { "id": 3, "name": "Kursi Plastik Merah", "quantity_total": 200, "price_per_day": 3000, "status": "maintenance", "notes": "50 unit patah, diperbaiki" }
  ]
}
```

### 6.5 `POST /api/items` — Auth: yes
Request (all fields required except `notes`):
```json
{ "name": "Tenda Pesta 3x4 m", "quantity_total": 4, "price_per_day": 100000, "notes": "Warna biru" }
```
Response `201`: the created item object (same shape as in 6.4).
Errors: `400 VALIDATION_ERROR` (empty name, `quantity_total < 1`, negative price).

### 6.6 `PUT /api/items/:id` — Auth: yes
Request (partial OK; unknown fields ignored):
```json
{ "name": "Tenda Pesta 4x6 m", "quantity_total": 6, "price_per_day": 160000, "status": "maintenance", "notes": "1 tenda sobek" }
```
- Setting `status: 'maintenance'` is always allowed. Setting `status: 'available'` is allowed (clears rusak); **`rented_out` is server-managed — writing it directly returns `400 VALIDATION_ERROR`**.
- Reducing `quantity_total` below what active bookings need is allowed at MVP (documented limitation) — availability checks keep future bookings honest.
Response `200`: the updated item object.
Errors: `404 NOT_FOUND`, `400 VALIDATION_ERROR`.

### 6.7 `DELETE /api/items/:id` — Auth: yes
Rule: **409 `ITEM_HAS_ACTIVE_BOOKINGS`** if any of the owner's bookings with `status = 'booked'` references the item. Otherwise the item is deleted; historical bookings keep `item_name` (snapshot) and their `item_id` becomes inert (details remain readable).
Response `200`: `{ "ok": true }`. Errors: `404 NOT_FOUND`, `409 ITEM_HAS_ACTIVE_BOOKINGS`.

### 6.8 `GET /api/bookings` — Auth: yes (owner-scoped)
Query params (all optional, combinable):
- `status` (`booked`|`returned`|`cancelled`|`overdue` — `overdue` filters on the derived value),
- `payment_status` (`belum_bayar`|`dp`|`lunas`),
- `from`, `to` (`YYYY-MM-DD`; filters on `start_date`, inclusive),
- `q` (substring of `customer_name`, case-insensitive).
Default ordering: `start_date DESC, id DESC`. Each booking includes `status` with the `overdue` override applied and `total_paid`.
Response `200`:
```json
{
  "bookings": [
    {
      "id": 2, "item_id": 5, "item_name": "Sound System Portable 10 inch",
      "customer_name": "Pak Joko", "customer_phone": "6281377712345",
      "start_date": "2026-11-04", "end_date": "2026-11-04",
      "quantity": 1, "total_price": 250000,
      "status": "booked", "payment_status": "belum_bayar",
      "total_paid": 0, "notes": "Hajatan RT 05", "created_at": "2026-11-01T09:15:00.000Z"
    }
  ]
}
```

### 6.9 `POST /api/bookings` — Auth: yes
Request (required: `item_id`, `customer_name`, `start_date`, `end_date`, `quantity`, `total_price`):
```json
{
  "item_id": 1,
  "customer_name": "Ibu Sari",
  "customer_phone": "6281212345678",
  "start_date": "2026-06-12",
  "end_date": "2026-06-13",
  "quantity": 2,
  "total_price": 600000,
  "notes": "Wedding halaman rumah, pasang hari Jumat sore"
}
```
Server: validates fields (`start_date <= end_date`; integer money; `quantity >= 1`), runs §5 availability **and the INSERT inside one transaction**, creates the booking with `status = 'booked'`, `payment_status = 'belum_bayar'`, and recomputes item status.
Response `201`: the created booking object (same shape as 6.8, including `total_paid: 0`).
Errors:
- `400 VALIDATION_ERROR` — bad fields.
- `409 ITEM_IN_MAINTENANCE` — `{ "error": { "code": "ITEM_IN_MAINTENANCE", "message": "Item is under maintenance" } }`.
- `409 INSUFFICIENT_STOCK` — quantity exceeds `quantity_total`.
- `409 BOOKING_CONFLICT` — overlap with insufficient remaining stock:
  ```json
  { "error": { "code": "BOOKING_CONFLICT", "message": "Conflict with booking #2 (Ibu Sari, 2026-06-12 s/d 2026-06-13)", "conflicts": [ { "booking_id": 2, "customer_name": "Ibu Sari", "start_date": "2026-06-12", "end_date": "2026-06-13", "quantity": 2 } ] } }
  ```
  (the `conflicts` array is an addition to the uniform error shape; `code`/`message` are always present).

### 6.10 `GET /api/bookings/:id` — Auth: yes (owner-scoped)
Response `200` (booking + payments + computed fields — this powers the detail/tagihan screen):
```json
{
  "booking": {
    "id": 1, "item_id": 1, "item_name": "Tenda Pesta 4x6 m",
    "customer_name": "Ibu Sari", "customer_phone": "6281212345678",
    "start_date": "2026-11-01", "end_date": "2026-11-02",
    "quantity": 2, "total_price": 600000,
    "status": "booked", "payment_status": "dp",
    "notes": "Wedding halaman rumah", "created_at": "2026-11-01T09:00:00.000Z", "updated_at": "2026-11-01T10:00:00.000Z"
  },
  "total_paid": 300000,
  "remaining": 300000,
  "payments": [
    { "id": 1, "booking_id": 1, "amount": 300000, "method": "transfer", "note": "DP 50%", "paid_at": "2026-11-01T10:00:00.000Z" }
  ]
}
```
Errors: `404 NOT_FOUND`.

### 6.11 `PUT /api/bookings/:id` — Auth: yes
Request (partial OK):
```json
{ "start_date": "2026-06-14", "end_date": "2026-06-15", "quantity": 3, "total_price": 900000, "status": "booked", "customer_phone": "6281212345678", "notes": "Geser 2 hari" }
```
Server rules: edits to `item_id`/`start_date`/`end_date`/`quantity` re-run §5 availability (excluding this booking) **inside one transaction with the UPDATE** (`409 BOOKING_CONFLICT` / `409 ITEM_IN_MAINTENANCE` on failure); `status` transitions per §4 rules (`status: 'overdue'` → `400 VALIDATION_ERROR`); changing `total_price` recomputes `payment_status`; any change recomputes item status.
Response `200`: updated booking object (shape as 6.8).
Errors: `404 NOT_FOUND`, `400 VALIDATION_ERROR`, `409 BOOKING_CONFLICT`, `409 ITEM_IN_MAINTENANCE`.

### 6.12 `GET /api/availability` — Auth: yes
Query params (required): `item_id`, `start_date`, `end_date`, optional `quantity` (default `1`), optional `exclude_booking_id` (used by the edit form).
Semantics: exactly §5. Response `200`:
```json
{ "item_id": 1, "start_date": "2026-06-12", "end_date": "2026-06-13", "quantity": 3,
  "available": false, "available_quantity": 4,
  "conflicts": [ { "booking_id": 2, "customer_name": "Ibu Sari", "start_date": "2026-06-12", "end_date": "2026-06-13", "quantity": 2 } ] }
```
`available: true` with `conflicts: []` means the frontend may enable "Simpan". This endpoint NEVER mutates anything. Errors: `400 VALIDATION_ERROR`, `404 NOT_FOUND` (item), `409 ITEM_IN_MAINTENANCE` (reported via `available: false` with `reason: "maintenance"` in the response — no error envelope, since it is a query).

### 6.13 `POST /api/bookings/:id/payments` — Auth: yes
Request:
```json
{ "amount": 300000, "method": "transfer", "note": "DP 50%" }
```
Server (in one transaction): appends a payment row (never overwrites previous ones), recomputes `payment_status` (§4). `amount > 0`, integer. Exceeding `total_price` is **allowed** (real life: overpay/tips) — status becomes `lunas`.
Response `201`:
```json
{ "payment": { "id": 2, "booking_id": 1, "amount": 300000, "method": "transfer", "note": "DP 50%", "paid_at": "2026-11-01T10:00:00.000Z" },
  "booking": { "payment_status": "lunas", "total_paid": 600000, "remaining": 0 } }
```
Errors: `404 NOT_FOUND`, `400 VALIDATION_ERROR`.

### 6.14 `DELETE /api/bookings/:id/payments/:pid` — Auth: yes (owner-scoped; NEW in v1.1)
Purpose: **void a wrongly recorded payment** (typo in nominal, wrong booking). The payment row is hard-deleted and the booking's `payment_status` is recomputed in the same transaction.
- `:pid` must reference a payment of booking `:id`, and `:id` must belong to the requesting owner — otherwise `404 NOT_FOUND`.
- Recompute rule after deletion: `total_paid >= total_price` → `lunas`; `total_paid > 0` → `dp`; `total_paid = 0` → `belum_bayar`.
- Hard delete, no audit trail (documented MVP limitation).
Response `200`:
```json
{ "ok": true,
  "booking": { "id": 1, "payment_status": "dp", "total_paid": 300000, "remaining": 300000 } }
```
Errors: `404 NOT_FOUND`.

### 6.15 `GET /api/dashboard` — Auth: yes
Semantics (today = Asia/Jakarta local date): `bookings_today` = the owner's bookings with `status='booked'` and `start_date <= today <= end_date` (counted); `items_out` = **sum of `quantity`** over those bookings; `unpaid` = bookings with `payment_status != 'lunas'` and `status != 'cancelled'`; `revenue_this_month` = sum of the owner's `payments.amount` where `paid_at` falls in the current Asia/Jakarta calendar month.
Response `200`:
```json
{
  "today": "2026-11-01",
  "stats": { "bookings_today": 2, "items_out": 7, "unpaid_count": 2, "unpaid_total_remaining": 450000, "revenue_this_month": 400000 },
  "todays_bookings": [
    { "id": 1, "customer_name": "Ibu Sari", "item_name": "Tenda Pesta 4x6 m", "quantity": 2, "start_date": "2026-11-01", "end_date": "2026-11-02", "status": "booked", "payment_status": "dp", "remaining": 300000 }
  ],
  "unpaid_bookings": [
    { "id": 2, "customer_name": "Pak Joko", "item_name": "Sound System Portable 10 inch", "remaining": 250000, "payment_status": "belum_bayar" },
    { "id": 5, "customer_name": "Pak Hendra", "item_name": "Speaker Aktif 15 inch + Mic", "remaining": 200000, "payment_status": "dp" }
  ]
}
```
`unpaid_bookings` sorted by `remaining` descending.

### 6.16 `GET /api/export` — Auth: yes (NEW in v1.1 — "datamu milikmu", vision principle 2)
Returns the requesting owner's complete dataset as one JSON download. Includes: owner profile (WITHOUT `password_hash`), settings, all items, all bookings with their payments nested. Excludes sessions and any other tenant's data.
Response `200` with headers `Content-Type: application/json` and `Content-Disposition: attachment; filename="bukusewa-export-<YYYY-MM-DD>.json"` (date = Asia/Jakarta):
```json
{
  "exported_at": "2026-11-01T10:30:00.000Z",
  "owner": { "id": 1, "email": "demo@bukusewa.id", "name": "Budi Santoso", "business_name": "Sewa Tenda Makmur Jaya", "created_at": "2026-11-01T08:00:00.000Z" },
  "settings": { "business_name": "Sewa Tenda Makmur Jaya", "owner_name": "Budi Santoso", "phone": "6281234567890", "address": "Jl. Raya Timur No. 12, Kudus", "bank_account": "BCA 1234567890 a.n. Budi Santoso", "qris_note": "QRIS statis terpasang di warung / minta foto ke admin" },
  "items": [ { "id": 1, "name": "Tenda Pesta 4x6 m", "quantity_total": 6, "price_per_day": 150000, "status": "available", "notes": null } ],
  "bookings": [
    { "id": 1, "item_id": 1, "item_name": "Tenda Pesta 4x6 m", "customer_name": "Ibu Sari", "customer_phone": "6281212345678",
      "start_date": "2026-11-01", "end_date": "2026-11-02", "quantity": 2, "total_price": 600000,
      "status": "booked", "payment_status": "dp", "notes": "Wedding halaman rumah",
      "payments": [ { "id": 1, "amount": 300000, "method": "transfer", "note": "DP 50%", "paid_at": "2026-11-01T10:00:00.000Z" } ] }
  ]
}
```
Errors: `401 UNAUTHORIZED`.

### 6.17 `GET /api/settings` — Auth: yes
Response `200` (the requesting owner's settings row):
```json
{ "business_name": "Sewa Tenda Makmur Jaya", "owner_name": "Budi Santoso", "phone": "6281234567890", "address": "Jl. Raya Timur No. 12, Kudus", "bank_account": "BCA 1234567890 a.n. Budi Santoso", "qris_note": "QRIS statis terpasang di warung / minta foto ke admin" }
```

### 6.18 `PUT /api/settings` — Auth: yes
Request (partial OK; all string fields):
```json
{ "bank_account": "BRI 0456-01-234567-53-7 a.n. Budi Santoso", "qris_note": "Scan QRIS di duka" }
```
Response `200`: full updated settings object (shape as 6.17). Errors: `400 VALIDATION_ERROR`.

### Endpoint summary

| # | Method | Path | Purpose |
|---|---|---|---|
| 1 | POST | `/api/auth/register` | Create tenant + login (seeds 3 starter items) |
| 2 | POST | `/api/auth/login` | Login (rate-limited) |
| 3 | POST | `/api/auth/logout` | Invalidate current token |
| 4 | GET | `/api/items` | List items |
| 5 | POST | `/api/items` | Create item |
| 6 | PUT | `/api/items/:id` | Update item / set maintenance |
| 7 | DELETE | `/api/items/:id` | Delete item (guarded) |
| 8 | GET | `/api/bookings` | List bookings (filters) |
| 9 | POST | `/api/bookings` | Create booking (conflict-checked, transactional) |
| 10 | GET | `/api/bookings/:id` | Booking detail + payments |
| 11 | PUT | `/api/bookings/:id` | Edit booking / status transitions |
| 12 | GET | `/api/availability` | Availability query (read-only) |
| 13 | POST | `/api/bookings/:id/payments` | Record DP/pelunasan |
| 14 | DELETE | `/api/bookings/:id/payments/:pid` | Void a payment + recompute status |
| 15 | GET | `/api/dashboard` | Dashboard aggregates |
| 16 | GET | `/api/export` | Download owner's data as JSON |
| 17 | GET | `/api/settings` | Business settings |
| 18 | PUT | `/api/settings` | Update business settings |

## 7. Seed Data (MANDATORY — seeded automatically on first run when DB is empty; QA tests against this with zero data entry)

> **Demo credentials policy (BINDING):** the account and dataset below exist **ONLY in this seed script**, for local development and testing. They must never appear as hints, placeholders, autofills, or "demo" buttons on the login screen of any build. The demo account is simply owner #1; production users create their own account via `POST /api/auth/register`.

**Owner (owner_id = 1):** `demo@bukusewa.id` / `demo1234` (bcryptjs hash of `demo1234`), name `Budi Santoso`, business_name `Sewa Tenda Makmur Jaya`.

**Settings (owner_id = 1):** business_name `Sewa Tenda Makmur Jaya`, owner_name `Budi Santoso`, phone `6281234567890`, address `Jl. Raya Timur No. 12, Kudus`, bank_account `BCA 1234567890 a.n. Budi Santoso`, qris_note `QRIS statis terpasang di warung / minta foto ke admin`.

**Items (exactly these 10, all owner_id = 1):**

| id | name | quantity_total | price_per_day | status |
|---|---|---|---|---|
| 1 | Tenda Pesta 4x6 m | 6 | 150000 | available |
| 2 | Tenda Pesta 3x4 m | 4 | 100000 | available |
| 3 | Kursi Plastik Merah | 200 | 3000 | available |
| 4 | Meja Plastik 120 cm | 30 | 10000 | available |
| 5 | Sound System Portable 10 inch | 3 | 250000 | available |
| 6 | Speaker Aktif 15 inch + Mic | 2 | 350000 | available |
| 7 | Panggung Modular 1x2 m (per keping) | 20 | 25000 | available |
| 8 | Kipas Angin Berdiri | 10 | 15000 | available |
| 9 | Genset 2000 Watt | 1 | 400000 | **maintenance** (seed note: "Servis karburator") |
| 10 | Tirai Pelaminan Sederhana | 2 | 200000 | available |

**Bookings (exactly these 5, all owner_id = 1; `today` = seed date `D`, Asia/Jakarta. Bookings are seeded as `status='booked'` unless stated — #5 is seeded as `booked` and displays as overdue because its `end_date` is in the past):**

| id | item_id | customer_name | customer_phone | start | end | qty | total | status | payment_status |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 1 | Ibu Sari | 6281212345678 | D | D+1 | 2 | 600000 | booked | **dp** |
| 2 | 5 | Pak Joko | 6281377712345 | D+3 | D+3 | 1 | 250000 | booked | **belum_bayar** |
| 3 | 3 | Bu Ratna | 6285700011122 | D−7 | D−5 | 50 | 150000 | **returned** | **lunas** |
| 4 | 4 | Pak Andi | 6281299988877 | D−2 | D−1 | 5 | 50000 | **cancelled** | belum_bayar |
| 5 | 6 | Pak Hendra | 6285612349876 | D−4 | D−2 | 1 | 350000 | booked (→ displays **overdue**) | **dp** |

**Payments:**

| id | booking_id | amount | method | note | paid_at |
|---|---|---|---|---|---|
| 1 | 1 | 300000 | transfer | DP 50% | D, 10:00 Asia/Jakarta |
| 2 | 3 | 150000 | tunai | Bayar penuh saat kembali | D−5, 15:00 Asia/Jakarta |
| 3 | 5 | 150000 | qris | DP via QRIS | D−4, 19:30 Asia/Jakarta |

This gives QA, on a fresh install without creating anything: one booking happening **today** (#1, DP paid), one **unpaid** future booking (#2), one completed + fully paid (#3), one cancelled (#4), one **overdue** (#5), one item **in maintenance** (#9), and stock math to test conflicts (item 1: 6 total, 2 booked on D and D+1 → 4 free). Registration (`POST /api/auth/register`) creates a SEPARATE tenant with only the 3 starter items — never this dataset.

## 8. Implementation Notes (binding)

**8.1 Scoping enforcement.** The auth middleware resolves `owner_id` from the token; every query on `items`, `bookings`, `payments`, `settings` filters by it. Cross-owner `:id` → `404 NOT_FOUND` (§3.4). No exception.

**8.2 Transactions (BINDING).** Inside a single `better-sqlite3` transaction: (a) booking conflict-check + INSERT; (b) booking conflict-check + UPDATE; (c) payment INSERT + `payment_status` recompute; (d) payment DELETE + recompute; (e) register (owner + settings + starter items). See §5.

**8.3 Rate limit.** In-memory `Map<ip, {count, windowStart}>`; fixed 15-minute windows; max 10 login attempts per window per IP; window/counters reset on restart (acceptable). Returns `429 RATE_LIMITED`. Bound to `POST /api/auth/login` (register: recommended).

**8.4 Token expiry.** 30 days from `sessions.created_at`; expired tokens are deleted on access and answered with `401 UNAUTHORIZED`.

**8.5 Daily backup (trust floor).** The server creates an automatic daily backup of the SQLite database into `./backups/` (directory auto-created): on boot and then hourly, if no backup file dated today (Asia/Jakarta) exists, run `db.backup('./backups/bukusewa-YYYY-MM-DD.db')` (better-sqlite3 online backup — safe while serving traffic). Retain the **last 14 files**; delete older ones by filename date. Backups are full-DB (all tenants); restore is an ops concern and is NOT exposed via the API.

**8.6 Timezone.** All today/month-boundary logic uses Asia/Jakarta (WIB) via a single shared helper (§2). QA must verify overdue derivation and dashboard "today" against WIB, not server system time.

**8.7 Deployment note — HTTPS.** The app serves plain HTTP on port 3000. **Production HTTPS is a deployment concern**: terminate TLS at a reverse proxy (e.g. nginx or Caddy) in front of port 3000. The application must not handle TLS certificates itself, and no HTTPS code belongs in this MVP's codebase.

**8.8 Misc.**
- Unknown `/api/*` route → `404 { "error": { "code": "NOT_FOUND", "message": "Route not found" } }` — never the SPA fallback.
- JSON body parse errors → `400 VALIDATION_ERROR`. Bodies larger than 100 KB → `400`.
- Timestamps (`created_at`, `updated_at`, `paid_at`) are ISO 8601 datetimes (`new Date().toISOString()`); `updated_at` is refreshed on every write.
- IDs are integers. Non-integer `:id` params → `404 NOT_FOUND` (consistent everywhere).
- Item name snapshot: `POST /api/bookings` copies `items.name` into `bookings.item_name`; never updated afterwards.
- `wa.me` nota is a FRONTEND responsibility (no endpoint): the frontend composes the message from `GET /api/bookings/:id` + `GET /api/settings` and opens `https://wa.me/<phone>?text=<encodeURIComponent(message)>`, normalizing `customer_phone` to `62…`. Required contents (PRD US11): business name, customer name, item + quantity, rental dates, total, paid/remaining, bank account + QRIS note, and the line `Nota oleh BukuSewa`.
- No CORS headers (same origin). Do not add them.
- Health check (optional, unauthenticated): `GET /api/health` → `{ "ok": true }` — exempt from the 18-endpoint budget.

---

*Contract v1.1 — Product Manager, 2026-11-01 (revised per Advisor GO-WITH-CONDITIONS). Backend and Frontend agents must treat every path, field name, enum value, and status code here as frozen. Proposed changes = revise this file first, then code.*
