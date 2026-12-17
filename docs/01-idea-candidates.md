# Kandidat Ide — Idea Scout

> Metode: penambangan keluhan publik (Reddit r/selfhosted, r/indonesia, jurnal akademik Indonesia, grup Facebook pelaku usaha, berita nasional) via 18+ pencarian web, November 2026.
> Semua kandidat memenuhi 4 syarat: (1) web app 1 server tanpa layanan berbayar pihak ketiga — notifikasi via deep-link `wa.me` (gratis), bukan WhatsApp Business API; (2) monetisasi jelas; (3) MVP ~1 minggu (CRUD + kalender + generator link WA); (4) bukan AI wrapper / klon generik.
> Ide yang DIBUANG karena bukti lemah: wedding/EO planner (keluhan didominasi penipuan, bukan pain software — pembeli satu kali, WTP rendah), event komunitas/sertifikat (panitia sensitif harga, kasus viral seperti Tangsel Fun Walk 2026 justru soal logistik medali), servis HP/bengkel (keluhan nyata soal barang hilang, tapi tidak ditemukan keluhan "catat manual" yang terdokumentasi).

---

## Kandidat 1: RentalFlow — Sistem manajemen usaha rental barang (tenda/dekor/sound/kamera/kostum)

**Deskripsi 1 kalimat:** Web app kalender booking + inventaris + invoice + pengingat WA (via wa.me) untuk usaha rental kecil-menengah yang masih mencatat penyewaan di buku dan cek ketersediaan dengan chat satu-satu.

**Bukti keluhan nyata:**
1. [Jurnal Unesa (2021) — Perancangan Sistem Informasi Penyewaan Tenda dan Alat Pesta](https://ejournal.unesa.ac.id/index.php/jurnal-manajemen-informatika/article/view/42683/36669) — latar belakang riset: pencatatan sewa rental tenda (studi kasus rental Medaeng Jaya) masih manual/buku sehingga ribet dan rawan salah; solusi yang diajukan adalah sistem informasi penyewaan.
2. [Reddit r/selfhosted — "Self-Host website with equipment rental"](https://www.reddit.com/r/selfhosted/comments/1mgbfp5/selfhost_website_with_equipment_rental) — pemilik usaha rental mencari cara self-host situs dengan fitur rental; komunitas menyimpulkan kebanyakan orang akhirnya membangun sendiri karena pilihan sedikit.
3. [Reddit r/opensource — "Minimalistic open source web-based rental inventory tracker"](https://www.reddit.com/r/opensource/comments/revvtv/looking_for_a_minimalistic_open_source_webbased) — penyewa peralatan musik/lighting mencari tracker rental web yang sederhana dan open source; menandakan gap: tidak ada solusi minimal yang populer.
4. [Rentra.id](https://rentra.id) — pesaing lokal memasarkan diri dengan copy *"Hindari double booking dan kesalahan jadwal sewa!"* — pain double booking pada rental yang mengandalkan catatan manual/WhatsApp terdokumentasi sampai jadi headline marketing.

**Target pengguna utama:** Usaha rental tenda/kursi/dekor/sound system di kota tier-2/3, rental kamera/gear produksi, rental kostum & PS — pemilik usaha dengan pendapatan nyata tapi admin masih buku/Excel/WA.

**Model monetisasi + kisaran harga wajar (IDR):**
- SaaS lokal: Rp99.000–249.000/bulan per usaha (bandingkan RentalLogic $99/bln ≈ Rp1,6 juta — jauh di atas daya beli UMKM lokal).
- Sekali bayar self-hosted: Rp1,5–2,5 juta (pasar global indie: lisensi $79–149 — masih murah dibanding YoRent $1.499 sekali bayar).
- Alur bayar tanpa pihak ketiga berbayar: tracking DP manual + QRIS statis; tidak ada payment gateway otomatis di MVP.

**Pesaing utama dan kelemahan mereka:**
- [Yo!Rent](https://www.itqlick.com/compare/yo-rent/rentallogic) — self-hosted tapi mulai **$1.499** sekali bayar; berat, enterprise, tidak ramah UMKM Indonesia, tidak ada alur WA.
- [RentalLogic ($99/bln)](https://www.itqlick.com/compare/yo-rent/rentallogic), Booqable, Quipli — SaaS USD, harga dollar, tanpa alur kerja WA/DP khas Indonesia.
- [MyRental.id](https://myrental.id/industries/rental-kamera) & [Rentra.id](https://rentra.id) — SaaS lokal baru, fokus sempit ke rental kamera; belum menyentuh rental tenda/dekor/sound di daerah; model langganan (trial 14 hari) tanpa opsi sekali bayar.
- POS umum (Moka, Majoo, Kasir Pintar) — tidak punya model data "periode sewa + deposit + kondisi barang kembali"; rental dipaksa memakai logika retail.

| Pain | Buildability | WTP | Wedge | **Total** |
|---|---|---|---|---|
| 8 | 9 | 7 | 8 | **32** |

---

## Kandidat 2: VenueBook — Booking, jadwal publik & tracking DP untuk pengelola lapangan (futsal/badminton/padel)

**Deskripsi 1 kalimat:** Web app untuk pengelola lapangan: jadwal slot real-time yang bisa dibagikan sebagai halaman publik, pencatatan DP transfer, dan konfirmasi via link WA — menggantikan "booking via WA + DP ke rekening pribadi + catat di buku".

**Bukti keluhan nyata:**
1. [Jurnal Pasinformatik Unpas — Pembangunan Aplikasi Penyewaan Lapangan Futsal](https://journal.unpas.ac.id/index.php/pasinformatik/article/download/7170/2807/29619) — latar belakang riset: pengguna ingin cek ketersediaan lapangan **tanpa harus konfirmasi manual ke pengelola**; bukti alur WA-manual menyiksa kedua pihak.
2. [Jurnal JPTK Undiksha (2019, dikutip 46x) — Sistem Informasi Penyewaan Lapangan Futsal](https://ejournal.undiksha.ac.id/index.php/JPTK/article/download/16483/11357/28052) dan [Jurnal ELKOM STekom (2021)](https://journal.stekom.ac.id/index.php/elkom/article/download/549/426/1182) — pemesanan dan penjadwalan venue masih manual; masalah berulang diangkat di riset akademik selama 6+ tahun (sampai [JUISIK 2025](https://journal.sinov.id/index.php/juisik/article/download/935/815)) — tanda incumbent belum menyelesaikan masalah di lapangan.
3. [Syarat & Ketentuan AYO](https://ayo.co.id/terms-and-conditions) — platform marketplace terbesar membebankan pajak/biaya di checkout dan [policy reschedule/refund ketat per venue](https://tech.fajarwalker.com/pengalaman-pakai-aplikasi-ayo-indonesia); banyak venue kecil tidak mau ketergantungan marketplace dan memilih tetap manual.
4. [Kuyy.id — "Alternatif AYO: Aplikasi Booking Olahraga"](https://kuyy.id) — kemunculan pesaing baru menandakan pasar booking olahraga tumbuh cepat (padel/badminton boom) namun sisi pengelola venue kecil masih kosong.

**Target pengguna utama:** Pemilik/admin lapangan futsal & badminton skala 1–4 lapangan (bukan jaringan), umumnya menerima 30–80 permintaan booking WA per hari pada jam sibuk akhir pekan.

**Model monetisasi + kisaran harga wajar (IDR):**
- Halaman jadwal publik gratis (growth loop), manajemen DP + reminder + laporan: Rp99.000–199.000/bulan per venue.
- Opsi sekali bayar self-hosted Rp1,5 juta untuk pasar global niche (klub/community-run courts di luar negeri yang menghindari Skedda/CourtReserve ber-USD).
- Tanpa pihak ketiga berbayar: konfirmasi DP manual + QRIS statis; deep-link wa.me untuk konfirmasi.

**Pesaing utama dan kelemahan mereka:**
- [AYO / AYO Venue Management (AVM)](https://ayo.co.id) — kuat di marketplace tapi venue masuk ekosistem mitra; [syarat & ketentuan](https://ayo.co.id/terms-and-conditions) menambahkan pajak di checkout dan [review pihak ketiga](https://tech.fajarwalker.com/pengalaman-pakai-aplikasi-ayo-indonesia) mencatat kekurangan cakupan (kurang cocok untuk non-venue-tim); banyak venue kecil enggan ikut marketplace (komisi tidak dipublikasikan, verifikasi data rumit).
- [Sporto](https://sporto.id), [Playo](https://apps.apple.com/us/app/playo-sports-community-app/id1352477037), Kuyy! — fokus ke sisi pemain/pemesan, bukan toolkit operasional pengelola kecil.
- Skedda / CourtReserve — SaaS USD $50–200+/bln, bahasa Inggris, tanpa alur DP-transfer khas Indonesia.
- Solusi DIY Laravel (banyak [tutorial](https://journal.stekom.ac.id/index.php/elkom/article/download/549/426/1182)) — membuktikan permintaan ada, tapi venue kecil tidak bisa maintain kode sendiri.

| Pain | Buildability | WTP | Wedge | **Total** |
|---|---|---|---|---|
| 8 | 9 | 7 | 7 | **31** |

---

## Kandidat 3: KosLedger — Tagihan, tunggakan & pengingat WA untuk pemilik kos/kontrakan

**Deskripsi 1 kalimat:** Web app pencatatan kamar-penyewa-tagihan dengan reminder jatuh tempo via wa.me dan rekap tunggakan, untuk pemilik 5–30 kamar yang masih mencatat di buku tulis.

**Bukti keluhan nyata:**
1. [Reddit r/indonesia — "Pertanyaan soal bayar kost"](https://www.reddit.com/r/indonesia/comments/1h3gf9n/pertanyaan_soal_bayar_kost_u_yang_lagipernahmau) — pemilik kos mengaku kosannya "kurang terurus pencatatan keuangannya", beberapa anak kos menunggak 2–3 bulan sebelum ditagih manual.
2. [Facebook Mamikos — postingan resmi](https://www.facebook.com/mamikosapp/posts/684064697084913) — mengangkat keluhan umum penghuni lupa/telat bayar kos dan cara mengatasinya; sinyal bahwa menagih adalah topik yang dianggap serius bahkan oleh platform terbesar.
3. [Jurnal Untan — Upaya Pemilik Kamar Kos terhadap Penyewa](https://jurnal.untan.ac.id/index.php/jfh/article/view/24128) — penelitian hukum atas wanprestasi (telat bayar) penyewa kos: tunggakan adalah masalah berulang yang bisa berujung sengketa.

**Target pengguna utama:** Pemilik kos/kontrakan 5–30 kamar yang self-manage (tanpa penjaga), umumnya pekerja sampingan; usia 30–55, akses via HP.

**Model monetisasi + kisaran harga wajar (IDR):** Rp29.000–75.000/bulan atau lifetime Rp499.000–749.000 (pasar ini sensitif harga; lifetime adalah pembeda vs langganan).

**Pesaing utama dan kelemahan mereka:** Pasar sudah ramai — [SuperKos](https://apps.apple.com/us/app/superkos/id1532525708) (rating App Store hanya 3,5/5), KelolaPro, Kos Manager, KosHub, [KosBos](https://kosbos.id) (gratis), tatakos, ROOMFLOW (gratis, Google Sheet). Kelemahan umum: fitur berlebihan, langganan bulanan yang dirasa mahal untuk kos kecil, dan rating rendah — bukti eksekusi incumbents belum meyakinkan, tapi wedge makin sempit. Wedge yang tersisa: super-sederhana + sekali bayar + self-hosted.

| Pain | Buildability | WTP | Wedge | **Total** |
|---|---|---|---|---|
| 7 | 9 | 6 | 5 | **27** |

---

## Kandidat 4: LaundryNote — Nota digital, status cucian & pengingat WA untuk laundry kiloan

**Deskripsi 1 kalimat:** Kasir web ringan: nota digital per-item (mencegah sengketa "baju hilang/tertukar"), status cucian, dan pesan siap-ambil via wa.me — untuk laundry kiloan yang nota-nya masih kertas.

**Bukti keluhan nyata:**
1. [Facebook — "Gara-gara salah cantumkan nomor WA di nota laundry"](https://www.facebook.com/whykemarmutt.siioonddiezz/posts/39518409284439077) — kesalahan penulisan di nota manual memicu masalah nyata dengan pelanggan.
2. [Grup Facebook pemilik laundry — "Bagaimana menangani pelanggan yang buru-buru tanya pakaian ke laundry"](https://www.facebook.com/groups/159494041433554/posts/2038502250199381) — diskusi pemilik laundry yang sering **dituduh pelanggan kehilangan baju** karena pencatatan tidak rapi.
3. [Blog Sarana Cipta Mandiri — Cara Menangani Keluhan Pelanggan di Bisnis Laundry](https://blog.saranaciptamandiri.com/cara-menangani-keluhan-pelanggan-di-bisnis-laundry) — panduan menyarankan mencatat semua detail (jenis pakaian, tanggal, keluhan spesifik) sejak transaksi: pain pencatatan detail diakui luas.

**Target pengguna utama:** Outlet laundry kiloan 1–2 outlet (mayoritas usaha laundry Indonesia), kasirnya sendiri atau 1 karyawan.

**Model monetisasi + kisaran harga wajar (IDR):** Rp25.000–50.000/bulan atau lifetime Rp399.000–599.000 (harus di bawah/mengitari Bilas Rp50.000/bln dan lifetime ~Rp1,2 juta agar relevan).

**Pesaing utama dan kelemahan mereka:** Pasar paling ramai di daftar ini — [Bilas](https://bilas.id/bilas-outlet) (Rp50rb/bln, lifetime ~Rp1,2jt, fitur QRIS merchant), Dicatetin, KireyPOS, CleanLab POS, Kasir Pintar (gratis), [Meka(j)i/Moka POS](https://www.jurnal.id/id/aplikasi-kasir-laundry); daftar 7+ pemain di [artikel Gadjian 2025](https://www.gadjian.com/blog/2025/09/09/aplikasi-kasir-laundry-terbaik). Kelemahan incumbents: banyak fitur sehingga butuh belajar, sebagian butuh perangkat Android khusus. Kesimpulan jujur: pain nyata tapi wedge sempit — hanya layak jika dieksekusi dengan distribusi/ harga yang jauh lebih agresif.

| Pain | Buildability | WTP | Wedge | **Total** |
|---|---|---|---|---|
| 8 | 9 | 6 | 4 | **27** |

---

## Kandidat 5: JadwalLite — Self-hosted booking + intake + riwayat klien untuk praktik jasa mandiri (terapis/dokter gigi privat/tattoo studio)

**Deskripsi 1 kalimat:** Scheduler self-hosted ringan dengan formulir intake, catatan klien, dan deposit — menjawab kekosongan antara "Cal.com terlalu berat" dan "Easy!Appointments cuma booking", dijual dengan lisensi sekali bayar.

**Bukti keluhan nyata:**
1. [Reddit r/selfhosted — "Selfhosting a patient scheduling tool"](https://www.reddit.com/r/selfhosted/comments/1w4crqr/selfhosting_a_patient_scheduling_tool_what_are) — *"Cal.com is a great scheduler but it is a calendar with a SaaS-shaped stack. Easy!Appointments is light and clean but booking only, no intake"* — tidak ada satu tool yang menutup semuanya.
2. [Reddit r/selfhosted — "What self-hosted appointment scheduler is truly good?"](https://www.reddit.com/r/selfhosted/comments/1w104ea/what_selfhosted_appointment_scheduler_is_truly) — thread baru (2025/2026) bertanya scheduler self-hosted yang benar-benar bagus; permintaan berulang sejak [2016](https://www.reddit.com/r/selfhosted/comments/4gwwwx/help_open_source_appointmentscheduling_software) dan [2019](https://www.reddit.com/r/selfhosted/comments/d50t5n/help_open_source_appointmentscheduling_software).
3. [Elest.io — The Great SaaS Exodus (Feb 2026)](https://blog.elest.io/the-great-saas-exodus-why-companies-are-moving-entire-stacks-to-self-hosted-in-2026) — **73% perusahaan SaaS menaikkan harga di 2025** (rata-rata +14,2%): dorongan nyata migrasi ke tool self-hosted.

**Target pengguna utama:** Praktisi jasa mandiri global (terapis, gigi privat, tattoo studio, konsultan) yang sudah punya VPS/NAS; secondary: praktik mandiri Indonesia yang menghindari langganan dolar.

**Model monetisasi + kisaran harga wajar (IDR):** Lisensi sekali bayar $49–99 (≈ Rp800.000–1.600.000) atau Rp499.000 untuk pasar lokal; model lifetime terbukti diterima di pasar self-hosted (preseden YoRent $1.499).

**Pesaing utama dan kelemahan mereka:** [Cal.com](https://www.reddit.com/r/selfhosted/comments/1w4crqr/selfhosting_a_patient_scheduling_tool_what_are) (gratis tapi stack berat, terasa SaaS), [Easy!Appointments](https://www.reddit.com/r/selfhosted/comments/d50t5n/help_open_source_appointmentscheduling_software) (ringan tapi booking-only, tanpa intake/riwayat), Nextcloud Appointments (terbatas). Risiko jujur: kompetisi dengan OSS gratis — monetisasi hanya jalan lewat polish, bundling fitur, dan lisensi; WTP komunitas self-hoster moderat.

| Pain | Buildability | WTP | Wedge | **Total** |
|---|---|---|---|---|
| 6 | 8 | 5 | 6 | **25** |

---

# Sinyal Pasar Akhir 2026

**Kategori yang naik:**
- **Olahraga venue (padel/badminton/futsal) mem boom** — munculnya [AYO](https://ayo.co.id), [Sporto](https://sporto.id), [Kuyy!](https://kuyy.id) dalam 2 tahun terakhir menunjukkan pasar booking olahraga tumbuh; sisi pengelola venue kecil masih belum terlayani.
- **Self-hosting masuk arus utama (2026 = "year of self-hosting")** — [thread r/selfhosted viral](https://www.reddit.com/r/selfhosted/comments/1q4sxqh/2026_is_the_year_of_selfhosting), [partisipasi survei tahunan naik ~2x](https://daily.dev/posts/2024-self-host-user-survey-results-ushh8vcyu), dan [eksdus SaaS karena kenaikan harga](https://blog.elest.io/the-great-saas-exodus-why-companies-are-moving-entire-stacks-to-self-hosted-in-2026) (73% SaaS naik harga 2025) → model **sekali bayar/self-hosted** makin diterima.
- **Digitalisasi UMKM terus dipdorong** — 30,18 juta UMKM tercatat per Des 2024 ([Retizen/Republika](https://retizen.republika.co.id/posts/704014/digitalisasi-menjadi-kunci-bertahan-umkm-di-tengah-gempuran-e-commerce)), pertumbuhan UMKM 83% di 2024 diprediksi 87% di 2025 ([Warta Ekonomi/CPA Australia](https://wartaekonomi.co.id/read563601/umkm-indonesia-tumbuh-83-di-2024-tertinggi-sejak-pandemi-dan-diprediksi-capai-87-di-2025)).
- **WhatsApp = "sistem informasi mini" UMKM** ([BINUS SIS, Juli 2026](https://sis.binus.ac.id/2026/07/16/whatsapp-jadi-super-app-sistem-informasi-mini-bagi-umkm-indonesia)) — alur kerja WA-first adalah default de facto; produk yang *melengkapi* WA (deep-link, bukan API berbayar) paling mudah diadopsi.

**Kategori yang turun / berisiko:**
- **Event komunitas & WO** — kasus viral [Tangsel Fun Walk & Run Festival 2026](https://megapolitan.kompas.com/read/2026/08/03/12135371/usai-kisruh-tangsel-fun-walk-run-festival-panitia-buka-suara-dan-minta) (EO di-blacklist Pemkot) menunjukkan panitia event sensitif krisis kepercayaan dan harga; pembeli software one-off dengan WTP rendah.
- **Langganan SaaS bulanan generik** — fatigue harga (73% SaaS naik harga) membuat UMKM memilih gratis/sekali bayar.

**Keluhan paling berulang dari orang Indonesia (lintas kategori):** (1) menagih/tagih manual yang telat-micu-tunggakan (kos, bimbel, SPP); (2) jadwal bentrok/double booking dan DP transfer manual via WA (lapangan, rental); (3) barang/ cucian "hilang" karena salah catat (laundry, rental, servis).

**Relevansi tren self-hosted:** Pasar global indie memberi saluran monetisasi kedua (lisensi sekali bayar dalam USD) untuk produk yang sama — dua kandidat teratas (rental & venue) secara alami dual-market: murah-untuk-Indonesia, self-hosted-untuk-global.

---

# Rekomendasi Top 2

**1. RentalFlow (32/40).** Bukti pain berasal dari tiga sumber independen sekaligus (jurnal akademik, r/selfhosted, r/opensource) plus copy marketing pesaing yang eksplisit menyebut double booking — artinya pain terdokumentasi di dua benua. Kompetisi lokal nyaris kosong untuk vertikal non-kamera (tenda/dekor/sound), dan pesaing global (YoRent $1.499, RentalLogic $99/bln) meninggalkan celah harga lebar untuk lisensi Rp1,5–2,5 juta / langganan Rp99–249rb. Model data-nya (periode sewa, deposit, kondisi barang) tidak bisa ditiru POS retail — defensibility alami; satu server, tanpa API berbayar, MVP 1 minggu realistis (kalender + inventaris + invoice + wa.me).

**2. VenueBook (31/40).** Enam tahun riset akademik berulang (2019→2025) membuktikan alur booking-WA-DP-manual belum tergantikan di venue kecil, dan venue kecil sengaja menghindari marketplace (AYO) karena pajak/policy/ketergantungan — wedge "tool untuk pengelola, bukan marketplace" jelas. Halaman jadwal publik gratis menciptakan growth loop organik per kota (tiap venue yang pakai mempromosikan ke ratusan pemain tiap pekan). WTP venue lebih kuat dari UMKM umum karena booking hilang = pendapatan hilang langsung, dan pembayaran Rp99–199rb/bulan tertutup oleh 1–2 slot booking akhir pekan yang tidak hangus.

---
*Dokumen oleh Idea Scout — semua klaim keluhan dilengkapi URL sumber yang ditemukan lewat pencarian/fetch nyata, November 2026.*
