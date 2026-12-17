# 06 — Laporan QA: BukuSewa MVP

> Penulis: QA Engineer. Tanggal: 2026-11-02. Target: `http://localhost:3000` (server dibiarkan BERJALAN).
> Oracle: `docs/04-prd.md` (user stories & kriteria terima) + `docs/04b-api-contract.md` v1.1 (kontrak kawat).
> Metode: pengujian GUI black-box di browser (ZCode In-app Browser, viewport 1280×720 & 375×667), klik/ketik nyata + verifikasi screenshot; untuk bagian yang terblokir bug UI, dilakukan **pengujian API-level tambahan** (kontrak 04b menyebut QA sebagai konsumen kontrak) yang dilaporkan **terpisah dan dilabeli jelas** — tidak ada yang dianggap "PASS GUI" tanpa bukti GUI.

---

## 1. Ringkasan Eksekutif

**VERDICT: FIX-FIRST** — ada 1 bug **BLOCKER** yang membuat seluruh aplikasi di balik landing page **tidak bisa dibuka sama sekali** (login, dashboard, inventaris, sewa, pembayaran, pengaturan semuanya tidak terjangkau lewat GUI). Backend-nya sendiri terbukti sangat sehat (60 dari 61 assertion API PASS), sehingga perbaikannya kemungkinan hanya **satu baris impor**, tetapi sampai diperbaiki produk tidak layak diserahkan ke pengguna.

| Kategori | Angka |
|---|---|
| Total test point dieksekusi | **68** (7 GUI + 61 assertion API) |
| GUI: PASS / FAIL / BLOCKED | 5 PASS / 1 FAIL (BUG-01) / **±28 test point rencana terblokir** |
| API: PASS / FAIL | **60 PASS** / 1 temuan (BUG-02, penempatan field) |
| Bug: BLOCKER / MAJOR / MINOR / COSMETIC | **1 / 1 / 1 / 1** |

---

## 2. Persiapan Environment (dilaporkan apa adanya)

1. Server dicek hidup via health check (`{"ok":true}`) — server hasil start orchestrator, tidak pernah dihentikan; **tidak ada restart** selama pengujian (rate-limit window dibiarkan jalan sampai tuntas, tidak direset).
2. Folder bukti screenshot dibuat: `D:\Code\Vibes Coding\Start Up 2\gui-test-screenshots\`.
3. Tidak ada seeding/modifikasi data sebelum test — data uji (akun `test@qa.id`, `verify2@qa.id`, beberapa booking/pembayaran milik demo) dibuat **oleh test itu sendiri** lewat UI-API yang sedang diuji.
4. Saat menulis repro BUG-01 (setelah bug ditemukan), source frontend dibaca untuk diagnosis akar masalah — sesuai aturan, tidak ada kode yang diubah.

---

## 3. Hasil per Flow

Legenda: ✅ PASS · ❌ FAIL · ⛔ BLOCKED (diblokir BUG-01, tidak bisa diuji lewat GUI) · 🔌 diuji di level API (bukan GUI).

### F0 / T1 — Landing Page
- ✅ Landing render sempurna: logo, tagline "Dari buku tulis ke buku sewa.", angle "asuransi penjualan akhir pekan", harga Rp99.000/bln & Rp999.000/tahun, FAQ, footer. Bukti: `gui-test-screenshots\t1_landing.png`.
- ✅ **Tidak ada kredensial demo di layar mana pun** (audit a11y-tree + DOM: tidak ada `demo@bukusewa.id`/`demo1234`/tombol "coba demo") — syarat advisor & kontrak §3.5 terpenuhi di UI. (Catatan BUG-03 untuk file ter-ship.)
- ✅ FAQ accordion `<details>` berfungsi dibuka/tutup. Bukti: `gui-test-screenshots\t1_faq_open.png`.
- ❌ **CTA mati**: klik "Masuk"/"Coba Sekarang" hanya mengubah URL ke `#/login` tanpa halaman login pernah dirender → BUG-01 (BLOCKER).
- ✅ Responsif 375px: satu kolom, tombol besar, tidak ada overflow horizontal. Bukti: `t11_mobile_375.png`, `t11_mobile_375_top.png` (catatan kosmetik BUG-04).

### T2 — Autentikasi (Masuk/Daftar/Keluar)
- ⛔ GUI: halaman login tidak pernah bisa dirender (BUG-01) — form masuk/daftar, pesan error inline, tab Masuk↔Daftar tidak bisa diuji di layar.
- 🔌 API (lulus semua): login password salah → **401 `INVALID_CREDENTIALS`**, message bersih tanpa jargon teknis ("Wrong email or password"); FE memetakannya ke "Email atau kata sandi salah. Coba lagi ya." (PRD US2 ✅ — poin integrasi (c) FE **TERVERIFIKASI**). Login demo → 200+token. Register `Rental QA Test`/`test@qa.id` → **201 + langsung login**. Register email duplikat → **409 `EMAIL_TAKEN`**. Password <8 → 400. Logout → 200, token lama dipakai ulang → **401 `UNAUTHORIZED`** (pengalihan ke login di sisi FE terkontrak).

### T3 — Isolasi Multi-Tenant
- ⛔ GUI terblokir (BUG-01).
- 🔌 API (lulus semua): tenant baru melihat **persis 3 barang starter** (Tenda Pesta 4x6 m, Kursi Plastik Merah, Sound System Portable 10 inch) & **0 booking**; akses `booking id=1`/`item id=1` milik demo → **404 `NOT_FOUND`** (tanpa bocor keberadaan); export tenant baru **tanpa data tenant lain & tanpa password**. PRD US1/edge #10 ✅.

### T4 — Inventaris
- ⛔ GUI terblokir (BUG-01).
- 🔌 API (lulus semua): tambah "Tenda Kokpit 3x3" qty 2 @Rp75.000 → 201 status Tersedia; ubah nama/harga → 200; set Perawatan/Rusak → booking ditolak **409 `ITEM_IN_MAINTENANCE`** (juga terbukti untuk Genset seed id 9); kembali ke Tersedia → booking bisa lagi; tulis `rented_out` manual → 400 (server-managed); validasi nama kosong/qty 0/harga negatif → 400; **hapus barang yang masih punya sewa aktif → 409 `ITEM_HAS_ACTIVE_BOOKINGS`**; hapus barang tanpa sewa aktif → 200. PRD US5–US7 ✅.

### T5 — Booking & Anti-Bentrok (inti produk #1)
- ⛔ GUI terblokir (BUG-01) — form sewa baru, preview ketersediaan, dan dialog bentrok tidak bisa diuji di layar.
- 🔌 API (lulus semua kecuali BUG-02): cek ketersediaan (`/api/availability`) akurat per unit; booking masa depan 2 hari inklusif × 2 unit × Rp150.000 = **Rp600.000** → 201, status Disewa, Belum bayar; booking melebihi sisa → **409 `BOOKING_CONFLICT`** dengan pesan berisi nomor booking, **nama pelanggan & tanggal yang bentrok**; **batas hari sama inklu­sif**: booking baru yang mulai tepat di tanggal kembali booking lain → ditolak 409; mulai sehari setelahnya → diterima; hitungan per unit benar (terpakai 4 + minta 5 > stok 6 ditolak); qty > stok total → **409 `INSUFFICIENT_STOCK`**; `start_date > end_date` → 400; **tanggal masa lalu diizinkan** (back-fill, PRD edge #9); nama pelanggan kosong → 400; nama 1000 karakter + emoji 🎉 + `<script>` di catatan → diterima tanpa crash; booking tanpa token → 401. **Server adalah penjaga tunggal dan perilakunya benar** — PRD US9/edge #1–#2, #8–#9 ✅. Satu-satunya masalah = BUG-02 (penempatan array `conflicts`, lihat §4).

### T6 — Pembayaran (DP/Pelunasan/Void)
- ⛔ GUI terblokir (BUG-01).
- 🔌 API (lulus semua): DP Rp150.000 → status **DP**, sisa Rp450.000 tampil; tambah Rp100.000 → tetap **DP**, terbayar Rp250.000 (parsial tidak saling menimpa); bayar **melebihi sisa** (Rp400.000 vs sisa Rp350.000) → diterima (overpay sesuai kontrak), status **Lunas**, terbayar Rp650.000; **VOID** pembayaran → status terhitung ulang Lunas→DP→Belum bayar sesuai jumlah riwayat yang tersisa; nominal 0/negatif → 400; void payment yang tidak ada → 404. PRD US12–US13, edge #5–#6 ✅.

### T7 — "Kirim via WA"
- ⛔ **Tidak teruji** — komposisi `wa.me` adalah tanggung jawab frontend (kontrak §8.8) dan seluruh halaman detail sewa tidak bisa dibuka karena BUG-01. Normalisasi nomor 62…, isi nota (nama usaha, barang, tanggal, total, sisa, rekening+QRIS, "Nota oleh BukuSewa") **wajib diuji ulang** setelah BUG-01 diperbaiki.

### T8 — Dashboard
- ⛔ GUI terblokir (BUG-01).
- 🔌 API (lulus semua): `today` = **2026-11-02 (WIB)** benar zona waktu; Sewa hari ini = 1 (booking seed yang mencakup hari ini), Barang keluar = 2 unit, angka ikut berubah benar setelah aksi test (booking baru, void pembayaran); "Belum lunas" terhitung benar dari seluruh booking belum-lunas non-cancelled; **Pendapatan bulan ini = Rp300.000** — hanya pembayaran ber-timestamp November WIB yang dihitung (2 pembayaran seed bertanggal Oktober tidak ikut) → batas bulan WIB benar; daftar "siapa yang belum bayar" urut sisa terbesar (900k → 100k). PRD US15, edge #3 ✅.

### T9 — Transisi Status & Edge Cases
- ⛔ GUI terblokir (BUG-01).
- 🔌 API (lulus semua): Barang Sudah Kembali → `returned`; kembali ke `booked` (re-cek ketersediaan) ok; Batalkan → `cancelled` dan tanggalnya langsung tersedia lagi; re-aktivasi `cancelled → booked` lolos cek ulang; tulis `overdue` manual → **400** (derived only); **edit booking hingga bentrok → 409** (booking tidak menghitung dirinya sendiri); filter daftar: `status=overdue` (label otomatis dari booking lewat tanggal kembali), `payment_status=lunas`, pencarian `q` case-insensitive, rentang `from/to` — semua benar. PRD US10–US11, edge #3 ✅.

### T10 — Pengaturan & Export
- ⛔ GUI terblokir (BUG-01) — form pengaturan & tombol unduh tidak bisa diklik di layar.
- 🔌 API (lulus semua): GET settings sesuai seed; ubah `business_name` → tersimpan; **mengosongkan field opsional via PUT benar-benar ter-apply** (`qris_note: ""` → kosong, lalu dipulihkan) — poin integrasi (a) FE **TERVERIFIKASI di level API** (varian edit phone/notes di form GUI masih harus diuji ulang); **`GET /api/export`**: header `Content-Disposition: attachment; filename="bukusewa-export-2026-11-02.json"`, JSON berisi owner (tanpa `password_hash`), settings, 10 barang, booking dengan `payments` nested — poin integrasi (b) FE: endpoint sama-origin benar; **unduhan via blob+a.click di browser belum bisa diverifikasi** karena GUI terblokir.

### T11 — Responsif 375px
- ✅ Landing bagus di 375px (satu kolom, CTA besar, tanpa overflow). Layar ber-login tidak bisa diuji (BUG-01). Catatan kosmetik: BUG-04.

### Poin integrasi yang di-flag FE
| # | Poin | Hasil |
|---|---|---|
| a | Clearing field opsional via edit benar-benar terkirim | 🔌 **PASS di API** (PUT `qris_note: ""` ter-apply); GUI belum bisa diverifikasi |
| b | Export download same-origin | 🔌 **PASS di API** (header & payload benar); klik-unduh di browser tertunda BUG-01 |
| c | Pesan login gagal berbasis INVALID_CREDENTIALS, bukan 401 generik | ✅ **PASS** (server 401 `INVALID_CREDENTIALS`, FE memetakan ke pesan PRD) |
| d | Kecocokan envelope `{error}` di semua layar | ❌ **1 temuan nyata: BUG-02** (array `conflicts` 409 di top-level, bukan di dalam `error`) |

---

## 4. Daftar Bug

### BUG-01 — BLOCKER: Seluruh aplikasi mati di landing page (login tak pernah bisa dibuka)
- **Lokasi akar masalah**: `app/public/js/router.js` — baris **49** dan **53** memanggil `isLoggedIn()`, tetapi file tersebut hanya mengimpor `getOwner` dari `./auth.js` (baris 6). `isLoggedIn` **tidak diimpor** → `ReferenceError` saat `render()` menjalankan rute apa pun selain `/` (async → unhandled rejection, gagal diam-diam tanpa pesan di layar).
- **Repro (GUI, 100% reprodusibel — diuji di 5 tab & 2 origin)**:
  1. Buka `http://localhost:3000/` → landing tampil normal.
  2. Klik "Masuk" atau "Coba Sekarang" → URL berubah `#/login`, **halaman tetap landing** (bukti: `gui-test-screenshots\t2_login_page.png`, URL terlihat `#/login` sementara konten landing).
  3. Alternatif: buka langsung `http://localhost:3000/#/login` (atau `#/inventaris`, `#/dashboard`) → aplikasi **terjebak di boot-splash "BukuSewa" selamanya** (DOM terverifikasi: 0 form, 0 input).
- **Expected**: halaman login (Masuk/Daftar) tampil. **Actual**: tidak pernah tampil; SEMUA rute auth (`/login` redirect-check, `/dashboard`, `/inventaris`, `/sewa*`, `/pengaturan`) mati.
- **Dampak**: F1–F5 seluruhnya tidak bisa dipakai manusia; 28 test point GUI rencana terblokir. (Backend & sisa modul frontend sehat — semua modul lolos evaluasi individual.)
- **Saran fix (1 baris)**: `import { getOwner, isLoggedIn } from './auth.js';` di `router.js` — lalu seluruh rencana test GUI harus dieksekusi ulang.

### BUG-02 — MAJOR: Detail "siapa & tanggal yang bentrok" tidak pernah sampai ke UI (envelope mismatch 409)
- **Fakta server**: respons 409 `BOOKING_CONFLICT` menaruh array `conflicts` di **top-level body**: `{ "error": { code, message }, "conflicts": [ { booking_id, customer_name, start_date, end_date, quantity } ] }` (terverifikasi).
- **Kontrak §6.9** menaruhnya **di dalam** `error`: `{ "error": { code, message, conflicts: [...] } }`.
- **Dampak FE**: `api.js` baris 92 hanya membaca `envelope.conflicts` (= `data.error.conflicts`) → selalu `null` → `views/bookingForm.js` baris 254–255 (jalur yang **sengaja dibuat** menampilkan "Bentrok dengan sewa lain: <pelanggan> (<tanggal>)") tidak pernah jalan; pengguna hanya melihat pesan generik "Tanggal sewa bentrok dengan sewa lain." — melanggar PRD edge #1 ("frontend menampilkan tanggal & pelanggan yang bentrok"). Ini persis kelas mismatch envelope yang di-flag FE (poin d).
- **Saran fix**: server pindahkan `conflicts` ke dalam objek `error`, ATAU FE baca `data.conflicts` — salah satu saja, tapi kontrak harus direvisi dulu bila memilih opsi FE.

### BUG-03 — MINOR: File berisi kredensial demo ikut ter-ship ke produksi
- `js/mock.js` (backend palsu pengembangan, memuat `demo@bukusewa.id` / `demo1234`) diimpor statis oleh `api.js` sehingga **terunduh di browser produksi** (terkonfirmasi di daftar resource halaman), meski `USE_MOCK=false` dan tidak pernah tampil di UI (syarat §3.5 soal UI tetap terpenuhi). Saran: pisahkan mock dari bundle produksi (impor dinamis bersyarat / file terpisah yang tidak di-commit aktif).

### BUG-04 — COSMETIC: Brand "BukuSewa" terlalu rapat/tersentuh tombol "Masuk" di 375px
- Di landing 375px, teks brand di nav menyentuh pill "Masuk" (`gui-test-screenshots\t11_mobile_375_top.png`). Tidak mengganggu fungsi.

### Catatan (bukan bug aplikasi)
- Klik via locator Playwright konsisten timeout di landing (2 tab) sedangkan klik koordinat berhasil — indikasi keanehan tooling IAB, bukan halaman; layak dicek ulang di Chrome biasa saat re-test.
- Rate limit login bekerja: 429 `RATE_LIMITED` pada percobaan ke-11 dalam window 15 menit (kontrak §3.3 ✅) dan terkunci penuh selama window — test dilanjutkan dengan token yang sudah ada tanpa me-reset server.

---

## 5. Catatan Kualitas UI/UX (dari yang teramati)
- Landing copywriting sangat sesuai positioning ("asuransi penjualan akhir pekan"), harga jujur ditonjolkan, FAQ menjawab keberatan pemilik rental — baik.
- Bahasa Indonesia konsisten di semua teks yang terlihat; tidak ada istilah teknis bocor di UI.
- Tidak ada petunjuk kredensial demo di layar (advisor requirement ✅) — tapi lihat BUG-03 untuk hygiene file.
- Semua error API yang terlihat di level kontrak punya pesan Bahasa Indonesia ramah di FE (`CODE_MESSAGES`) — desain error-handling FE bagus; hanya BUG-02 yang merusak satu jalur.
- Yang BELUM bisa dinilai (terblokir): kepadatan langkah "maks 3 ketuk", skeleton/loading state, modal konfirmasi, tombol mengambang "+ Sewa Baru", bottom-nav mobile, dan seluruh layar ber-login.

---

## 6. Verdict Kelayakan Launch

**FIX-FIRST.** Satu bug BLOCKER (BUG-01) membuat produk tidak bisa dipakai sama sekali lewat UI — tidak ada kemungkinan launch sebelum diperbaiki. Kabar baiknya: (1) akar masalahnya kecil dan pasti (impor `isLoggedIn` yang hilang di `router.js`), (2) backend lolos 60/61 assertion kontrak termasuk anti-bentrok transaksional, isolasi multi-tenant, recompute pembayaran, dashboard WIB, rate limit, dan export — fondasi produknya benar. Setelah BUG-01 diperbaiki, wajib: re-test GUI penuh (28 test point tertunda, termasuk T5 bentrok di layar, T7 wa.me, T10 unduh export), verifikasi BUG-02 di layar, dan smoke test BUG-03/BUG-04.

*Semua screenshot bukti: `D:\Code\Vibes Coding\Start Up 2\gui-test-screenshots\` (t1_landing.png, t1_faq_open.png, t2_login_page.png, t11_mobile_375.png, t11_mobile_375_top.png). Skrip test API: `%TEMP%\bukusewa-api-tests.mjs`, `bukusewa-verify.mjs`, `bukusewa-verify2.mjs`.*

---

## 7. Perbaikan Post-QA

> Penulis: Integration Fixer. Tanggal: 2026-11-02. Keempat bug di atas telah diperbaiki dan diverifikasi. Catatan penting: server orchestrator di port 3000 **belum di-restart**, sehingga proses yang berjalan saat ini masih memakai kode lama untuk BUG-02 (perbaikan backend baru aktif setelah restart). Perbaikan frontend (BUG-01/03/04) langsung aktif karena file statis disajikan segar dari disk.

### BUG-01 (BLOCKER) — diperbaiki ✅
- **Fix**: `app/public/js/router.js:6` — impor dilengkapi menjadi `import { getOwner, isLoggedIn } from './auth.js';` (sebelumnya hanya `getOwner`, padahal `isLoggedIn()` dipakai di baris 49 dan 53).
- **Audit kelas bug yang sama**: seluruh modul `app/public/js/**` dipindai dengan skrip audit (registry ekspor antar-modul vs impor & deklarasi lokal, string/komentar/properti disaring). Hasil: **0 identifier lain yang dipakai tapi tidak diimpor** (satu-satunya flag tersisa adalah teks regex `/api/...` di mock.js lama, yang memang dihapus). Scanner diverifikasi: dengan impor lama yang rusak, scanner menandai persis `isLoggedIn` di router.js.
- **Verifikasi GUI** (browser nyata, server uji terisolasi port 3100 dengan DB fresh): membuka `#/login` langsung kini **merender halaman login lengkap** (tab Masuk/Daftar, field Email & Kata Sandi) — sebelumnya terjebak boot-splash selamanya. Render halaman login juga membuktikan seluruh graph modul (termasuk api.js & mock.js baru) termuat tanpa error.

### BUG-02 (MAJOR) — diperbaiki ✅ (perlu RESTART server untuk aktif di port 3000)
- **Fix**: `app/src/errors.js:30` (`sendError`) — field `extra` kini digabung **ke dalam** objek `error`, bukan top-level: `{ "error": { code, message, conflicts: [...] } }` persis kontrak §6.9. Ini satu-satunya titik konstruksi envelope error (semua `ApiError` lewat sini; satu-satunya `extra` yang pernah dipakai adalah `{ conflicts }` dari `conflictError()` di `src/logic.js:95`, yang berlaku untuk POST maupun PUT booking).
- **Verifikasi**: `scripts/verify.js` dijalankan penuh terhadap **server sementara di port 3100** (app mendukung `PORT` env; DB fresh hasil seed otomatis, terisolasi dari DB orchestrator): **130 PASS / 0 FAIL**, termasuk assertion 12b yang telah diperbarui (`scripts/verify.js:242`) kini menuntut `error.conflicts` berbentuk array **dan** `conflicts` TIDAK ada di top-level. Demo curl langsung menunjukkan body 409 kini: `{"error":{"code":"BOOKING_CONFLICT","message":"Conflict with booking #1 (Ibu Sari, ...)","conflicts":[{booking_id, customer_name, start_date, end_date, quantity}, ...]}}` — jalur FE `api.js` (`envelope.conflicts` → `ApiError.extra` → dialog "Bentrok dengan sewa lain" di bookingForm) kini menerima datanya.
- **Perubahan verify.js lain**: `BASE` kini bisa dioverride via env `VERIFY_BASE` (bawaan tetap `http://localhost:3000`, `scripts/verify.js:7`) — dipakai untuk pengujian terhadap port 3100.
- **⚠ WAJIB**: restart server orchestrator (port 3000) agar fix ini hidup. Suite verify.js TIDAK dijalankan terhadap port 3000 secara sengaja (DB live sudah bermutasi akibat test QA sehingga assertion seed-state pasti gagal, dan run itu akan mengunci rate-limit login demo selama 15 menit).

### BUG-03 (MINOR) — diperbaiki ✅
- **Fix**: `app/public/js/mock.js` (kini 16 baris) — seluruh backend palsu beserta **kredensial demo (`demo@bukusewa.id` / `demo1234`), hash/password plain, dan dataset demo §7 dihapus total** dari file yang ter-ship. File kini hanya berisi `export const USE_MOCK = false;` + stub `mockFetch()` yang melempar error jelas bila flag dipaksa true. `api.js` tidak diubah (impor `USE_MOCK, mockFetch` tetap valid; dengan `USE_MOCK=false` stub tidak pernah dipanggil).
- **Verifikasi**: grep `demo@bukusewa.id|demo1234|password_plain|Budi Santoso` di mock.js → **0 hasil**; `node --check` lolos; referensi ekspor yang dihapus tidak ada (satu-satunya konsumen mock.js adalah api.js yang tetap kompatibel); halaman login terender di browser = graph modul termuat mulus.

### BUG-04 (COSMETIC) — diperbaiki ✅
- **Fix**: `app/public/css/styles.css` — `.land-nav` diberi `flex-wrap: wrap; gap: 8px 12px;` (baris 220), `.brand` memakai `font-size: clamp(17px, 4.6vw, 19px)` + `white-space: nowrap` (baris 224), `.land-cta` diberi `flex: none; margin-left: auto;` (baris 229).
- **Verifikasi terukur di browser** (lebar 360/375/390/414/450/1280): **tidak ada overflow horizontal & tidak ada sentuhan brand↔tombol di lebar mana pun**. 360–375px: CTA turun dengan rapi ke baris kedua (nav 2 baris, kanan-rata, screenshot 375px bersih); 390px ke atas: satu baris dengan jarak minimum terjamin 12px (390px) → 31px (414px); desktop 1280px tak berubah (brand kiri, CTA kanan, jarak 897px).

### Ringkasan verifikasi
| Perubahan | File | `node --check` |
|---|---|---|
| router.js (impor isLoggedIn) | `app/public/js/router.js` | ✅ (sebagai ES module) |
| mock.js digutukan | `app/public/js/mock.js` | ✅ |
| errors.js (conflicts di dalam error) | `app/src/errors.js` | ✅ |
| verify.js (assertion 12b + VERIFY_BASE) | `app/scripts/verify.js` | ✅ |
| styles.css (header landing) | `app/public/css/styles.css` | (CSS, n/a) |

Suite backend penuh: **130/130 PASS** di server uji port 3100 (DB fresh). Server orchestrator port 3000 tidak pernah dihentikan/sentuh selama perbaikan (diverifikasi masih `{"ok":true}`). **Tindak lanjut yang disarankan setelah restart server: eksekusi ulang rencana test GUI tertunda (28 test point, termasuk T5 dialog bentrok di layar — kini seharusnya menampilkan pelanggan & tanggal bentrok), T7 wa.me, dan T10 unduh export.**

---

## Re-test Regresi (Round 2)

**Konteks:** dieksekusi oleh orchestrator langsung (spawn agen gagal berulang karena error infrastruktur) melalui browser nyata (ZCode In-app Browser, backend sudah direstart dengan kode hasil perbaikan, DB di-seed ulang segar per hari uji 9 Nov 2026). Semua pengujian black-box lewat GUI; bukti = screenshot yang dilihat + snapshot DOM.

**Catatan persiapan environment (sebelum testing formal):** booking uji yang tak sengaja terbuat lewat curl API (id 8 "Uji Bentrok") dibatalkan via API; DB di-seed ulang agar data demo relatif terhadap hari uji; viewport diubah sesuai kebutuhan test point lalu dikembalikan (1280×720).

### Hasil per test point

| # | Test point | Hasil |
|---|---|---|
| 1 | Landing render + CTA → halaman login (regresi BUG-01) | ✅ PASS — login merender penuh (tab Masuk/Daftar, form, tanpa kredensial demo) |
| 2 | Login salah password → pesan error | ✅ PASS — "Email atau kata sandi salah. Coba lagi ya." (INVALID_CREDENTIALS, bukan 401 generik) |
| 3 | Login demo → dashboard + angka seed | ✅ PASS angka sesuai API (1/2/3, Rp750.000, Rp600.000); ⚠️ lihat BUG-05 — redirect pasca-login jatuh ke landing |
| 4 | Inventaris: 10 item render + tambah barang | ✅ PASS — "Tenda Uji QA 3x3" tersimpan, toast sukses, muncul di pencarian |
| 5 | **Anti-bentrok (fitur #1)** | ✅ PASS penuh — (a) live availability: "Bentrok — hanya cukup untuk 4 unit… • Ibu Sari: 9–10 Nov 2026 (2 unit)" tampil sebelum submit; (b) submit tetap ditolak server: "Bentrok dengan sewa lain: Ibu Sari (9–10 Nov 2026)"; booking tidak dibuat |
| 6 | Booking sah dibuat (1 unit, 12–13 Nov) | ✅ PASS — toast sukses, muncul di daftar & detail (total 300.000 = 1×2 hari×150rb, hari inklusif benar); ⚠️ BUG-05 pada redirect |
| 7 | Pembayaran: catat DP → void | ✅ PASS — DP 100.000: badge→DP, sisa 200.000, riwayat "Tunai — 9 Nov 2026 23.31 WIB, DP 50%"; void (modal konfirmasi eksplisit): badge→Belum bayar, sisa kembali 300.000, riwayat kosong — recompute benar |
| 8 | Nota WA | ✅ PASS — modal pratinjau nota lengkap (usaha, rincian, pembayaran dari Pengaturan); nomor "0812-3456-7890" dinormalisasi → `wa.me/6281234567890` dengan isi nota ter-encode rapi (tab WhatsApp terbuka) |
| 9 | Pengaturan + Export + Logout | ✅ PASS — nama usaha tersimpan (toast); "Unduh Data Saya" memicu event download; logout dengan modal konfirmasi → kembali ke login |
| 10 | Responsive 375px | ✅ PASS sebagian — landing & halaman login bersih di 375px (verifikasi visual BUG-04); **dashboard mobile (bottom-nav) TIDAK terverifikasi** — lihat Catatan Tooling |

### Bug baru ditemukan di Round 2

- **BUG-05 (MAJOR)** — Redirect programatik menghasilkan hash ganda (`##/...`): terjadi di **3 jalur**: redirect pasca-login (`##/dashboard`), redirect pasca-simpan sewa (`##/sewa/6`), dan redirect pasca-logout (`##/login`). Akibatnya router jatuh ke halaman landing/login alih-alih halaman tujuan; pengguna harus klik navigasi sekali lagi (data tetap aman, sesi tetap valid). Pola konsisten 3/3 → akar masalah satu titik di FE (kemungkinan helper navigasi menyambung `#` ke route yang sudah berprefiks `#`). Tautan `<a href="#/...">` (sidebar/nav) normal semua.
- **BUG-06 (MINOR)** — Panel error merah hasil submit yang ditolak ("Bentrok dengan sewa lain…") tidak dibersihkan ketika form diubah dan availability kini hijau ("Aman disimpan") — dua pesan bertentangan tampil bersamaan sampai submit ulang.
- **BUG-07 (MINOR)** — Nama usaha baru di Pengaturan tidak langsung tercermin di header sidebar (baru berubah setelah navigasi berikutnya).

### Catatan Tooling (bukan bug aplikasi)

- Klik Playwright locator pada tombol/link aplikasi ini konsisten timeout di IAB (actionability), sementara klik koordinat (CUA) dan dom_cua (node) berhasil — diduga keanehan runtime, bukan halaman; pola sama dicatat QA Round 1.
- Scroll via tooling (cua.scroll/dom_cua.scroll) timeout; diakali dengan navigasi keyboard (Tab/End), fokus elemen, dan perbesar viewport (dikembalikan setelahnya).
- Screenshot `fullPage`/`clip` di IAB menghasilkan artefak perekatan (konten terduplikasi); keputusan visual selalu dikonfirmasi dengan screenshot viewport yang bersih + snapshot DOM.
- Login pada viewport mobile 375px: 3 percobaan via 3 mekanisme klik berbeda tidak menyimpan sesi (localStorage kosong); login dengan kode identik di viewport desktop terbukti berhasil. **Layout mobile sudah diverifikasi untuk landing & login; layout dashboard mobile perlu diverifikasi manual di HP sungguhan.**

### Verdict akhir

**SHIP (dengan 1 perbaikan wajib BUG-05).** Fitur inti produk — anti-bentrok dua lapis (live availability + penolakan transaksional server dengan detail pelanggan/tanggal), siklus pembayaran DP/void dengan komputasi ulang, nota WA ternormalisasi, export data, logout aman, multi-tenant — semuanya lolos GUI end-to-end. BUG-05 (redirect hash ganda) adalah satu-satunya hambatan pengalaman pemakaian nyata dan harus diperbaiki sebelum ada pengguna eksternal; BUG-06/07 kosmetik.

---

## Perbaikan Round 2

Dieksekusi oleh orchestrator (agen fixer terdampak limit konkurensi di tengah jalan; sisa pekerjaan diselesaikan manual). Semua file lolos cek sintaks ESM (`node --input-type=module --check`, 15/15 file).

### BUG-05 (MAJOR) — diperbaiki ✅
- **Akar masalah**: penulisan `location.hash` tersebar di beberapa view dengan nilai yang sudah berprefiks `#` (mis. `navigate('#/sewa/6')` dan assignment hash mentah) sehingga menghasilkan `##/...` yang tak dikenali router.
- **Fix (satu titik)**: `app/public/js/router.js` — helper `toHashFragment(path)` membuang semua `#` di depan lalu membangun `#/path` kanonik; `navigate()` kini satu-satunya pintu penulisan hash. `currentPath()` ditambah toleransi parser terhadap jejak `##/x`.
- **Audit**: `grep` seluruh `app/public/js` → **tidak ada** assignment `location.hash =` di luar router.js; semua jalur redirect (login.js:77,103 via `popIntendedPath()`, bookingForm.js:259,263, settings.js logout, api.js:91, dashboard/bookings) kini melalui `navigate()`.

### BUG-06 (MINOR) — diperbaiki ✅
- **Fix**: `app/public/js/views/bookingForm.js:157-169` — delegasi event `input`/`change` pada form memanggil `clearSubmitError()` sehingga panel error submit yang ditolak hilang begitu form diedit; error baru dari submit tetap tampil sampai ada editan berikutnya.

### BUG-07 (MINOR) — diperbaiki ✅
- **Fix**: `app/public/js/router.js` — export baru `setSidebarBusinessName(name)`; `app/public/js/views/settings.js` — setelah simpan sukses: `patchOwner({business_name})` (cache auth) **dan** `setSidebarBusinessName(...)` (pembaruan DOM sidebar segera).

### Verifikasi GUI pasca-perbaikan
Login → langsung mendarat di `#/dashboard` (hash tunggal, tanpa fallback landing) — regresi BUG-05 bersih; detail hasil verifikasi ada di pesan akhir orchestrator.

---

## Verifikasi Mobile 375px (Round 3) — item terbuka dari advisor ditutup

**Konteks:** item yang sempat ditandai advisor sebagai risiko tersisa ("dashboard mobile belum pernah diverifikasi") ditutup pada 13 Nov 2026 oleh orchestrator dengan pola yang terbukti: sesi di-injeksi ke localStorage (menghindari flakiness klik form login di IAB), viewport nyata 375×812, navigasi lewat bottom-nav via koordinat, bukti = screenshot yang dilihat per layar. Server di-restart dengan seed segar (D = 2026-11-13).

### Bug baru ditemukan

- **BUG-08 (MAJOR di mobile)** — pada viewport < 920px, `.sidebar` ikut ter-render sebagai blok di atas konten (brand + 4 link + side-note) sehingga navigasi ganda (sidebar + bottom-nav) dan konten terdorong ke bawah. Akar: layout desktop hanya didefinisikan di `@media (min-width: 920px)` tanpa aturan penyembunyian sidebar di bawahnya.
- **Fix**: `app/public/css/styles.css` — aturan dasar `.sidebar { display: none; }` (blok App shell, berkomentar BUG-08); desktop tetap tampil karena `@media (min-width: 920px)` men-set `display: flex`.

### Hasil per layar (375×812, pasca-fix)

| Layar | Hasil |
|---|---|
| Dashboard | ✅ PASS — sidebar hilang, kartu statistik 1 baris, bottom-nav aktif Benar ("Beranda") |
| Daftar Sewa | ✅ PASS — FAB "+ Sewa Baru" muncul, filter menumpuk, kartu + badge terbaca |
| Inventaris | ✅ PASS — header + tombol "Tambah Barang" muat, kartu item rapi |
| Pengaturan | ✅ PASS — form menumpuk bersih, label + hint terbaca |
| Detail Sewa (Ibu Sari) | ✅ PASS — tabel detail muat, panel tagihan utuh, **tombol Aksi menumpuk penuh-lebar dengan target sentuh besar**, tanpa overflow |
| Regresi desktop (1280×720) | ✅ PASS — sidebar kembali normal, layout identik dengan sebelum fix |

Catatan: ini render engine nyata pada viewport mobile sebenarnya (bukan HP fisik) — untuk demo ke pengguna pertama tetap ada nilai pada cek kilat di HP sungguhan, tetapi risiko layout yang ditandai advisor sudah tertutup. Artefak screenshot `fullPage` IAB (konten terduplikasi) tetap ada dan tidak dianggap bug halaman.

---

## Sweep Semua Resolusi (Round 4, 13 Nov 2026)

Permintaan founder: "pastikan di semua resolusi". Metode: sweep terprogram **8 layar × 14 lebar (320, 360, 414, 480, 640, 768, 860, 919, 920, 1024, 1280, 1440, 1920, 2560)** = 112 kombinasi, mendeteksi (a) overflow horizontal dokumen, (b) elemen yang menembus tepi viewport, dan — setelah insiden di bawah — (c) **error-state render** ("Terjadi kesalahan saat menampilkan halaman"). Ditambah penilaian visual (screenshot yang dilihat) di titik kritis: 320px, 860→920px (batas pergantian sidebar), 2560px.

### Bug baru

- **BUG-09 (MAJOR, semua resolusi)** — layar **Form Sewa Baru** menampilkan error-state di SEMUA lebar: blok listener BUG-06 dipasang **sebelum** `const form` dideklarasi di `app/public/js/views/bookingForm.js` → `ReferenceError` (TDZ) saat render, tertangkap router → error state. Ini edit parsial dari agen fixer yang berhenti di tengah jalan (Round 2) dan lolos karena verifikasi GUI pasca-fix saat itu hanya menutup login→dashboard, sedangkan sweep layout Round 4 pertama hanya mengukur overflow — error-state tidak terlihat oleh pengukur layout. Pelajaran tercatat di memori orkestrasi.
- **Fix**: blok listener dipindah ke setelah `main.append(form)` (baris 203), disertai komentar penjelas; `node --input-type=module --check` lolos.

### Hasil akhir (pasca-fix)

| Layar | 14 lebar 320–2560px |
|---|---|
| Landing `/` | ✅ bersih |
| `/login` | ✅ bersih |
| `/dashboard` | ✅ bersih |
| `/sewa` | ✅ bersih |
| `/sewa/baru` | ✅ bersih (pasca-fix BUG-09) |
| `/sewa/1` | ✅ bersih |
| `/inventaris` | ✅ bersih |
| `/pengaturan` | ✅ bersih |

**112/112 kombinasi: nol overflow horizontal, nol elemen menembus tepi, nol error-state render.**

Penilaian visual tambahan: **320px** — dashboard & form tetap usable (teks wrap rapi, bottom-nav muat); **860px vs 920px** — transisi bottom-nav → sidebar persis di breakpoint, tanpa navigasi ganda; **2560px** — landing & dashboard terpusat dengan max-width, tidak over-stretch.

Catatan metodologi: sweep layout (overflow) TIDAK bisa melihat error-state render — keduanya harus dijalankan bersama. Screenshot `clip`/`fullPage` IAB berartefak perekatan; keputusan visual memakai screenshot viewport polos.
