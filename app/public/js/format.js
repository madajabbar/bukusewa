/* format.js — Rupiah, tanggal (Indonesia), nomor telepon, tanggal WIB.
   Semua tanggal kalender adalah string "YYYY-MM-DD" (tanpa zona waktu),
   diparse manual agar tidak bergeser hari karena zona waktu peramban. */

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** "Rp1.250.000" dari integer rupiah. */
export function fmtRupiah(n) {
  const v = Math.round(Number(n) || 0);
  return 'Rp' + v.toLocaleString('id-ID');
}

function parseDateStr(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split('-').map(Number);
  return { y, m, d };
}

/** "2026-06-12" -> "12 Jun 2026". */
export function fmtDate(s) {
  const p = parseDateStr(s);
  if (!p) return s || '-';
  return `${p.d} ${MONTHS_SHORT[p.m - 1]} ${p.y}`;
}

/** Rentang tanggal ringkas: "12–13 Jun 2026" / "28 Mei – 2 Jun 2026". */
export function fmtDateRange(start, end) {
  const a = parseDateStr(start);
  const b = parseDateStr(end);
  if (!a || !b) return `${fmtDate(start)} – ${fmtDate(end)}`;
  if (start === end) return fmtDate(start);
  if (a.y === b.y && a.m === b.m) return `${a.d}–${b.d} ${MONTHS_SHORT[a.m - 1]} ${a.y}`;
  if (a.y === b.y) return `${a.d} ${MONTHS_SHORT[a.m - 1]} – ${b.d} ${MONTHS_SHORT[b.m - 1]} ${a.y}`;
  return `${fmtDate(start)} – ${fmtDate(end)}`;
}

/** ISO datetime -> "1 Nov 2026 10.00" (selalu ditampilkan dalam WIB). */
export function fmtDateTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const pad = (x) => String(x).padStart(2, '0');
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta', day: 'numeric', month: 'numeric', year: 'numeric',
      hour: 'numeric', minute: '2-digit', hour12: false,
    }).formatToParts(d);
    const get = (t) => { const p = parts.find((x) => x.type === t); return p ? p.value : ''; };
    const m = Number(get('month'));
    const month = MONTHS_SHORT[m - 1] || get('month');
    return `${Number(get('day'))} ${month} ${get('year')} ${pad(get('hour'))}.${get('minute')} WIB`;
  } catch (e) {
    return fmtDate(String(iso).slice(0, 10));
  }
}

/** Tanggal hari ini menurut WIB (Asia/Jakarta) sebagai "YYYY-MM-DD".
    Referensi sama dengan kontrak §2. */
export function wibToday() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  } catch (e) {
    const d = new Date();
    const p = (x) => String(x).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
}

/** Tambah n hari ke "YYYY-MM-DD" (aman dari DST karena memakai UTC math). */
export function addDays(dateStr, n) {
  const p = parseDateStr(dateStr);
  if (!p) return dateStr;
  const t = Date.UTC(p.y, p.m - 1, p.d) + n * 86400000;
  const d = new Date(t);
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** Jumlah hari sewa inklusif kedua ujung: 12 -> 13 Jun = 2 hari. */
export function daysInclusive(start, end) {
  const a = parseDateStr(start);
  const b = parseDateStr(end);
  if (!a || !b) return 0;
  const diff = Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000);
  return diff + 1;
}

/** Normalisasi nomor Indonesia ke format internasional "62…".
    "0812-3456-789" -> "628123456789", "8123…" -> "62812…", "62812…" tetap. */
export function normalizePhone(raw) {
  if (!raw) return '';
  let digits = String(raw).replace(/\D/g, '');
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  if (digits.startsWith('8')) return '62' + digits;
  return digits;
}

/** Masker tampilan: 628123456789 -> 0812-3456-789 ringan (tanpa permanen). */
export function prettyPhone(phone62) {
  const d = normalizePhone(phone62);
  if (!d.startsWith('62')) return phone62 || '-';
  const local = '0' + d.slice(2);
  if (local.length < 9) return local;
  return `${local.slice(0, 4)}-${local.slice(4, 8)}-${local.slice(8)}`.replace(/-+$/, '');
}

/** Hanya digit, untuk input uang/jumlah. */
export function digitsOnly(s) {
  return String(s || '').replace(/\D/g, '');
}
