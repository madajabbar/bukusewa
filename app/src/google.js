'use strict';
// Google SSO (IOFI-20261219-SSO) — dormant unless BOTH GOOGLE_CLIENT_ID and
// GOOGLE_CLIENT_SECRET are set in the environment. The secret is read from
// env only, never sent to the frontend, never logged.
//
// Flow:
//   GET  /api/auth/google           -> 302 to accounts.google.com with a
//                                      one-time anti-CSRF `state` (only its
//                                      SHA-256 hash is stored, consumed
//                                      atomically in the callback).
//   GET  /api/auth/google/callback  -> exchange code, fetch userinfo, REQUIRE
//                                      email_verified === true, resolve/link
//                                      the owner, then set an HttpOnly
//                                      one-time exchange cookie and redirect
//                                      to the SPA. The BukuSewa session token
//                                      is NEVER put in a URL (URLs end up in
//                                      logs/history).
//   POST /api/auth/google/exchange  -> SPA presents the cookie; server
//                                      consumes the code atomically, creates
//                                      the normal session and returns
//                                      { token, owner } exactly like password
//                                      login. Cookie is cleared either way.

const crypto = require('node:crypto');
const { db, tx } = require('./db');
const { ApiError } = require('./errors');
const { createSession, ownerPublic, seedOwnerDefaults } = require('./auth');
const { nowISO } = require('./tz');
const { isEmail } = require('./validate');

const STATE_TTL_MS = 10 * 60 * 1000;
const EXCHANGE_TTL_MS = 5 * 60 * 1000;
const EXCHANGE_COOKIE = 'bukusewa_sso_exchange';

function googleConfigured() {
  return Boolean(
    (process.env.GOOGLE_CLIENT_ID || '').trim() &&
    (process.env.GOOGLE_CLIENT_SECRET || '').trim()
  );
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

// redirect_uri: explicit env wins; otherwise derive from the request origin
// (Vercel sets x-forwarded-proto/host). Production value is
// https://bukusewa.akusedang.online/api/auth/google/callback
function redirectUri(req) {
  const fromEnv = (process.env.GOOGLE_REDIRECT_URI || '').trim();
  if (fromEnv) {
    try {
      const parsed = new URL(fromEnv);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href;
    } catch { /* invalid env -> fall through to origin derivation */ }
  }
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
    .split(',')[0].trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0].trim();
  return `${proto}://${host}/api/auth/google/callback`;
}

async function createState() {
  const state = crypto.randomBytes(32).toString('hex');
  await db.query('INSERT INTO oauth_states (state_hash, created_at) VALUES (?, ?)', [
    sha256(state), nowISO(),
  ]);
  return state;
}

// Atomic one-time consume: the row is deleted as it is read, so the same
// state can never be accepted twice, even in parallel callbacks.
async function consumeState(state) {
  if (!state || typeof state !== 'string') return false;
  const row = await db.one(
    'DELETE FROM oauth_states WHERE state_hash = ? RETURNING created_at',
    [sha256(state)]
  );
  if (!row) return false;
  return Date.now() - Date.parse(row.created_at) <= STATE_TTL_MS;
}

function buildAuthUrl(req, state) {
  const params = new URLSearchParams({
    client_id: (process.env.GOOGLE_CLIENT_ID || '').trim(),
    redirect_uri: redirectUri(req),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

// Exchange the authorization code and fetch the verified profile. Any Google
// failure becomes a generic GOOGLE_AUTH_FAILED (no provider detail leaks).
async function fetchGoogleProfile(code, uri) {
  let tokenRes;
  try {
    tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: (process.env.GOOGLE_CLIENT_ID || '').trim(),
        client_secret: (process.env.GOOGLE_CLIENT_SECRET || '').trim(),
        redirect_uri: uri,
        grant_type: 'authorization_code',
      }),
    });
  } catch {
    throw new ApiError(502, 'GOOGLE_AUTH_FAILED', 'Google sign-in failed');
  }
  if (!tokenRes.ok) throw new ApiError(502, 'GOOGLE_AUTH_FAILED', 'Google sign-in failed');
  const tokenJson = await tokenRes.json().catch(() => null);
  if (!tokenJson || !tokenJson.access_token) {
    throw new ApiError(502, 'GOOGLE_AUTH_FAILED', 'Google sign-in failed');
  }

  let infoRes;
  try {
    infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
  } catch {
    throw new ApiError(502, 'GOOGLE_AUTH_FAILED', 'Google sign-in failed');
  }
  if (!infoRes.ok) throw new ApiError(502, 'GOOGLE_AUTH_FAILED', 'Google sign-in failed');
  const profile = await infoRes.json().catch(() => null);
  if (!profile) throw new ApiError(502, 'GOOGLE_AUTH_FAILED', 'Google sign-in failed');
  return profile;
}

// Resolve a Google profile to a BukuSewa owner:
//   - email_verified MUST be exactly true before any linking/creation
//     (lesson from Vidya: an unverified email must never claim an account).
//   - Known google_sub -> that owner.
//   - Known email (verified) -> link google_sub to the existing owner
//     (refusing if a different google_sub is already linked).
//   - Otherwise create a Google-only owner (password_hash NULL) with the
//     same settings + starter items a password registration gets; the
//     business name starts empty and is filled in Pengaturan.
// Returns { owner, created, linked }.
async function resolveUser(profile) {
  if (!profile || profile.email_verified !== true) {
    throw new ApiError(403, 'GOOGLE_EMAIL_UNVERIFIED', 'Google email is not verified');
  }
  const sub = typeof profile.sub === 'string' ? profile.sub.trim() : '';
  const email = typeof profile.email === 'string' ? profile.email.trim().toLowerCase() : '';
  if (!sub || !isEmail(email)) {
    throw new ApiError(400, 'GOOGLE_PROFILE_INVALID', 'Google profile is incomplete');
  }
  const name = typeof profile.name === 'string' ? profile.name.trim().slice(0, 200) : '';

  try {
    return await tx(async (exec) => {
      const bySub = await exec.one('SELECT * FROM owners WHERE google_sub = ?', [sub]);
      if (bySub) return { owner: bySub, created: false, linked: false };

      const byEmail = await exec.one('SELECT * FROM owners WHERE email = ? FOR UPDATE', [email]);
      if (byEmail) {
        if (byEmail.google_sub && byEmail.google_sub !== sub) {
          throw new ApiError(409, 'GOOGLE_ACCOUNT_CONFLICT', 'Email is linked to another Google account');
        }
        if (!byEmail.google_sub) {
          await exec.query('UPDATE owners SET google_sub = ? WHERE id = ?', [sub, byEmail.id]);
          byEmail.google_sub = sub;
        }
        return { owner: byEmail, created: false, linked: true };
      }

      const now = nowISO();
      const row = await exec.one(
        'INSERT INTO owners (email, password_hash, google_sub, name, business_name, created_at) VALUES (?, NULL, ?, ?, ?, ?) RETURNING id',
        [email, sub, name, '', now]
      );
      await seedOwnerDefaults(exec, row.id, '', now);
      const owner = await exec.one('SELECT * FROM owners WHERE id = ?', [row.id]);
      return { owner, created: true, linked: false };
    });
  } catch (err) {
    // Concurrent first sign-in for the same account: unique email/sub race.
    // Re-resolve once; the winner's row now exists.
    if (err && err.code === '23505') {
      const winner = await db.one('SELECT * FROM owners WHERE google_sub = ?', [sub]) ||
        await db.one('SELECT * FROM owners WHERE email = ?', [email]);
      if (winner && (!winner.google_sub || winner.google_sub === sub)) {
        if (!winner.google_sub) {
          await db.query('UPDATE owners SET google_sub = ? WHERE id = ? AND google_sub IS NULL', [sub, winner.id]);
        }
        return { owner: winner, created: false, linked: true };
      }
      throw new ApiError(409, 'GOOGLE_ACCOUNT_CONFLICT', 'Email is linked to another Google account');
    }
    throw err;
  }
}

// One-time hand-off: random code in an HttpOnly cookie, hash in DB.
async function createExchange(ownerId) {
  const code = crypto.randomBytes(32).toString('hex');
  await db.query('INSERT INTO sso_exchanges (code_hash, owner_id, created_at) VALUES (?, ?, ?)', [
    sha256(code), ownerId, nowISO(),
  ]);
  return code;
}

function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function exchangeCookie(code, req) {
  const secure = redirectUri(req).startsWith('https://') ? '; Secure' : '';
  return `${EXCHANGE_COOKIE}=${code}; Path=/api/auth/google; HttpOnly; SameSite=Lax; Max-Age=${EXCHANGE_TTL_MS / 1000}${secure}`;
}

function clearExchangeCookie(req) {
  const secure = redirectUri(req).startsWith('https://') ? '; Secure' : '';
  return `${EXCHANGE_COOKIE}=; Path=/api/auth/google; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

// Consume the cookie code atomically and mint the normal session. Returns
// { token, owner } in the same shape as password login, or null.
async function consumeExchange(req) {
  const code = parseCookies(req)[EXCHANGE_COOKIE];
  if (!code) return null;
  return tx(async (exec) => {
    const row = await exec.one(
      'DELETE FROM sso_exchanges WHERE code_hash = ? RETURNING owner_id, created_at',
      [sha256(code)]
    );
    if (!row) return null;
    if (Date.now() - Date.parse(row.created_at) > EXCHANGE_TTL_MS) return null;
    const owner = await exec.one('SELECT * FROM owners WHERE id = ?', [row.owner_id]);
    if (!owner) return null;
    const token = await createSession(owner.id, exec);
    return { token, owner: ownerPublic(owner) };
  });
}

module.exports = {
  googleConfigured,
  redirectUri,
  createState,
  consumeState,
  buildAuthUrl,
  fetchGoogleProfile,
  resolveUser,
  createExchange,
  consumeExchange,
  exchangeCookie,
  clearExchangeCookie,
  EXCHANGE_COOKIE,
};
