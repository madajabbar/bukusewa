/* auth.js — sesi pemilik: login / daftar / keluar + profil owner di localStorage.
   Token sendiri dikelola api.js (Bearer). TIDAK ADA petunjuk kredensial demo
   di layar mana pun (kontrak §3.5). */

import { api, setToken, clearToken, getToken } from './api.js';

const OWNER_KEY = 'bukusewa:owner';

export function getOwner() {
  try { return JSON.parse(localStorage.getItem(OWNER_KEY)); } catch (e) { return null; }
}
function setOwner(o) {
  if (o) localStorage.setItem(OWNER_KEY, JSON.stringify(o));
  else localStorage.removeItem(OWNER_KEY);
}
export function isLoggedIn() { return !!getToken(); }

export async function login(email, password) {
  const res = await api.login({ email, password });
  setToken(res.token);
  setOwner(res.owner);
  return res.owner;
}

export async function register(businessName, email, password) {
  const res = await api.register({ business_name: businessName, email, password });
  setToken(res.token);
  setOwner(res.owner);
  return res.owner;
}

/* Selesaikan login Google: callback server mengarahkan ke #/login?sso=1
   dengan cookie HttpOnly sekali pakai; tukar di sini jadi sesi normal.
   Token tidak pernah lewat URL. */
export async function completeGoogleSso() {
  const res = await api.googleExchange();
  setToken(res.token);
  setOwner(res.owner);
  return res.owner;
}

export async function logout() {
  try { await api.logout(); } catch (e) { /* idempotent di sisi klien */ }
  clearToken();
  setOwner(null);
}

/* Sinkronkan nama usaha di header setelah Pengaturan disimpan. */
export function patchOwner(patch) {
  const o = getOwner() || {};
  setOwner({ ...o, ...patch });
}
