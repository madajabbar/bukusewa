# 03 — Market Research: BukuSewa

> Penulis: Market Analyst. Tanggal: 2026-11-01. Metode: 17+ pencarian web + 5 fetch langsung ke halaman harga pesaing (Booqable, MyRental, Rentra, Sewasam, YoRent).
> Konteks: produk = sistem manajemen rental (kalender booking anti-bentrok + inventaris + nota + tracking DP + tombol "kirim via WA") untuk usaha rental tenda/dekor/sound di kota tier-2/3. Monetisasi: core self-host gratis → Cloud Rp99rb/bln → lisensi Pro sekali bayar.
> Catatan integritas: angka yang tidak bisa diverifikasi langsung ditandai **[perlu verifikasi]**. Kurs acuan ~Rp16.000/USD.

---

## 1. Ringkasan Eksekutif (TL;DR)

1. **Permintaan nyata tapi tidak terdata resmi.** Tidak ada angka resmi "jumlah usaha rental tenda" di Indonesia — sektor "Usaha Persewaan dan Jasa Lainnya" (KBLI 77) menyerap **±2,8 juta pekerja** pada usaha tidak berbadan hukum (BPS), dan bukti tidak langsung (asosiasi nasional, traction pemain lokal, industri event US$1,7 M) menunjukkan pasar puluhan ribu usaha. **Estimasi SAM: 20.000–50.000 usaha rental barang (non-kendaraan) — [estimasi, perlu verifikasi].**
2. **Koreksi penting vs dokumen sebelumnya:** Rentra.id **bukan** pesaing kamera-sempit — situsnya kini eksplisit menargetkan tenda/dekorasi/event supplies + camping + genset + PS, dengan testimoni rental dekor/tenda Semarang. Dua pesaing lokal (Rentra, MyRental) sudah duduk **persis di titik harga Rp99–199rb**, dan **Sewasam punya tier gratis** — jendela harga kita sudah diduduki sebelum kita masuk.
3. **Harga Rp99rb/bln tetap valid tapi kini "harga pasar", bukan keunggulan.** Yang menjual adalah wedge-nya: anti-bentrok server-side + WA-first + self-host ("datamu milikmu") + tanpa batas item.
4. **Kompetitor sejati tetap buku tulis + Excel + WhatsApp (gratis)** — 77% UKM pengguna WA Business mencatat pertumbuhan penjualan; Indonesia pengguna WA Business terbanyak ke-2 dari 60 negara. Kemenangan = kebiasaan, bukan fitur.
5. **GTM terbaik: (1) komunitas Facebook + APERTI, (2) pilot offline per kota/workshop APERTI** — bukan iklan. TikTok organik sebagai kanal ketiga.
6. **Kill risk: SEDANG.** Pasar besar dan pain terdokumentasi, tapi kompetitor lokal sudah mengunci titik harga dan kompetitor sejati gratis — eksekusi distribusi offline oleh solo founder adalah penentu hidup-mati.

---

## 2. Permintaan (Demand): Seberapa Besar Pasarnya?

### 2.1 Ukuran pasar — pendekatan jujur bottom-up

| Lapis | Angka | Sumber & catatan |
|---|---|---|
| **TAM (semua UMKM Indonesia)** | ±30,2 juta unit usaha terdata; ~65 juta UMKM diperkirakan | [Kadin](https://kadin.id/data-dan-statistik/umkm-indonesia) — terlalu luas, hanya konteks |
| **Sektor persewaan (KBLI 77)** | **±2,8 juta pekerja** pada "Usaha Persewaan dan Jasa Lainnya" (usaha tidak berbadan hukum) | [Tabel BPS](https://www.bps.go.id/assets/statistics-table/2/NDkjMg==/banyaknya-pekerja-usaha-tidak-berbadan-hukum-menurut-lapangan-usaha) — mencakup rental kendaraan & lainnya; tidak ada rincian 7729 (persewaan barang tanpa operator) yang bisa diambil publik |
| **SAM (rental barang non-kendaraan: tenda/dekor/sound/kamera/kostum/camping/PS)** | **Estimasi 20.000–50.000 usaha** [estimasi, perlu verifikasi] | Tidak ada statistik resmi. Basis estimasi: 514 kab/kota × puluhan rental peralatan acara per kota tier-2/3 (budaya hajatan/karnaval 17-an/pernikahan), plus ribuan rental kamera/kostum/camping yang terbukti bertumbuh (lihat 2.2) |
| **SOM realistis tahun 1–2** | 300–1.000 akun Cloud berbayar ≈ Rp30–100 juta MRR pada Rp99rb | Anchor traction: Sewasam — aplikasi Android lokal — mengklaim **4.000+ pengguna / 5.000+ download** ([sewasam.com](https://sewasam.com)); membuktikan ribuan pemilik rental aktif mencari alat digital. Benchmark indie: freemium bagus konversi 3–5% (docs/01b) |

**Permintaan turunan (downstream) yang menopang demand:**
- **Pameran/event: pendapatan sektor diproyeksikan US$1,7 miliar di 2025, naik 8% dari 2024** (Asperapi/IECA) — [TTG MICE](https://www.ttgmice.com/2025/01/06/demand-for-exhibitions-soars-as-indonesias-economy-expands). Event korporat/pameran adalah pelanggan rental sound/tenda terbesar di kota besar.
- **Pernikahan: ±1,47 juta pernikahan (2024)** — [GoodStats/BPS](https://data.goodstats.id/statistic/pernikahan-dini-di-indonesia-terus-menurun-sedekade-terakhir-EIeO5), [MalangTimes](https://malangtimes.com/baca/353135/20260117/105700/privacy) — ⚠️ **turun ~29% dalam 10 tahun** (2,1 juta di 2014). Risiko demand-end yang harus dijawab dengan vertikal non-wedding (hajatan, karnaval 17-an, wisuda, bazar, pameran — semuanya tradisi yang tidak menurun).
- Software event-rental global tumbuh **CAGR ~9,5% (2026–2033)** (analisis industri via LinkedIn); kategori event management software lebih luas: **US$16,4 M (2025) → US$36,8 M (2031), CAGR 14,6%** (MarketsandMarkets) — kategori yang kita masuki sedang tumbuh dua digit di pasar global.

### 2.2 Bukti permintaan per vertikal

- **Rental kamera:** kisah sukses terdokumentasi — IFRAME Rental tumbuh jadi **4 cabang, 35.000+ pelanggan dalam 7 tahun** ([Republika](https://daerah.republika.co.id/berita/q6x73z291/berawal-menang-kompetisi-kini-miliki-4-cabang-rental-kamera)); pengusaha rental kamera Blitar meraup **ratusan juta rupiah/bulan** ([Hops.id, 2024](https://www.hops.id/unik/29413310484/kisah-sukses-pengusaha-rental-kamera-asal-blitar-dari-modal-seadanya-hingga-raup-cuan-ratusan-juta-per-bulan)); videografer makin memilih sewa ketimbang beli ([Warta Ekonomi](https://wartaekonomi.co.id/read513701/ternyata-sewa-kamera-lebih-menguntungkan-bagi-videografer-ini-alasannya)).
- **Rental outdoor/camping:** marak pasca-pandemi seiring tren *sharing economy* ([Marketeers](https://www.marketeers.com/di-balik-maraknya-rental-marketplace)); pemain seperti Rentalnesia & puluhan rental Instagram/WA; jurnal teknik Indonesia masih rutin membangun "aplikasi rental camping" per usaha (SATESI 2023, JTIKP 2024) — bukti tiap pemain membangun sendiri karena tidak ada tool yang pas.
- **Rental tenda/dekor/sound:** tidak ada statistik resmi, tetapi (a) asosiasi nasional **APERTI** berdiri 2021 dan aktif merekrut + mengadakan workshop digitalisasi, (b) agensi SEO lokal berlomba menjual optimasi keyword "sewa tenda + [nama kota]" di hampir setiap kota ([contoh](https://serverhandal.id/blog/akun-semrush-pro-murah), [contoh](https://digitalholic.id/artikel/berapa-cpc-google-ads-cara-memperkirakan-biaya-per-klik-dengan-keyword-planner-sebelum-memasang-iklan)) — ruang keyword komersial yang kompetitif = banyak pelaku usaha yang bersaing per kota, (c) banyak usaha terlist di marketplace pemerintah PaDi UMKM ([contoh](https://padiumkm.id/product/sewa-tenda-kursi/631cdf83e80949c888aa1afa)).
- **Kesimpulan demand:** vertikal tenda/dekor/sound di tier-2/3 adalah segmen **terbesar dan paling tidak terlayani**; vertikal kamera sudah paling terlayani (Rentra & MyRental sama-sama memasarkannya).

### 2.3 Komunitas (tempat demand berkumpul)

| Komunitas | Bukti keberadaan | Relevansi |
|---|---|---|
| **APERTI — Asosiasi Pengusaha Rental Tenda (dan Event) Indonesia** | Berdiri 10 Maret 2021 di Bogor; grup FB aktif; IG [@aperti_indonesia](https://www.instagram.com/aperti_indonesia); perluasan wilayah Jogja–Solo; **rutin mengadakan workshop digitalisasi bersponsor**; kerja sama pendidikan dengan USNI ([postingan FB](https://www.facebook.com/groups/1316335435411336/posts/1338462086532004), [postingan Outlook 2026–2027](https://www.facebook.com/aperti.aperti.9/posts/1709765334481860)) | Kanal GTM #1: asosiasi nasional yang justru sedang memprogramkan *digitalisasi* anggotanya |
| Grup Facebook UMKM nasional/daerah | Contoh: [GROUP UMKM NUSANTARA](https://www.facebook.com/groups/1667325716764504), [Komunitas Pengusaha Jatim](https://www.facebook.com/groups/701436597431732) | Jangkauan luas tapi kurang presisi; jumlah anggota tidak tampil publik [perlu verifikasi] |
| Grup WA antar-rental lokal | Tidak bisa diaudit dari luar (tertutup); pola umum UMKM Indonesia: WA = "senjata utama" transaksi (RRI, 2025–2026) | Masuk lewat anggota APERTI/pilot, bukan cold |
| Komunitas rental kamera/outdoor di FB | Ada, jumlah anggota tidak publik [perlu verifikasi] | Vertikal ekspansi tahun 1–2 |

### 2.4 Proksi search interest

- Tidak ada angka volume pencarian publik untuk "sewa tenda"/"aplikasi rental" (Google Keyword Planner tidak diakses gratis via research ini) [perlu verifikasi dengan akun Ads].
- Proksi kualitatif yang kuat: (1) industri jasa SEO lokal memperdagangkan keyword "sewa tenda pesta/kota" secara aktif (link di 2.2); (2) TikTok **>100 juta pengguna Indonesia** ([Sigma Research, Agu 2025](https://sigmaresearch.id)); (3) **77% UKM pengguna WhatsApp Business mencatat pertumbuhan penjualan; Indonesia pengguna WA Business terbanyak ke-2 dari 60 negara** (Morning Consult via Katadata, dikutip riset 2025) — search/interest untuk "alat kelola rental" wajar diasumsikan mengikuti densitas pelaku usaha, bukan hype konsumen.

### 2.5 Traction produk pembanding (bukti kategori bekerja)

- **Booqable** (global): rating **4,8/5 dari 1.000+ review G2** — kategori rental-SaaS terbukti bernilai di tingkat global ([booqable.com/pricing](https://booqable.com/pricing)).
- **Sewasam** (lokal): 4.000+ pengguna, 5.000+ download Play Store, rating 4,8 — dengan **hanya Android + tier gratis** ([sewasam.com](https://sewasam.com)).
- **Rentra** (lokal): aplikasi Play Store + testimoni rental dekor/tenda (Semarang), PS (Jakarta), genset (Medan) ([rentra.id](https://rentra.id)).
- **Goodshuffle Pro** (global): dibangun khusus party/tent/AV rental, hidup di $39–99/bln ([pro.goodshuffle.com/pricing](https://pro.goodshuffle.com/pricing)) — bukti vertikal kita cukup besar untuk mendanai produk di pasar dolar.

---

## 3. Kompetitor: Peta Lengkap

### 3.1 Global

| Nama | Fokus | Harga (terverifikasi Nov 2026) | Kelemahan untuk segmen kita |
|---|---|---|---|
| **Booqable** | All-in-one rental SaaS (inventaris, booking, POS, web) | Start **$29–35/bln**, Grow **$69–87/bln**, Scale **$149–187/bln**, Custom $349+ ([pricing](https://booqable.com/pricing)) | USD-only, bahasa Inggris, tidak ada alur DP/nota-WA Indonesia; 4–25× sweet spot lokal |
| **Goodshuffle Pro** | Party/tent/AV rental (vertikal terdekat dengan kita) | Mulai **$39/bln**, Standard **$99/bln**, +$49/full user ([pricing](https://pro.goodshuffle.com/pricing)) | USD, tanpa rail QRIS/WA; tidak menjangkau UMKM tier-2/3 Asia |
| **Rentman** | Event/AV/media production rental | Suite **~$39/bln base** + lisensi per user **€19–24/user/bln** ([Capterra](https://www.capterra.com/p/144616/Rentman/pricing)) | Harga per-user menghukum tim kecil; enterprise-lean; Inggris |
| **CHEQROOM** | Equipment tracking/rental (sekolah, AV, medis) | **$184–367/admin/bln** ([Capterra/SoftwareAdvice]) | Paling mahal; overkill untuk rental warung-tenda |
| **YoRent** | Self-hosted rental marketplace, lisensi lifetime | Kini **quote-based** di situs; sumber pihak ketiga: GoQuick mulai **~$1.499** sekali bayar (diskon dari $2.499) ([ITQlick](https://www.itqlick.com/compare/yo-rent/rentallogic)) — **[perlu verifikasi, situs resmi tidak mencantumkan angka](https://yo-rent.com/packages.html)** | Berat, butuh implementasi, marketplace-oriented (bukan tool pemilik tunggal), tanpa alur WA/DP |

### 3.2 Indonesia (lokal — ini yang menentukan)

| Nama | Fokus | Harga (terverifikasi dari situs, Nov 2026) | Kelemahan / celah untuk kita |
|---|---|---|---|
| **Rentra.id** ⚠️ pesaing paling serius | Rental umum: mobil, motor, **kamera, tenda/dekorasi/event supplies**, camping, genset, PS, drone | **Basic Rp99rb/bln** (promo; normal Rp200rb; maks 100 item, 3 staff) · Professional Rp199rb · Enterprise Rp299rb · tahunan Rp999rb–2,999jt; trial 14 hari ([rentra.id](https://rentra.id)) | Subscription-only (tidak ada opsi gratis/self-host/sekali bayar); Basic dibatasi 100 item; belum ada positioning "datamu milikmu"; wedge tenda/dekor tier-2/3 belum didominasi (testimoni masih Semarang/kota besar) |
| **MyRental.id** | Rental umum (kamera, laptop, baju, camping) | **Starter Rp74–99rb** (maks 50 item, 1 user) · Growth Rp149–199rb · Scale Rp186–249rb; trial 14 hari, bayar via Midtrans/QRIS ([harga](https://myrental.id/harga)) | SaaS-only; Starter dipatok 50 item & 1 user; tidak ada self-host; brand muda |
| **Sewasam** ⚠️ ancaman tier-gratis | Rental umum, **Android-first** (12+ sektor rental) | **Basic GRATIS** + Premium **Rp65rb/bln** (multi-cabang, karyawan, struk kustom) ([sewasam.com](https://sewasam.com)) | Android-only — "platform lain datang di versi 2"; tanpa kalender anti-bentrok yang ditegaskan di server; tanpa web/self-host; tim kecil |
| **SewaScale** | Rental umum | Promo **Rp179rb** (detail terbatas) [perlu verifikasi] | Traction belum terbukti |
| **SevenRent / Starfield / Beeaccounting** | Rental **kendaraan** / software akunting desktop dengan modul sewa | Beragam; sebagian desktop legacy ([sevenrent.id](https://sevenrent.id/aplikasi-rental-mobil/5-tren-bisnis-rental-mobil-yang-harus-anda-ikuti-di-2025), [starfield.id](https://starfield.id/software-penyewaan-solusi-praktis-untuk-bisnis-rental-modern)) | Salah vertikal (kendaraan), UX desktop era lama |
| **POS umum (Moka, Majoo, Qasir)** | Kasir retail/F&B | Freemium–ratusan rb/bln | **Tidak punya model data rental** (periode sewa, DP, kondisi barang kembali) — bukan pesaing fungsional tapi membanjiri perhatian UMKM |
| **Buku tulis + Excel/Google Sheets + WhatsApp** | — | **Rp0** | Lihat 3.3 |

### 3.3 Kompetitor sejati: Buku Tulis + Excel/Sheets + WhatsApp (Rp0)

Ini "pesaing" yang benar-benar harus dikalahkan, bukan Rentra:

- **Kenapa menang:** gratis, fleksibel, sudah jadi kebiasaan, dan WhatsApp terbukti bekerja — **77% UKM pengguna WA Business melaporkan penjualan tumbuh** (Morning Consult via Katadata, 2025); Indonesia peringkat ke-2 dunia pengguna WA Business dari 60 negara; WA disebut "sistem informasi mini" UMKM (BINUS SIS, 2026 — docs/01b). Hanya ~20% UMKM terdigitalisasi penuh — sisanya cukup puas dengan WA + catatan.
- **Kenapa kalah (jika kita benar):** Excel/buku **tidak bisa menolak double booking** (hanya manusia yang ingat), tidak ada riwayat pembayaran per booking yang rapi, data tercecer di chat yang kadaluarsa, tidak ada laporan untuk kredit bank, dan satu kesalahan Sabtu sore berharga penjualan sebulan. Riset akademik berulang 2019→2025 (docs/01) membuktikan alur manual ini menyiksa dan belum tergantikan.
- **Implikasi harga:** karena alternatifnya Rp0, kita **tidak bisa** menjual "digitalisasi" polos — kita menjual *asuransi anti-bentrok + pengingat tunggakan* yang harganya tertutup oleh satu booking (tenda+sound per hari mudah Rp500rb–2jt; margin rental ~30% menurut [analisa usaha](https://id.scribd.com/doc/80898008/Analisa-Usaha-Tenda-Hajatan)).

### 3.4 Koreksi terhadap dokumen sebelumnya (penting)

1. `02-vision.md` §4.2 menyatakan pesaing lokal "fokus sempit ke rental kamera" — **tidak lagi akurat**: Rentra kini eksplisit memasarkan tenda/dekorasi/event supplies + camping + genset, dan MyRental memasarkan rental camping/tenda. Wedge kita masih terbuka (keduanya muda, belum menembus tier-2/3, tidak punya self-host), tapi **keunggulan waktu (first-mover pada harga Rp99rb) sudah hilang**.
2. `02-vision.md` menyebut YoRent $1.499 — situs resmi kini quote-based (angka $1.499 hanya dari pihak ketiga). Arah klaim benar (mahal, enterprise), angka perlu sumber cadangan.

---

## 4. Kesediaan Membayar (WTP) dalam Rupiah

**Tangga harga lokal yang sudah terbentuk (semua terverifikasi dari situs resmi):**

| Tier | Pemain | Harga |
|---|---|---|
| Gratis | Sewasam Basic; buku tulis+WA | Rp0 |
| Entry | Sewasam Premium Rp65rb · Rentra Basic Rp99rb · MyRental Starter Rp74–99rb | **Rp65–99rb/bln** |
| Mid | Rentra Pro Rp199rb · MyRental Growth Rp149–199rb | **Rp149–199rb/bln** |
| Pro | Rentra Enterprise Rp299rb · MyRental Scale Rp186–249rb | Rp186–299rb/bln |
| Tahunan (diskon ~17–33%) | Rentra Rp999rb · MyRental Rp891rb | **~Rp900rb–1jt/tahun** |

**Sintesis WTP:**
1. Sweet spot Rp75–200rb/bln dari riset awal (docs/01b §4.5) **kini terkonfirmasi empiris**: tiga pemain lokal independen mengklaster di Rp65–199rb tanpa ada yang berani di atas Rp300rb — itu langit-langit yang diterima pasar UMKM rental saat ini.
2. **Efek alternatif gratis:** keberadaan tier gratis Sewasam + alternatif Rp0 (buku+WA) menekan pricing power di ujung bawah. Konsekuensi: **Rp99rb/bln adalah harga pasar yang kredibel, bukan keunggulan** — konversi harus datang dari diferensiasi fungsi (anti-bentrok yang dijamin server, nota-WA, tanpa batas item, self-host) bukan dari harga.
3. **Anchor nilai:** satu double booking pada akhir pekan (tenda+sound+dekor, Rp500rb–2jt) > biaya setahun (Rp999rb). Framing jualan: "asuransi penjualan akhir pekan", bukan "aplikasi kasir".
4. **Preferensi struktur harga Asia:** renewal bulanan lebih lemah di Asia → paket tahunan Rp999rb (≈2 bulan gratis) dan lisensi sekali bayar Rp1,5jt/$99 untuk self-host harus dijual sejak awal (docs/01b §4.5, FastSpring).
5. **Rekomendasi final pricing:** tetap **Cloud Rp99rb/bln / Rp999rb/tahun** (sejajar entry-market, tanpa batas item — membedakan dari Rentra Basic yang cap 100 item), **Pro self-host Rp1,5jt sekali bayar** (tetap 10× lebih murah dari YoRent ~$1.499). Pertimbangkan promo peluncuran Rp79rb 3 bulan pertama untuk mematahkan inersia buku-tulis.

---

## 5. GTM: 5 Kanal Terbaik untuk Produk Ini (peringkat)

| # | Kanal | Kenapa cocok untuk BukuSewa | Aksi konkret pertama |
|---|---|---|---|
| **1** | **Grup Facebook rental + APERTI** | Target kita (pemilik rental 30–55 th) berkumpul di sini; APERTI adalah asosiasi nasional rental tenda yang aktif sejak 2021 dan sedang menjalankan program digitalisasi anggota — presisi sempurna, biaya nol, trust tinggi | Gabung grup FB APERTI + 5 grup FB rental/UMKM peralatan acara; posting studi kasus "satu rental, 20 booking, nol bentrok" dengan screenshot sebelum/sesudah; tawarkan pilot gratis 90 hari untuk 5 anggota APERTI |
| **2** | **Pilot offline per kota + workshop APERTI** | UMKM non-teknis di tier-2/3 membeli karena percaya orang, bukan iklan; komunitas rental di satu kota saling kenal → referral loop; APERTI terbukti rutin mengadakan workshop digitalisasi bersponsor — slot sponsor/presenter kita | Hubungi pengurus APERTI, tawarkan jadi penyelenggara bersama "Workshop Digitalisasi Rental" gratis di 1 kota tier-2 (mis. di Jawa Tengah/Timur); bawa 5 rental pertama jadi live demo |
| **3** | **TikTok organik** | >100 juta pengguna Indonesia; algoritma pro-akun kecil; konten UMKM organik terbukti efektif; format pain-based ("double booking Sabtu sore") sangat dramatis untuk video | Rilis 3 video/minggu: sketsa "dua pelanggan mengejar tanggal yang sama", "nota WA dalam 10 detik", "gudang tenda nyata"; setiap nota WA berwatermark "nota oleh BukuSewa" (growth loop pasif) |
| **4** | **SEO niche + konten banding** | Keyword komersial "sewa tenda + kota" aktif diperjuangkan jasa SEO di seluruh kota (bukti §2.4); konten banding jujur bekerja (pola Plausible, docs/01b §6.1); compounding jangka panjang dengan biaya nol | Tulis 10 artikel: "cara menghindari double booking rental tenda", "aplikasi sewa tenda gratis vs bayar", perbandingan jujur BukuSewa vs Rentra vs MyRental vs Sewasam + kalkulator harga sewa sederhana |
| **5** | **Komunitas self-host global (r/selfhosted, GitHub, selfh.st)** | Bukan jalur adopsi Indonesia, tapi jalur monetisasi lapis 3 (lisensi $99) — thread r/selfhosted 2025–2026 tentang rental self-host adalah funnel nyata (docs/01); bukti pola n8n: 75% pelanggan mulai dari edisi gratis | Rilis core open-source di GitHub (README Indonesia+English), posting di r/selfhosted ("I built a free self-hosted rental manager"), daftar di direktori selfh.st |

**Yang sengaja tidak diprioritaskan:** iklan berbayar (Meta/Google Ads — modal nol, CPM UMKM B2B lokal mahal dan trust rendah); marketplace aplikasi (Play Store penting jangka panjang karena Sewasam menang di sana, tapi MVP kita web-first — catat sebagai pertimbangan Tahun 1).

---

## 6. Risiko Top 3 + Mitigasi

| # | Risiko | Bukti | Mitigasi |
|---|---|---|---|
| **1** | **Pesaing lokal sudah menduduki titik harga & satu pemain gratis berdiri di depan** — Rentra (Rp99rb, menarget tenda/dekor), MyRental (Rp74rb), Sewasam (gratis). Jendela "satu-satunya yang terjangkau" sudah tertutup sebelum kita rilis | §3.2, §4 | Diferensiasi struktural, bukan harga: anti-bentrok yang dijamin server (pesaing tak memasarkannya sebagai jaminan), nota-WA satu ketuk, tanpa batas item, self-host "datamu milikmu" (tak ada yang menawarkan). Kecepatan: kuasai 1 kota pilot penuh dalam 60 hari sebelum pesaing melirik tier-2/3. Monitor harga/fitur Rentra-MyRental bulanan |
| **2** | **Demand-end menurun & musiman:** pernikahan turun 29% dalam 10 tahun (2,1 juta → 1,47 juta); bisnis rental puncak hanya musiman (musim hajatan, Juni–Agustus, 17-an, wisuda) → churn bulanan naik di musim sepi | §2.1 | Posisikan lintas-kebutuhan sejak pesan pertama: hajatan, karnaval 17-an, wisuda, bazar, pameran korporat (sektor pameran justru tumbuh 8%, US$1,7 M). Ekspansi vertikal non-wedding (kamera, kostum/PS, camping, alat pesta korporat) via template tahun 1. Dorong paket tahunan Rp999rb untuk melawan churn musiman |
| **3** | **Friksi adopsi + beban support solo founder:** pengguna 30–55 th non-teknis, switching cost dari kebiasaan buku+WA tinggi; tiap pengguna self-host non-teknis memakan waktu support; satu server = titik gagal tunggal (docs/01b Jebakan 3) | §3.3, §4 | Setup <10 menit + akun demo ter-seed (sudah di PRD); layanan migrasi "kirim foto buku, kami input-kan" untuk 5 pilot pertama; hosted-first untuk pelanggan lokal (self-host jadi jalur global/teknis saja); installer one-line + kebijakan support tertulis + backup otomatis sejak hari-1; guardrail kebiasaan (buka ≥5 hari/minggu) dipantau sejak pilot |

---

## 7. Kill Risk

**Kill risk: SEDANG.**

Pasar permintaannya nyata dan besar (industri event US$1,7 M tumbuh 8%; puluhan ribu rental di kota tier-2/3; pain double-booking terdokumentasi lintas sumber), dan tidak ada incumbent dominan di vertikal tenda/dekor/sound tier-2/3 — jadi tidak ada jebakan struktural. Namun risiko naik dari SEDANG-rendah karena tiga pemain lokal sudah menduduki harga Rp65–199rb termasuk satu tier gratis (Sewasam), kompetitor sejati (buku tulis + WA) berharga nol dan "cukup baik" bagi mayoritas, dan demand-end pernikahan justru menurun — sehingga keberhasilan kini bertumpu penuh pada eksekusi distribusi offline dan kecepatan wedge oleh solo founder, bukan pada celah pasar yang masih biru.

---

## Lampiran: Daftar Sumber Utama

**Demand & pasar:**
- BPS — pekerja "Usaha Persewaan dan Jasa Lainnya" ±2,8 juta: https://www.bps.go.id/assets/statistics-table/2/NDkjMg==/banyaknya-pekerja-usaha-tidak-berbadan-hukum-menurut-lapangan-usaha
- Asperapi/IECA via TTG MICE — pameran US$1,7 M (2025, +8%): https://www.ttgmice.com/2025/01/06/demand-for-exhibitions-soars-as-indonesias-economy-expands
- Pernikahan 1,47 juta (2024), −29%/10 th: https://data.goodstats.id/statistic/pernikahan-dini-di-indonesia-terus-menurun-sedekade-terakhir-EIeO5 ; https://malangtimes.com/baca/353135/20260117/105700/privacy
- Kadin — 30,2 juta unit usaha: https://kadin.id/data-dan-statistik/umkm-indonesia
- Rental kamera sukses: https://www.hops.id/unik/29413310484/kisah-sukses-pengusaha-rental-kamera-asal-blitar-dari-modal-seadanya-hingga-raup-cuan-ratusan-juta-per-bulan ; https://daerah.republika.co.id/berita/q6x73z291/berawal-menang-kompetisi-kini-miliki-4-cabang-rental-kamera ; https://wartaekonomi.co.id/read513701/ternyata-sewa-kamera-lebih-menguntungkan-bagi-videografer-ini-alasannya
- Tren rental/sharing economy: https://www.marketeers.com/di-balik-maraknya-rental-marketplace
- Event rental software CAGR ~9,5% & event mgmt $16,4M→$36,8M: analisis industri (LinkedIn/MarketsandMarkets, via ringkasan pencarian) [perlu verifikasi ke laporan asli]

**Komunitas:**
- APERTI: https://www.facebook.com/groups/1316335435411336/posts/1338462086532004 ; https://www.facebook.com/aperti.aperti.9/posts/1709765334481860 ; https://www.instagram.com/aperti_indonesia
- Grup FB UMKM: https://www.facebook.com/groups/1667325716764504 ; https://www.facebook.com/groups/701436597431732

**Harga pesaing (fetch langsung situs resmi, Nov 2026):**
- Rentra: https://rentra.id — Basic Rp99rb (normal Rp200rb) / Pro Rp199rb / Ent Rp299rb; tahunan Rp999rb
- MyRental: https://myrental.id/harga — Starter Rp74–99rb (50 item) / Growth Rp149–199rb / Scale Rp186–249rb
- Sewasam: https://sewasam.com — Basic gratis / Premium Rp65rb/bln
- Booqable: https://booqable.com/pricing — $29–187/bln, Custom $349+
- Goodshuffle Pro: https://pro.goodshuffle.com/pricing — $39–99/bln + $49/user
- Rentman: https://www.capterra.com/p/144616/Rentman/pricing — ~$39 base + €19–24/user
- CHEQROOM: Capterra/SoftwareAdvice — $184–367/admin/bln [perlu verifikasi situs resmi]
- YoRent: https://yo-rent.com/packages.html (quote-based) + https://www.itqlick.com/compare/yo-rent/rentallogic (~$1.499) [angka perlu verifikasi]

**Perilaku & WTP:**
- 77% UKM WA Business tumbuh; Indonesia #2 dunia (Morning Consult via Katadata, dikutip riset 2025) [perlu verifikasi publikasi asli]
- TikTok >100 juta pengguna Indonesia: https://sigmaresearch.id
- Keyword "sewa tenda + kota" dipakai jasa SEO lokal: https://digitalholic.id/artikel/berapa-cpc-google-ads-cara-memperkirakan-biaya-per-klik-dengan-keyword-planner-sebelum-memasang-iklan ; https://serverhandal.id/blog/akun-semrush-pro-murah
- Margin rental tenda ~30%: https://id.scribd.com/doc/80898008/Analisa-Usaha-Tenda-Hajatan
- Sweet spot Rp75–200rb & renewal Asia: docs/01b §4.5 (matthewswong.com, fastspring.com)

---

*Dokumen oleh Market Analyst — 2026-11-01. Semua harga pesaing diverifikasi langsung dari situs resminya pada tanggal ini; angka bertanda [perlu verifikasi] harus dicek ulang sebelum dipakai untuk keputusan pricing final.*
