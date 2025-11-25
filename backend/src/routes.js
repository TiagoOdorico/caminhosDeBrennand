const express = require('express');
const { getDb } = require('./db');
const { requireAdmin } = require('./middleware/auth');
const { toCSV } = require('./utils/csv');

const router = express.Router();

function nowISO() {
  return new Date().toISOString();
}

function validateCheckin(body) {
  const errors = [];
  const genders = ['male','female','non_binary','prefer_not_say','other'];
  if (!body.full_name || String(body.full_name).trim().length < 2) errors.push('full_name');
  if (!genders.includes(body.gender)) errors.push('gender');
  const age = Number(body.age);
  if (!Number.isInteger(age) || age < 0 || age > 120) errors.push('age');
  if (!body.city) errors.push('city');
  if (!body.state || String(body.state).length < 2) errors.push('state');
  if (!body.country) errors.push('country');
  return errors;
}

function applyDateRange(query, params, from, to) {
  if (from) {
    query.push('datetime(checked_in_at) >= datetime(?)');
    params.push(new Date(from).toISOString());
  }
  if (to) {
    query.push('datetime(checked_in_at) <= datetime(?)');
    params.push(new Date(to).toISOString());
  }
}

router.post('/checkin', (req, res) => {
  const db = getDb();
  const errors = validateCheckin(req.body || {});
  if (errors.length) {
    return res.status(400).json({ error: 'Invalid fields', fields: errors });
  }
  const { full_name, gender, age, city, state, country } = req.body;
  const stmt = db.prepare(`
    INSERT INTO visitors (full_name, gender, age, city, state, country, checked_in_at)
    VALUES (?,?,?,?,?,?,?)
  `);
  const info = stmt.run(full_name.trim(), gender, Number(age), city.trim(), String(state).toUpperCase().trim(), country.trim(), nowISO());
  res.status(201).json({ id: info.lastInsertRowid });
});

router.get('/stats/summary', (req, res) => {
  const db = getDb();
  const { from, to } = req.query;
  const where = [];
  const params = [];
  applyDateRange(where, params, from, to);
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const perDay = db.prepare(`
    SELECT strftime('%Y-%m-%d', datetime(checked_in_at)) as day, COUNT(*) as total
    FROM visitors
    ${whereSql}
    GROUP BY day
    ORDER BY day ASC
  `).all(...params);

  let mostVisited = null;
  if (perDay.length) {
    mostVisited = perDay.reduce((a, b) => (b.total > a.total ? b : a));
  }

  res.json({ perDay, mostVisited });
});

router.get('/stats/age-buckets', (req, res) => {
  const db = getDb();
  const { from, to } = req.query;
  const where = [];
  const params = [];
  applyDateRange(where, params, from, to);
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const rows = db.prepare(`SELECT age FROM visitors ${whereSql}`).all(...params);
  const buckets = {
    '0-12': 0,
    '13-17': 0,
    '18-29': 0,
    '30-59': 0,
    '60+': 0
  };
  for (const r of rows) {
    const a = r.age;
    if (a <= 12) buckets['0-12']++;
    else if (a <= 17) buckets['13-17']++;
    else if (a <= 29) buckets['18-29']++;
    else if (a <= 59) buckets['30-59']++;
    else buckets['60+']++;
  }
  res.json({ buckets });
});

router.get('/stats/top-states', (req, res) => {
  const db = getDb();
  const { from, to, limit = 10 } = req.query;
  const where = [];
  const params = [];
  applyDateRange(where, params, from, to);
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const rows = db.prepare(`
    SELECT state, COUNT(*) as total
    FROM visitors
    ${whereSql}
    GROUP BY state
    ORDER BY total DESC
    LIMIT ?
  `).all(...params, Number(limit));
  res.json({ items: rows });
});

router.get('/stats/top-countries', (req, res) => {
  const db = getDb();
  const { from, to, limit = 10 } = req.query;
  const where = [];
  const params = [];
  applyDateRange(where, params, from, to);
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const rows = db.prepare(`
    SELECT country, COUNT(*) as total
    FROM visitors
    ${whereSql}
    GROUP BY country
    ORDER BY total DESC
    LIMIT ?
  `).all(...params, Number(limit));
  res.json({ items: rows });
});

router.get('/export.csv', requireAdmin, (req, res) => {
  const db = getDb();
  const { from, to } = req.query;
  const where = [];
  const params = [];
  applyDateRange(where, params, from, to);
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const rows = db.prepare(`
    SELECT id, full_name, gender, age, city, state, country, checked_in_at
    FROM visitors
    ${whereSql}
    ORDER BY datetime(checked_in_at) ASC
  `).all(...params);

  const csv = toCSV(rows);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="visitors.csv"');
  res.send(csv);
});

module.exports = router;
