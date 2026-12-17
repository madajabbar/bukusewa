/* views/bookingForm.js — form sewa baru + ubah sewa.
   Cek ketersediaan langsung ke GET /api/availability (kontrak §6.12) setiap
   barang/tanggal/jumlah berubah (debounce). Pada mode ubah dikirim
   exclude_booking_id agar booking sendiri tidak dihitung bentrok.
   Total harga terisi otomatis = harga/hari × unit × hari (inklusif), tetap bisa diubah. */

import { h, pageHead, spinnerRow, errorState, toast } from '../ui.js';
import { api, friendlyError, ApiError } from '../api.js';
import { fmtDateRange, daysInclusive, digitsOnly, normalizePhone } from '../format.js';
import { navigate } from '../router.js';

export async function bookingFormView(main, params = {}) {
  const editingId = params.id ? Number(params.id) : null;
  main.append(pageHead(editingId ? 'Ubah Sewa' : 'Sewa Baru',
    editingId ? 'Ubah data sewa. Perubahan tanggal/jumlah dicek ulang otomatis.' : 'Catat sewa baru — sistem cek bentrok secara otomatis.'),
    spinnerRow('Menyiapkan formulir…'));

  let items;
  try {
    items = (await api.getItems()).items;
  } catch (err) {
    main.innerHTML = '';
    main.append(pageHead('Sewa Baru', ''), errorState(friendlyError(err), () => { main.innerHTML = ''; return bookingFormView(main, params); }));
    return;
  }
  if (!editingId && items.length === 0) {
    main.innerHTML = '';
    main.append(
      pageHead('Sewa Baru', ''),
      h('div', { class: 'empty-state' },
        h('h3', {}, 'Belum ada barang'),
        h('p', { class: 'small' }, 'Tambahkan dulu barang yang mau disewakan, baru buat sewa.'),
        h('a', { class: 'btn btn-primary', href: '#/inventaris' }, 'Buka Inventaris'),
      ),
    );
    return;
  }

  let editing = null;
  if (editingId) {
    try {
      editing = (await api.getBooking(editingId)).booking;
    } catch (err) {
      main.innerHTML = '';
      main.append(pageHead('Ubah Sewa', ''), errorState(friendlyError(err), () => { main.innerHTML = ''; return bookingFormView(main, params); }));
      return;
    }
  }

  main.innerHTML = '';

  /* ---- elemen form ---- */
  const itemSel = h('select', { class: 'input', id: 'bf-item' },
    h('option', { value: '' }, '— Pilih barang —'),
    items.map((it) => h('option', { value: String(it.id) },
      it.name + (it.status === 'maintenance' ? ' (sedang perawatan/rusak)' : '') + ` — stok ${it.quantity_total}`)),
  );
  const startInp = h('input', { class: 'input', type: 'date', id: 'bf-start' });
  const endInp = h('input', { class: 'input', type: 'date', id: 'bf-end' });
  const qtyInp = h('input', { class: 'input', type: 'text', inputmode: 'numeric', id: 'bf-qty' });
  const custInp = h('input', { class: 'input', type: 'text', id: 'bf-cust', autocomplete: 'name' });
  const phoneInp = h('input', { class: 'input', type: 'tel', inputmode: 'tel', id: 'bf-phone', placeholder: '0812… (opsional, untuk kirim nota WA)' });
  const totalInp = h('input', { class: 'input', type: 'text', inputmode: 'numeric', id: 'bf-total' });
  const notesInp = h('textarea', { class: 'input', id: 'bf-notes' });
  const errBox = h('div', { class: 'form-error', role: 'alert' });
  const availBox = h('div', { class: 'avail-box idle', style: 'display:none', 'aria-live': 'polite' });
  const saveBtn = h('button', { class: 'btn btn-primary btn-block', type: 'submit' }, editingId ? 'Simpan Perubahan' : 'Simpan Sewa');

  // prefill (mode ubah)
  if (editing) {
    itemSel.value = String(editing.item_id);
    startInp.value = editing.start_date;
    endInp.value = editing.end_date;
    qtyInp.value = String(editing.quantity);
    custInp.value = editing.customer_name;
    phoneInp.value = editing.customer_phone || '';
    totalInp.value = editing.total_price.toLocaleString('id-ID');
    notesInp.value = editing.notes || '';
  }

  /* total otomatis saat barang/tanggal/jumlah berubah — kecuali pengguna
     sudah mengubah total manual dalam sesi ini */
  let totalTouched = false;
  totalInp.addEventListener('input', () => { totalTouched = true; });

  function autoTotal() {
    if (totalTouched) return;
    const it = items.find((i) => String(i.id) === itemSel.value);
    const s = startInp.value, e = endInp.value;
    const q = Number(digitsOnly(qtyInp.value)) || 0;
    if (it && s && e && s <= e && q > 0) {
      const total = it.price_per_day * q * daysInclusive(s, e);
      totalInp.value = total.toLocaleString('id-ID');
    }
  }

  /* batas nyaman: end min = start */
  startInp.addEventListener('change', () => { if (startInp.value) endInp.min = startInp.value; });

  /* ---- live availability ---- */
  let seq = 0;
  let lastResult = null; // { available, available_quantity, conflicts, reason }
  async function checkAvailability() {
    const it = items.find((i) => String(i.id) === itemSel.value);
    const s = startInp.value, e = endInp.value;
    const q = Number(digitsOnly(qtyInp.value)) || 0;
    lastResult = null;
    if (!it || !s || !e || q < 1) {
      availBox.style.display = 'none';
      return;
    }
    if (s > e) {
      availBox.style.display = '';
      availBox.className = 'avail-box bad';
      availBox.innerHTML = '';
      availBox.append('Tanggal kembali tidak boleh sebelum tanggal mulai.');
      return;
    }
    const mySeq = ++seq;
    availBox.style.display = '';
    availBox.className = 'avail-box idle';
    availBox.innerHTML = '';
    availBox.append(h('span', { class: 'spinner' }), 'Memeriksa ketersediaan…');
    const query = { item_id: it.id, start_date: s, end_date: e, quantity: q };
    if (editingId) query.exclude_booking_id = editingId;
    try {
      const res = await api.getAvailability(query);
      if (mySeq !== seq) return; // hasil lama, abaikan
      lastResult = res;
      renderAvail(res, q, s, e);
    } catch (err) {
      if (mySeq !== seq) return;
      availBox.className = 'avail-box warn';
      availBox.textContent = 'Tidak bisa memeriksa ketersediaan sekarang. Simpan tetap akan dicek oleh server.';
    }
    autoTotal();
  }

  function renderAvail(res, q, s, e) {
    availBox.innerHTML = '';
    if (res.reason === 'maintenance') {
      availBox.className = 'avail-box bad';
      availBox.append('Barang ini sedang perawatan/rusak dan tidak bisa disewakan.');
    } else if (res.available) {
      availBox.className = 'avail-box ok';
      availBox.append(`Tersedia — sisa ${res.available_quantity} unit untuk ${fmtDateRange(s, e)}. Aman disimpan.`);
    } else {
      availBox.className = 'avail-box bad';
      availBox.append(h('div', {}, `Bentrok — hanya cukup untuk ${res.available_quantity} unit pada tanggal ini.`));
      if (res.conflicts && res.conflicts.length) {
        availBox.append(h('ul', {}, res.conflicts.map((c) =>
          h('li', {}, `${c.customer_name}: ${fmtDateRange(c.start_date, c.end_date)} (${c.quantity} unit)`))));
      }
    }
  }

  /* BUG-06 (pemasangan listener error-submit) kini berada SETELAH `form`
     dideklarasi & ditambahkan ke DOM — lihat setelah main.append(form).
     Blok sebelumnya sempat salah posisi (di atas `const form`) dan melempar
     ReferenceError TDZ saat render di semua resolusi (BUG-09). */

  for (const inp of [itemSel, startInp, endInp]) {
    inp.addEventListener('change', () => { autoTotal(); checkAvailability(); });
  }
  let qtyTimer;
  qtyInp.addEventListener('input', () => {
    const raw = digitsOnly(qtyInp.value).slice(0, 6);
    qtyInp.value = raw;
    clearTimeout(qtyTimer);
    qtyTimer = setTimeout(() => { autoTotal(); checkAvailability(); }, 350);
  });
  let totalTimer;
  totalInp.addEventListener('input', () => {
    clearTimeout(totalTimer);
    totalTimer = setTimeout(() => {
      const raw = digitsOnly(totalInp.value).slice(0, 12);
      totalInp.value = raw ? Number(raw).toLocaleString('id-ID') : '';
    }, 200);
  });

  function fieldOf(labelText, inputEl, hint) {
    const wrap = h('div', { class: 'field' }, h('label', { for: inputEl.id }, labelText), inputEl);
    if (hint) wrap.append(h('div', { class: 'hint' }, hint));
    return wrap;
  }

  const form = h('form', { novalidate: true },
    fieldOf('Barang', itemSel),
    fieldOf('Tanggal Mulai (ambil)', startInp),
    fieldOf('Tanggal Kembali', endInp, 'Termasuk hari terakhir. Rentang boleh mundur ke belakang untuk mencatat sewa lama.'),
    availBox,
    h('div', { class: 'field-row' },
      fieldOf('Jumlah Unit', qtyInp),
      fieldOf('Total Harga (Rp)', totalInp, 'Terisi otomatis, boleh diubah (harga nego).'),
    ),
    fieldOf('Nama Pelanggan', custInp),
    fieldOf('No. WhatsApp Pelanggan', phoneInp, 'Opsional — dipakai untuk mengirim nota via WA.'),
    fieldOf('Catatan (opsional)', notesInp),
    errBox,
    saveBtn,
    h('a', { class: 'link-btn', href: editingId ? `#/sewa/${editingId}` : '#/sewa', style: 'display:block;text-align:center;margin-top:10px' }, 'Batal'),
  );
  main.append(form);

  /* BUG-06: panel error submit yang ditolak ("Bentrok dengan sewa lain: …")
     adalah pesan kedaluwarsa begitu pengguna mengubah form — bersihkan pada
     setiap perubahan field (input/change dari semua field). Dipasang lewat
     delegasi di form. Pemanggilan checkAvailability() di catch submit TIDAK
     menembak listener ini, jadi error yang baru muncul tetap terlihat sampai
     form benar-benar diedit. */
  function clearSubmitError() {
    errBox.classList.remove('show');
    errBox.textContent = '';
  }
  form.addEventListener('input', clearSubmitError);
  form.addEventListener('change', clearSubmitError);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.classList.remove('show');
    const showErr = (msg) => { errBox.textContent = msg; errBox.classList.add('show'); errBox.scrollIntoView({ block: 'nearest' }); };

    const it = items.find((i) => String(i.id) === itemSel.value);
    const s = startInp.value, en = endInp.value;
    const q = Number(digitsOnly(qtyInp.value));
    const total = Number(digitsOnly(totalInp.value));
    if (!it) return showErr('Pilih barang yang mau disewakan.');
    if (!s || !en) return showErr('Isi tanggal mulai dan tanggal kembali.');
    if (s > en) return showErr('Tanggal kembali tidak boleh sebelum tanggal mulai.');
    if (!q || q < 1) return showErr('Jumlah unit minimal 1.');
    if (!custInp.value.trim()) return showErr('Isi nama pelanggan.');
    if (!Number.isInteger(total) || total < 0) return showErr('Isi total harga (boleh 0).');

    const phone = phoneInp.value.trim() ? normalizePhone(phoneInp.value.trim()) : null;
    if (phoneInp.value.trim() && (phone.length < 9 || !/^\d+$/.test(phone))) return showErr('Nomor WhatsApp tidak valid. Contoh: 081234567890.');

    /* POST: field opsional DIBIARKAN hilang bila kosong (bukan null).
       PUT (mode ubah): null dikirim eksplisit untuk membersihkan field
       (kolom TEXT nullable di kontrak §4). */
    const payload = {
      item_id: it.id,
      customer_name: custInp.value.trim(),
      start_date: s,
      end_date: en,
      quantity: q,
      total_price: total,
    };
    const phoneVal = phone;
    const notesVal = notesInp.value.trim() || null;
    if (phoneVal !== null) payload.customer_phone = phoneVal;
    if (notesVal !== null) payload.notes = notesVal;
    if (editingId) {
      payload.customer_phone = phoneVal; // null = bersihkan nomor
      payload.notes = notesVal;          // null = bersihkan catatan
    }

    saveBtn.disabled = true;
    saveBtn.textContent = 'Menyimpan…';
    try {
      if (editingId) {
        await api.updateBooking(editingId, payload);
        toast('Perubahan sewa disimpan.');
        navigate(`#/sewa/${editingId}`);
      } else {
        const created = await api.createBooking(payload);
        toast('Sewa tersimpan. Status bayar: Belum bayar.');
        navigate(`#/sewa/${created.id}`);
      }
    } catch (err) {
      saveBtn.disabled = false;
      saveBtn.textContent = editingId ? 'Simpan Perubahan' : 'Simpan Sewa';
      if (err instanceof ApiError && err.code === 'BOOKING_CONFLICT' && err.extra && err.extra.length) {
        showErr('Bentrok dengan sewa lain: ' + err.extra.map((c) => `${c.customer_name} (${fmtDateRange(c.start_date, c.end_date)})`).join('; '));
      } else {
        showErr(friendlyError(err));
      }
      checkAvailability();
    }
  });

  // pemicu cek pertama bila prefill lengkap (mode ubah)
  if (editing) checkAvailability();
}
