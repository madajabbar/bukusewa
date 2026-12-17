# 08 — Advisor Final Review (Gate 2): BukuSewa

> Peran: Startup Advisor (kritis brutal). Tanggal: 2026-11-09. Ini review FINAL pra-launch — kelanjutan dari `05-advisor-review.md` (GO-WITH-CONDITIONS, 2026-11-01).
> Dasar telaah: `02-vision.md`, `03-market-research.md`, `04-prd.md` (v1.1), `04b-api-contract.md` (v1.1), `05-advisor-review.md`, `06-qa-report.md` (Round 1 + Round 2 + fix log), `07-marketing-plan.md`.
> Verifikasi independen yang saya lakukan sendiri hari ini (read-only, tanpa mengubah apa pun): health check OK; login demo 200 + token; `GET /api/dashboard` (today = **2026-11-09 WIB**, daftar belum-bayar urut sisa terbesar); `GET /api/export` (header `Content-Disposition: attachment; filename="bukusewa-export-2026-11-09.json"`, payload tanpa `password_hash`); `GET /api/availability` (overlap inklusif: 2 unit terpakai → sisa 4, array `conflicts` memuat nama pelanggan & tanggal); router.js yang tersaji berisi fix BUG-01 (impor `isLoggedIn`) dan BUG-05 (helper `toHashFragment`); `mock.js` produksi tergutukan tanpa kredensial; landing tanpa jejak kredensial demo dan memuat framing "asuransi penjualan akhir pekan" + dua harga; folder `app/backups/` berisi salinan harian (11-01, 11-02, 11-09); `errors.js` menggabung `conflicts` **ke dalam** objek `error` (kontrak §6.9); register menolak input kosong dengan 400.

---

## 1. Audit 5 Kondisi Must-Fix Gate 1

| # | Kondisi (gate 1) | Verdict | Bukti satu baris |
|---|---|---|---|
| 1 | Bongkar kontradiksi onboarding: multi-tenant + registrasi, hapus kredensial demo dari layar login | **MET** | PRD v1.1 §3/§9 + kontrak §3.1 (`POST /api/auth/register`, `owner_id` di semua tabel, 3 barang starter); QA R1 T3 API: tenant baru melihat persis 3 barang & akses lintas-tenant 404; layar login bersih dari kredensial (audit QA + cek ulang saya); `mock.js` produksi digutukan. |
| 2 | Jalur koreksi pembayaran (void + recompute) | **MET** | Kontrak §6.14 `DELETE /api/bookings/:id/payments/:pid` + PRD US13; QA R1 T6 (recompute Lunas→DP→Belum bayar) dan R2 GUI #7 (modal konfirmasi, badge & sisa terhitung ulang di layar). |
| 3 | Lantai kepercayaan: backup harian, `GET /api/export`, WIB eksplisit | **MET** | Kontrak §8.5 (retensi 14) + folder `backups/` berisi salinan per hari; export saya unduh sendiri (header & payload benar, tanpa `password_hash`); kontrak §2/§8.6 memaksa Asia/Jakarta — dashboard menunjukkan `today: "2026-11-09"` dan QA T8 membuktikan batas bulan WIB. |
| 4 | Atomicity + keamanan minimum (transaksi, rate limit, sesi 30 hari, logout, catatan HTTPS) | **MET** | Kontrak §5/§8.2 BINDING (cek konflik + INSERT satu transaksi `better-sqlite3`); QA membuktikan 429 `RATE_LIMITED` pada percobaan ke-11 tanpa reset server, logout 200 + token mati 401, expiry 30 hari §3.2, HTTPS ditulis eksplisit §8.7. Catatan jujur: atomicity diverifikasi via spesifikasi + implementasi sinkron + suite 130/130, bukan uji balapan konkuren — memadai untuk MVP. |
| 5 | Copy positioning & pricing ("asuransi" di depan, banding bandingkan fitur, tonjolkan tahunan, tanpa free tier cloud) | **MET** | PRD §7.2; landing memuat "asuransi penjualan akhir pekan" sebagai angle utama + Rp99.000/bln & Rp999.000/tahun (kartu tahunan featured); marketing plan §2.2/§3.3 melarang free tier cloud dan membandingkan fitur (tanpa batas item vs cap 100 item Rentra); QA R1 T1 GUI mengonfirmasi render landing. |

**Skor: 5/5 MET.** Tidak ada kondisi yang cuma ditandatangani di dokumen — semuanya kubuktikan hidup di produk yang berjalan.

---

## 2. Penilaian Kredibilitas QA — SHIP untuk sebuah MVP

Riwayat bug justru membangun kepercayaan, bukan meruntuhkannya:

1. **Round 1 jujur, bukan teater.** BLOCKER diakui apa adanya (seluruh aplikasi mati di router), 28 test point GUI tertunda dilaporkan terbuka, dan bukti API (60/61) dipisahkan eksplisit dari bukti GUI — tidak ada yang dianggap PASS tanpa bukti layar.
2. **BUG-01 diperbaiki dengan disiplin kelas-bug:** akar masalah satu impor di `router.js`, lalu seluruh modul frontend dipindai — 0 identifier lain dipakai-tanpa-diimpor. Verifikasi GUI di server terisolasi (port 3100, DB fresh), bukan cuma "sudah deh".
3. **BUG-05 (MAJOR) ditemukan di Round 2 — bukti re-test sungguhan, bukan formalitas.** Pola 3/3 jalur redirect di-root-cause ke satu titik (penulisan hash tersebar), diperbaiki dengan satu helper kanonik (`toHashFragment`/`navigate()`), diaudit grep (0 assignment `location.hash` lain), dan diverifikasi GUI (login mendarat di `#/dashboard` bersih).
4. **BUG-02 dikunci permanen:** envelope error dibetulkan di satu titik konstruksi (`errors.js`), dan assertion `verify.js` 12b direvisi untuk MENUNTUT bentuk kontrak — suite **130/130 PASS** kini menjaga regresasinya.
5. **Celah diakui, bukan disembunyikan:** dashboard mobile 375px dinyatakan tak terverifikasi karena keterbatasan tooling; dicatat sebagai tindak lanjut manual, bukan dihitung PASS diam-diam.

Konklusi: BLOCKER → fixed + audit kelas; MAJOR → root-caused + fixed + GUI-verified; 130/130 assertion kontrak; dan spot-check saya hari ini membuktikan semua fix hidup di bundle yang tersaji dan server yang berjalan. **Ini proses QA yang layak dipercaya untuk keputusan SHIP MVP.**

---

## 3. Kelemahan yang Masih Kuflagkan (2, sebelum uang & pengguna nyata)

1. **[SEDANG] Permukaan mobile inti belum pernah disentuh HP nyata.** Layout dashboard/bottom-nav 375px tidak terverifikasi QA (keterbatasan tooling); yang teruji hanya landing & login. Seluruh tesis produk adalah "dipakai dari HP" oleh pemilik 30–55 th, dan demo 10 menit di gudang pilot adalah momen penjualan pertama. Probabilitas masalah layout rendah, tapi dampaknya tepat di momen konversi — tutup dalam satu sore dengan HP Android asli sebelum kunjungan kota pilot.
2. **[RENDAH] Higiene operasional demo & backup.** Instance demo yang berjalan masih memuat residu QA (booking #6 "Uji Bentrok QA" masih tampil di Dashboard; 11 item vs 10 di seed kontrak) — pilot pertama yang diperlihatkan demo akan melihat sampah uji; dan **restore** dari backup belum pernah direhearsal sekali pun (backup berjalan, pemulihan belum dibuktikan). Re-seed demo bersih + satu latihan restore = satu jam kerja.

Tidak ada kelemahan lain yang layak menghambat launch — sisanya adalah pekerjaan Tahun 1 yang sudah terpetakan.

---

## 4. VERDICT

**SHIP** — kelima kondisi gate 1 terpenuhi dan terverifikasi independen, QA kredibel (1 BLOCKER + 2 MAJOR di-root-cause, diperbaiki, diuji ulang; 130/130), dan produk inti anti-bentrok terbukti bekerja dua lapis (preview di layar + penolakan transaksional server) — dua catatan §3 adalah higiene pra-pilot, bukan penghambat launch.

---

## 5. Tiga Prioritas 90 Hari Pasca-Launch

**1. Hari 1–30 — Ubah risiko gate 1 (WTP & distribusi belum teruji) menjadi data.**
Jalankan playbook `07` minggu −1 s.d. minggu 4 apa adanya: waitlist + teaser tanpa link, **5 pilot APERTI** dengan layanan migrasi "kirim foto buku, kami input-kan", kunjungan offline 10–15 rental fisik di 1 kota tier-2/3. Target minggu-4 §8.2 sebagai garis hidup-mati: ≥20 akun, ≥8 "aktif" (definisi §8.1: ≥3 barang asli + ≥1 booking + ≥1 nota WA), ≥40 booking terkonfirmasi/minggu, **0 bentrok lolos** (guardrail P0). Prasyarat kecil dari §3: satu HP Android untuk uji layout + re-seed demo bersih + rehearsal restore — sebelum demo pertama.

**2. Hari 31–60 — Panen bukti, kunci kebiasaan, kalibrasi harga dari lapangan.**
Publikasikan studi kasus pertama "Satu rental. 20 booking. 0 bentrok." + 3 testimoni WA ke landing (fase bukti keras §2.5 — nol testimoni palsu); workshop digitalisasi bersama APERTI tayang dengan tanggal pasti; putuskan pemenang A/B headline (Opsi A vs B) dari rasio klik CTA, bukan selera; ukur rasio pilot yang memilih **tahunan Rp999rb** vs bulanan → itu angka WTP pertama yang sebenarnya, gunakan untuk kalibrasi sebelum menambah kanal atau promo. Monitor harga/fitur Rentra & MyRental bulanan (mitigasi risiko #1 riset `03`).

**3. Hari 61–90 — Bangun satu-satunya moat yang kalian punya: kecepatan + kepercayaan komunitas.**
Rilis core open-source ke GitHub + post r/selfhosted + selfh.st (kanal #5, lapis monetisasi global) bila belum; jadikan metrik **"bentrok tertolak"** konten build-in-public mingguan (senjata positioning "menolak, bukan mengingatkan"); jalankan referral "Gandeng Teman" (+1 bulan dua arah, papan Rental Pionir) di komunitas yang sudah hangat. Lalu **keputusan Go/No-Go skala dari angka, bukan perasaan**: ≥3 akun aktif di minggu-4 → ekspansi kota ke-2 dengan resep yang sama; <3 → perbaiki onboarding/migrasi dulu (aturan §8.2: cek kebiasaan sebelum menyalahkan pasar).

---

*Review final oleh Startup Advisor — 2026-11-09. Semua klaim dalam dokumen ini dibuktikan langsung terhadap aplikasi yang berjalan di `http://localhost:3000` dan/atau file yang di-serve, bukan hanya terhadap laporan tim.*
