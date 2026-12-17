'use strict';
// Uniform error shape per contract §2: { "error": { "code": "...", "message": "..." } }
// ApiError may carry extra fields merged INTO the error object (contract §6.9:
// 409 BOOKING_CONFLICT carries `conflicts` inside `error`, next to code/message).

class ApiError extends Error {
  constructor(status, code, message, extra) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra || null;
  }
}

// Express 4 does not catch thrown errors from async handlers; wrap them.
function wrap(fn) {
  return function wrapped(req, res, next) {
    try {
      const out = fn(req, res, next);
      if (out && typeof out.catch === 'function') out.catch(next);
    } catch (err) {
      next(err);
    }
  };
}

function sendError(res, err) {
  const body = { error: { code: err.code, message: err.message } };
  // Extra fields (e.g. `conflicts`, §6.9) live INSIDE the error object, per contract.
  if (err.extra) Object.assign(body.error, err.extra);
  return res.status(err.status).json(body);
}

module.exports = { ApiError, wrap, sendError };
