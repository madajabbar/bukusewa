'use strict';
// Daily SQLite backup into ./backups/ (contract §8.5): on boot and hourly, if no backup
// dated today (Asia/Jakarta) exists, run db.backup(). Retain the last 14 files.

const fs = require('node:fs');
const path = require('node:path');
const { db, ROOT } = require('./db');
const { todayJakarta } = require('./tz');

const BACKUPS_DIR = path.join(ROOT, 'backups');
const RETAIN = 14;
const NAME_RE = /^bukusewa-(\d{4}-\d{2}-\d{2})\.db$/;

let running = false;

function pruneOldBackups() {
  const files = fs
    .readdirSync(BACKUPS_DIR)
    .map((name) => {
      const match = NAME_RE.exec(name);
      return match ? { name, date: match[1] } : null;
    })
    .filter(Boolean)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)); // newest first
  for (const f of files.slice(RETAIN)) {
    try {
      fs.unlinkSync(path.join(BACKUPS_DIR, f.name));
    } catch (err) {
      console.error(`[backup] failed to delete old backup ${f.name}:`, err.message);
    }
  }
}

// better-sqlite3 online backup — safe while serving traffic. Async promise API.
function runDailyBackup() {
  if (running) return;
  running = true;
  const today = todayJakarta();
  const dest = path.join(BACKUPS_DIR, `bukusewa-${today}.db`);
  if (fs.existsSync(dest)) return; // already backed up today (Asia/Jakarta)
  db.backup(dest)
    .then(() => {
      console.log(`[backup] created ${path.relative(ROOT, dest)}`);
      pruneOldBackups();
    })
    .catch((err) => console.error('[backup] failed:', err.message))
    .finally(() => {
      running = false;
    });
}

function startBackupScheduler() {
  fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  runDailyBackup(); // on boot
  const hourly = setInterval(runDailyBackup, 60 * 60 * 1000);
  hourly.unref(); // don't keep the process alive just for backups
}

module.exports = { startBackupScheduler, runDailyBackup, BACKUPS_DIR };
