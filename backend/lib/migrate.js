/* Adds the loyalty-token columns to an EXISTING database automatically when the server starts.
   (Safe to run every time: a column is only added if it is missing.) */
const pool = require('../db');

const COLUMNS = [
  ['customers', 'tokens',         'INT NOT NULL DEFAULT 0'],
  ['orders',    'tokens_used',    'INT NOT NULL DEFAULT 0'],
  ['orders',    'token_discount', 'DECIMAL(10,2) NOT NULL DEFAULT 0'],
  ['orders',    'tokens_earned',  'INT NOT NULL DEFAULT 0']
];

module.exports = async function ensureSchema() {
  const [rows] = await pool.query('SELECT table_name AS t, column_name AS c FROM information_schema.columns WHERE table_schema = DATABASE()');
  const have = new Set(rows.map(r => `${r.t}.${r.c}`.toLowerCase()));
  for (const [t, c, def] of COLUMNS) {
    if (have.has(`${t}.${c}`)) continue;
    await pool.query(`ALTER TABLE ${t} ADD COLUMN ${c} ${def}`);
    console.log(`Database updated: added ${t}.${c}`);
  }
};
