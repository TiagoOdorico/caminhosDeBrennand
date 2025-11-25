const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

function getDbPath() {
  const configured = process.env.DATABASE_PATH || './data/database.sqlite';
  const abs = path.isAbsolute(configured) ? configured : path.join(process.cwd(), configured);
  const dir = path.dirname(abs);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return abs;
}

let db;
function getDb() {
  if (!db) {
    db = new Database(getDbPath());
    db.pragma('journal_mode = WAL');
  }
  return db;
}

module.exports = { getDb };
