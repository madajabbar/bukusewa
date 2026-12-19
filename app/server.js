'use strict';
// Local dev entry (`npm start`): the same Express app that Vercel runs as a
// Function (api/index.js), listening on PORT with DATABASE_URL from the env.

const app = require('./src/app');

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`BukuSewa backend listening on http://localhost:${PORT}`);
});
