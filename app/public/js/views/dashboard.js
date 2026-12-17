/* views/dashboard.js — 3 angka besar + pendapatan bulan ini + daftar sewa hari
   ini & siapa yang belum bayar (GET /api/dashboard, WIB server-side). */

import { h, pageHead, skeletonStats, skeletonCards, emptyState, errorState, bookingStatusBadge, payStatusBadge, icon } from '../ui.js';
import { api, friendlyError } from '../api.js';
import { fmtRupiah, fmtDateRange } from '../format.js';
import { navigate } from '../router.js';

export async function dashboardView(main) {
  main.append(
    pageHead('Beranda', 'Kondisi usahamu hari ini (WIB)'),
    skeletonStats(),
    skeletonCards(2),
  );

  let data;
  try {
    data = await api.getDashboard();
  } catch (err) {
    main.innerHTML = '';
    main.append(pageHead('Beranda', 'Kondisi usahamu hari ini (WIB)'), errorState(friendlyError(err), () => { main.innerHTML = ''; return dashboardView(main); }));
    return;
  }
  const s = data.stats;

  main.innerHTML = '';
  main.append(
    pageHead('Beranda', `Hari ini: ${fmtDateRange(data.today, data.today)} (WIB)`,
      h('a', { class: 'btn btn-accent btn-sm', href: '#/sewa/baru' }, h('span', { html: icon('plus', 18) }), 'Sewa Baru')),
    h('div', { class: 'stat-grid' },
      statCard(s.bookings_today, 'Sewa hari ini', 'booking aktif hari ini'),
      statCard(s.items_out, 'Barang keluar', 'unit keluar hari ini'),
      statCard(s.unpaid_count, 'Belum lunas', `sisa ${fmtRupiah(s.unpaid_total_remaining)}`, s.unpaid_count > 0),
    ),
    h('div', { class: 'card revenue-card' },
      h('div', {},
        h('div', { class: 'r-label' }, 'Pendapatan bulan ini'),
        h('div', { class: 'stat-num' }, fmtRupiah(s.revenue_this_month)),
      ),
      h('div', { style: 'color:var(--teal-600)' }, h('span', { html: icon('money', 34) })),
    ),
  );

  /* Sewa hari ini */
  main.append(h('h3', { class: 'section-title' }, 'Sewa hari ini'));
  if (!data.todays_bookings || data.todays_bookings.length === 0) {
    main.append(emptyState({
      title: 'Belum ada sewa hari ini',
      message: 'Tidak ada barang yang keluar hari ini. Waktu yang pas untuk mencatat sewa baru.',
      actionLabel: '+ Buat Sewa Baru',
      onAction: () => { navigate('/sewa/baru'); },
      icon: 'calendar',
    }));
  } else {
    for (const b of data.todays_bookings) {
      main.append(bookingRow({
        id: b.id, title: b.customer_name,
        sub: `${b.item_name} × ${b.quantity} — ${fmtDateRange(b.start_date, b.end_date)}`,
        badges: [bookingStatusBadge(b.status), payStatusBadge(b.payment_status)],
        end: b.remaining > 0 ? fmtRupiah(b.remaining) : null,
        endLabel: b.remaining > 0 ? 'Sisa' : null,
      }));
    }
  }

  /* Siapa yang belum bayar */
  main.append(h('h3', { class: 'section-title' }, 'Siapa yang belum bayar'));
  if (!data.unpaid_bookings || data.unpaid_bookings.length === 0) {
    main.append(emptyState({
      title: 'Semua sudah lunas',
      message: 'Tidak ada tunggakan. Alhamdulillah, usahamu lancar!',
      icon: 'check',
    }));
  } else {
    for (const b of data.unpaid_bookings) {
      main.append(bookingRow({
        id: b.id, title: b.customer_name,
        sub: `${b.item_name}`,
        badges: [payStatusBadge(b.payment_status)],
        end: fmtRupiah(b.remaining),
        endLabel: 'Sisa',
      }));
    }
  }
}

function statCard(num, label, sub, warn = false) {
  return h('div', { class: `card stat-card${warn ? ' warn' : ''}` },
    h('div', { class: 'stat-num' }, String(num)),
    h('div', { class: 'stat-label' }, label),
    h('div', { class: 'stat-sub' }, sub),
  );
}

function bookingRow({ id, title, sub, badges, end, endLabel }) {
  return h('a', { class: 'list-item', href: `#/sewa/${id}` },
    h('div', { class: 'li-main' },
      h('div', { class: 'li-title' }, title),
      h('div', { class: 'li-sub' }, sub),
      h('div', { class: 'badges' }, badges),
    ),
    h('div', { class: 'li-end' },
      end ? h('div', { class: 'money', style: 'color:var(--amber-fg)' }, end) : null,
      endLabel ? h('div', { class: 'small muted' }, endLabel) : null,
      h('span', { class: 'li-chev', html: icon('chev', 18) }),
    ),
  );
}
