/* app.js — titik masuk SPA: daftar rute, pasang router.
   Rute publik: / (landing), /login. Rute aplikasi memakai shell + auth guard. */

import { initRouter, navigate } from './router.js';
import { completeGoogleSso } from './auth.js';
import { popIntendedPath } from './api.js';
import { landingView } from './views/landing.js';
import { loginView } from './views/login.js';
import { dashboardView } from './views/dashboard.js';
import { inventoryView } from './views/inventory.js';
import { bookingsView } from './views/bookings.js';
import { bookingFormView } from './views/bookingForm.js';
import { bookingDetailView } from './views/bookingDetail.js';
import { settingsView } from './views/settings.js';

const routes = [
  { path: '/', view: landingView },
  { path: '/login', view: loginView },
  { path: '/dashboard', view: dashboardView, shell: true, auth: true },
  { path: '/inventaris', view: inventoryView, shell: true, auth: true },
  { path: '/sewa', view: bookingsView, shell: true, auth: true },
  { path: '/sewa/baru', view: bookingFormView, shell: true, auth: true },
  { path: '/sewa/:id', view: bookingDetailView, shell: true, auth: true },
  { path: '/sewa/:id/ubah', view: bookingFormView, shell: true, auth: true },
  { path: '/pengaturan', view: settingsView, shell: true, auth: true },
];

/* Kembali dari callback Google (#/login?sso=1): tukar cookie sekali pakai
   jadi sesi SEBELUM router jalan, supaya token lama (kalau ada) tidak
   mengarahkan ke dashboard akun yang salah. Gagal -> tetap ke login dengan
   pesan error di hash. */
async function boot() {
  const hash = location.hash || '';
  if (hash.startsWith('#/login?sso=1')) {
    try {
      await completeGoogleSso();
      history.replaceState(null, '', location.pathname + location.search);
      navigate(popIntendedPath());
    } catch (e) {
      history.replaceState(null, '', location.pathname + location.search + '#/login?sso_error=GOOGLE_AUTH_FAILED');
    }
  }
  initRouter(routes);
}

boot();
