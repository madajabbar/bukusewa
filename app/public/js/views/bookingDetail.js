/* views/bookingDetail.js — detail sewa + tagihan: ringkasan bayar, riwayat
   pembayaran (void dengan konfirmasi), catat pembayaran (kontrak §6.13),
   transisi status (kontrak §4/§6.11), dan "Kirim via WA" (kontrak §8.8). */

import { h, pageHead, spinnerRow, errorState, toast, openModal, confirmDialog, bookingStatusBadge, payStatusBadge, METHOD_LABELS, icon } from '../ui.js';
import { api, friendlyError } from '../api.js';
import { fmtRupiah, fmtDateRange, fmtDateTime, normalizePhone, digitsOnly } from '../format.js';
import { navigate } from '../router.js';

export async function bookingDetailView(main, params) {
  const idNum = Number(params.id);
  if (!Number.isInteger(idNum)) { main.append(pageHead('Detail Sewa', '')); main.append(errorState('Sewa tidak ditemukan.', () => { navigate('/sewa'); })); return; }

  main.append(
    h('div', { class: 'back-row' }, h('a', { href: '#/sewa' }, h('span', { html: icon('back', 18) }), 'Daftar Sewa')),
    spinnerRow('Memuat sewa…'),
  );

  let detail;
  try {
    detail = await api.getBooking(idNum);
  } catch (err) {
    main.innerHTML = '';
    main.append(
      h('div', { class: 'back-row' }, h('a', { href: '#/sewa' }, h('span', { html: icon('back', 18) }), 'Daftar Sewa')),
      errorState(friendlyError(err), () => { main.innerHTML = ''; return bookingDetailView(main, params); }),
    );
    return;
  }

  main.innerHTML = '';
  const b = detail.booking;
  const paid = detail.total_paid;
  const remaining = detail.remaining;
  /* muat ulang seluruh layar setelah aksi (hindari konten ganda) */
  const rerender = () => { main.innerHTML = ''; bookingDetailView(main, params); };

  main.append(
    h('div', { class: 'back-row' }, h('a', { href: '#/sewa' }, h('span', { html: icon('back', 18) }), 'Daftar Sewa')),
    pageHead(b.customer_name, `${b.item_name} × ${b.quantity}`),
    h('div', { class: 'badges', style: 'margin:-6px 0 14px' },
      bookingStatusBadge(b.status), payStatusBadge(b.payment_status)),
  );

  /* ---- Detail data sewa ---- */
  main.append(h('div', { class: 'card detail-grid' },
    dgRow('Barang', `${b.item_name} × ${b.quantity}`),
    dgRow('Tanggal Sewa', fmtDateRange(b.start_date, b.end_date)),
    dgRow('Total Harga', fmtRupiah(b.total_price)),
    dgRow('No. WA Pelanggan', b.customer_phone ? b.customer_phone : '—'),
    b.notes ? dgRow('Catatan', b.notes) : null,
    dgRow('Dibuat', fmtDateTime(b.created_at)),
  ));

  /* ---- Tagihan ---- */
  main.append(h('h3', { class: 'section-title' }, 'Tagihan'));
  main.append(h('div', { class: 'card bill-box' },
    h('div', { class: 'bill-row' }, h('span', {}, 'Total tagihan'), h('b', {}, fmtRupiah(b.total_price))),
    h('div', { class: 'bill-row' }, h('span', {}, 'Sudah dibayar'), h('b', {}, fmtRupiah(paid))),
    h('div', { class: 'bill-row bill-total' },
      h('span', {}, remaining > 0 ? 'Sisa harus dibayar' : 'Lunas'),
      h('span', { class: remaining > 0 ? 'bill-remaining' : '' }, fmtRupiah(remaining))),
  ));

  /* ---- Riwayat pembayaran ---- */
  main.append(h('h3', { class: 'section-title' }, 'Riwayat Pembayaran'));
  if (!detail.payments || detail.payments.length === 0) {
    main.append(h('div', { class: 'empty-state' },
      h('h3', {}, 'Belum ada pembayaran'),
      h('p', { class: 'small' }, 'Catat DP atau pelunasan lewat tombol "+ Catat Pembayaran".'),
    ));
  } else {
    const cardList = h('div', { class: 'card' });
    for (const p of detail.payments) {
      cardList.append(h('div', { class: 'pay-row' },
        h('div', { class: 'pr-main' },
          h('div', { class: 'pr-amount' }, fmtRupiah(p.amount)),
          h('div', { class: 'pr-meta' }, `${METHOD_LABELS[p.method] || p.method} — ${fmtDateTime(p.paid_at)}`),
          p.note ? h('div', { class: 'pr-meta' }, p.note) : null,
        ),
        h('button', { class: 'btn btn-danger-outline btn-sm', 'aria-label': `Hapus pembayaran ${fmtRupiah(p.amount)}`, onclick: () => voidPayment(idNum, p, rerender) }, 'Hapus'),
      ));
    }
    main.append(cardList);
  }

  /* ---- Aksi ---- */
  const actions = h('div', { class: 'action-grid' });

  actions.append(
    h('button', { class: 'btn btn-primary', onclick: () => paymentModal(idNum, b, remaining, rerender) },
      h('span', { html: icon('plus', 18) }), 'Catat Pembayaran'),
    h('button', { class: 'btn btn-wa', onclick: () => waModal(b, remaining) },
      h('span', { html: icon('wa', 18) }), 'Kirim via WA'),
  );
  if (b.status === 'booked') {
    actions.append(
      h('button', { class: 'btn btn-outline', onclick: withLoading2('Menandai…', async () => {
        const ok = await confirmDialog({
          title: 'Barang sudah kembali?',
          message: `Sewa ${b.customer_name} akan ditandai selesai dan status barang diperbarui otomatis.`,
          confirmLabel: 'Ya, Sudah Kembali',
        });
        if (!ok) return;
        try {
          await api.updateBooking(idNum, { status: 'returned' });
          toast('Sewa ditandai selesai. Terima kasih!');
          rerender();
        } catch (err) { toast(friendlyError(err), 'error'); }
      }) }, 'Barang Sudah Kembali'),
      h('button', { class: 'btn btn-danger-outline', onclick: async () => {
        const ok = await confirmDialog({
          title: 'Batalkan sewa ini?',
          message: `Sewa ${b.customer_name} (${fmtDateRange(b.start_date, b.end_date)}) akan dibatalkan dan tanggalnya langsung tersedia untuk pelanggan lain. Riwayat pembayaran tetap tersimpan.`,
          confirmLabel: 'Ya, Batalkan', danger: true,
        });
        if (!ok) return;
        try {
          await api.updateBooking(idNum, { status: 'cancelled' });
          toast('Sewa dibatalkan. Tanggal sudah bebas dibooking lagi.');
          rerender();
        } catch (err) { toast(friendlyError(err), 'error'); }
      } }, 'Batalkan Sewa'),
    );
  } else if (b.status === 'cancelled' || b.status === 'returned') {
    actions.append(
      h('button', { class: 'btn btn-outline', style: 'grid-column:1/-1', onclick: async () => {
        const ok = await confirmDialog({
          title: 'Aktifkan lagi sewa ini?',
          message: 'Status kembali menjadi Disewa. Sistem akan mengecek ulang ketersediaan barang pada tanggal itu — bila bentrok, penolakan ditampilkan.',
          confirmLabel: 'Ya, Aktifkan Lagi',
        });
        if (!ok) return;
        try {
          await api.updateBooking(idNum, { status: 'booked' });
          toast('Sewa diaktifkan kembali.');
          rerender();
        } catch (err) {
          if (err.code === 'BOOKING_CONFLICT' && err.extra && err.extra.length) {
            toast('Tidak bisa: bentrok dengan ' + err.extra.map((c) => `${c.customer_name} (${fmtDateRange(c.start_date, c.end_date)})`).join('; '), 'error', 6000);
          } else {
            toast(friendlyError(err), 'error');
          }
        }
      } }, b.status === 'cancelled' ? 'Aktifkan Lagi (Cek Bentrok)' : 'Tandai Disewa Lagi (Cek Bentrok)'),
    );
  }
  actions.append(
    h('a', { class: 'btn btn-outline', href: `#/sewa/${idNum}/ubah` }, h('span', { html: icon('edit', 18) }), 'Ubah Sewa'),
  );
  main.append(h('h3', { class: 'section-title' }, 'Aksi'), actions);
}

function dgRow(k, v) {
  return h('div', { class: 'dg-row' }, h('span', { class: 'dg-k' }, k), h('span', { class: 'dg-v' }, v));
}

/* wrapper kecil: withLoading membutuhkan elemen tombol; di sini tombol dibuat dulu */
function withLoading2(busyText, fn) {
  return async function handler(ev) {
    const btn = ev.currentTarget;
    if (btn.disabled) return;
    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = busyText;
    try { await fn(); } finally { btn.disabled = false; btn.innerHTML = orig; }
  };
}

/* ---------- Modal catat pembayaran (§6.13: amount, method, note) ---------- */
function paymentModal(bookingId, booking, remaining, refresh) {
  const titleEl = h('h3', {}, 'Catat Pembayaran');
  const { close, body } = openModal({ titleEl });

  const suggested = remaining > 0 ? remaining : booking.total_price;
  const amount = h('input', { class: 'input', type: 'text', inputmode: 'numeric', value: suggested ? suggested.toLocaleString('id-ID') : '' });
  const errBox = h('div', { class: 'form-error', role: 'alert' });

  const methods = [
    ['tunai', 'Tunai'], ['transfer', 'Transfer'], ['qris', 'QRIS'],
  ];
  let method = 'tunai';
  const segWrap = h('div', { class: 'field' }, h('label', {}, 'Metode Bayar'),
    h('div', { class: 'tabs', role: 'radiogroup', 'aria-label': 'Metode bayar' },
      methods.map(([v, l]) => h('button', {
        type: 'button', role: 'radio', 'aria-checked': String(v === method),
        onclick: (e) => {
          method = v;
          segWrap.querySelectorAll('[role="radio"]').forEach((x) => x.setAttribute('aria-checked', String(x.textContent === l)));
        },
      }, l)),
    ));
  // set radio awal
  segWrap.querySelectorAll('[role="radio"]').forEach((x) => x.setAttribute('aria-checked', String(x.textContent === 'Tunai')));

  const note = h('input', { class: 'input', type: 'text', placeholder: 'mis. DP 50%, pelunasan…' });

  amount.addEventListener('input', () => {
    const raw = digitsOnly(amount.value).slice(0, 12);
    amount.value = raw ? Number(raw).toLocaleString('id-ID') : '';
  });

  const save = h('button', { class: 'btn btn-primary', type: 'submit' }, 'Simpan Pembayaran');
  const cancel = h('button', { class: 'btn btn-outline', type: 'button', onclick: () => close() }, 'Batal');
  const info = remaining > 0
    ? h('div', { class: 'hint', style: 'margin:-6px 0 14px' }, `Sisa tagihan saat ini: ${fmtRupiah(remaining)}. Melebihi total juga boleh (mis. tip/uang jasa).`)
    : h('div', { class: 'hint', style: 'margin:-6px 0 14px' }, 'Tagihan sudah lunas. Pembayaran tambahan tetap bisa dicatat.');
  const form = h('form', { novalidate: true },
    fieldOf('Nominal (Rp)', amount),
    segWrap,
    fieldOf('Keterangan (opsional)', note),
    info,
    errBox,
    h('div', { class: 'modal-actions' }, cancel, save),
  );
  body.append(form);
  amount.focus();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.classList.remove('show');
    const amt = Number(digitsOnly(amount.value));
    if (!amt || amt <= 0) { errBox.textContent = 'Nominal harus lebih dari 0.'; errBox.classList.add('show'); return; }
    save.disabled = true; save.textContent = 'Menyimpan…';
    try {
      const payload = { amount: amt, method };
      if (note.value.trim()) payload.note = note.value.trim();
      const res = await api.createPayment(bookingId, payload);
      toast(`Pembayaran tersimpan. Status bayar: ${res.booking.payment_status === 'lunas' ? 'Lunas' : res.booking.payment_status === 'dp' ? 'DP' : 'Belum bayar'}.`);
      close();
      refresh();
    } catch (err) {
      save.disabled = false; save.textContent = 'Simpan Pembayaran';
      errBox.textContent = friendlyError(err);
      errBox.classList.add('show');
    }
  });
}

function fieldOf(labelText, inputEl, hint) {
  const wrap = h('div', { class: 'field' }, h('label', { for: inputEl.id || null }, labelText), inputEl);
  if (hint) wrap.append(h('div', { class: 'hint' }, hint));
  return wrap;
}

/* ---------- Void pembayaran (§6.14) ---------- */
async function voidPayment(bookingId, payment, rerender) {
  const ok = await confirmDialog({
    title: 'Hapus pencatatan ini?',
    message: `Pembayaran ${fmtRupiah(payment.amount)} (${METHOD_LABELS[payment.method] || payment.method}) akan dihapus dan status bayar dihitung ulang otomatis. Tindakan ini tidak bisa dibatalkan.`,
    confirmLabel: 'Ya, Hapus', danger: true,
  });
  if (!ok) return;
  try {
    await api.deletePayment(bookingId, payment.id);
    toast('Pencatatan pembayaran dihapus. Status bayar diperbarui.');
    rerender();
  } catch (err) {
    toast(friendlyError(err), 'error');
  }
}

/* ---------- Kirim via WA (§8.8) ---------- */
async function waModal(b, remaining) {
  let settings;
  try {
    settings = await api.getSettings();
  } catch (err) {
    settings = { business_name: '', bank_account: '', qris_note: '' };
  }

  const paid = b.total_price - remaining;
  const biz = settings.business_name || 'BukuSewa';
  const lines = [
    `*${biz}*`,
    'Nota Sewa',
    '',
    `Pelanggan: ${b.customer_name}`,
    `Barang: ${b.item_name} × ${b.quantity}`,
    `Tanggal sewa: ${fmtDateRange(b.start_date, b.end_date)}`,
    '',
    `Total: ${fmtRupiah(b.total_price)}`,
    `Sudah dibayar: ${fmtRupiah(paid)}`,
    `Sisa: ${fmtRupiah(remaining)}`,
  ];
  if (settings.bank_account) lines.push('', `Pembayaran: ${settings.bank_account}`);
  if (settings.qris_note) lines.push(settings.qris_note);
  lines.push('', 'Nota oleh BukuSewa');
  const message = lines.join('\n');

  const titleEl = h('h3', {}, 'Kirim Nota via WhatsApp');
  const { close, body } = openModal({ titleEl });

  const phoneInputWrap = h('div', { class: 'field', style: 'display:none' },
    h('label', { for: 'wa-phone' }, 'No. WhatsApp Pelanggan'),
    h('input', { class: 'input', type: 'tel', inputmode: 'tel', id: 'wa-phone', placeholder: '081234567890' }),
    h('div', { class: 'hint' }, 'Nomor otomatis diubah ke format 62…'),
  );
  const phoneHint = h('div', { class: 'hint', style: 'margin:6px 0 0' });
  const preview = h('div', { class: 'wa-preview', 'aria-label': 'Pratinjau pesan' }, message);

  body.append(
    h('p', { class: 'small muted', style: 'margin-top:0' }, 'Periksa isi nota, lalu buka WhatsApp:'),
    preview,
    phoneInputWrap,
    phoneHint,
    h('div', { class: 'modal-actions' },
      h('button', { class: 'btn btn-outline', onclick: () => close() }, 'Tutup'),
      h('button', { class: 'btn btn-wa', id: 'wa-open' }, h('span', { html: icon('wa', 18) }), 'Buka WhatsApp'),
    ),
  );

  function updatePhoneUi() {
    const val = b.customer_phone || '';
    phoneHint.textContent = val ? `Nomor pelanggan: ${val}` : '';
    phoneInputWrap.style.display = val ? 'none' : '';
  }
  updatePhoneUi();

  body.querySelector('#wa-open').addEventListener('click', () => {
    let phone = b.customer_phone || '';
    if (!phone) {
      const raw = body.querySelector('#wa-phone').value.trim();
      if (!raw) { toast('Isi nomor WhatsApp pelanggan dulu ya.', 'error'); return; }
      phone = normalizePhone(raw);
      if (phone.length < 9) { toast('Nomor tidak valid. Contoh: 081234567890.', 'error'); return; }
      b.customer_phone = phone; // dipakai ulang bila modal dibuka lagi
      updatePhoneUi();
    }
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener');
    close();
  });
}
