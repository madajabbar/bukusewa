'use strict';
// Middleware: token auth (§3.2) and hand-rolled in-memory login rate limiter (§3.3).

const { db } = require('./db');
const { ApiError } = require('./errors');
const { THIRTY_DAYS_MS } = require('./auth');

// ------------------------------------------------------------------- auth

// Resolves owner_id from the Bearer token and attaches it to req.
// Missing/malformed/unknown/expired token -> 401 UNAUTHORIZED (contract §2).
async function authRequired(req, res, next) {
  try {
  const header = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/.exec(header);
  const token = match ? match[1].trim() : null;
  if (!token) {
    return next(new ApiError(401, 'UNAUTHORIZED', 'Missing or invalid Authorization header'));
  }
  const session = await db.one('SELECT token, owner_id, created_at FROM sessions WHERE token = ?', [token]);
  if (!session) {
    return next(new ApiError(401, 'UNAUTHORIZED', 'Invalid or expired token'));
  }
  if (Date.now() - Date.parse(session.created_at) > THIRTY_DAYS_MS) {
    await db.query('DELETE FROM sessions WHERE token = ?', [token]); // §3.2: expired rows are deleted on access
    return next(new ApiError(401, 'UNAUTHORIZED', 'Session expired'));
  }
  req.ownerId = session.owner_id;
  req.token = token;
  next();
  } catch (err) { next(err); }
}

// --------------------------------------------------------- rate limiter

// In-memory fixed-window limiter (§3.3): max `max` attempts per `windowMs` per IP.
// Counts ALL attempts (successful or not). Map<ip, {count, windowStart}>, no persistence.
function createRateLimiter({ max, windowMs }) {
  const hits = new Map();
  return function check(req) {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    let entry = hits.get(ip);
    if (!entry || now - entry.windowStart >= windowMs) {
      entry = { count: 0, windowStart: now };
      hits.set(ip, entry);
    }
    entry.count += 1;
    if (hits.size > 10000) {
      for (const [key, val] of hits) {
        if (now - val.windowStart >= windowMs) hits.delete(key);
      }
    }
    return { allowed: entry.count <= max, retryAfterMs: entry.windowStart + windowMs - now };
  };
}

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10;

function rateLimitError() {
  return new ApiError(
    429,
    'RATE_LIMITED',
    'Too many login attempts. Try again in 15 minutes.'
  );
}

module.exports = { authRequired, createRateLimiter, LOGIN_WINDOW_MS, LOGIN_MAX_ATTEMPTS, rateLimitError };
