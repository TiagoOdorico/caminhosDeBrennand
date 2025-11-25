const { getDb } = require('./db');

async function ensureMigrations() {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS visitors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      gender TEXT CHECK (gender IN ('male','female','non_binary','prefer_not_say','other')) NOT NULL,
      age INTEGER CHECK (age >= 0 AND age <= 120) NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      country TEXT NOT NULL,
      checked_in_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_visitors_checked_in_at ON visitors(checked_in_at);
    CREATE INDEX IF NOT EXISTS idx_visitors_state ON visitors(state);
    CREATE INDEX IF NOT EXISTS idx_visitors_country ON visitors(country);
    CREATE INDEX IF NOT EXISTS idx_visitors_age ON visitors(age);
  `);
}

module.exports = { ensureMigrations };
