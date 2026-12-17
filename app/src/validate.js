'use strict';
// Field validation helpers (contract §2: 400 VALIDATION_ERROR for missing/invalid fields).

const { ApiError } = require('./errors');

function validationError(message) {
  return new ApiError(400, 'VALIDATION_ERROR', message);
}

// YYYY-MM-DD calendar-date validation (plain string storage per contract §2).
function isValidDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function requireDate(body, field, label) {
  const v = body[field];
  if (!isValidDate(v)) throw validationError(`${label || field} must be a valid date (YYYY-MM-DD)`);
  return v;
}

// Integer rupiah money: typeof number + Number.isInteger (contract §2 "never floats").
function requireInt(body, field, label, { min = null } = {}) {
  const v = body[field];
  if (typeof v !== 'number' || !Number.isInteger(v)) {
    throw validationError(`${label || field} must be an integer number`);
  }
  if (min !== null && v < min) {
    throw validationError(`${label || field} must be >= ${min}`);
  }
  return v;
}

function requireNonEmptyString(body, field, label) {
  const v = body[field];
  if (typeof v !== 'string' || v.trim() === '') {
    throw validationError(`${label || field} is required`);
  }
  return v.trim();
}

function optionalString(body, field) {
  const v = body[field];
  if (v === undefined || v === null) return null;
  if (typeof v !== 'string') throw validationError(`${field} must be a string`);
  return v;
}

function isEmail(s) {
  return typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
}

// Escape LIKE wildcards in user-supplied substring filters.
function likeEscape(s) {
  return s.replace(/[\\%_]/g, (c) => '\\' + c);
}

module.exports = {
  validationError,
  isValidDate,
  requireDate,
  requireInt,
  requireNonEmptyString,
  optionalString,
  isEmail,
  likeEscape,
};
