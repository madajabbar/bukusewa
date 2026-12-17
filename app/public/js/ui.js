/* ui.js — pembangun DOM ringan, ikon SVG inline, toast, modal, badge status,
   skeleton. Semua teks dinamis dari data pengguna lewat textContent (aman XSS). */

/** Builder elemen: h('div', {class:'x', onclick}, ...children).
    String children = teks (di-escape otomatis oleh textContent). */
export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'html') el.innerHTML = v; // HANYA untuk konten statis terkontrol
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

/* ---------- Ikon (stroke 2, 24px, currentColor) ---------- */
const PATHS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  box: '<path d="M12 2 3 7v10l9 5 9-5V7l-9-5z"/><path d="M3 7l9 5 9-5M12 12v10"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.09a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55h.09a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.09a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  edit: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
  trash: '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z"/><path d="M10 11v6M14 11v6"/>',
  wa: '<path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.7-1.2A9 9 0 1 0 12 3z"/><path d="M8.8 8.6c-.3.7-.3 2 1 3.6s2.6 2.3 3.5 2.3c.6 0 1.4-.4 1.6-1l.2-.6-2-1-.7.7c-.7-.3-1.7-1.3-2-2l.7-.7-1-2-.6.2c-.3.1-.6.3-.7.5z" fill="currentColor" stroke="none"/>',
  download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  money: '<circle cx="12" cy="12" r="9"/><path d="M14.5 8.5c-.5-.8-1.5-1.2-2.5-1.2-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.7.8 2.7 2.1-1.2 2-2.7 2c-1.1 0-2.1-.5-2.5-1.3M12 5.5v13"/>',
  check: '<path d="m4 12.5 5 5L20 6.5"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  shield: '<path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10z"/><path d="m9 12 2 2 4-4.5"/>',
  unlock: '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.5 11 15l4.5-4.5"/>',
  coins: '<circle cx="8.5" cy="8.5" r="5.5"/><path d="M14.5 10.5a5.5 5.5 0 1 1-4 8"/><path d="M7 8.5h3M8.5 7v3"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-3.9 3.1-7 7-7s7 3.1 7 7"/><path d="M16 3.5a4 4 0 0 1 0 8M22 21c0-3-1.8-5.5-4.5-6.5"/>',
};

/** Ikon SVG inline string. */
export function icon(name, size = 22) {
  const p = PATHS[name] || '';
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}

/** Brand logo mark (buku) SVG string. */
export function logoMark(size = 30) {
  return `<span class="brand-mark" style="width:${size}px;height:${size}px">${icon('book', Math.round(size * 0.62))}</span>`;
}

/* ---------- Badge status (label Bahasa Indonesia) ---------- */
export function itemStatusBadge(status) {
  const map = {
    available: ['badge-green', 'Tersedia'],
    rented_out: ['badge-blue', 'Disewa'],
    maintenance: ['badge-red', 'Perawatan / Rusak'],
  };
  const [cls, label] = map[status] || ['badge-gray', status];
  return h('span', { class: `badge ${cls}` }, label);
}

export function bookingStatusBadge(status) {
  const map = {
    booked: ['badge-blue', 'Disewa'],
    returned: ['badge-green', 'Selesai'],
    cancelled: ['badge-gray', 'Dibatalkan'],
    overdue: ['badge-red', 'Terlambat'],
  };
  const [cls, label] = map[status] || ['badge-gray', status];
  return h('span', { class: `badge ${cls}` }, label);
}

export function payStatusBadge(paymentStatus) {
  const map = {
    belum_bayar: ['badge-red', 'Belum bayar'],
    dp: ['badge-amber', 'DP'],
    lunas: ['badge-green', 'Lunas'],
  };
  const [cls, label] = map[paymentStatus] || ['badge-gray', paymentStatus];
  return h('span', { class: `badge ${cls}` }, label);
}

export const METHOD_LABELS = { tunai: 'Tunai', transfer: 'Transfer', qris: 'QRIS' };

/* ---------- Toast ---------- */
export function toast(message, type = 'success', ms = 3200) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const t = h('div', { class: `toast ${type}`, role: 'status' }, message);
  root.append(t);
  setTimeout(() => t.remove(), ms);
}

/* ---------- Modal ---------- */
let openModals = [];
export function openModal(contentEl, { onClose } = {}) {
  const root = document.getElementById('modal-root');
  const backdrop = h('div', { class: 'modal-backdrop' });
  const modal = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' });
  const head = h('div', { class: 'modal-head' });
  const closeBtn = h('button', { class: 'modal-close', 'aria-label': 'Tutup', onclick: () => close() }, '×');
  const body = h('div', {});
  if (contentEl.titleEl) head.append(contentEl.titleEl);
  head.append(closeBtn);
  modal.append(head, body);
  backdrop.append(modal);

  function close() {
    backdrop.remove();
    openModals = openModals.filter((m) => m !== close);
    if (onClose) onClose();
    if (openModals.length === 0) document.body.style.overflow = '';
  }
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  document.addEventListener('keydown', function esc(e) {
    if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); }
  });
  root.append(backdrop);
  document.body.style.overflow = 'hidden';
  openModals.push(close);
  return { close, body };
}

/** Dialog konfirmasi. Resolve true bila dikonfirmasi. */
export function confirmDialog({ title, message, confirmLabel = 'Ya, lanjutkan', cancelLabel = 'Batal', danger = false }) {
  return new Promise((resolve) => {
    const titleEl = h('h3', {}, title);
    let resolveOnce = (v) => { resolveOnce = () => {}; resolve(v); m.close(); };
    const m = openModal({
      titleEl,
    });
    m.body.append(
      h('p', { style: 'color:var(--ink-soft)' }, message),
      h('div', { class: 'modal-actions' },
        h('button', { class: 'btn btn-outline', onclick: () => resolveOnce(false) }, cancelLabel),
        h('button', { class: `btn ${danger ? 'btn-danger' : 'btn-primary'}`, onclick: () => resolveOnce(true) }, confirmLabel),
      ),
    );
  });
}

/* ---------- Skeleton & state helpers ---------- */
export function skeletonCards(n = 4, cls = 'skel-card') {
  return h('div', { 'aria-hidden': 'true', style: 'margin-top:8px' },
    Array.from({ length: n }, () => h('div', { class: `card skel ${cls}` })));
}

export function skeletonStats() {
  return h('div', { 'aria-hidden': 'true' },
    h('div', { class: 'stat-grid' }, h('div', { class: 'card skel skel-stat' }), h('div', { class: 'card skel skel-stat' }), h('div', { class: 'card skel skel-stat' })),
    h('div', { class: 'card skel', style: 'height:72px;margin-top:12px' }),
  );
}

export function spinnerRow(label = 'Memuat…') {
  return h('div', { style: 'display:flex;align-items:center;gap:10px;justify-content:center;padding:22px;color:var(--muted);font-weight:600' },
    h('span', { class: 'spinner' }), label);
}

export function emptyState({ title, message, actionLabel, onAction, icon: ic }) {
  const box = h('div', { class: 'empty-state' },
    ic ? h('div', { html: icon(ic, 34), style: 'color:var(--teal-600);margin-bottom:8px' }) : null,
    h('h3', {}, title),
    h('p', { class: 'small' }, message),
  );
  if (actionLabel && onAction) box.append(h('button', { class: 'btn btn-primary', onclick: onAction }, actionLabel));
  return box;
}

export function errorState(message, retry) {
  const box = h('div', { class: 'card error-state' },
    h('p', {}, message),
  );
  if (retry) box.append(h('button', { class: 'btn btn-outline', onclick: retry }, 'Coba Lagi'));
  return box;
}

/** Tombol dengan status loading (disable + teks berubah). */
export function withLoading(btn, busyText, fn) {
  return async (...args) => {
    if (btn.disabled) return;
    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = busyText;
    try {
      return await fn(...args);
    } finally {
      btn.disabled = false;
      btn.innerHTML = orig;
    }
  };
}

/** Page header standar di dalam shell. */
export function pageHead(title, sub, rightEl) {
  const el = h('div', { class: 'page-head' },
    h('div', {}, h('h2', {}, title), sub ? h('div', { class: 'sub' }, sub) : null),
    rightEl || null,
  );
  return el;
}
