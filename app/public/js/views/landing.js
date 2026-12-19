/* views/landing.js — halaman pemasaran publik di "/" (tanpa call API).
   Angle: "asuransi penjualan akhir pekan" (PRD §7.2). */

import { icon } from '../ui.js';

const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 12.5 5 5L20 6.5"/></svg>';

function brandMark() {
  return `<span class="brand-mark"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg></span>`;
}

export async function landingView(root) {
  root.innerHTML = `
  <div class="landing">
    <nav class="land-nav">
      <a class="brand" href="#/">${brandMark()}BukuSewa</a>
      <div class="land-cta">
        <a class="btn btn-outline btn-sm" href="#/login">Masuk</a>
        <a class="btn btn-accent btn-sm" href="#/login">Coba Sekarang</a>
      </div>
    </nav>

    <header class="hero">
      <span class="kicker">Untuk pemilik rental barang</span>
      <h1><span class="tagline">Dari buku tulis ke buku sewa.</span></h1>
      <p class="sub">Sabtu sore, dua pelanggan mengejar tenda yang sama. Buku tulis membuat kamu memilih salah satu — dan kehilangan uangnya.
      BukuSewa <b style="color:#fff">menolak booking bentrok sebelum terjadi</b>. Gratis dipakai, donasi kalau terbantu.</p>
      <a class="btn btn-accent" href="#/login">Coba Sekarang</a>
      <p class="hero-note">Cukup dari HP &middot; tanpa install &middot; langsung dapat 3 barang contoh</p>
    </header>

    <section class="land-section">
      <h2>Mengapa pemilik rental pindah ke BukuSewa</h2>
      <p class="section-sub">Bukan sekadar aplikasi pencatatan — ini asuransi penjualan akhir pekanmu.</p>
      <div class="benefits">
        <div class="card benefit">
          <div class="b-icon">${icon('shield', 24)}</div>
          <h3>Anti-bentrok otomatis</h3>
          <p>Dua pelanggan, satu tenda, tanggal sama? Sistem menolak sewa yang bentrok sebelum tersimpan — hitungannya per unit, bukan per booking. Tanggal yang bertemu di hari yang sama pun dianggap bentrok.</p>
        </div>
        <div class="card benefit">
          <div class="b-icon">${icon('coins', 24)}</div>
          <h3>Siapa belum bayar? 10 detik.</h3>
          <p>Dashboard menampilkan siapa yang belum lunas dan sisa tagihannya, diurutkan dari yang terbesar. Catat DP &amp; pelunasan, lalu kirim nota rapi ke pelanggan lewat WhatsApp.</p>
        </div>
        <div class="card benefit">
          <div class="b-icon">${icon('box', 24)}</div>
          <h3>Tanpa batas jumlah item</h3>
          <p>Stok 200 kursi dicatat apa adanya — tanpa langit-langit. Tenda, dekorasi, sound system, panggung: semua barang terpantau statusnya: tersedia, disewa, atau sedang rusak.</p>
        </div>
      </div>
    </section>

    <section class="land-section">
      <h2>Gratis dipakai, donasi kalau terbantu</h2>
      <p class="section-sub">Tidak ada biaya langganan dan tidak ada fitur yang dikunci. Kalau BukuSewa membantu usahamu, kamu boleh berdonasi sukarela — seikhlasnya, kapan saja.</p>
      <div class="pricing">
        <div class="card price-card featured">
          <span class="price-flag">Semua fitur, tanpa batas item</span>
          <div class="price-amount">Gratis<span> dipakai</span></div>
          <div class="price-per">donasi sukarela kalau terbantu</div>
          <ul>
            <li>${CHECK} Booking anti-bentrok &amp; kalender sewa</li>
            <li>${CHECK} Inventaris tanpa batas item &amp; tanpa batas booking</li>
            <li>${CHECK} Catat DP, tagihan &amp; kirim via WhatsApp</li>
            <li>${CHECK} Unduh data kamu kapan saja (JSON)</li>
          </ul>
          <a class="btn btn-accent btn-block" href="#/login">Mulai Gratis</a>
          <div data-donation-slot></div>
        </div>
      </div>
      <p class="selfhost-note"><b>Suka utak-atik sendiri?</b> BukuSewa juga bisa di-<i>self-host</i> di servermu sendiri — datamu tetap 100% milikmu.</p>
    </section>

    <section class="land-section faq">
      <h2>Pertanyaan yang sering ditanya</h2>
      <p class="section-sub"></p>
      <details>
        <summary>Apakah pelanggan saya harus install aplikasi?</summary>
        <div class="faq-body">Tidak. Pelanggan tetap menghubungi kamu seperti biasa. Kamu kirim tagihan/nota ke mereka lewat link WhatsApp — mereka cukup membaca, tanpa install apa pun.</div>
      </details>
      <details>
        <summary>Bagaimana cara BukuSewa mencegah double booking?</summary>
        <div class="faq-body">Setiap sewa baru diperiksa terhadap semua sewa aktif lain pada tanggal yang sama, per unit barang. Jika jumlahnya melebihi stok, sistem menolak dan menampilkan siapa serta tanggal yang bentrok — sebelum tersimpan.</div>
      </details>
      <details>
        <summary>Apakah data usaha saya aman?</summary>
        <div class="faq-body">Data setiap usaha terpisah mutlak. Kamu juga bisa mengunduh seluruh datamu (barang, sewa, pembayaran) sebagai file JSON kapan saja — datamu milikmu.</div>
      </details>
      <details>
        <summary>Saya tidak biasa aplikasi. Apakah susah?</summary>
        <div class="faq-body">BukuSewa dibuat untuk pemilik rental, bukan untuk orang IT. Semua dalam Bahasa Indonesia, tombol besar, dan saat mendaftar kamu langsung mendapat 3 barang contoh untuk dicoba — tanpa pelatihan.</div>
      </details>
      <details>
        <summary>Apakah BukuSewa gratis?</summary>
        <div class="faq-body">Ya — gratis dipakai, donasi kalau terbantu. Semua fitur terbuka tanpa batas item dan tanpa batas booking. Donasi bersifat sukarela dan tidak membuka fitur apa pun, karena memang tidak ada yang dikunci.</div>
      </details>
    </section>

    <section class="land-section" style="text-align:center;padding-top:10px">
      <h2>Siap tinggalkan buku tulis?</h2>
      <p class="section-sub">Daftar satu menit, langsung dapat 3 barang contoh, dan coba buat sewa pertamamu hari ini.</p>
      <a class="btn btn-accent" href="#/login" style="font-size:17px;padding:14px 28px">Coba Sekarang</a>
    </section>

    <footer class="land-footer">
      <div><a class="brand" href="#/">${brandMark()}BukuSewa</a></div>
      <p>Dari buku tulis ke buku sewa. &copy; 2026 BukuSewa.</p>
      <p class="small">Datamu milikmu &middot; gratis dipakai, donasi kalau terbantu &middot; tanpa batas item</p>
    </footer>
  </div>`;

  // Tombol donasi hanya tampil bila pemilik mengonfigurasi DONATION_URL
  // (diumumkan lewat GET /api/config). Tanpa konfigurasi, tidak ada tombol.
  try {
    const res = await fetch('/api/config');
    if (res.ok) {
      const cfg = await res.json();
      if (cfg && cfg.donation_url) {
        const slot = root.querySelector('[data-donation-slot]');
        if (slot) {
          slot.innerHTML = `<a class="btn btn-outline btn-block" href="${cfg.donation_url}" target="_blank" rel="noopener noreferrer" style="margin-top:10px">Donasi Sukarela</a>`;
        }
      }
    }
  } catch { /* landing tetap utuh tanpa tombol donasi */ }
}
