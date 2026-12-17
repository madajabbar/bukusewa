# 02 — Dokumen Visi: BukuSewa

> Fase 1 — keputusan CEO. Sumber bukti: `docs/01-idea-candidates.md` (Kandidat 1 "RentalFlow", skor 32/40 — tertinggi) dan `docs/01b-market-signals.md`.
> Nama "RentalFlow" diperiksa via pencarian web (3x, Nov 2026) dan **gugur** — sudah dipakai oleh aplikasi Shopify, Wix App Market, dan platform rental Argentina. Nama **BukuSewa** terverifikasi belum dipakai produk software mana pun.

---

## 1. Nama Produk + Tagline

**BukuSewa** — *"Dari buku tulis ke buku sewa."*

Nama ini sengaja: target kita (pemilik rental tenda, dekor, sound system, kostum, kamera) mengenali dirinya dalam kata "buku" — buku tulis tempat mereka mencatat sewa sampai hari ini. BukuSewa bukan "aplikasi kasir" dan bukan "SaaS"; ia adalah buku besar baru mereka — tapi yang tidak bisa hilang, tidak bisa bentrok, dan bisa mengirim pesan sendiri.

---

## 2. Visi 10 Tahun

Di seluruh nusantara, ada puluhan ribu usaha rental kecil yang diam-diam menjadi infrastruktur tak terlihat kehidupan Indonesia: setiap pernikahan di halaman rumah, setiap hajatan, karnaval 17-an, festival musik, wisuda, dan produksi film — semuanya berdiri di atas tenda, kursi, panggung, dan sound system yang dicatat pemiliknya di buku tulis dan dikoordinasikan lewat chat. Data mereka tidak ada — karena datanya tidak ada, mereka tidak bisa mendapat kredit untuk beli alat, tidak bisa mengasuransikan inventaris, tidak bisa saling dipinjam tanpa kekacauan, dan satu double booking bisa menghancurkan pendapatan sebulan sekaligus citra di kampungnya. Visi kami 10 tahun: **BukuSewa menjadi lapisan sistem operasi ekonomi sewa nusantara** — setiap barang sewa punya identitas digital, setiap pemilik memiliki datanya sendiri (bukan disita marketplace), riwayat booking menjadi riwayat kredit yang membuka pembiayaan alat, rental saling "gandeng" inventaris untuk acara mega dengan satu ketukan, dan tidak ada lagi perayaan keluarga di kota kecil mana pun yang kacau karena tenda terbooking ganda. Perubahan dunia yang kami kejar: **ekonomi yang selama ini tak terlihat menjadi terlihat, terhormat, dan berdaya — dimulai dari sebuah alat yang sesederhana buku catatan mereka, tapi milik mereka sendiri.**

---

## 3. Misi + 3 Prinsip Produk

**Misi:** Memindahkan 100.000 usaha rental Indonesia dari catatan manual ke sistem yang mereka miliki sendiri — tanpa memaksa mereka mengubah cara kerja (WA-first), dengan biaya yang tertutup oleh satu booking per bulan.

**Tiga prinsip produk:**

1. **WA-first, bukan WA-locked.** WhatsApp adalah "sistem informasi mini" para pemilik rental (BINUS SIS, 2026) — kami tidak menggantikannya, kami melengkapinya. Setiap nota, tagihan DP, dan pengingat keluar sebagai deep-link `wa.me` gratis; pelanggan rental tidak perlu install apa pun.
2. **Datamu milikmu.** Bisa self-host, bisa diekspor kapan saja, nol komisi per transaksi. Kami bukan marketplace yang memungut fee dari setiap booking — pola "fee mencekik" yang sedang membuat seller Indonesia melarikan diri dari Shopee/TikTok Shop (admin hingga 10–15,5%) tidak akan kami tiru.
3. **Cukup satu layar.** Pemilik harus bisa menjawab "tanggal 12 Juni, tenda 4×6 tersedia? siapa yang belum bayar DP?" dalam waktu kurang dari 10 detik. Fitur baru tidak boleh menambah satu langkah pun pada pekerjaan yang paling sering dilakukan.

---

## 4. Why Now — Kenapa 2026/2027

1. **Pain-nya terdokumentasi lintas benua dan lintas tahun — dan belum ada yang menutupnya.** Jurnal Unesa (2021) mendokumentasikan rental tenda yang masih mencatat di buku; thread r/selfhosted (2025–2026) memperlihatkan pemilik rental yang rela membangun sistem sendiri karena pilihan software rental nyaris tidak ada; bahkan pesaing lokal (Rentra.id) menjadikan *"double booking"* sebagai headline marketing — pain sebesar itu sampai jadi senjata iklan. Riset akademik serupa berulang 2019→2025 tanpa incumbent yang menang.
2. **Celah harganya lebar dan baru terbentang.** Pesaing global: YoRent $1.499 sekali bayar, RentalLogic $99/bln (≈Rp1,6 juta) — jauh di atas daya beli UMKM. Pesaing lokal (Rentra, MyRental.id) fokus sempit ke rental kamera dan subscription-only. POS umum (Moka, Majoo) tidak punya model data rental — periode sewa, deposit, kondisi barang kembali. Vertikal tenda/dekor/sound di kota tier-2/3 praktis kosong.
3. **Gelombang self-hosting 2026 menjadikan model bisnis kami mainstream, bukan eksentrik.** Pasar self-hosting diproyeksikan US$85,2 miliar di 2034 (CAGR ~18,5%); 73% perusahaan SaaS menaikkan harga di 2025 memicu "The Great SaaS Exodus"; pola open-core Plausible/Cal.com/n8n terbukti menghasilkan (n8n: 75% pelanggan mulai dari edisi self-host gratis). Satu produk, dua pasar: murah untuk Indonesia, self-host untuk dunia.
4. **Rel pembayaran dan kanal distribusi lokal sudah siap untuk modal nol.** QRIS tembus 39,3 juta merchant (Semester I 2025) — menerima uang kini trivial; dari ~65 juta UMKM baru ~8% go-online (pasar upgrade, bukan pasar jenuh); pertumbuhan UMKM 83–87% per tahun; TikTok organik + grup WA/FB terbukti jadi kanal akuisisi tanpa biaya.

---

## 5. Wedge → Expansion

**Wedge (MVP, minggu 1):** Momen paling menyakitkan yang kami serang: *Sabtu sore, dua pelanggan mengejar tanggal yang sama, dan pemilik rental mengetahuinya terlambat karena catatannya di buku dan chat WA yang menumpuk.* MVP = kalender booking anti-bentrok per barang + inventaris + nota digital + tombol "kirim via WA" (nota, total, DP, QRIS statis). Vertikal awal yang dipilih sengaja sempit: **rental tenda/kursi/dekor/sound system di kota tier-2/3** — segmen terbesar, paling terlupakan pesaing, dan paling jauh dari jangkauan SaaS dolar.

**Tahun 1 (1 → banyak rental):** Menjadi default tool dekor/sound di kota tier-2/3. Tambah multi-karyawan dan **halaman "cek ketersediaan" publik gratis** — growth loop: setiap pelanggan yang mengintip jadwal adalah calon akuisisi berikutnya, dan tiap nota yang terkirim via WA membawa watermark "nota oleh BukuSewa". Lalu masuk vertikal kedua (kamera/gear produksi, kostum & PS) hanya lewat templat, bukan rebuild.

**Tahun 3 (3 → jaringan):** Lapisan jaringan antar-rental: **"gandeng alat"** — rental A kekurangan 50 tenda untuk acara besar, meminjam inventaris rental B yang kosong, tercatat dan terjamin lewat sistem (monetisasi kedua yang selaras: biaya pencocokan, bukan fee dari milik orang). Laporan booking menjadi dokumen siap-kredit untuk pembiayaan alat; lisensi self-host Pro dijual ke komunitas global (r/selfhosted, selfh.st).

**Tahun 10 (10 → standar):** "Kode barang sewa" menjadi standar data nusantara seperti nomor rangka motor — API terbuka, dari tenda pesta sampai alat berat, komunitas self-host menjalankan node mereka sendiri, dan data booking menjadi fondasi kredit, asuransi, dan rantai pasok alat.

---

## 6. North-Star Metric

**Jumlah booking sewa yang dikonfirmasi lewat BukuSewa per minggu (agregat seluruh usaha).**

Booking adalah satuan nilai atomik produk ini: setiap booking yang lolos tanpa bentrok = satu penjualan akhir pekan yang terselamatkan. Metrik ini hanya naik jika (a) pemilik benar-benar membuka BukuSewa setiap hari dan (b) usaha mereka tumbuh — dua hal yang kita ingin terjadi. Guardrail: persentase booking bentrok/dibatalkan → 0%; waktu setup akun baru < 10 menit.

---

## 7. Tesis Monetisasi

Selaras sinyal pasar (sweet spot Indonesia Rp75–200rb/bln; kategori Asia lebih menyukai one-time/tahunan; subscription fatigue global; pola open-core terbukti):

| Lapis | Produk | Harga | Peran |
|---|---|---|---|
| 1 — Sebar | **Core self-host gratis** (open-core) | Rp0 | Funnel: harus lebih mudah dipasang daripada membangun sendiri (pola n8n: 75% pelanggan mulai dari sini) |
| 2 — Indonesia | **BukuSewa Cloud** (hosted, backup otomatis, multi-karyawan, halaman publik kustom) | **Rp99.000/bln** atau Rp999.000/tahun | Di dalam sweet spot Rp75–200rb; tertutup oleh 1–2 booking akhir pekan yang tidak hangus |
| 3 — Global/niche | **Lisensi Pro sekali bayar** (white-label, multi-gudang, API) | **Rp1.500.000 / $99** | Posisi "sekali bayar, selamanya" vs YoRent $1.499 & RentalLogic $99/bln — memanfaatkan subscription fatigue |

- Pembayaran: QRIS statis untuk lokal (modal nol), Lemon Squeezy/Paddle (Merchant of Record) untuk global. Tidak ada payment gateway otomatis di MVP; tidak pernah mengambil komisi transaksi.
- Anti-pola yang dipelajari dari riset: **jangan andalkan donasi** (Uptime Kuma, 93 ribu bintang, sponsor terbesarnya hanya $400/bln); **jangan jual harga USD ke UMKM lokal** (WTP Indonesia 20–50% lebih rendah, renewal Asia lebih lemah) — dua lapis harga IDR/USD adalah kuncinya.

---

## 8. Positioning Statement

> Untuk **pemilik usaha rental tenda, dekor, sound system, dan peralatan** yang **masih mencatat sewa di buku tulis dan mengecek ketersediaan lewat chat satu-satu**, **BukuSewa** adalah **sistem manajemen rental berbasis web — kalender booking, inventaris, nota, dan pengingat WhatsApp** yang **mencegah double booking dan menyelamatkan setiap penjualan akhir pekan**. Berbeda dari **YoRent dan RentalLogic yang berharga dolar, berat, dan tidak mengerti alur DP-transfer Indonesia, atau POS retail yang memaksa logika toko ke logika sewa**, kami **dibangun WA-first, berharga setara satu booking per bulan, dan bisa di-self-host — datanya tetap milik pemiliknya**.

---

## 9. Identitas MVP (dasar PRD)

MVP **harus** memuat: kalender booking per barang/paket dengan blok tanggal yang secara teknis memblokir double booking; inventaris dengan status (tersedia/disewa/perawatan); nota digital dengan status DP yang dicatat manual; tombol "kirim via WA" yang menyusun templat pesan (nota, total, DP, rekening + QRIS statis) menjadi link `wa.me`; rekap pendapatan dan daftar "siapa belum bayar DP" — semuanya untuk satu akun pemilik, bisa dipakai dari HP, dengan setup di bawah 10 menit. MVP **tidak** memuat: multi-outlet/multi-gudang, payment gateway otomatis, marketplace tempat penyewa booking mandiri, aplikasi native, AI apa pun, pelaporan kompleks, dan multi-bahasa. Ukuran sukses MVP: satu rental nyata mencatat ≥20 booking lewat sistem dalam 2 minggu tanpa satu pun bentrok — dan pemiliknya berkata tidak akan kembali ke buku tulis.

---

*Dokumen oleh CEO — keputusan final, tidak ada kandidat cadangan. Terakhir diperbarui: 2026-11-01.*
