/* views/login.js — Masuk + Daftar (dua tab). Tanpa petunjuk kredensial demo
   apa pun (kontrak §3.5). Error inline Bahasa Indonesia. */

import { h } from '../ui.js';
import { friendlyError, api } from '../api.js';
import { login, register } from '../auth.js';
import { popIntendedPath } from '../api.js';
import { navigate } from '../router.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function loginView(root) {
  root.append(h('div', { class: 'auth-page' },
    h('div', { class: 'auth-top' },
      h('a', { class: 'brand', href: '#/' }, h('span', { html: authLogo() }), h('span', {}, 'BukuSewa'))),
    h('div', { class: 'card auth-card', id: 'auth-card' }),
    h('div', { class: 'auth-alt' },
      h('span', {}, 'Belum punya akun usaha? '), h('button', { id: 'alt-switch' }, 'Daftar sekarang')),
  ));

  const card = root.querySelector('#auth-card');
  const altBtn = root.querySelector('#alt-switch');
  const altText = root.querySelector('.auth-alt span');

  let mode = 'login';

  function setMode(m) {
    mode = m;
    renderForm();
    altBtn.textContent = m === 'login' ? 'Daftar sekarang' : 'Masuk di sini';
    altText.textContent = m === 'login' ? 'Belum punya akun usaha? ' : 'Sudah punya akun? ';
  }

  function field(labelText, inputEl, hint) {
    const wrap = h('div', { class: 'field' }, h('label', { for: inputEl.id }, labelText), inputEl);
    if (hint) wrap.append(h('div', { class: 'hint' }, hint));
    return wrap;
  }

  function passwordField(idName, labelText) {
    const input = h('input', { class: 'input', type: 'password', id: idName, autocomplete: mode === 'login' ? 'current-password' : 'new-password', required: true });
    const toggle = h('button', { class: 'pw-toggle', type: 'button', 'aria-label': 'Lihat kata sandi', onclick: () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      toggle.textContent = show ? 'Sembunyi' : 'Lihat';
    } }, 'Lihat');
    const wrap = h('div', { class: 'field' }, h('label', { for: idName }, labelText), h('div', { class: 'pw-wrap' }, input, toggle));
    return { wrap, input };
  }

  function renderForm() {
    card.innerHTML = '';
    const tabs = h('div', { class: 'tabs', role: 'tablist' },
      h('button', { role: 'tab', 'aria-selected': String(mode === 'login'), onclick: () => setMode('login') }, 'Masuk'),
      h('button', { role: 'tab', 'aria-selected': String(mode === 'register'), onclick: () => setMode('register') }, 'Daftar'),
    );
    const errBox = h('div', { class: 'form-error', role: 'alert' });
    const submit = h('button', { class: 'btn btn-primary btn-block', type: 'submit' }, mode === 'login' ? 'Masuk' : 'Daftar');
    const form = h('form', { novalidate: true });

    if (mode === 'login') {
      const email = h('input', { class: 'input', type: 'email', id: 'li-email', autocomplete: 'email', inputmode: 'email', required: true });
      const pass = passwordField('li-pass', 'Kata Sandi');
      form.append(
        field('Email', email),
        pass.wrap,
        submit,
      );
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errBox.classList.remove('show');
        if (!EMAIL_RE.test(email.value.trim())) return showErr('Isi email dengan benar.');
        if (!pass.input.value) return showErr('Isi kata sandi kamu.');
        submit.disabled = true; submit.textContent = 'Memproses…';
        try {
          await login(email.value.trim(), pass.input.value);
          navigate(popIntendedPath());
        } catch (err2) {
          showErr(friendlyError(err2));
          submit.disabled = false; submit.textContent = 'Masuk';
        }
      });
    } else {
      const biz = h('input', { class: 'input', type: 'text', id: 'rg-biz', autocomplete: 'organization', required: true });
      const email = h('input', { class: 'input', type: 'email', id: 'rg-email', autocomplete: 'email', inputmode: 'email', required: true });
      const pass = passwordField('rg-pass', 'Kata Sandi');
      form.append(
        field('Nama Usaha', biz, 'Contoh: Rental Tenda Makmur Jaya'),
        field('Email', email),
        pass.wrap,
        h('div', { class: 'hint', style: 'margin:-8px 0 14px' }, 'Kata sandi minimal 8 karakter.'),
        submit,
      );
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errBox.classList.remove('show');
        if (!biz.value.trim()) return showErr('Isi nama usaha kamu.');
        if (!EMAIL_RE.test(email.value.trim())) return showErr('Isi email dengan benar.');
        if (pass.input.value.length < 8) return showErr('Kata sandi minimal 8 karakter.');
        submit.disabled = true; submit.textContent = 'Membuat akun…';
        try {
          await register(biz.value.trim(), email.value.trim(), pass.input.value);
          navigate(popIntendedPath());
        } catch (err2) {
          showErr(friendlyError(err2));
          submit.disabled = false; submit.textContent = 'Daftar';
        }
      });
    }

    form.append(errBox);
    const googleSlot = h('div', { class: 'google-slot' });
    card.append(tabs, googleSlot, form);
    // Tombol Google hanya tampil bila server mengumumkan google_sso=true
    // (env GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET terisi). Tanpa itu,
    // halaman persis seperti sebelumnya.
    api.getConfig().then((cfg) => {
      if (cfg && cfg.google_sso && googleSlot.isConnected) {
        googleSlot.append(
          h('a', { class: 'btn btn-google btn-block', href: '/api/auth/google' },
            h('span', { html: googleLogo() }), 'Lanjutkan dengan Google'),
          h('div', { class: 'auth-divider' }, h('span', {}, 'atau pakai email')),
        );
      }
    }).catch(() => { /* config gagal -> tanpa tombol, login email tetap jalan */ });
  }

  function showErr(msg) {
    const errBox = card.querySelector('.form-error');
    errBox.textContent = msg;
    errBox.classList.add('show');
  }

  altBtn.addEventListener('click', () => setMode(mode === 'login' ? 'register' : 'login'));
  setMode('login');
  // Kembali dari Google dengan error: kode stabil di hash -> pesan ramah.
  const errMatch = /[?&]sso_error=([A-Z_]+)/.exec(location.hash || '');
  if (errMatch) {
    showErr(friendlyError({ code: errMatch[1] }) || 'Masuk dengan Google gagal. Coba lagi ya.');
    history.replaceState(null, '', location.pathname + location.search + '#/login');
  }
}

function authLogo() {
  return `<span class="brand-mark" style="background:rgba(255,255,255,.14)"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg></span>`;
}

function googleLogo() {
  return '<svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.7-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z"/></svg>';
}
