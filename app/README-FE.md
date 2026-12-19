# BukuSewa — Frontend (app/public)

Vanilla-JS SPA, tanpa build step, tanpa framework, tanpa CDN — semua aset lokal.
Dilayani statis oleh backend Express dari folder `./public` (kontrak `docs/04b-api-contract.md` v1.1,
semua 18 endpoint dipakai persis sesuai kontrak). Semua UI berbahasa Indonesia, mobile-first.

## Layar yang diimplementasikan (semua layar PRD §5)

| # | Layar | Rute (hash) | Catatan |
|---|---|---|---|
| 1 | **Landing / pemasaran** | `#/` (juga `/` via SPA fallback) | Statis, tanpa call API. Tagline "Dari buku tulis ke buku sewa", angle "asuransi penjualan akhir pekan" (PRD §7.2), 3 benefit (anti-bentrok, siapa belum bayar <10 detik, tanpa batas item), copy **gratis dipakai, donasi kalau terbantu** (tanpa harga/paywall; tombol donasi hanya tampil bila `DONATION_URL` terkonfigurasi lewat `/api/config`), FAQ `<details>`, footer. CTA "Coba Sekarang" → login. |
| 2 | **Masuk / Daftar** | `#/login` | Dua tab (Masuk / Daftar). Daftar: nama usaha, email, kata sandi ≥8. Password bisa dilihat/sembunyikan. Error inline Bahasa Indonesia (email salah, EMAIL_TAKEN, RATE_LIMITED, INVALID_CREDENTIALS). **Tanpa petunjuk kredensial demo apa pun.** Setelah sukses: kembali ke layar yang dituju sebelum di-redirect (disimpan di sessionStorage), default Dashboard. |
| 3 | **Dashboard** | `#/dashboard` | GET `/api/dashboard`. 3 kartu angka besar (Sewa hari ini / Barang keluar / Belum lunas + total sisa) + kartu Pendapatan bulan ini. Daftar "Sewa hari ini" & "Siapa yang belum bayar" (urut sisa terbesar) — tiap baris bisa diketuk ke detail. Empty state ramah. Tombol "+ Sewa Baru". |
| 4 | **Inventaris** | `#/inventaris` | GET `/api/items` (`status` + `q` server-side, debounce 300 ms). Kartu barang: nama, stok, harga/hari, badge status (Tersedia hijau / Disewa biru / Perawatan-Rusak merah), catatan. Modal Tambah/Ubah (validasi: nama wajib, stok ≥1, harga ≥0), Hapus dengan konfirmasi → 409 `ITEM_HAS_ACTIVE_BOOKINGS` ditampilkan ramah. `rented_out` tidak pernah dikirim dari klien. |
| 5 | **Daftar Sewa** | `#/sewa` | GET `/api/bookings` dengan `status`, `payment_status`, `from`/`to`, `q`. Filter periode default **"Hari ini & seterusnya"** (from = hari ini WIB), pilihan "Semua tanggal" & rentang kustom. Status filter: Semua/Disewa/Terlambat/Selesai/Dibatalkan. FAB "+ Sewa Baru". Sisa tagihan = total_price − total_paid (dihitung klien). |
| 6 | **Form Sewa (baru/ubah)** | `#/sewa/baru`, `#/sewa/:id/ubah` | Pilih barang (dropdown + stok + tanda perawatan), date picker mulai/kembali, jumlah unit, **cek ketersediaan langsung** ke GET `/api/availability` (debounce + pengaman hasil basi `seq`; mode ubah mengirim `exclude_booking_id`). Kotak hasil: hijau "Tersedia — sisa N unit", merah "Bentrok" + daftar pelanggan & tanggal yang bentrok, merah "perawatan/rusak". Total harga otomatis = harga/hari × unit × hari (inklusif) — tetap bisa diubah. Validasi `start ≤ end` di klien; 409 dari server ditampilkan dengan detail konflik. |
| 7 | **Detail Sewa + Tagihan/Pembayaran** | `#/sewa/:id` | GET `/api/bookings/:id` (+ `/api/settings` saat kirim WA). Data lengkap sewa, ringkasan tagihan (total/sudah dibayar/sisa), riwayat pembayaran per baris (nominal, metode, waktu WIB, catatan) dengan **Hapus/void + konfirmasi** (DELETE §6.14), modal **"+ Catat Pembayaran"** (nominal, metode Tunai/Transfer/QRIS, keterangan; prefill sisa tagihan), **"Kirim via WA"** dengan pratinjau pesan + buka `wa.me` (kontrak §8.8, ada baris "Nota oleh BukuSewa"), transisi status: "Barang Sudah Kembali" (booked→returned), "Batalkan Sewa" (booked→cancelled), "Aktifkan Lagi" (cancelled/returned→booked, 409 konflik ditampilkan), "Ubah Sewa". |
| 8 | **Pengaturan** | `#/pengaturan` | GET/PUT `/api/settings` (6 field: nama usaha, pemilik, WA usaha, alamat, rekening, QRIS). **"Unduh Data Saya"** → GET `/api/export` sebagai unduhan JSON (fetch+blob, nama file dari `Content-Disposition`). **"Keluar"** → POST `/api/auth/logout` + hapus token → login. |

Shell aplikasi: **bottom nav** (Beranda/Sewa/Inventaris/Pengaturan) di mobile, **sidebar teal** di ≥920px.
Badge status berwarna, skeleton loading, toast error/sukses, empty state, tombol ≥48px, `:focus-visible` amber, label di semua input.

## Peta file

```
app/public/
├── index.html              Shell SPA (lang=id), favicon SVG data-URI, tanpa CDN
├── css/styles.css          Satu design system: CSS variables (teal tua + amber), komponen, responsive
└── js/
    ├── app.js              Titik masuk: daftar rute + initRouter
    ├── router.js           Router hash + auth guard (simpan/pulihkan layar tujuan) + shell (sidebar/bottom-nav)
    ├── api.js              SATU lapisan jaringan: 18 endpoint persis kontrak, Bearer token di localStorage,
    │                       401 UNAUTHORIZED -> hapus token + redirect #/login, pemetaan error.code -> pesan ID
    ├── auth.js             login/register/logout, profil owner di localStorage (tanpa hint demo)
    ├── format.js           fmtRupiah (Rp1.250.000), tanggal "12 Jun 2026" (nama bulan Indonesia),
    │                       fmtDateTime (WIB), wibToday() (Intl en-CA Asia/Jakarta), normalizePhone (62…),
    │                       daysInclusive, addDays
    ├── ui.js               h() DOM builder (aman XSS via textContent), ikon SVG inline, toast, modal,
    │                       confirmDialog, badge status, skeleton, empty/error state
    ├── mock.js             BACKEND PALSU UNTUK DEV — USE_MOCK = false (bawaan). Hanya visual verification;
    │                       bila true, seluruh 18 endpoint disimulasikan in-memory + seed §7.
    └── views/
        ├── landing.js      Landing statis (§7.2)
        ├── login.js        Masuk + Daftar
        ├── dashboard.js    Dashboard (US15)
        ├── inventory.js    Inventaris + modal CRUD (US4–US7)
        ├── bookings.js     Daftar sewa + filter (US8 list)
        ├── bookingForm.js  Form baru/ubah + availability live (US8–US9)
        ├── bookingDetail.js Detail + tagihan + pembayaran + WA + transisi status (US10–US14)
        └── settings.js     Pengaturan + Unduh Data Saya + Keluar (US3, US16)
```

Rute dipakai dengan hash (`#/sewa/12`) sehingga SPA fallback server tidak wajib; fallback tetap aman.

## Interpretasi kontrak (WAJIB DIBACA saat integrasi)

Ambiguitas yang kami temui dan keputusan yang diambil:

1. **"Item multi-select" pada brief vs kontrak**: tabel `bookings` hanya punya SATU `item_id` per booking
   (dan PRD §4 menyatakan bundle multi-barang NON-GOAL; solusi resminya barang gabungan). Jadi form memakai
   **satu pilihan barang + jumlah unit**, bukan multi-select. Jika maksud bisnisnya paket multi-barang,
   butuh revisi kontrak (bukan perubahan frontend).
2. **Hitungan hari untuk total otomatis = INKLUSIF kedua ujung**: D s/d D+1 = 2 hari — dibuktikan seed
   (Tenda 150.000 × 2 unit × 2 hari = 600.000). Total tetap bisa diubah manual (harga nego, PRD US8).
3. **Field opsional saat POST dikirim dengan DIHILANGKAN (absent), bukan `null`**: `customer_phone`,
   `notes` (booking), `notes` (item), `note` (payment) tidak ada di body bila kosong. Saat **PUT**, `null`
   dikirim eksplisit untuk MENGOSONGKAN field (kolom TEXT nullable §4). **Backend harus menerima `null`
   pada PUT** untuk kasus "hapus nomor/catatan" — mohon konfirmasi.
4. **Form pembayaran tidak punya input tanggal**: kontrak §6.13 hanya menerima `amount`, `method`, `note`
   (`paid_at` di-set server). PRD US12 menyebut "tanggal bayar" — kami tampilkan tanggal/waktu hasil server
   (format WIB) di riwayat. Perlu revisi kontrak jika input tanggal manual diinginkan.
5. **Filter daftar sewa**: PRD meminta default "hari ini & seterusnya" tapi juga filter "Terlambat"
   (booking yang `start_date`-nya di masa lalu). Solusi: select periode — default "Hari ini & seterusnya"
   (`from=today` WIB), plus "Semua tanggal" & rentang kustom, agar overdue tetap bisa dilihat.
6. **Filter status bayar** memakai nilai enum kontrak (Belum bayar / DP / Lunas); opsi gabungan
   "belum lunas" tidak ada di kontrak (`payment_status` tidak menerima kombinasi), jadi tidak dibuat.
7. **Normalisasi nomor WA** dilakukan dua kali: klien (`normalizePhone`: 08…/8… → 62…) untuk tautan
   `wa.me` DAN sebelum submit booking. Server juga menormalisasi sesuai kontrak — idempoten.
8. **`rented_out` tidak pernah dikirim oleh klien** (PUT item akan 400). Form ubah barang hanya menawarkan
   Tersedia/Perawatan; bila barang sedang Disewa, status tampil sebagai opsi nonaktif "Disewa (otomatis)"
   dan field status tidak dikirim.
9. **Transisi status**: booked→returned & booked→cancelled via tombol di detail; cancelled/returned→booked
   via "Aktifkan Lagi" (PUT `status:'booked'`; kontrak mengizinkan dengan re-check — 409 ditampilkan).
   `overdue` tidak pernah dikirim (400); UI hanya membaca nilai derived dari server.
10. **Unduhan export** memakai fetch + blob (bukan `<a href>` biasa) karena butuh header
    `Authorization: Bearer`. Nama file dari `Content-Disposition`. Backend harus mengirim header itu
    (sudah di kontrak §6.16) — CORS tidak relevan (same origin).
11. **Isi pesan WA** (§8.8) menyusun: nama usaha, pelanggan, barang × jumlah, tanggal, total, sudah dibayar,
    sisa, rekening + catatan QRIS dari Pengaturan terbaru (fetch saat tombol ditekan), dan baris
    "Nota oleh BukuSewa". Pelanggan tanpa nomor → modal meminta nomor dulu (divalidasi + dinormalisasi).
    Pratinjau pesan ditampilkan sebelum `wa.me` dibuka (PRD layar 7).
12. **Format uang** `Rp1.250.000` (`toLocaleString('id-ID')`, integer rupiah). Input uang menerima
    pemisah ribuan dan di-strip sebelum dikirim sebagai integer.
13. **"Hari ini" di sisi klien** (default filter sewa) memakai `Intl.DateTimeFormat('en-CA',
    { timeZone: 'Asia/Jakarta' })` — rumus yang sama dengan kontrak §2. Semua penilaian "today" lain
    (overdue, dashboard) diserahkan ke server sesuai kontrak.
14. **Router hash** dipilih alih-alih path API history: deep link tetap bekerja tanpa syarat fallback,
    dan layar tujuan dipulihkan setelah login ulang (PRD edge case 12) via sessionStorage.
15. **401 dibedakan berdasarkan `error.code`**: hanya `UNAUTHORIZED` (sesi habis) yang memicu hapus token +
    redirect login; `INVALID_CREDENTIALS` (salah sandi saat login) ditampilkan inline di form.
    **Backend harus konsisten**: jangan pernah mengembalikan `UNAUTHORIZED` untuk login gagal.
16. **Rate limit login** ditangani sebagai pesan ramah dari `429 RATE_LIMITED`; tidak ada hitung mundur
    di klien (server fixed window).
17. **Mock dev**: `js/mock.js` dengan `USE_MOCK = false` (bawaan, diverifikasi). Mock hanya dipanggil bila
    flag `true`; tidak ada path/hostname auto-mock. Mock memakai `Response` standar sehingga jalur kode
    api.js identik dengan fetch sungguhan. **Jangan pernah commit dengan `USE_MOCK = true`.**

## Yang perlu dicek ulang saat integrasi (untuk QA/Backend)

- PUT booking/item dengan field opsional bernilai `null` (mengosongkan nomor/catatan) — lihat butir 3.
- `Content-Disposition: attachment` pada `/api/export` harus terbaca dari fetch same-origin — lihat butir 10.
- Semua respons JSON memakai amplop error `{ "error": { "code", "message" } }` tanpa wrapper data sukses
  (api.js membaca bentuk ini persis).
- UI tidak pernah menulis `payment_status`/`overdue`/`rented_out` — recompute murni server.
- Tanggal dikirim sebagai `YYYY-MM-DD` string polos; tidak ada field waktu yang dikirim ke API.

## Verifikasi yang sudah dilakukan (statis)

- `node --check --input-type=module` lulus untuk semua 15 file `.js`.
- Uji linkage ESM: semua import bernama antar modul ter-resolve (diuji dengan `import` dinamis di Node).
- Uji fungsional API layer terhadap mock dev (di salinan sementara, flag di-flip): login, items,
  availability (konflik / ok / maintenance), create booking + 409 envelope, detail wrapper,
  payment create (dp→lunas) + void recompute, PUT partial + transisi status, dashboard, settings,
  export (header + isi), register (3 starter items), EMAIL_TAKEN, isolasi antar-owner (404),
  401 → token terhapus + redirect. **Semua PASS.**
- Audit referensi: semua aset lokal; satu-satunya URL eksternal adalah deep-link `wa.me` (disengaja, §8.8).
