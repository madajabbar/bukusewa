/* views/settings.js — Pengaturan usaha (GET/PUT /api/settings), "Unduh Data
   Saya" (GET /api/export sebagai unduhan JSON), dan Keluar (POST /api/auth/logout). */

import { h, pageHead, spinnerRow, errorState, toast, confirmDialog, icon } from '../ui.js';
import { api, downloadExport, friendlyError } from '../api.js';
import { patchOwner, logout } from '../auth.js';
import { navigate, setSidebarBusinessName } from '../router.js';

const FIELDS = [
  ['business_name', 'Nama Usaha', 'Tampil di header aplikasi dan nota WA.'],
  ['owner_name', 'Nama Pemilik', null],
  ['phone', 'No. WhatsApp Usaha', 'Format bebas; nota memakai nomor rekening & QRIS di bawah.'],
  ['address', 'Alamat', null],
  ['bank_account', 'No. Rekening', 'Contoh: BCA 1234567890 a.n. Budi Santoso — tampil di nota WA.'],
  ['qris_note', 'Keterangan QRIS', 'Contoh: "Scan QRIS di warung" — tampil di nota WA.'],
];

export async function settingsView(main) {
  main.append(pageHead('Pengaturan', 'Data usaha untuk nota WhatsApp'), spinnerRow('Memuat pengaturan…'));

  let settings;
  try {
    settings = await api.getSettings();
  } catch (err) {
    main.innerHTML = '';
    main.append(pageHead('Pengaturan', ''), errorState(friendlyError(err), () => { main.innerHTML = ''; return settingsView(main); }));
    return;
  }

  main.innerHTML = '';

  const inputs = {};
  const form = h('form', { novalidate: true });
  for (const [key, label, hint] of FIELDS) {
    const input = h('input', { class: 'input', type: 'text', id: `st-${key}`, value: settings[key] || '' });
    inputs[key] = input;
    const wrap = h('div', { class: 'field' }, h('label', { for: input.id }, label), input);
    if (hint) wrap.append(h('div', { class: 'hint' }, hint));
    form.append(wrap);
  }
  const saveBtn = h('button', { class: 'btn btn-primary btn-block', type: 'submit' }, 'Simpan Pengaturan');
  form.append(saveBtn);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    saveBtn.disabled = true; saveBtn.textContent = 'Menyimpan…';
    try {
      const payload = {};
      for (const [key] of FIELDS) payload[key] = inputs[key].value.trim();
      const updated = await api.updateSettings(payload);
      if (updated && updated.business_name) {
        patchOwner({ business_name: updated.business_name });
        setSidebarBusinessName(updated.business_name);
      }
      toast('Pengaturan disimpan. Nota WA berikutnya memakai data terbaru.');
      saveBtn.textContent = 'Simpan Pengaturan';
    } catch (err) {
      toast(friendlyError(err), 'error');
    } finally {
      saveBtn.disabled = false;
    }
  });

  main.append(h('h3', { class: 'section-title' }, 'Profil Usaha'), h('div', { class: 'card' }, form));

  /* ---- Data milikmu ---- */
  const exportBtn = h('button', { class: 'btn btn-outline btn-block', onclick: async () => {
    exportBtn.disabled = true;
    const orig = exportBtn.innerHTML;
    exportBtn.innerHTML = 'Menyiapkan unduhan…';
    try {
      await downloadExport();
      toast('Unduhan dimulai. Simpan file JSON itu di tempat aman.');
    } catch (err) {
      toast(friendlyError(err), 'error');
    } finally {
      exportBtn.disabled = false;
      exportBtn.innerHTML = orig;
    }
  } }, h('span', { html: icon('download', 18) }), 'Unduh Data Saya');

  main.append(
    h('h3', { class: 'section-title' }, 'Data Milikmu'),
    h('div', { class: 'card' },
      h('p', { class: 'small muted' }, 'Seluruh data usahamu (barang, sewa, pembayaran, pengaturan) bisa kamu unduh sebagai satu file JSON. Server juga membuat salinan cadangan otomatis setiap hari.'),
      exportBtn,
    ),
  );

  /* ---- Keluar ---- */
  main.append(
    h('h3', { class: 'section-title' }, 'Sesi'),
    h('div', { class: 'card' },
      h('p', { class: 'small muted' }, 'Keluar untuk berpindah perangkat atau menjaga akunmu saat meminjam HP orang lain.'),
      h('button', { class: 'btn btn-danger-outline btn-block', onclick: async () => {
        const ok = await confirmDialog({
          title: 'Keluar dari aplikasi?',
          message: 'Sesi di perangkat ini akan berakhir. Untuk masuk lagi, kamu perlu email dan kata sandi.',
          confirmLabel: 'Ya, Keluar', danger: true,
        });
        if (!ok) return;
        await logout();
        toast('Kamu sudah keluar. Sampai jumpa!');
        navigate('#/login');
      } }, h('span', { html: icon('logout', 18) }), 'Keluar'),
    ),
  );
}
