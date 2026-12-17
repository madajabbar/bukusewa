/* views/bookings.js — daftar sewa dengan filter status, status bayar, periode
   tanggal (default: hari ini & seterusnya, WIB), dan pencarian nama pelanggan.
   Query params persis kontrak §6.8: status, payment_status, from, to, q. */

import { h, pageHead, skeletonCards, emptyState, errorState, bookingStatusBadge, payStatusBadge, icon } from '../ui.js';
import { api, friendlyError } from '../api.js';
import { fmtRupiah, fmtDateRange, wibToday } from '../format.js';
import { navigate } from '../router.js';

const STATUS_OPTS = [
  ['', 'Semua status'],
  ['booked', 'Disewa'],
  ['overdue', 'Terlambat'],
  ['returned', 'Selesai'],
  ['cancelled', 'Dibatalkan'],
];
const PAY_OPTS = [
  ['', 'Semua status bayar'],
  ['belum_bayar', 'Belum bayar'],
  ['dp', 'DP'],
  ['lunas', 'Lunas'],
];
const PERIOD_OPTS = [
  ['upcoming', 'Hari ini & seterusnya'],
  ['all', 'Semua tanggal'],
  ['custom', 'Pilih rentang…'],
];

export async function bookingsView(main) {
  const state = { status: '', payment_status: '', period: 'upcoming', from: '', to: '', q: '' };

  const statusSel = select(STATUS_OPTS, 'Filter status sewa');
  const paySel = select(PAY_OPTS, 'Filter status bayar');
  const periodSel = select(PERIOD_OPTS, 'Filter periode');
  const fromInp = h('input', { class: 'input', type: 'date', 'aria-label': 'Dari tanggal' });
  const toInp = h('input', { class: 'input', type: 'date', 'aria-label': 'Sampai tanggal' });
  const search = h('input', { class: 'input', type: 'search', placeholder: 'Cari nama pelanggan…', 'aria-label': 'Cari nama pelanggan' });
  const customRow = h('div', { class: 'filter-row', style: 'display:none' }, fromInp, toInp);

  const host = h('div', { id: 'bk-list' });

  main.append(
    pageHead('Sewa', 'Semua catatan sewa barang',
      h('a', { class: 'btn btn-accent btn-sm', href: '#/sewa/baru' }, h('span', { html: icon('plus', 18) }), 'Sewa Baru')),
    h('div', { class: 'filter-bar' },
      h('div', { class: 'search-wrap' }, h('span', { html: icon('search', 18) }), search),
      h('div', { class: 'filter-row' }, statusSel, paySel),
      periodSel,
      customRow,
    ),
    host,
  );
  main.append(h('a', { class: 'btn fab', href: '#/sewa/baru', 'aria-label': 'Sewa baru' }, h('span', { html: icon('plus', 20) }), 'Sewa Baru'));

  fromInp.value = wibToday();
  state.from = fromInp.value;

  statusSel.addEventListener('change', () => { state.status = statusSel.value; load(); });
  paySel.addEventListener('change', () => { state.payment_status = paySel.value; load(); });
  periodSel.addEventListener('change', () => {
    state.period = periodSel.value;
    if (state.period === 'upcoming') { state.from = wibToday(); state.to = ''; fromInp.value = state.from; toInp.value = ''; }
    else if (state.period === 'all') { state.from = ''; state.to = ''; fromInp.value = ''; toInp.value = ''; }
    customRow.style.display = state.period === 'custom' ? '' : 'none';
    load();
  });
  for (const [inp, key] of [[fromInp, 'from'], [toInp, 'to']]) {
    inp.addEventListener('change', () => {
      if (state.period === 'custom') { state[key] = inp.value; load(); }
    });
  }
  let t;
  search.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => { state.q = search.value.trim(); load(); }, 300);
  });

  async function load() {
    host.innerHTML = '';
    host.append(skeletonCards(3));
    const query = {
      status: state.status,
      payment_status: state.payment_status,
      from: state.period === 'upcoming' ? state.from : (state.period === 'custom' ? state.from : ''),
      to: state.period === 'custom' ? state.to : '',
      q: state.q,
    };
    let bookings;
    try {
      bookings = (await api.getBookings(query)).bookings;
    } catch (err) {
      host.innerHTML = '';
      host.append(errorState(friendlyError(err), load));
      return;
    }
    host.innerHTML = '';
    if (bookings.length === 0) {
      const filtered = state.status || state.payment_status || query.from || query.to || state.q;
      host.append(emptyState({
        title: filtered ? 'Tidak ada sewa yang cocok' : 'Belum ada catatan sewa',
        message: filtered
          ? 'Coba ubah filter atau kata kunci pencarian.'
          : 'Catat sewa pertama kamu — pilih barang, tanggal, dan pelanggan. Sistem akan menjaga agar tidak bentrok.',
        actionLabel: filtered ? null : '+ Sewa Baru',
        onAction: () => { navigate('/sewa/baru'); },
        icon: 'calendar',
      }));
      return;
    }
    for (const b of bookings) host.append(bookingRow(b));
  }

  await load();
}

function bookingRow(b) {
  const remaining = Math.max(0, (b.total_price || 0) - (b.total_paid || 0));
  return h('a', { class: 'list-item', href: `#/sewa/${b.id}` },
    h('div', { class: 'li-main' },
      h('div', { class: 'li-title' }, b.customer_name),
      h('div', { class: 'li-sub' }, `${b.item_name} × ${b.quantity}`),
      h('div', { class: 'li-sub' }, `${fmtDateRange(b.start_date, b.end_date)} — ${fmtRupiah(b.total_price)}`),
      h('div', { class: 'badges' }, bookingStatusBadge(b.status), payStatusBadge(b.payment_status)),
    ),
    h('div', { class: 'li-end' },
      remaining > 0 ? h('div', { class: 'money', style: 'color:var(--amber-fg)' }, fmtRupiah(remaining)) : null,
      remaining > 0 ? h('div', { class: 'small muted' }, 'Sisa') : null,
      h('span', { class: 'li-chev', html: icon('chev', 18) }),
    ),
  );
}

function select(opts, ariaLabel) {
  const sel = h('select', { class: 'input', 'aria-label': ariaLabel },
    opts.map(([v, l]) => h('option', { value: v }, l)));
  sel.value = opts[0][0];
  return sel;
}
