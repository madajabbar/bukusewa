'use strict';
// Vercel Function entry (IOFI-20261219-10 irisan 2). The Vercel project's
// Root Directory is `app/`, so this file is the /api/* function and
// app/public is served as static files by Vercel's CDN. vercel.json rewrites
// /api/* here without swallowing it into the SPA fallback.

module.exports = require('../src/app');
