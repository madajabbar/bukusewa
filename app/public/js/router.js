/* router.js — router hash (#/path) paling sederhana, tanpa dependensi.
   Rute aplikasi dijaga: tanpa token -> simpan layar tujuan -> #/login.
   Setelah login ulang, layar tujuan dipulihkan (PRD edge case 12). */

import { h, icon } from './ui.js';
import { getOwner, isLoggedIn } from './auth.js';

const INTENDED_KEY = 'bukusewa:intended';
let routes = [];

/* Satu-satunya titik penulisan hash (BUG-05): bangun fragmen kanonik '#/path'
   dengan TEPAT satu '#' di depan. Pemanggil boleh mengirim '/sewa/6' maupun
   '#/sewa/6' (mis. dari popIntendedPath) — duplikasi '#' di depan dibuang,
   sehingga assignment tidak pernah menghasilkan '##/...'. */
function toHashFragment(path) {
  let p = String(path == null ? '' : path).replace(/^#+/, '');
  if (!p.startsWith('/')) p = p ? '/' + p : '/';
  return '#' + p;
}

export function navigate(path) {
  location.hash = toHashFragment(path);
}

export function currentPath() {
  let hsh = location.hash || '#/';
  hsh = hsh.replace(/^#+/, '#'); // toleransi parser: '##/x' (jejak bug lama) tetap terbaca '#/x'
  if (!hsh.startsWith('#/')) hsh = '#/';
  const path = hsh.slice(1).split('?')[0];
  return path === '' ? '/' : path;
}

function matchRoute(path) {
  const segs = path.split('/').filter(Boolean);
  for (const r of routes) {
    if (r.path === '/') {
      if (segs.length === 0) return { route: r, params: {} };
      continue;
    }
    const rsegs = r.path.split('/').filter(Boolean);
    if (rsegs.length !== segs.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < rsegs.length; i++) {
      if (rsegs[i].startsWith(':')) params[rsegs[i].slice(1)] = decodeURIComponent(segs[i]);
      else if (rsegs[i] !== segs[i]) { ok = false; break; }
    }
    if (ok) return { route: r, params };
  }
  return null;
}

async function render() {
  const path = currentPath();
  const m = matchRoute(path);
  const root = document.getElementById('app');
  if (!m) { navigate('/'); return; }
  const { route, params } = m;

  if (route.auth && !isLoggedIn()) {
    sessionStorage.setItem(INTENDED_KEY, toHashFragment(location.hash || '#/'));
    if (location.hash !== '#/login') { navigate('/login'); return; }
  }
  if (route.path === '/login' && isLoggedIn()) { navigate('/dashboard'); return; }

  root.innerHTML = '';
  try {
    if (route.shell) {
      const main = buildShell(root, path);
      await route.view(main, params);
    } else {
      await route.view(root, params);
    }
  } catch (err) {
    console.error(err);
    root.innerHTML = '';
    root.append(h('div', { class: 'main', style: 'padding-top:40px' },
      h('div', { class: 'card error-state' },
        h('p', {}, 'Terjadi kesalahan saat menampilkan halaman.'),
        h('button', { class: 'btn btn-outline', onclick: () => location.reload() }, 'Muat Ulang'),
      )));
  }
  window.scrollTo(0, 0);
}

const LOGO_SVG = '<span class="brand-mark" style="width:{S}px;height:{S}px"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg></span>';

/* Shell aplikasi: sidebar desktop / bottom-nav mobile. Return: elemen konten utama. */
function buildShell(root, path) {
  const NAV = [
    { path: '/dashboard', label: 'Beranda', icon: 'home' },
    { path: '/sewa', label: 'Sewa', icon: 'calendar' },
    { path: '/inventaris', label: 'Inventaris', icon: 'box' },
    { path: '/pengaturan', label: 'Pengaturan', icon: 'gear' },
  ];
  const isActive = (p) => path === p || path.startsWith(p + '/');

  const navLinks = (cls, icSize) => NAV.map((n) =>
    h('a', { href: '#' + n.path, class: cls + (isActive(n.path) ? ' active' : ''), 'aria-current': isActive(n.path) ? 'page' : null },
      h('span', { html: icon(n.icon, icSize) }), n.label));

  const owner = getOwner();
  const sidebar = h('aside', { class: 'sidebar' },
    h('a', { href: '#/dashboard', class: 'brand', style: 'color:#fff' },
      h('span', { html: LOGO_SVG.replace('{S}', '30') }), 'BukuSewa'),
    owner && owner.business_name ? h('div', { class: 'biz-name' }, owner.business_name) : null,
    navLinks('side', 20),
    h('div', { class: 'side-note' }, 'Datamu milikmu — gratis dipakai, donasi kalau terbantu.'),
  );

  const inner = h('div', { class: 'main-inner' });
  const main = h('main', { class: 'main', id: 'main' }, inner);
  const bottom = h('nav', { class: 'bottom-nav', 'aria-label': 'Navigasi utama' }, navLinks('bn', 22));
  root.append(h('div', { class: 'shell' }, sidebar, main, bottom));
  return inner;
}

export function initRouter(r) {
  routes = r;
  window.addEventListener('hashchange', render);
  render();
}

/* BUG-07: perbarui nama usaha di header sidebar SEGERA setelah Pengaturan
   disimpan (dipanggil dari views/settings.js) — tanpa menunggu navigasi
   berikutnya yang me-render ulang shell. name kosong/falsy = hapus elemen. */
export function setSidebarBusinessName(name) {
  const sidebar = document.querySelector('.sidebar');
  if (!sidebar) return;
  let el = sidebar.querySelector('.biz-name');
  if (!name) { if (el) el.remove(); return; }
  if (!el) {
    el = h('div', { class: 'biz-name' });
    const brand = sidebar.querySelector('.brand');
    if (brand) brand.insertAdjacentElement('afterend', el);
    else sidebar.prepend(el);
  }
  el.textContent = name;
}
