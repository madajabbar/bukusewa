# BukuSewa — Dari buku tulis ke buku sewa.

Sistem operasi untuk usaha rental barang kecil (tenda, dekorasi, sound system, kamping, kamera) di kota tier-2/3 Indonesia: inventaris, booking **anti-bentrok** (penolakan double-booking transaksional di server), catat DP & pelunasan, tagihan + **kirim nota via WhatsApp**, dashboard harian, export data JSON.

- **Harga**: **gratis dipakai, donasi sukarela kalau terbantu.** Tidak ada biaya langganan, tidak ada fitur yang dikunci, tidak ada iklan. Tombol donasi hanya tampil bila pemilik mengonfigurasi `DONATION_URL`.
- **Hosting**: Vercel (Hobby) + Neon Postgres (Free) — Express sebagai Vercel Function, SPA statis dari `app/public`, data di Neon lewat `DATABASE_URL`.
- **Status**: lolos QA black-box 2 ronde (7 bug ditemukan → semuanya diperbaiki) dan review final advisor (**SHIP**); rombak Vercel + Neon pada IOFI-20261219-10.

## Menjalankan lokal (dev/test)

Butuh Postgres (mis. branch dev/test Neon, atau Postgres lokal). `DATABASE_URL` hanya dari environment — jangan pernah commit nilainya.

```bash
cd app
npm install                         # express, pg, bcryptjs
DATABASE_URL=postgres://... npm run seed    # data demo dev/test saja (menolak di produksi)
DATABASE_URL=postgres://... npm start       # http://localhost:3000
```

- Server menyajikan API di `/api/*` dan frontend statis dari `app/public` (port 3000).
- Skema Postgres dibuat idempoten saat koneksi pertama (aman dijalankan berulang).
- Produksi **tidak** auto-seed dan tidak menjalankan backup scheduler lokal; seed demo hanya eksplisit untuk dev/test.
- Uji kontrak backend: `DATABASE_URL=<db-test> npm run verify` (server harus berjalan dengan seed segar di database **test**; `VERIFY_BASE` untuk port lain), plus `npm run verify:concurrency` untuk bukti anti-double-booking paralel.
- Reset data demo di database test: `BUKUSEWA_SEED_RESET_CONFIRM=reset-test-db DATABASE_URL=<db-test> npm run seed -- --reset`.

## Deploy Vercel + Neon

1. Buat project Vercel dari repo ini dengan **Root Directory `app/`**.
2. Pasang integrasi Neon (Vercel Marketplace) agar `DATABASE_URL` terisi otomatis di env produksi/preview.
3. Opsional: isi `DONATION_URL` bila ingin tombol donasi sukarela tampil di landing.
3b. Opsional: login Google — buat OAuth client **Web** di Google Cloud Console dengan
   redirect URI `https://bukusewa.akusedang.online/api/auth/google/callback`, lalu isi
   `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` di env Vercel project `bukusewa`.
   Tanpa kedua env itu tombol Google tidak tampil dan endpoint SSO menjawab 404
   (dorman); login email + kata sandi tetap jalan seperti biasa.
4. Pasang domain `bukusewa.akusedang.online` di project Vercel dan buat record DNS sesuai petunjuk Vercel.
5. Deploy; `app/vercel.json` mengarahkan `/api/*` ke Function `app/api/index.js` dan sisanya ke SPA.

## Struktur

```
app/
  server.js            entry lokal (npm start)
  api/index.js         entry Vercel Function (/api/*)
  vercel.json          rewrite /api/* -> Function, sisanya -> SPA
  src/                 app factory, db (Postgres/Neon), routes, auth, google (SSO), logic (transaksi anti-bentrok), errors
  public/              SPA vanilla JS (tanpa build step): landing, login/daftar, dashboard,
                       sewa, inventaris, pengaturan, export, nota WA
  scripts/seed.js      seed demo dev/test (menolak di produksi)
  scripts/verify.js    pengujian kontrak API terhadap database test
  scripts/verify-concurrency.js  bukti dua request berebut stok terakhir: satu lolos, satu 409
  scripts/verify-sso.js         unit resolveUser Google SSO + state/exchange sekali pakai (DB test)
docs/
  01-idea-candidates.md    kandidat ide berbasis keluhan masyarakat (dengan bukti/tautan)
  01b-market-signals.md    sinyal pasar 2026 + peluang/jebakan
  02-vision.md             keputusan CEO: visi, why-now, wedge, monetisasi (historis)
  03-market-research.md    riset pasar BukuSewa (pesaing, harga, GTM, kill-risk)
  04-prd.md                PRD MVP (user stories, layar, edge cases)
  04b-api-contract.md      kontrak API (18 endpoint, binding)
  05-advisor-review.md     review kritis advisor gate 1 (GO-WITH-CONDITIONS)
  06-qa-report.md          QA black-box ronde 1 & 2 + log perbaikan BUG-01..07
  07-marketing-plan.md     rencana peluncuran (APERTI, TikTok, konten siap-post)
  08-advisor-final.md      review final advisor gate 2 (SHIP)
```

## Yang sudah diverifikasi

Anti-bentrok dua lapis (cek live + penolakan server dalam satu transaksi Postgres dengan kunci baris item), multi-tenant (isolasi owner, 404 lintas-akun), siklus pembayaran DP/void dengan komputasi ulang status, nota `wa.me` ternormalisasi (08… → 62…), export JSON, rate-limit login, kedaluwarsa sesi 30 hari, semua tanggal di zona WIB.

Catatan terbuka (dari QA/advisor): tampilan mobile sudah diverifikasi di viewport 375×812 (13 Nov 2026) — satu bug layout ditemukan (BUG-08, sidebar ganda) dan diperbaiki; cek kilat di HP fisik tetap disarankan sebelum demo ke pengguna pertama.

## Lisensi

BukuSewa adalah perangkat lunak bebas berlisensi [GNU AGPL-3.0](LICENSE). Situs live: https://bukusewa.akusedang.online — gratis dipakai, donasi sukarela lewat tombol donasi bila terpasang (env `DONATION_URL`).
