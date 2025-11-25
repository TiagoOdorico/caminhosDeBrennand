function escapeCsvValue(v) {
  if (v === null || v === undefined) return '';
  const s = String(v);
  if (/[",\n]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function toCSV(rows) {
  if (!rows || rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const lines = [];
  lines.push(headers.join(','));
  for (const row of rows) {
    const values = headers.map(h => escapeCsvValue(row[h]));
    lines.push(values.join(','));
  }
  return lines.join('\n');
}

module.exports = { toCSV };
