/* views/inventory.js — daftar barang (GET /api/items) + modal tambah/ubah
   (POST/PUT) + hapus (DELETE). Status Disewa dikelola server — tidak pernah
   dikirim dari klien (kontrak §6.6). */

import { h, pageHead, skeletonCards, emptyState, errorState, toast, openModal, confirmDialog, itemStatusBadge, icon } from '../ui.js';
import { api, friendlyError } from '../api.js';
import { fmtRupiah, digitsOnly } from '../format.js';

const STATUS_FILTERS = [
  ['', 'Semua'],
  ['available', 'Tersedia'],
  ['rented_out', 'Disewa'],
  ['maintenance', 'Perawatan'],
];

export async function inventoryView(main) {
  /* muat ulang seluruh layar (hindari konten ganda setelah aksi) */
  const rerender = () => { main.innerHTML = ''; inventoryView(main); };
  main.append(
    pageHead('Inventaris', 'Semua barang yang kamu sewakan',
      h('button', { class: 'btn btn-primary btn-sm', onclick: () => itemForm(null, rerender) },
        h('span', { html: icon('plus', 18) }), 'Tambah Barang')),
    filterBar(main),
    skeletonCards(4),
  );
  await loadList(main);
}

function filterBar(main) {
  const state = { status: '', q: '' };
  const sel = h('select', { class: 'input', 'aria-label': 'Filter status barang' },
    STATUS_FILTERS.map(([v, l]) => h('option', { value: v }, l)));
  sel.value = '';
  sel.addEventListener('change', () => { state.status = sel.value; loadList(main, state); });
  const search = h('input', { class: 'input', type: 'search', placeholder: 'Cari nama barang…', 'aria-label': 'Cari nama barang' });
  let t;
  search.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => { state.q = search.value.trim(); loadList(main, state); }, 300);
  });
  return h('div', { class: 'filter-bar' },
    h('div', { class: 'search-wrap' }, h('span', { html: icon('search', 18) }), search),
    sel,
  );
}

async function loadList(main, filter = { status: '', q: '' }) {
  const listHost = main.querySelector('#inv-list');
  if (!listHost) {
    main.querySelectorAll('.list-item, .empty-state, .card').forEach((el) => { if (!el.classList.contains('filter-bar')) el.remove(); });
  }
  const host = listHost || afterFilters(main);
  host.innerHTML = '';
  host.append(skeletonCards(3));

  let items;
  try {
    items = (await api.getItems({ status: filter.status, q: filter.q })).items;
  } catch (err) {
    host.innerHTML = '';
    host.append(errorState(friendlyError(err), () => loadList(main, filter)));
    return;
  }

  host.innerHTML = '';
  if (items.length === 0) {
    host.append(emptyState({
      title: filter.q || filter.status ? 'Tidak ada barang yang cocok' : 'Belum ada barang tercatat',
      message: filter.q || filter.status
        ? 'Coba ubah kata kunci atau filter status.'
        : 'Mulai dengan mencatat barang pertama kamu, misalnya tenda atau kursi.',
      actionLabel: filter.q || filter.status ? null : '+ Tambah Barang',
      onAction: () => itemForm(null, () => loadList(main, filter)),
      icon: 'box',
    }));
    return;
  }
  for (const it of items) host.append(itemCard(it, () => loadList(main, filter)));
}

function afterFilters(main) {
  const host = h('div', { id: 'inv-list' });
  main.append(host);
  return host;
}

function itemCard(it, refresh) {
  return h('div', { class: 'card item-card' },
    h('div', { class: 'ic-main' },
      h('div', { class: 'ic-name' }, it.name),
      h('div', { class: 'ic-meta' }, `Stok ${it.quantity_total} unit — ${fmtRupiah(it.price_per_day)}/hari`),
      h('div', { class: 'badges' }, itemStatusBadge(it.status)),
      it.notes ? h('div', { class: 'ic-notes' }, it.notes) : null,
      h('div', { class: 'ic-actions' },
        h('button', { class: 'btn btn-outline btn-sm', onclick: () => itemForm(it, refresh) }, 'Ubah'),
        h('button', { class: 'btn btn-danger-outline btn-sm', onclick: () => removeItem(it, refresh) }, 'Hapus'),
      ),
    ),
  );
}

async function removeItem(it, refresh) {
  const ok = await confirmDialog({
    title: 'Hapus barang?',
    message: `"${it.name}" akan dihapus dari inventaris. Riwayat sewa lama tetap aman (nama barang tersimpan sebagai salinan).`,
    confirmLabel: 'Ya, Hapus', danger: true,
  });
  if (!ok) return;
  try {
    await api.deleteItem(it.id);
    toast('Barang dihapus.');
    refresh();
  } catch (err) {
    toast(friendlyError(err), 'error');
  }
}

/* ---------- Form tambah/ubah (modal) ---------- */
function itemForm(item, refresh) {
  const isEdit = !!item;
  const titleEl = h('h3', {}, isEdit ? 'Ubah Barang' : 'Tambah Barang');
  const { close, body } = openModal({ titleEl });

  const name = h('input', { class: 'input', id: 'f-name', type: 'text', value: item ? item.name : '', required: true });
  const qty = h('input', { class: 'input', id: 'f-qty', type: 'text', inputmode: 'numeric', value: item ? String(item.quantity_total) : '' });
  const price = h('input', { class: 'input', id: 'f-price', type: 'text', inputmode: 'numeric', value: item ? String(item.price_per_day) : '' });
  const notes = h('textarea', { class: 'input', id: 'f-notes' }, item && item.notes ? item.notes : '');

  /* rented_out TIDAK ditawarkan: dikelola otomatis oleh server.
     Bila barang sedang disewa, tampilkan sebagai pilihan nonaktif. */
  let statusSel = null;
  let statusVal = 'available';
  if (isEdit) {
    statusVal = item.status === 'maintenance' ? 'maintenance' : 'available';
    statusSel = h('select', { class: 'input', id: 'f-status' },
      h('option', { value: 'available' }, 'Tersedia'),
      h('option', { value: 'maintenance' }, 'Perawatan / Rusak'),
      item.status === 'rented_out' ? h('option', { value: 'rented_out', disabled: true, selected: true }, 'Disewa (otomatis)') : null,
    );
    statusSel.value = statusVal;
    if (item.status === 'rented_out') statusSel.value = 'rented_out';
  }

  const errBox = h('div', { class: 'form-error', role: 'alert' });
  const save = h('button', { class: 'btn btn-primary', type: 'submit' }, 'Simpan');
  const cancel = h('button', { class: 'btn btn-outline', type: 'button', onclick: () => close() }, 'Batal');

  // format ribuan sederhana saat mengetik
  for (const inp of [qty, price]) {
    inp.addEventListener('input', () => {
      const raw = digitsOnly(inp.value).slice(0, 9);
      inp.value = raw ? Number(raw).toLocaleString('id-ID') : '';
    });
  }

  const form = h('form', { novalidate: true },
    fieldOf('Nama Barang', name),
    h('div', { class: 'field-row' },
      fieldOf('Jumlah (stok)', qty),
      fieldOf('Harga sewa / hari (Rp)', price),
    ),
    statusSel ? fieldOf('Status', statusSel, 'Disewa diatur otomatis oleh sistem saat barang keluar.') : null,
    fieldOf('Catatan (opsional)', notes),
    errBox,
    h('div', { class: 'modal-actions' }, cancel, save),
  );
  body.append(form);
  name.focus();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.classList.remove('show');
    const qv = digitsOnly(qty.value);
    const pv = digitsOnly(price.value);
    if (!name.value.trim()) return showErr('Isi nama barang.');
    if (!qv || Number(qv) < 1) return showErr('Jumlah stok minimal 1.');
    if (pv === '' || Number(pv) < 0) return showErr('Isi harga sewa per hari (0 atau lebih).');

    /* POST: notes opsional dihilangkan bila kosong; PUT: null = bersihkan. */
    const payload = {
      name: name.value.trim(),
      quantity_total: Number(qv),
      price_per_day: Number(pv),
    };
    const notesVal = notes.value.trim() || null;
    save.disabled = true; save.textContent = 'Menyimpan…';
    try {
      if (isEdit) {
        payload.notes = notesVal; // null menghapus catatan lama
        if (statusSel && (statusSel.value === 'available' || statusSel.value === 'maintenance')) payload.status = statusSel.value;
        await api.updateItem(item.id, payload);
        toast('Perubahan barang disimpan.');
      } else {
        if (notesVal !== null) payload.notes = notesVal;
        await api.createItem(payload);
        toast('Barang baru tersimpan. Statusnya: Tersedia.');
      }
      close();
      refresh();
    } catch (err) {
      save.disabled = false; save.textContent = 'Simpan';
      showErr(friendlyError(err));
    }
  });

  function showErr(msg) {
    errBox.textContent = msg;
    errBox.classList.add('show');
  }
}

function fieldOf(labelText, inputEl, hint) {
  const wrap = h('div', { class: 'field' }, h('label', { for: inputEl.id }, labelText), inputEl);
  if (hint) wrap.append(h('div', { class: 'hint' }, hint));
  return wrap;
}
