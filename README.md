# BukuSewa — Dari buku tulis ke buku sewa.

Sistem operasi untuk usaha rental barang kecil (tenda, dekorasi, sound system, kamping, kamera) di kota tier-2/3 Indonesia: inventaris, booking **anti-bentrok** (penolakan double-booking transaksional di server), catat DP & pelunasan, tagihan + **kirim nota via WhatsApp**, dashboard harian, export data JSON, backup otomatis harian.

- **Target pasar**: pemilik rental non-teknis (UI Bahasa Indonesia, mobile-first)
- **Monetisasi**: cloud Rp99.000/bulan atau **Rp999.000/tahun**; self-host gratis (posisi: "asuransi penjualan akhir pekan" — anti-bentrok + tanpa batas item)
- **Status**: lolos QA black-box 2 ronde (7 bug ditemukan → semuanya diperbaiki) dan review final advisor (**SHIP**)

## Menjalankan di servermu

```bash
cd app
npm install        # express, better-sqlite3, bcryptjs
npm run seed       # data demo: login demo@bukusewa.id / demo1234 (khusus dev/testing)
npm start          # http://localhost:3000
```

- Server menyajikan API di `/api/*` dan frontend statis dari `app/public` (port 3000).
- Database SQLite: `app/data/bukusewa.db`; backup harian otomatis ke `app/backups/` (disimpan 14 hari).
- Uji kontrak backend: `node scripts/verify.js` (130 asersi, butuh server berjalan; `VERIFY_BASE` untuk port lain).
- Reset data demo: hentikan server, lalu `npm run seed -- --reset`.
- **Produksi**: taruh di belakang reverse proxy dengan HTTPS (lihat `docs/04b-api-contract.md` §8.7). Jangan tampilkan kredensial demo di produksi — seed hanya untuk dev/testing.

## Struktur

```
app/
  server.js            entry Express (API + static)
  src/                 db, routes, auth, logic (transaksi anti-bentrok), errors
  public/              SPA vanilla JS (tanpa build step): landing, login/daftar, dashboard,
                       sewa, inventaris, pengaturan, export, nota WA
  scripts/seed.js      seed demo (npm run seed [-- --reset])
  scripts/verify.js    pengujian kontrak API (130 asersi)
docs/
  01-idea-candidates.md    kandidat ide berbasis keluhan masyarakat (dengan bukti/tautan)
  01b-market-signals.md    sinyal pasar 2026 + peluang/jebakan
  02-vision.md             keputusan CEO: visi, why-now, wedge, monetisasi
  03-market-research.md    riset pasar BukuSewa (pesaing, harga, GTM, kill-risk)
  04-prd.md                PRD MVP (user stories, layar, edge cases)
  04b-api-contract.md      kontrak API (18 endpoint, binding)
  05-advisor-review.md     review kritis advisor gate 1 (GO-WITH-CONDITIONS)
  06-qa-report.md          QA black-box ronde 1 & 2 + log perbaikan BUG-01..07
  07-marketing-plan.md     rencana peluncuran (APERTI, TikTok, konten siap-post)
  08-advisor-final.md      review final advisor gate 2 (SHIP)
```

## Yang sudah diverifikasi

Anti-bentrok dua lapis (cek live + penolakan server dalam satu transaksi), multi-tenant (isolasi owner, 404 lintas-akun), siklus pembayaran DP/void dengan komputasi ulang status, nota `wa.me` ternormalisasi (08… → 62…), export & backup, rate-limit login, kedaluwarsa sesi 30 hari, semua tanggal di zona WIB.

Catatan terbuka (dari QA/advisor): tampilan mobile sudah diverifikasi di viewport 375×812 (13 Nov 2026) — satu bug layout ditemukan (BUG-08, sidebar ganda) dan diperbaiki; cek kilat di HP fisik tetap disarankan sebelum demo ke pengguna pertama.
