/* app.js — titik masuk SPA: daftar rute, pasang router.
   Rute publik: / (landing), /login. Rute aplikasi memakai shell + auth guard. */

import { initRouter } from './router.js';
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

initRouter(routes);
