# 04 — PRD: BukuSewa MVP

> Penulis: Product Manager. Status: **Disetujui untuk implementasi** (binding untuk tim).
> Sumber: `docs/02-vision.md` §9 (Identitas MVP — dasar wajib), `docs/01-idea-candidates.md` (Kandidat 1), `docs/01b-market-signals.md`.
> Kontrak teknis pendamping: `docs/04b-api-contract.md` (BINDING untuk Backend & Frontend).
>
> **Revisi v1.1 — hasil review Advisor (GO-WITH-CONDITIONS, 2026-11-01):** (1) multi-tenant: pendaftaran akun pemilik baru + isolasi data per usaha; (2) bisa menghapus pencatatan pembayaran yang salah; (3) lantai kepercayaan: backup harian otomatis + ekspor data JSON; semua logika "hari ini" memakai WIB; (4) pengaman teknis: transaksi atomik anti-bentrok, rate limit login, token kadaluarsa 30 hari, logout, catatan deployment HTTPS; (5) positioning "asuransi penjualan akhir pekan" di bagian metrik/messaging.

---

## 1. Ringkasan Produk

**BukuSewa** — *"Dari buku tulis ke buku sewa."* Sistem manajemen web untuk usaha rental barang kecil (tenda, dekorasi, sound system) di kota tier-2/3 Indonesia, yang hari ini mencatat sewa di buku tulis dan mengecek ketersediaan lewat chat WhatsApp satu-satu. MVP menggantikan buku tulis dengan: kalender booking anti-bentrok, inventaris dengan status, tagihan/nota digital dengan DP manual, dan rekap "siapa belum bayar" — semuanya dalam Bahasa Indonesia, dipakai dari HP, satu akun per pemilik usaha.

Multi-tenant di belakang layar: satu server melayani banyak pemilik usaha, dan **setiap pemilik hanya pernah melihat datanya sendiri** (barang, sewa, pembayaran, pengaturan) — isolasi ini ditegakkan di sisi server untuk setiap endpoint, bukan cuma di tampilan.

Pengguna: **pemilik usaha rental** (30–55 tahun, tidak melek teknologi, akses via HP Android). Mereka harus bisa menjawab *"tanggal 12 Juni, tenda 4×6 tersedia? siapa yang belum bayar DP?"* dalam **kurang dari 10 detik** (Prinsip 3, vision §3).

---

## 2. Ruang Lingkup MVP — 5 Alur Inti (ruthlessly small)

Semua fitur lain adalah NON-GOAL (§4). Jika sebuah ide tidak melayani salah satu dari 5 alur ini, ia keluar dari MVP.

| # | Alur Inti | Inti Nilai |
|---|---|---|
| F1 | **Login & Daftar pemilik** | Akun per usaha: masuk dengan email/kata sandi, atau daftar baru (langsung dapat 3 barang contoh). Data terisolasi per usaha. |
| F2 | **Kelola inventaris barang** | CRUD barang + status: Tersedia / Disewa / Perawatan-Rusak. |
| F3 | **Buat booking sewa + cek ketersediaan tanggal** | Sistem **menolak double booking di sisi server** — inti wedge produk. |
| F4 | **Catat DP & pelunasan + tagihan** | Tagihan/nota digital, status bayar (belum bayar / DP / lunas), hapus pencatatan yang salah, tombol **"Kirim via WA"** (`wa.me` deep-link, wajib per vision §9). |
| F5 | **Dashboard sederhana** | Booking hari ini, barang keluar, siapa yang belum bayar + rekap pendapatan bulan ini. |

**Keputusan eksplisit — halaman jadwal publik TIDAK masuk MVP.** Vision §5 menempatkan "halaman cek ketersediaan publik gratis" di **Tahun 1** sebagai growth loop. MVP hanya untuk pemilik (login diperlukan untuk semua layar).

**Lantai kepercayaan (in-scope, kondisi advisor):** backup harian otomatis (14 salinan terakhir) + tombol **"Unduh Data Saya"** (ekspor JSON seluruh data usaha). Ini bukan pelaporan — ini janji *"datamu milikmu"* (vision §3 prinsip 2).

### Batasan UX yang mengikat semua alur
1. Seluruh UI berbahasa Indonesia; istilah teknis dihindari ("Sewa", bukan "Booking"; "DP", "Lunas", "Belum bayar").
2. Mobile-first: semua layar harus nyaman di layar HP ~360px lebar, tombol besar, satu kolom.
3. Tanpa pelatihan: setiap tugas utama (buat booking, catat DP) selesai dalam maksimal 3 langkah ketuk.
4. Alur kerja WA tidak diganti — dilengkapi: nota dikirim pemilik ke pelanggan lewat link `wa.me` (gratis, tanpa API).

---

## 3. User Stories + Kriteria Terima (Given/When/Then)

### F1 — Login & Daftar Pemilik

**US1 — Mendaftar akun usaha baru.**
Sebagai pemilik rental yang baru, saya ingin mendaftar dengan nama usaha, email, dan kata sandi agar bisa mulai memakai BukuSewa tanpa bantuan siapa pun.
- **Given** saya di layar Masuk dan memilih tab **"Daftar"**, **When** saya mengisi nama usaha, email, dan kata sandi (minimal 8 karakter) lalu menekan "Daftar", **Then** akun usaha saya dibuat, saya langsung masuk ke Dashboard, dan **3 barang contoh** (Tenda Pesta 4×6 m, Kursi Plastik, Sound System Portable) sudah terisi supaya saya bisa langsung mencoba — bukan dataset demo lengkap.
- **Given** email yang saya daftarkan sudah dipakai usaha lain, **When** saya menekan "Daftar", **Then** muncul pesan inline "Email sudah terdaftar" dan saya tetap di form — tanpa membocorkan keberadaan akun lain lebih dari itu.
- **Given** akun saya sudah dibuat, **When** saya mencoba melihat data usaha lain (mis. lewat URL/ID yang ditebak), **Then** saya tidak pernah melihatnya — semua data saya dan usaha lain terpisah mutlak di sisi server.

**US2 — Masuk ke aplikasi.**
Sebagai pemilik, saya ingin masuk dengan email & password agar data rental saya tidak bisa dibuka orang lain.
- **Given** saya sudah punya akun, **When** saya memasukkan email dan password yang benar lalu menekan "Masuk", **Then** saya dibawa ke Dashboard dan sesi saya tetap aktif hingga 30 hari di perangkat yang sama.
- **Given** saya memasukkan email/password yang salah, **When** saya menekan "Masuk", **Then** muncul pesan dalam Bahasa Indonesia ("Email atau kata sandi salah") dan saya tetap di halaman login — tanpa detail teknis (tanpa "401", tanpa "token").
- **Given** saya mencoba masuk berkali-kali secara nekat (>10 percobaan dalam 15 menit dari satu koneksi), **When** saya menekan "Masuk" lagi, **Then** saya diminta menunggu (pesan Bahasa Indonesia yang ramah) — proteksi otomatis dari sistem.
- **Given** sesi saya kadaluarsa (lewat 30 hari) atau tidak valid, **When** saya membuka layar mana pun, **Then** saya otomatis dibawa ke halaman login.

**US3 — Keluar dari aplikasi.**
Sebagai pemilik yang meminjam HP orang lain, saya ingin bisa keluar agar sesi saya tidak tertinggal.
- **Given** saya sedang login, **When** saya menekan "Keluar" di menu, **Then** sesi di perangkat itu berakhir dan saya diarahkan ke halaman Masuk; masuk kembali butuh email & password.

### F2 — Kelola Inventaris Barang

**US4 — Melihat daftar barang dan statusnya.**
Sebagai pemilik, saya ingin melihat semua barang saya beserta statusnya (Tersedia / Disewa / Perawatan-Rusak) supaya saya tahu kondisi gudang saya sekali pandang.
- **Given** saya punya minimal 1 barang, **When** saya membuka layar Inventaris, **Then** setiap barang tampil sebagai kartu/baris berisi: nama, jumlah stok, harga sewa per hari, dan status berwarna.
- **Given** ada barang yang sedang keluar (booking aktif hari ini), **When** saya melihat daftar, **Then** status barang itu otomatis "Disewa" tanpa saya mengatur manual.

**US5 — Menambah barang.**
Sebagai pemilik, saya ingin mencatat barang baru (nama, jumlah, harga sewa per hari) agar bisa dibooking.
- **Given** saya di layar Inventaris, **When** saya menekan "+ Tambah Barang", mengisi nama, jumlah, dan harga sewa per hari, lalu menyimpan, **Then** barang baru muncul di daftar dengan status "Tersedia".
- **Given** saya menyimpan tanpa mengisi nama atau dengan angka tidak valid (jumlah ≤ 0, harga negatif), **When** saya menekan "Simpan", **Then** form menolak dengan pesan Bahasa Indonesia yang spesifik dan data tidak tersimpan.

**US6 — Mengubah barang & menandai rusak/perawatan.**
Sebagai pemilik, saya ingin mengubah data barang dan menandainya "Perawatan/Rusak" agar barang yang rusak tidak bisa dibooking.
- **Given** saya membuka barang lalu menekan "Ubah", **When** saya mengganti nama/jumlah/harga dan menyimpan, **Then** daftar langsung menampilkan data baru.
- **Given** saya menandai barang "Perawatan/Rusak", **When** saya (atau siapa pun) mencoba membuat booking untuk barang itu, **Then** sistem menolak dengan alasan "barang sedang perawatan/rusak".
- **Given** saya mengembalikan status barang dari "Perawatan/Rusak" ke "Tersedia", **When** saya membuat booking tanggal bebas-bentrok, **Then** booking berhasil dibuat.

**US7 — Menghapus barang.**
Sebagai pemilik, saya ingin menghapus barang yang sudah tidak saya sewakan, tapi riwayat sewa lama tidak boleh rusak.
- **Given** barang masih punya booking aktif (status "booked"), **When** saya menekan "Hapus", **Then** sistem menolak dengan pesan "Barang masih punya sewa aktif".
- **Given** barang hanya punya riwayat booking yang sudah selesai/dibatalkan, **When** saya menekan "Hapus" dan mengonfirmasi, **Then** barang hilang dari daftar, dan booking lama tetap bisa dibuka (nama barang tersimpan sebagai salinan).

### F3 — Buat Booking Sewa (inti produk)

**US8 — Membuat booking dengan cek ketersediaan otomatis.**
Sebagai pemilik, saya ingin mencatat sewa baru (pelanggan, barang, tanggal mulai–kembali, jumlah, total harga) dan langsung tahu barangnya kosong atau tidak.
- **Given** saya membuka form "Buat Sewa Baru" dan memilih barang, **When** saya memilih rentang tanggal, **Then** form langsung menampilkan ketersediaan barang itu untuk tanggal tersebut (kosong / sisa berapa unit) **sebelum** saya menyimpan.
- **Given** barang tersedia untuk rentang tanggal dan stok cukup, **When** saya menekan "Simpan", **Then** booking tersimpan dengan status "Disewa" (booked), status bayar awal "Belum bayar", dan saya diarahkan ke halaman detail booking.
- **Given** saya mengisi nama pelanggan, nomor WA pelanggan (opsional tapi disarankan), tanggal, jumlah, dan total harga, **When** booking tersimpan, **Then** semua data itu tampil di halaman detail booking.

**US9 — Sistem menolak double booking (aturan paling penting).**
Sebagai pemilik, saya tidak boleh bisa mencatat dua sewa untuk barang yang sama di tanggal yang sama — inilah alasan saya meninggalkan buku tulis.
- **Given** barang "Tenda 4×6" (stok 6) sudah dibooking 2 unit untuk 12–13 Juni, **When** saya mencoba membuat booking 3 unit lagi untuk 13–14 Juni (13 Juni tumpang tindih), **Then** server **menolak** simpanan (bukan cuma frontend) dengan pesan jelas: tanggal yang bentrok dan siapa pelanggan yang sudah booking.
- **Given** saya mencoba booking 4 unit untuk rentang yang sama, **When** saya menekan "Simpan", **Then** booking berhasil karena 2 (terpakai) + 4 (baru) = 6 ≤ stok 6 — sistem menghitung per unit, bukan per booking.
- **Given** frontend gagal menjalankan cek (JS error, koneksi lambat), **When** request sampai ke server, **Then** server tetap satu-satunya penjaga: cek bentrok dan penyimpanan berjalan sebagai **satu langkah atomik** di server, sehingga booking bentrok tidak pernah tersimpan sebagian atau lolos balapan data.
- **Given** saya mengubah tanggal/jumlah booking yang sudah ada, **When** perubahan membuat bentrok dengan booking lain, **Then** server menolak perubahan itu (booking sendiri tidak menghitung dirinya sebagai bentrok).

**US10 — Membatalkan booking.**
Sebagai pemilik, saya ingin membatalkan booking (pelanggan mundur) agar tanggalnya langsung bisa dibooking orang lain.
- **Given** booking berstatus "booked", **When** saya menekan "Batalkan" dan mengonfirmasi, **Then** status menjadi "Dibatalkan" dan rentang tanggal itu langsung tersedia untuk booking baru.
- **Given** booking dibatalkan setelah ada DP, **When** saya melihat detailnya, **Then** riwayat pembayaran tetap tampil (tidak hilang) dan status bayar tidak berubah otomatis — saya mencatatnya sendiri bila ada pengembalian dana (di luar MVP: cukup catatan).

**US11 — Menandai barang kembali & melihat yang terlambat.**
Sebagai pemilik, saya ingin menandai sewa selesai saat barang kembali, dan melihat sewa yang lewat tanggal kembali tapi belum ditandai selesai.
- **Given** booking berstatus "booked" dan barang sudah kembali, **When** saya menekan "Barang Sudah Kembali", **Then** status menjadi "Selesai (returned)" dan status barang kembali "Tersedia" (bila tidak ada booking aktif lain hari itu).
- **Given** booking "booked" yang tanggal kembalinya sudah lewat dari hari ini, **When** saya membuka daftar booking, **Then** booking itu tampil berlabel "Terlambat (overdue)" otomatis — tanpa saya mengubah apa pun.
- **Given** saya berada di zona waktu mana pun (termasuk server di luar Indonesia), **When** sistem menilai "hari ini", **Then** penilaian selalu memakai tanggal **WIB (Asia/Jakarta)** — konsisten dengan pemilik rental di Indonesia.

### F4 — Catat DP & Pelunasan + Tagihan

**US12 — Mencatat pembayaran (DP, parsial, pelunasan).**
Sebagai pemilik, saya ingin mencatat setiap uang masuk untuk sebuah sewa agar tahu sisa yang harus ditagih.
- **Given** booking dengan total Rp300.000 dan belum ada pembayaran, **When** saya mencatat pembayaran Rp150.000, **Then** status bayar booking menjadi **"DP"** dan sisa yang harus dibayar (Rp150.000) tampil jelas.
- **Given** booking berstatus "DP", **When** saya mencatat pembayaran berikutnya Rp50.000, **Then** status bayar tetap **"DP"** dengan total terbayar Rp200.000 — pelunasan parsial didukung, tidak ada yang menimpa catatan sebelumnya.
- **Given** total terbayar mencapai atau melebihi total tagihan, **When** pembayaran tersimpan, **Then** status bayar otomatis menjadi **"Lunas"**.
- **Given** saya mencatat pembayaran, **When** saya mengisi nominal, metode (Tunai/Transfer/QRIS) dan tanggal bayar, **Then** setiap pembayaran tercatat sebagai baris riwayat terpisah yang tidak bisa saling menimpa.

**US13 — Menghapus pencatatan pembayaran yang salah.**
Sebagai pemilik, saya ingin menghapus pembayaran yang salah catat (mis. salah ketik nominal) agar tagihan kembali akurat.
- **Given** booking berstatus "Lunas" dan saya salah mencatat pembayaran Rp600.000 (seharusnya Rp300.000), **When** saya menekan hapus pada baris pembayaran itu dan mengonfirmasi, **Then** baris itu hilang dari riwayat dan status bayar dihitung ulang otomatis (dari "Lunas" kembali menjadi "DP", sisa Rp300.000).
- **Given** pembayaran terakhir dihapus sehingga tidak ada pembayaran tersisa, **When** status dihitung ulang, **Then** status bayar kembali menjadi "Belum bayar".

**US14 — Mengirim tagihan/nota via WhatsApp (wajib per vision §9).**
Sebagai pemilik, saya ingin menekan satu tombol untuk membuka WhatsApp dengan isi tagihan yang sudah tersusun, agar pelanggan punya "bukti" seperti nota kertas.
- **Given** saya di halaman detail booking, **When** saya menekan "Kirim via WA", **Then** aplikasi membuka `wa.me/<nomor pelanggan>?text=...` berisi: nama usaha, nama pelanggan, daftar barang + jumlah, tanggal sewa, total, status bayar (sudah dibayar / sisa), nomor rekening usaha + keterangan QRIS statis (dari Pengaturan), dan penanda "nota oleh BukuSewa".
- **Given** pelanggan tidak punya nomor WA tercatat, **When** saya menekan "Kirim via WA", **Then** saya diminta mengisi nomor dulu sebelum link dibuat (nomor otomatis dinormalisasi ke format 62…).
- **Given** saya mengubah Pengaturan (rekening/QRIS/nama usaha), **When** saya membuat link WA berikutnya, **Then** isi tagihan memakai data pengaturan terbaru tanpa perlu restart apa pun.

### F5 — Dashboard Sederhana

**US15 — Melihat kondisi usaha dalam satu layar.**
Sebagai pemilik, saya ingin membuka aplikasi dan dalam 10 detik tahu: apa yang terjadi hari ini, siapa yang belum bayar, dan berapa pendapatan bulan ini.
- **Given** saya login dan membuka Dashboard, **When** halaman selesai dimuat, **Then** saya melihat tiga angka besar: **(1)** Sewa hari ini (booking aktif hari ini), **(2)** Barang keluar (jumlah unit yang sedang keluar hari ini), **(3)** Belum lunas (jumlah booking yang belum lunas) — plus rekap pendapatan bulan ini (total uang masuk tercatat).
- **Given** ada booking yang dimulai hari ini, **When** saya melihat Dashboard, **Then** daftar booking hari ini tampil (nama pelanggan, barang, tanggal, status bayar) dan bisa saya ketuk untuk membuka detailnya.
- **Given** ada booking yang belum lunas, **When** saya melihat Dashboard, **Then** daftar "Siapa yang belum bayar" tampil di bawah, diurutkan dari total sisa terbesar, masing-masing bisa langsung diketuk ke halaman tagihannya.
- **Given** hari ini tidak ada booking dan tidak ada tunggakan, **When** Dashboard terbuka, **Then** saya melihat pesan ramah Bahasa Indonesia (bukan tabel kosong tanpa penjelasan).
- **Given** definisi "hari ini" dan "bulan ini" pada semua angka Dashboard, **When** sistem menghitungnya, **Then** semuanya memakai kalender **WIB (Asia/Jakarta)**.

**US16 — Memiliki dan membawa data saya.**
Sebagai pemilik, saya ingin data usaha saya bisa saya unduh sendiri dan tidak hilang, agar saya berani menaruh seluruh catatan sewa di BukuSewa.
- **Given** saya di menu Pengaturan, **When** saya menekan "Unduh Data Saya", **Then** saya mendapat satu file JSON berisi seluruh data usaha saya (barang, sewa, pembayaran, pengaturan) — tanpa data usaha lain, tanpa kata sandi.
- **Given** server berjalan normal dari hari ke hari, **When** saya memeriksa folder `backups/` di server, **Then** ada salinan database otomatis per hari (14 salinan terakhir disimpan) tanpa saya melakukan apa pun.

---

## 4. NON-GOALS MVP (eksplisit — jangan dibangun)

| Fitur | Alasan keluar |
|---|---|
| Halaman jadwal/ketersediaan publik untuk pelanggan | Vision menempatkannya di Tahun 1 (growth loop). MVP private, semua layar di balik login. |
| Multi-outlet / multi-gudang / multi-karyawan per usaha | Vision §9: satu pemilik, satu tempat, satu akun per usaha. *Multi-tenant antar-usaha (banyak pemilik, satu server) Justru IN scope sejak v1.1 — sebagai isolasi data, bukan fitur kolaborasi.* |
| Verifikasi email, lupa kata sandi, onboarding multi-langkah | Pendaftaran ada (satu form singkat), tapi tanpa email verification/reset password di MVP. |
| Login pelanggan / marketplace booking mandiri | Vision §9: bukan marketplace. Pelanggan tidak pernah install apa pun. |
| Berbagi data antar-usaha / jaringan "gandeng alat" antar-rental | Vision menempatkannya di Tahun 3; MVP tidak ada fitur lintas-tenant apa pun selain isolasi. |
| Notifikasi WA otomatis (WhatsApp Business API) | Berbayar & butuh approval. MVP: deep-link `wa.me` yang pemilik kirim manual — gratis, vision §3 prinsip 1. |
| Payment gateway otomatis (Midtrans/Xendit) | Vision §9: tidak ada. DP dicatat manual; QRIS hanya teks/gambar statis di dalam nota. |
| Generate/scan QR code, barcode inventaris | Menambah langkah; tidak melayani 5 alur inti. |
| Laporan keuangan/pajak, ekspor Excel/PDF | "Pelaporan kompleks" eksplisit keluar (vision §9). *Ekspor JSON milik sendiri (trust floor) adalah IN — itu kepemilikan data, bukan pelaporan bisnis.* |
| Multi-bahasa | Eksplisit keluar (vision §9). Bahasa Indonesia saja. |
| AI apa pun (prediksi, rekomendasi, OCR nota) | Eksplisit keluar (vision §9). |
| Aplikasi native (Android/iOS) | Web mobile-first cukup; eksplisit keluar (vision §9). |
| Paket bundle multi-barang dalam 1 booking (join table) | Kompleksitas join tidak dibayar di MVP; pemilik bisa buat item gabungan (mis. "Paket Tenda + 50 Kursi") sebagai satu barang. |
| Audit trail/riwayat penghapusan pembayaran | Void pembayaran = hard delete di MVP (dokumentasi keterbatasan); audit log ditunda. |
| Kupon/diskon/harga member, arsip barang, kategori hierarkis | Tidak melayani 5 alur inti; ditunda tanpa komitmen. |

---

## 5. Daftar Layar (7 layar)

> Semua layar mobile-first, Bahasa Indonesia. Frontend = SPA vanilla JS yang dilayani server yang sama (kontrak: `04b-api-contract.md`).

1. **Landing (statis, ringan)**
   Elemen: logo + nama BukuSewa, tagline "Dari buku tulis ke buku sewa.", 1 paragraf untuk pemilik rental dengan angle **"asuransi penjualan akhir pekan"** (lihat §7.2), tombol besar **"Masuk"**. Tanpa konten dinamis, tanpa API call.

2. **Login / Daftar**
   Elemen: dua tab — **"Masuk"** (field Email, Kata Sandi yang bisa dilihat/sembunyikan, tombol "Masuk") dan **"Daftar"** (nama usaha, email, kata sandi min. 8 karakter, tombol "Daftar"); pesan error inline Bahasa Indonesia untuk kedua tab. **Tanpa petunjuk kredensial apa pun di layar** — akun demo (`demo@bukusewa.id/demo1234`) hanya ada di skrip seed untuk pengembangan/pengujian lokal dan tidak boleh tampil di UI produksi dalam bentuk apa pun.

3. **Dashboard (layar utama setelah login)**
   Elemen: 3 kartu angka besar (Sewa hari ini / Barang keluar / Belum lunas), rekap "Pendapatan bulan ini", daftar "Sewa hari ini" (kartu yang bisa diketuk), daftar "Siapa yang belum bayar" (urut sisa terbesar), navigasi bawah (Dashboard / Sewa / Inventaris) — jempol-reachable.

4. **Inventaris (daftar + form)**
   Elemen: daftar kartu barang (nama, stok, harga/hari, badge status berwarna: hijau Tersedia, biru Disewa, merah Perawatan/Rusak), tombol "+ Tambah Barang", form tambah/ubah (nama, jumlah, harga sewa per hari, status), tombol hapus dengan konfirmasi, pesan penolakan jika barang masih punya sewa aktif.

5. **Daftar Sewa (booking list)**
   Elemen: filter rentang tanggal (default: hari ini & setelahnya), filter status (Semua / Disewa / Selesai / Dibatalkan / Terlambat), filter status bayar (Belum lunas), pencarian nama pelanggan, daftar booking (nama pelanggan, barang + jumlah, tanggal mulai–kembali, badge status & status bayar), tombol mengambang **"+ Sewa Baru"**.

6. **Form & Detail Sewa (booking form/detail)**
   Form baru: pilih barang (dropdown + info ketersediaan untuk tanggal terpilih), tanggal mulai & kembali (date picker), jumlah unit (validasi vs stok & sisa tersedia), nama pelanggan, nomor WA pelanggan, total harga (terisi otomatis = harga/hari × jumlah × jumlah hari, tetap bisa diubah), catatan.
   Detail: seluruh data booking, badge status & status bayar, sisa harus dibayar, riwayat pembayaran (masing-masing baris punya opsi **hapus/void** dengan konfirmasi), tombol **"Barang Sudah Kembali"**, tombol **"Batalkan"**, tombol **"+ Catat Pembayaran"**, tombol **"Kirim via WA"**.

7. **Tagihan & Pembayaran (bagian dari detail sewa — fokus pembayaran)**
   Elemen: ringkasan tagihan (total, sudah dibayar, sisa), form catat pembayaran (nominal, metode: Tunai/Transfer/QRIS, tanggal), daftar riwayat pembayaran dengan opsi hapus (recompute otomatis), pratinjau isi pesan WA sebelum dibuka, tombol "Kirim via WA" (buka `wa.me`), info rekening + QRIS statis dari Pengaturan.
   *Pengaturan usaha (nama usaha, nama pemilik, nomor WA, alamat, rekening, keterangan QRIS) + tombol "Unduh Data Saya" + tombol "Keluar" = satu layar kecil tambahan — prasyarat teknis F4 dan lantai kepercayaan.*

---

## 6. Model Data (ringkas, human-readable)

> Definisi teknis penuh (kolom + tipe SQLite + aturan) ada di `04b-api-contract.md`. Ini versi pemahaman bisnis.

- **owner (pemilik)** — satu baris per usaha: email, kata sandi (ter-hash), nama, nama usaha. Setiap data di bawah ini menempel pada satu owner.
- **items (barang)** — milik satu pemilik: nama barang, jumlah stok, harga sewa per hari (rupiah bulat), status: `available` (Tersedia) / `rented_out` (Disewa) / `maintenance` (Perawatan/Rusak).
- **bookings (sewa)** — milik satu pemilik: barang mana (dengan salinan nama barang untuk riwayat), siapa pelanggan (nama + nomor WA), tanggal mulai & tanggal kembali (`YYYY-MM-DD`), jumlah unit, total harga (rupiah bulat, bisa dinego pemilik), status sewa: `booked` (disewa) / `returned` (selesai) / `cancelled` (dibatalkan) / `overdue` (terlambat — dihitung otomatis saat dibaca), status bayar: `belum_bayar` / `dp` / `lunas`, catatan bebas.
- **payments (pembayaran)** — milik satu booking: nominal, metode (tunai/transfer/qris), catatan, waktu bayar. Satu booking bisa punya banyak pembayaran (DP → pelunasan parsial → lunas), dan satu pembayaran bisa dihapus bila salah catat (status bayar dihitung ulang otomatis).
- **sessions (sesi login)** — token acak per login, kedaluarsa 30 hari; dipakai middleware untuk semua request kecuali login/daftar.
- **settings (pengaturan usaha)** — satu baris per pemilik: nama usaha, nama pemilik, nomor WA usaha, alamat, nomor rekening, keterangan QRIS statis — bahan isi nota WA.

**Aturan kunci yang membuat sistem anti-bentrok:** dua sewa dianggap **bentrok** jika rentang tanggalnya bersinggungan (termasuk bertemu di tanggal yang sama) DAN keduanya aktif (bukan dibatalkan/selesai) DAN total unit yang tumpang tindih melebihi stok barang. Cek bentrok dan penyimpanan berjalan sebagai **satu transaksi atomik** di server — bukan browser — dan setiap query selalu terbatas pada data pemilik yang sedang login.

---

## 7. Metrik Sukses Peluncuran

### 7.1 Metrik utama (dari vision §6 & §9)
1. **Satu rental nyata mencatat ≥ 20 booking lewat BukuSewa dalam 2 minggu, tanpa satu pun bentrok** — dan pemiliknya menyatakan tidak akan kembali ke buku tulis (wawancara singkat).
2. **North-star:** jumlah booking yang dikonfirmasi lewat BukuSewa per minggu (agregat).

**Guardrail / indikator pendukung peluncuran:**
- Booking bentrok yang lolos tersimpan: **0** (kegagalan server-side = bug P0).
- Waktu setup pemilik baru sampai booking pertama tersimpan: **< 10 menit** (daftar akun 1 menit + 3 barang contoh tersedia otomatis).
- Waktu membuat satu booking dari Dashboard: **< 60 detik** di HP.
- Persentase booking yang punya ≥ 1 pembayaran tercatat (bukti alur DP dipakai): **≥ 50%**.
- Pemilik membuka Dashboard ≥ 5 hari/minggu (kebiasaan terbentuk).

### 7.2 Pesan positioning peluncuran — "asuransi penjualan akhir pekan"

Angle komunikasi (landing, TikTok, grup WA/FB, pitch 1-on-1): BukuSewa **bukan** "aplikasi pencatatan" yang harus dibeli karena rapi — ia **asuransi penjualan akhir pekan**:

1. **Janji utama = anti-bentrok (double-booking insurance).** Nada: *"Sabtu sore, dua pelanggan mengejar tenda yang sama. Buku tulis membuat kamu pilih salah satu — dan kehilangan uangnya. BukuSewa menolak booking bentrok sebelum terjadi."* Satu penjualan akhir pekan yang tidak hangus sudah menutup biaya produk setahun.
2. **Tanpa batas jumlah item** — stok 200 kursi dicatat apa adanya, tanpa langit-langit (kontras dengan Rentra yang membatasi 100 item): *"Barang sebanyak apa pun, dicatat semua."*
3. **Harga: tonjolkan tahunan Rp999.000/tahun** (setara ~Rp83rb/bln) di samping Rp99.000/bln — kalimat pengunci: *"Rp999.000 setahun — lebih murah dari satu tenda yang terbooking ganda di hari Minggu."*
4. **Tidak ada free tier publik.** Gratis hanya lewat self-host (open-core, vision §7 lapis 1). Versi cloud selalu berbayar — jangan pernah memasarkan "paket gratis cloud" yang melemahkan positioning dan margin.

---

## 8. Edge Cases yang WAJIB Ditangani (P0 — diuji saat QA)

| # | Kasus | Perilaku wajib |
|---|---|---|
| 1 | **Double booking** | Server menolak POST/PUT booking yang membuat total unit overlapping > stok (409). Cek bentrok + penyimpanan = **satu transaksi atomik** di server. Frontend menampilkan tanggal & pelanggan yang bentrok. Cek frontend hanyalah kenyamanan; server adalah penjaga tunggal. |
| 2 | **Bertemu di tanggal yang sama** | Overlap dihitung **inklusif kedua ujung**: sewa 12–13 Juni vs 13–14 Juni dianggap bentrok (13 Juni sama). Keputusan sengaja: lebih aman untuk pemilik daripada salah siapkan barang. |
| 3 | **Tanggal kembali / keterlambatan** | Booking `booked` yang `end_date` < hari ini otomatis tampil "Terlambat (overdue)" di daftar & bisa difilter; tidak mengubah status barang sampai pemilik menandai kembali/batal. "Hari ini" selalu = **WIB (Asia/Jakarta)**, bukan zona waktu server. |
| 4 | **Barang rusak** | Status item `maintenance` (Perawatan/Rusak) memblokir semua booking baru untuk barang itu (409), apa pun tanggalnya. Booking lama yang sudah ada tidak ikut terhapus. |
| 5 | **Pelunasan parsial** | Beberapa pembayaran dijumlahkan: 0 = `belum_bayar`, 0 < total < tagihan = `dp`, ≥ tagihan = `lunas`. Status tidak pernah menimpa riwayat; sisa tampil di detail & dashboard. |
| 6 | **Pembayaran salah catat** | Pemilik dapat menghapus (void) satu baris pembayaran; status bayar dihitung ulang otomatis di server dalam transaksi yang sama (bisa berubah Lunas → DP → Belum bayar). Hard delete, tanpa audit trail (keterbatasan MVP terdokumentasi). |
| 7 | **Hapus barang yang masih dipakai** | Ditolak (409) bila ada booking `booked`. Riwayat selesai/dibatalkan tidak rusak (nama barang tersimpan sebagai salinan di booking). |
| 8 | **Jumlah unit melebihi stok** | Validasi di form dan di server: `quantity ≥ 1` dan ketersediaan dihitung per tanggal, bukan sekadar stok total. |
| 9 | **Tanggal tidak masuk akal** | `start_date` > `end_date` ditolak (400). Tanggal masa lalu **diizinkan** (pemilik boleh mencatat sewa yang sudah berjalan — back-fill buku lama), tetap melewati cek bentrok. |
| 10 | **Isolasi antar-usaha** | Pemilik A tidak pernah bisa melihat/mengubah data pemilik B, lewat UI maupun lewat ID yang ditebak langsung ke API (respons 404). Diuji eksplisit dengan dua akun terdaftar. |
| 11 | **Booking dibatalkan setelah DP** | Status jadi `cancelled`; riwayat pembayaran tetap ada; tanggal langsung tersedia lagi. Pengembalian dana dicatat manual (di luar MVP). |
| 12 | **Sesi kadaluarsa / token ditolak** | Token berlaku 30 hari; semua respons 401 membawa frontend ke halaman login, tanpa kehilangan layar yang sedang dituju setelah login ulang (bila mudah; minimum: kembali ke Dashboard). |
| 13 | **Login dibrute-force** | Lebih dari 10 percobaan login dalam 15 menit dari satu IP ditolak (429) dengan pesan Bahasa Indonesia yang ramah. |
| 14 | **Nomor WA pelanggan belum diisi** | Tombol "Kirim via WA" meminta nomor dulu; nomor dinormalisasi otomatis ke format internasional 62… |
| 15 | **Koneksi lambat / gagal di HP** | Setiap aksi memberi umpan balik (loading/disable tombol) dan pesan gagal yang jelas; tidak ada aksi "seolah berhasil" tanpa respons server. |

---

## 9. Batasan & Keputusan Teknis (ringkas — detail di 04b)

- Stack terkunci: Node.js + Express + SQLite (better-sqlite3), **satu server** di port 3000 yang melayani API `/api/*` dan frontend statis dari `./public`. Tanpa build step. Frontend = vanilla JS SPA. (Alasan: self-host satu perintah, modal nol, selaras vision §7 lapis 1.)
- **Multi-tenant:** daftar akun via satu form (`/api/auth/register`: nama usaha + email + kata sandi, langsung login, dapat 3 barang contoh); semua tabel data ber-`owner_id` dan **setiap endpoint hanya mengembalikan data pemilik yang login** (ID milik pemilik lain = 404). Tanpa verifikasi email/reset password di MVP.
- Auth: email + password (bcryptjs), token opaque via header `Authorization: Bearer`, **kedaluarsa 30 hari**, ada endpoint logout, rate limit login (maks. 10 percobaan/15 menit/IP).
- **Akun demo `demo@bukusewa.id` / `demo1234` hanya ada di skrip seed untuk pengembangan/pengujian lokal** (beserta dataset contoh: 10 barang, 5 booking, 3 pembayaran). Tidak pernah ditampilkan sebagai petunjuk di halaman login produksi.
- **Lantai kepercayaan:** backup harian otomatis ke folder `backups/` (simpan 14 salinan terakhir) + endpoint `GET /api/export` (unduh seluruh data usaha sendiri sebagai JSON).
- **Semua logika "hari ini"/"bulan ini" memakai zona waktu Asia/Jakarta (WIB)** di server, apa pun zona waktu mesin server.
- Uang disimpan sebagai **bilangan bulat rupiah** (tanpa desimal); tanggal sebagai string `YYYY-MM-DD` (tanggal kalender, tanpa jam — cocok mental model sewa harian).
- **HTTPS produksi adalah urusan deployment** (reverse proxy seperti nginx/Caddy di depan port 3000) — bukan kode aplikasi.
- Maksimum **18 endpoint** API (naik dari 14 — tambahan wajib hasil review Advisor: register, logout, void pembayaran, ekspor data). Daftar lengkap, contoh request/response, dan aturan status: lihat `docs/04b-api-contract.md`.

---

*Dokumen oleh Product Manager — 2026-11-01, revisi v1.1 per hasil review Advisor. Binding untuk implementasi MVP; perubahan scope harus lewat revisi dokumen ini.*
