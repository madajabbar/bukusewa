# 01b — Market Signals: Peta Lanskap per November 2026

> Peran dokumen: Market Signals Analyst. Dipetakan **independen dari ide apa pun**, untuk konteks pendiri solo, **modal nol, satu server**, produk web yang bisa self-host, target **Indonesia dulu → niche indie global kedua**.
> Kurs acuan: ~Rp16.000/USD (rentang 2025–2026). Angka dibulatkan; sumber URL dicantumkan pada klaim kunci.

---

## 1. Ringkasan Eksekutif (TL;DR)

1. **Gelombang "self-hosted / own your data" sedang naik, bukan sekadar hype.** Pasar self-hosting diproyeksikan **US$85,2 miliar pada 2034 (CAGR ~18,5%)**; survei tahunan selfh.st 2025 mencatat rekor **4.081 responden** dengan motivasi utama privasi, biaya, kenyamanan, dan fleksibilitas. Produk self-host-first terbukti menghasilkan uang: Plausible (~US$2,25M ARR, bootstrapped, tanpa iklan), Cal.com (US$10M+ ARR), n8n (US$40M → US$100M+ ARR, 75% pelanggan mulai dari edisi self-host gratis).
2. **Sinyal Indonesia terkuat justru dari rasa "terjepit fee".** Biaya admin marketplace naik terus (Shopee maks. 10–11% per 1 Jan 2026, TikTok Shop hingga ~15,5%, biaya proses pesanan Rp1.250/transaksi sejak Juli 2025) dan tren seller pindah closing ke **WhatsApp/situs sendiri**. Dari ~65 juta UMKM, baru **~3,79 juta (≈8%) go-online** — pasar upgrade, bukan pasar jenuh.
3. **Monetisasi yang terbukti untuk indie: one-time/utility (US$15–50) atau langganan murah; di Indonesia sweet spot Rp75.000–200.000/bulan.** Freemium yang baik konversi 3–5%; 54 dari 100 indie SaaS menghasilkan $0 — pilih masalah tervalidasi, bukan kategori jenuh.
4. **Distribusi 2025–2026:** Reddit (1,4 miliar kunjungan/bulan + dipakai sebagai sumber sitasi AI search) dan komunitas niche adalah kanal terkuat untuk indie global; untuk Indonesia: **TikTok organik + grup Facebook/WA + event offline komunitas**. SEO tidak mati, tapi konten tipis/AI-massal diindeks-hapus; trafik referral AI masih ~0,5% (tumbuh 1.200%+, basis kecil).

---

## 2. Kategori Software: Jenuh vs Bertumbuh

### 2.1 Global (untuk target niche indie kedua)

**Jenuh / hindari:**
- **AI wrapper generik**: AI writing assistant, chatbot, meeting summarizer, logo generator, "task tracker with AI". Analisis industri mencatat churn wrapper AI **~65% dalam 90 hari**, hampir 2x rata-rata SaaS (~35%) — preuve.ai menyebut "AI tools" kategori paling overdone (sumber: https://medium.com/illumination/most-ai-startups-are-just-expensive-wrappers-and-users-are-starting-to-notice-e0253f74ee6e ; https://preuve.ai/blog/overdone-startup-ideas ; https://chartmogul.com/reports/saas-retention-the-ai-churn-wave).
- **Project management generik, catatan/notes, link-in-bio, URL shortener, form builder** — puluhan klon open-source per kategori; moat teknis AI sudah hilang sehingga diferensiasi tinggal UX/niche/integrasi (https://chyshkala.com/blog/micro-saas-reckoning-ai-changed-everything-2025).
- **Subscription fatigue** nyata: pembeli makin alergi "bulan ke-N" untuk tool kecil — peluang sekaligus peringatan bagi model pricing (https://almog.io/blog/is-saas-oversaturated-navigating-subscription-fatigue-in-2025).

**Bertumbuh:**
- **Vertical SaaS non-teknologi** (restoran, konstruksi, klinik, komunitas) tumbuh di atas 8–10% SaaS publik (https://www.saastr.com/why-saas-companies-that-sell-outside-of-tech-are-on-fire).
- **Self-hosted AI/infrastruktur lokal**: serving LLM lokal, backup, DNS, remote access — area tercepat 2026 (https://www.codecapsules.io/blog/self-hosting-sweet-spot-services-worth-hosting-2026).
- **Tools "anti-langganan" untuk pengguna rumahan/komunitas**: Monica (personal CRM), Uptime Kuma (monitoring), cloud storage mandiri tetap paling populer di komunitas self-host (https://blog.elest.io/the-great-saas-exodus-why-companies-are-moving-entire-stacks-to-self-hosted-in-2026).

### 2.2 Indonesia (untuk target pertama)

**Jenuh:**
- **Aplikasi kasir/POS umum**: Moka, Majoo, Qasir, plus pemain freemium gratis (POS UMKM Akunqu, KasirPro, NuansaPOS) — margin hancur, pemenang sudah dapat pendanaan.
- **Marketplace/e-commerce umum, jasa website murah, template landing page** — supply tak terhingga, harga anjlok.
- **Link-in-bio & "kartu nama digital"** — sudah dijual Rp10–50rb sekali bayar di platform lokal; bukan produk, cumi komoditas.

**Bertumbuh / lapang:**
- **Infrastruktur "keluar dari marketplace"**: katalog + form pesanan + pembayaran mandiri untuk seller yang pindah ke WhatsApp (lihat §4.3).
- **Tools komunitas/hobi/fandom** (turnamen TCG, sewa-lapang, JKB merch, daftar tunggu event) — ekonomi komunitas tumbuh pesat (§4.4) tapi tooling-nya masih grup WhatsApp + spreadsheet manual.
- **SaaS Indonesia secara umum**: pasar US$1,05 miliar (2025) → proyeksi US$2,79 miliar (2032), CAGR ~15% (https://www.kenresearch.com/industry-reports/indonesia-saas-software-market).

---

## 3. Gerakan Self-Hosted / "Own Your Data": Trajektori & Siapa yang Bayar

### 3.1 Trajektori
- Pasar self-hosting diproyeksikan **US$85,2 miliar pada 2034, tumbuh 18,5%/tahun**; Nextcloud saja berjalan di **500.000+ server** — perusahaan memindahkan stack penuh ke on-premise ("The Great SaaS Exodus", https://blog.elest.io/the-great-saas-exodus-why-companies-are-moving-entire-stacks-to-self-hosted-in-2026).
- **2025 Self-Host User Survey** (selfh.st): **4.081 responden** (rekor), motivasi teratas **privasi, biaya, kenyamanan, fleksibilitas** (https://selfh.st/survey/2025-results ; ringkasan https://selfh.st/weekly/2026-01-16).
- Komunitas aktif terukur: r/selfhosted dan selfh.st mengonsolidasi ribuan pengguna; di GitHub, satu produk indie satu orang — **Uptime Kuma — mencapai 93,1 ribu bintang, 8,6 ribu fork** (dicek Nov 2026, https://github.com/louislam/uptime-kuma).

### 3.2 Siapa yang membayar (pola yang terbukti)
Pola berulang: **core self-host gratis (AGPL/BSL) → bayar untuk cloud/hosted, fitur enterprise (SSO, white-label, compliance), atau lisensi bisnis.** Pengguna rumahan jarang bayar; **bisnis yang bayar**.

| Produk | Angka | Model |
|---|---|---|
| **Plausible Analytics** | $400 MRR (2020) → **$1M ARR (pertengahan 2022)** → **~$2,25M ARR (2023)**; 100% bootstrapped, **nol iklan berbayar** | Self-host gratis; cloud mulai **$9/bln** (sumber: https://news.ycombinator.com/item?id=31857069 ; https://www.indiehackers.com/post/from-400-mo-to-188-000-mo-in-3-years-marko-saric-of-plausible-tells-us-how-he-did-it-SqKJHAGgPOdpFsplEbhk) |
| **Cal.com** | ~$1,6M (2023) → $5,1M (2024) → **$10M+ ARR** | Self-host gratis (April 2026: edisi komunitas "Cal.diy" tetap terbuka, enterprise jadi closed-source karena risiko keamanan AI); Teams **$12/user/bln**, Organizations **$28** (sumber: getlatka.com; arr.club; blog cal.com) |
| **n8n** | ARR **$7,2M (2024) → ~$40M (2025) → $100M+ (akhir 2025/2026)**; valuasi $2,5 miliar (Series C $180M, Accel, Okt 2025); 230 ribu+ pengguna aktif; **75% pelanggan memulai dari edisi self-host gratis** | Community edition gratis; monetisasi cloud + enterprise (sumber: laporan pendanaan Okt 2025) |
| **Uptime Kuma** (kontras) | 93,1k bintang, 8,6k fork; sponsor terbesar hanya **US$400/bulan** | Donasi/sponsor — bukti bahwa **populer ≠ menghasilkan uang** jika tidak ada paywall struktural (https://github.com/louislam/uptime-kuma) |
| **Outline** | — | Community Edition gratis; edisi Enterprise via **license key + BSL 1.1** (https://www.getoutline.com/pricing) |
| **Documenso** | — | AGPL self-host gratis selamanya; Individual **$25/bln** untuk fitur SSO/white-label, cloud atau self-host berlisensi (https://documenso.com/self-hosted) |

**Implikasi untuk pendiri solo bersatu server:** model "self-host gratis + lisensi/lapisan hosted opsional" adalah satu-satunya pola dengan bukti pendapatan yang konsisten; model donasi terbukti punya langit-langit rendah.

---

## 4. Sinyal Ekonomi Digital Indonesia

### 4.1 Ukuran pasar & pembayaran
- **GMV ekonomi digital Indonesia mendekati US$100 miliar (2025)** — terbesar di Asia Tenggara; pembayaran digital GTV dari US$340 miliar (2023) → **US$538 miliar (2025)** (e-Conomy SEA 2025, Google/Temasek/Bain: https://blog.google/intl/id-id/company-news/outreach-initiatives/e-conomy-sea-2025-ekonomi-digital-indonesia-mendekati-gmv-us100-miliar ; https://www.bain.com/about/media-center/press-releases/sea/e-conomy-sea-2025).
- **QRIS: 57 juta pengguna & 39,3 juta merchant (Semester I 2025)**, 59 juta pengguna pada Q4 2025; volume transaksi +148,5% yoy (Juni 2025) (https://keuangan.kontan.co.id/news/bi-sebut-pengguna-qris-tembus-57-juta-orang-per-semester-i-2025 ; https://data.goodstats.id/statistic/jumlah-pengguna-qris-tembus-59-juta-pada-q4-2025-2ym79). Artinya: **menerima pembayaran digital kini trivial** — QRIS + e-wallet menutup masalah "zero-capital" untuk menerima uang di sisi Indonesia.
- **212 juta pengguna internet** (DataReportal, Jan 2025); **180 juta pengguna media sosial, +26% yoy** (We Are Social "Digital 2026").

### 4.2 UMKM digitalisasi: gap besar = ruang tumbuh
- **±59–65 juta UMKM; baru ~3,79 juta (≈8%) "go online"** (Kemenkop UKM via Komdigi: https://www.komdigi.go.id/berita/pengumuman/detail/kemenkop-ukm-3-79-juta-umkm-sudah-go-online). Kadin mencatat 30,2 juta unit usaha terdata (2025), 30,1 juta di antaranya usaha mikro (https://kadin.id/data-dan-statistik/umkm-indonesia).
- Kontribusi UMKM ~61% PDB; target pemerintah 30 juta UMKM digital masih jauh — **mayoritas UMKM belum punya tooling apa pun selain WhatsApp**.

### 4.3 Keluhan yang trending di sosmed Indonesia (oktober–desember 2025): "fee mencekik"
- **Shopee**: biaya admin 2,5–8% sepanjang 2025, naik lagi per **1 Januari 2026 hingga maks. 10% (Non-Star) / 11% (Mall)**; **biaya proses pesanan Rp1.250/transaksi** sejak 20 Juli 2025.
- **TikTok Shop**: biaya admin hingga **~15,5%**; keluhan viral soal potongan efektif sampai 25%, dana ditahan, retur COD ditanggung seller.
- Forum Facebook "Keluhan penjual di Shopee, Tokopedia, Lazada" dipenuhi aduan; media konsumen memuat kasus dana penjualan tak cair.
- **KemenUMKM (Desember 2025) menyiapkan aturan pembatasan kenaikan biaya admin e-commerce** — sinyal negara bahwa masalah ini nyata.
- Strategi seller yang ramai dibahas: **hitung ulang margin, pindah closing ke WhatsApp/situs sendiri** untuk menghindari fee. (Sumber agregat: tirto.id, bisnis.com, beritasatu.com, everpro.id, mediakonsumen.com.)
- **Ini sinyal permintaan paling actionable**: jutaan seller butuh "toko kecil milik sendiri di luar marketplace" — katalog, form pesanan, QRIS, notifikasi WA — tanpa biaya bulanan yang terasa seperti fee marketplace lagi.

### 4.4 Scene komunitas & hobi (belanja non-esensial yang tumbuh)
- **TCG/boardgame**: Table Top United × Indonesia Card Party (Jakarta, Mei & Okt 2025), Indonesia Comic Con (25–26 Okt), forum bisnis "Board Games Talk" untuk kafe/supplier — ekosistem bisnis boardgame sedang membentuk diri.
- **Vinyl/fisik revival**: Record Store Day Indonesia 2025 — **35 rilisan eksklusif, 28 toko musik peserta**; pasar digging lanjutan di Jakarta & Yogyakarta.
- **Fandom & merch**: FanCon 2025 (27–28 Sep), Jakarta Music Con membuka pasar merchandise band lokal; laporan AEG 2025: **65% penggemar live music Gen Z merasa identitas kuat dengan fandom artis favoritnya**.
- **Creator economy**: **±17 juta kreator konten** akhir 2024, **8 juta berpenghasilan di atas UMR** (Kemenekraf); platform lokal (Lynk.id, Karyakarsa, SociaBuzz ~150 ribu kreator, Trakteer, Saweria) membuktikan pembayaran mikro lokal berfungsi.
- **Konsekuensi**: komunitas-komunitas ini punya uang (merch, tiket, koleksi) tapi tooling-nya masih spreadsheet + grup WA — celah produk yang bisa dijual per-komunitas, bukan per-perusahaan.

### 4.5 Kesediaan membayar (WTP) di Indonesia
- Sweet spot harga langganan untuk UMKM Indonesia: **Rp75.000–200.000/bulan** (https://www.matthewswong.com/en/blog/micro-saas-pricing-indonesia-idr).
- WTP software di pasar seperti Indonesia **20–50% lebih rendah** dari AS/Eropa Barat; strategi yang cocok: harga rendah–volume besar (https://research.stripo.email/saas-pricing-analysis).
- Pelanggan Asia cenderung punya tingkat perpanjangan bulanan lebih rendah → **one-time atau langganan tahunan lebih aman** untuk segmen ini (https://fastspring.com/blog/breaking-into-asia-benchmarking-data-and-insights-on-saas-subscriptions-in-asia).
- Konversi ke USD: Rp75rb–200rb ≈ **US$5–13/bulan**; produk indie global biasa dijual US$9–29/bln atau **US$15–50 one-time** untuk utility.

---

## 5. Benchmark Monetisasi untuk Produk Indie / Self-Hosted

### 5.1 One-time vs subscription vs open-core
- **One-time (US$15–50)**: konversi lebih tinggi (komitmen rendah), cocok untuk utility & memanfaatkan subscription fatigue; tapi puncak-puncak pendapatan lalu kering (https://www.wingback.com/blog/subscription-fatigue-one-time-payments-comeback ; https://www.indiehackers.com/post/subscriptions-vs-one-time-payments-a-developers-honest-take-f153e48960).
- **Subscription**: revenue dapat diprediksi; benchmark konversi: trial→paid median ~8%, B2B 18,5%; **freemium 3–5% = bagus, 8–12% = bagus sekali** (analisis Kyle Poyar / ChartMogul).
- **Open-core / license key**: pola paling terbukti untuk self-hosted (Plausible, Cal.com, n8n, Outline, Documenso — §3.2). Untuk solo founder tanpa hosted infrastruktur besar: jual **lisensi pro (one-time atau tahunan) yang membuka fitur di dalam self-host-nya** — persis pola Documenso Business Edition.
- Realita dasar: **~54 dari 100 indie SaaS menghasilkan $0**; top 5% aplikasi baru menghasilkan US$8.880+ di tahun pertama, 25% bawah hanya ≤US$19 (RevenueCat State of Subscription Apps 2025: https://www.revenuecat.com/state-of-subscription-apps-2025 ; https://stealwhatworks.com/blogs/news/indie-hackers-going-extinct). Ekspektasi harus: validasi cepat, biaya nol.

### 5.2 Angka harga nyata (acuan)
| Model | Contoh harga | Setara IDR (±) |
|---|---|---|
| Analytics self-hostable | Plausible mulai **$9/bln** | ~Rp145rb/bln |
| Scheduling | Cal.com Teams **$12/user/bln** | ~Rp195rb/bln |
| Dokumen/tanda tangan | Documenso Individual **$25/bln** | ~Rp405rb/bln |
| Utility indie one-time | **$15–50** sekali bayar | Rp240rb–800rb |
| Sweet spot langganan UMKM ID | **Rp75–200rb/bln** | $5–13/bln |

### 5.3 Rail pembayaran untuk modal nol
- Global: **Lemon Squeezy / Paddle 5% + $0,50** per transaksi (Merchant of Record, pajak ditanggung); **Gumroad 10% flat** (https://www.launchadvisor.co/guides/gumroad-vs-lemon-squeezy-vs-payhip). Perlu dicek ulang: Lemon Squeezy diakuisisi Stripe (2024), ada proses approval.
- Indonesia: QRIS 39 juta+ merchant, e-wallet via Lynk.id/Saweria/dll untuk produk digital; fee platform lokal realistis untuk mulai tanpa PT/PMA.

---

## 6. Distribusi: Apa yang Benar-Benar Bekerja 2025–2026

### 6.1 Global (niche indie)
- **Reddit = kanal terkuat indie saat ini**: 1,4 miliar kunjungan/bulan (April 2025) DAN jadi sumber utama sitasi jawaban AI — satu kerja, dua saluran (https://afterlaunch.io/journal/new-playbook-ai-search-era). Peringatan: jangan jualan ke sesama builder di "bubble Twitter/Reddit".
- **SEO tidak mati, tapi berubah**: Google masih ~90% pencarian; referral AI baru **~0,5% trafik** (meski tumbuh 1.200%+ sejak pertengahan 2024); konten AI massal malah **diindeks-hapus karena spam detection**. Konten banding/perbandingan/panduan niche yang jujur masih bekerja (https://www.linkedin.com/posts/sakshisureka_seo-is-dead-actually-only-05-of-traffic-activity-7369701090629513219-1tBe ; https://www.reddit.com/r/Superframeworks/comments/1n0jjct/seo_mistakes_that_killed_my_traffic_real_lessons).
- **Bukti Plausible**: tumbuh dari $400 MRR ke jutaan ARR dengan **1 orang marketing, nol iklan** — konten banding ("vs Google Analytics") + word of mouth komunitas privasi.
- **Bukti n8n**: 75% pelanggan masuk lewat self-host gratis → GitHub/r/selfhosted adalah funnel terbukti.
- Direktori & marketplace produk (Gumroad/Lemon Squeezy storefront, selfh.st directory) = gratis, membantu, tapi bukan pengganti komunitas.

### 6.2 Indonesia (target pertama)
- **TikTok organik** bukti akademiknya kuat: TikTok Shop berpengaruh signifikan terhadap volume penjualan UMKM (studi 2025–2026, ResearchGate/jurnal nasional); algoritma mendukung konten organik untuk akun kecil — cocok untuk modal nol.
- **Grup Facebook & WhatsApp Business** = infrastruktur relasi murah: katalog, auto-reply, grup pelanggan; banyak grup UMKM berfungsi sebagai kanal jualan + edukasi (https://www.ezeelink.co.id dan jurnal WA Business untuk UMKM, 2025).
- **Event offline komunitas** adalah akselerator legitimasi di Indonesia: Comic Con, FanCon, RSD, Table Top United — satu booth/meetup menjangkau komunitas utuh; biaya kecil, cocok untuk founder solo.
- **Marketplace lokal (Lynk.id/Karyakarsa/SociaBuzz/Trakteer)** untuk produk digital one-time ke konsumen lokal — fee tertukar dengan pembayaran QRIS/e-wallet instan.

---

## 7. Sintesis untuk Startup Satu-Server

Kendala satu server + modal nol justru selaras dengan pasar yang tumbuh: produk **self-host-first dengan core gratis**, monetisasi **lisensi pro one-time/tahunan** (+ opsi hosted nanti), didistribusikan lewat **komunitas (Reddit/GitHub untuk global; TikTok organik + grup WA/FB + event lokal untuk Indonesia)**, dibayar via **Lemon Squeezy/Paddle (global) dan QRIS/e-wallet (lokal)**. Kategori yang dipilih harus (a) bukan AI wrapper generik, (b) bukan kategori dengan pemenang bermodal di Indonesia (POS, marketplace), (c) punya alasan "own your data" yang nyata (fee marketplace, privasi, komunitas).

## 3 Peluang Terbuka

1. **"Toko kecil di luar marketplace" untuk seller UMKM Indonesia.** Keluhan fee (Shopee 10–11%, TikTok Shop ~15,5%, Rp1.250/transaksi) + arus pindah closing ke WhatsApp = permintaan konkret: katalog + form pesanan + QRIS + notifikasi WA, self-host, harga **Rp75–200rb/bln atau one-time tahunan**. Pasar: 65 juta UMKM, baru 8% go-online; kompetitor langsung di niche self-host ini nyaris tidak ada di lokal.
2. **Toolkit komunitas/hobi/fandom (turnamen TCG, JKB merch, daftar tunggu event, inventaris koleksi).** Scene terukur tumbuh (RSD 28 toko & 35 rilisan, FanCon, Table Top United, 17 juta kreator, 65% Gen Z fandom-identity). Komunitas kecil tak mampu SaaS mahal tapi rela bayar one-time "per komunitas"; satu server cukup untuk ratusan komunitas, dan setiap komunitas adalah kanal distribusi ke komunitas lain.
3. **Utility self-hosted niche untuk audiens global "alergi langganan".** Pola terbukti Plausible/n8n/Documenso: core gratis di GitHub/r/selfhosted, monetisasi lisensi pro (US$15–50 one-time atau $9–25/bln) via Lemon Squeezy/Paddle. Dibalut angka pasar: self-hosting US$85,2 M pada 2034, survey 4.081 responden, Uptime Kuma 93k bintang menunjukkan demand yang jauh lebih besar dari supply monetisasi.

## 3 Jebakan

1. **Jebakan AI wrapper & kategori jenuh.** AI writing/chatbot/meeting-notes/task-manager/link-in-bio/URL-shortener: churn ~65%/90 hari (2x industri), moat teknis nol, dan di Indonesia kategori "tool UMKM umum" (POS/kasir) sudah dihancurkan pemain gratis bermodal. Masuk sini berarti bersaing harga ke bawah dengan modal nol.
2. **Jebakan salah harga untuk salah pasar.** Menjual harga USD ke UMKM Indonesia = gagal konversi (WTP 20–50% lebih rendah, renewal Asia lebih lemah); sebaliknya menjual harga warung ke niche global = margin tidak menutup waktu support. Kunci: dua lapis harga (IDR Rp75–200rb / USD $9–25) atau model one-time, dan jangan berharap dari donasi — Uptime Kuma, dengan 93 ribu bintang, hanya mendapat sponsor terbesar $400/bulan.
3. **Jebakan satu server & beban support self-host.** Satu server = titik gagal tunggal; begitu produk dipakai komunitas lokal, downtime langsung menghancurkan reputasi. Dan setiap pengguna self-host non-teknis memakan waktu support (instalasi, backup, update) yang bagi founder solo bisa menelan waktu build. Tetapkan batas sejak hari-1: versi hosted-opsional, installer one-line, dan kebijakan support tertulis; jangan pegang data pembayaran/kartu sendiri (pakai MoR seperti Paddle/Lemon Squeezy atau QRIS pihak ketiga).

---

*Dokumen ini bagian dari paket riset fase 0 (docs/). Terakhir diperbarui: 2026-11-01. Angka pasar bersifat estimasi dari sumber publik; verifikasi ulang saat akan dipakai untuk keputusan pricing final.*
