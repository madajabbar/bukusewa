'use strict';
// Asia/Jakarta (WIB, UTC+7) timezone helpers — the single shared helper required by contract §8.6.
// Jakarta has a fixed UTC+7 offset (no DST), so arithmetic with '+07:00' is exact.

const TZ = 'Asia/Jakarta';

// Returns today's date in Asia/Jakarta as 'YYYY-MM-DD' (contract §2 reference implementation).
function todayJakarta() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

// Current timestamp as ISO 8601 UTC string (contract §8.8).
function nowISO() {
  return new Date().toISOString();
}

// ISO 8601 UTC instant for a Jakarta local calendar date + local time.
// jakartaToISO('2026-11-01', '10:00') -> '2026-11-01T03:00:00.000Z'
function jakartaToISO(dateStr, timeStr) {
  return new Date(`${dateStr}T${timeStr}:00+07:00`).toISOString();
}

// First day of the month (Asia/Jakarta calendar) that `todayStr` ('YYYY-MM-DD') belongs to.
function monthStartOf(todayStr) {
  return `${todayStr.slice(0, 7)}-01`;
}

// UTC ISO bounds [start, end) of the Asia/Jakarta calendar month containing monthStartStr.
function monthUTCBounds(monthStartStr) {
  const [y, m] = monthStartStr.split('-').map(Number);
  const nextY = m === 12 ? y + 1 : y;
  const nextM = m === 12 ? 1 : m + 1;
  const nextStart = `${nextY}-${String(nextM).padStart(2, '0')}-01`;
  return {
    startUTC: new Date(`${monthStartStr}T00:00:00+07:00`).toISOString(),
    endUTC: new Date(`${nextStart}T00:00:00+07:00`).toISOString(),
  };
}

// Add n days to a 'YYYY-MM-DD' string -> 'YYYY-MM-DD'.
function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

module.exports = { TZ, todayJakarta, nowISO, jakartaToISO, monthStartOf, monthUTCBounds, addDays };
