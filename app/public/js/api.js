/* api.js — satu-satunya lapisan jaringan. Memanggil kontrak v1.1 (18 endpoint)
   dengan path, method, dan nama field PERSIS seperti docs/04b-api-contract.md.
   Token disimpan di localStorage; 401 UNAUTHORIZED = sesi habis -> bersihkan
   token + arahkan ke login (dengan menyimpan layar tujuan).
   Mock dev (js/mock.js) hanya aktif bila USE_MOCK = true di mock.js. */

import { USE_MOCK, mockFetch } from './mock.js';
import { toast } from './ui.js';
import { navigate } from './router.js'; // redirect 401 lewat helper navigasi (BUG-05); navigate = function declaration ter-hoist, aman untuk siklus impor api->router->auth->api

const TOKEN_KEY = 'bukusewa:token';
const INTENDED_KEY = 'bukusewa:intended';

export class ApiError extends Error {
  constructor(status, code, message, extra) {
    super(message);
    this.status = status;
    this.code = code || 'ERROR';
    this.extra = extra || null; // mis. array `conflicts` pada 409 BOOKING_CONFLICT
  }
}

export function getToken() { return localStorage.getItem(TOKEN_KEY); }
export function setToken(t) { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); }
export function clearToken() { localStorage.removeItem(TOKEN_KEY); }
export function saveIntendedPath() {
  const cur = location.hash || '#/';
  if (cur.startsWith('#/') && !cur.startsWith('#/login')) sessionStorage.setItem(INTENDED_KEY, cur);
}
export function popIntendedPath() {
  const v = sessionStorage.getItem(INTENDED_KEY);
  sessionStorage.removeItem(INTENDED_KEY);
  return v && v.startsWith('#/') ? v : '#/dashboard';
}

/* Pesan ramah Bahasa Indonesia per kode error kontrak §2. */
const CODE_MESSAGES = {
  VALIDATION_ERROR: 'Data yang diisi belum lengkap atau belum tepat. Periksa kembali formulirnya.',
  INVALID_CREDENTIALS: 'Email atau kata sandi salah. Coba lagi ya.',
  UNAUTHORIZED: 'Sesi Anda sudah berakhir. Silakan masuk kembali.',
  NOT_FOUND: 'Data tidak ditemukan. Mungkin sudah dihapus.',
  RATE_LIMITED: 'Terlalu banyak percobaan masuk. Mohon tunggu sekitar 15 menit lalu coba lagi.',
  EMAIL_TAKEN: 'Email sudah terdaftar. Silakan masuk, atau gunakan email lain.',
  BOOKING_CONFLICT: 'Tanggal sewa bentrok dengan sewa lain.',
  ITEM_IN_MAINTENANCE: 'Barang sedang perawatan/rusak, tidak bisa disewakan.',
  INSUFFICIENT_STOCK: 'Jumlah unit melebihi stok barang yang ada.',
  ITEM_HAS_ACTIVE_BOOKINGS: 'Barang masih punya sewa aktif dan tidak bisa dihapus.',
  INTERNAL_ERROR: 'Terjadi kesalahan di server. Coba beberapa saat lagi.',
  NETWORK: 'Tidak bisa terhubung ke server. Periksa koneksi internet Anda.',
  GOOGLE_AUTH_FAILED: 'Masuk dengan Google gagal. Coba lagi ya.',
  GOOGLE_EMAIL_UNVERIFIED: 'Email Google kamu belum terverifikasi, jadi belum bisa dipakai masuk. Verifikasi dulu di akun Google, atau masuk pakai email + kata sandi.',
  GOOGLE_ACCOUNT_CONFLICT: 'Email ini sudah tertaut ke akun Google lain. Masuk pakai email + kata sandi saja ya.',
  GOOGLE_PROFILE_INVALID: 'Data akun Google tidak lengkap. Coba lagi, atau masuk pakai email + kata sandi.',
};

export function friendlyError(err) {
  if (err && !(err instanceof ApiError) && err.code && CODE_MESSAGES[err.code]) return CODE_MESSAGES[err.code];
  if (err instanceof ApiError) {
    if (err.code === 'BOOKING_CONFLICT' && err.extra && err.extra.length) return err.message || CODE_MESSAGES.BOOKING_CONFLICT;
    return CODE_MESSAGES[err.code] || err.message || 'Terjadi kesalahan. Coba lagi.';
  }
  return 'Terjadi kesalahan. Coba lagi.';
}

/* ---------- request inti ---------- */
async function request(method, path, { body, raw = false } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = 'Bearer ' + token;

  let res;
  try {
    const init = { method, headers };
    if (body !== undefined) init.body = JSON.stringify(body);
    res = USE_MOCK ? await mockFetch(path, init) : await fetch(path, init);
  } catch (e) {
    throw new ApiError(0, 'NETWORK', CODE_MESSAGES.NETWORK);
  }

  if (raw) return res; // dipakai untuk unduhan /api/export

  let data = null;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    try { data = await res.json(); } catch (e) { data = null; }
  }
  if (res.ok) return data;

  const envelope = data && data.error ? data.error : {};
  const code = envelope.code || 'ERROR';
  if (res.status === 401 && code === 'UNAUTHORIZED' && getToken()) {
    clearToken();
    saveIntendedPath();
    toast(CODE_MESSAGES.UNAUTHORIZED, 'error');
    if (location.hash !== '#/login') navigate('/login');
  }
  throw new ApiError(res.status, code, envelope.message || '', envelope.conflicts || null);
}

/* ================= Endpoint (kontrak §6 — 18 endpoint) ================= */

export const api = {
  /* 6.1 POST /api/auth/register */
  register: (payload) => request('POST', '/api/auth/register', { body: payload }), // { business_name, email, password }
  /* 6.2 POST /api/auth/login */
  login: (payload) => request('POST', '/api/auth/login', { body: payload }), // { email, password }
  /* 6.3 POST /api/auth/logout */
  logout: () => request('POST', '/api/auth/logout', { body: {} }),
  /* GET /api/config — flag publik (donasi, Google SSO); tanpa secret */
  getConfig: () => request('GET', '/api/config'),
  /* POST /api/auth/google/exchange — tukar cookie HttpOnly sekali pakai
     dari callback Google menjadi sesi normal { token, owner } */
  googleExchange: () => request('POST', '/api/auth/google/exchange', { body: {} }),

  /* 6.4 GET /api/items?status&q */
  getItems: (query = {}) => request('GET', '/api/items' + qs(query)),
  /* 6.5 POST /api/items */
  createItem: (payload) => request('POST', '/api/items', { body: payload }), // { name, quantity_total, price_per_day, notes? }
  /* 6.6 PUT /api/items/:id */
  updateItem: (id, payload) => request('PUT', `/api/items/${id}`, { body: payload }),
  /* 6.7 DELETE /api/items/:id */
  deleteItem: (id) => request('DELETE', `/api/items/${id}`),

  /* 6.8 GET /api/bookings?status&payment_status&from&to&q */
  getBookings: (query = {}) => request('GET', '/api/bookings' + qs(query)),
  /* 6.9 POST /api/bookings */
  createBooking: (payload) => request('POST', '/api/bookings', { body: payload }),
  /* 6.10 GET /api/bookings/:id */
  getBooking: (id) => request('GET', `/api/bookings/${id}`),
  /* 6.11 PUT /api/bookings/:id */
  updateBooking: (id, payload) => request('PUT', `/api/bookings/${id}`, { body: payload }),

  /* 6.12 GET /api/availability?item_id&start_date&end_date&quantity&exclude_booking_id */
  getAvailability: (query) => request('GET', '/api/availability' + qs(query)),

  /* 6.13 POST /api/bookings/:id/payments */
  createPayment: (bookingId, payload) => request('POST', `/api/bookings/${bookingId}/payments`, { body: payload }), // { amount, method, note? }
  /* 6.14 DELETE /api/bookings/:id/payments/:pid */
  deletePayment: (bookingId, paymentId) => request('DELETE', `/api/bookings/${bookingId}/payments/${paymentId}`),

  /* 6.15 GET /api/dashboard */
  getDashboard: () => request('GET', '/api/dashboard'),

  /* 6.16 GET /api/export — unduhan JSON; dipanggil via exportDownload() */
  exportRaw: () => request('GET', '/api/export', { raw: true }),

  /* 6.17 GET /api/settings */
  getSettings: () => request('GET', '/api/settings'),
  /* 6.18 PUT /api/settings */
  updateSettings: (payload) => request('PUT', '/api/settings', { body: payload }),
};

function qs(query) {
  const parts = Object.entries(query)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
  return parts.length ? '?' + parts.join('&') : '';
}

/* Unduh hasil export sebagai file JSON (butuh header Authorization,
   jadi memakai fetch + blob, bukan tautan biasa). Nama file diambil dari
   header Content-Disposition bila tersedia. */
export async function downloadExport() {
  const res = await api.exportRaw();
  const blob = await res.blob();
  let filename = `bukusewa-export-${new Date().toISOString().slice(0, 10)}.json`;
  const cd = res.headers.get('content-disposition') || '';
  const m = cd.match(/filename="?([^";]+)"?/i);
  if (m && m[1]) filename = m[1];
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
