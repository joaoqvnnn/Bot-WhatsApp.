const { pool } = require('./database');

async function getMessage(key) {
  const res = await pool.query('SELECT text FROM messages WHERE key = $1', [key]);
  if (res.rows.length === 0) throw new Error(`Message not found: ${key}`);
  return res.rows[0].text;
}

async function getButtons(messageKey) {
  const res = await pool.query(
    'SELECT type, label, value, order_index FROM buttons WHERE message_key = $1 ORDER BY order_index ASC',
    [messageKey]
  );
  return res.rows;
}

async function getSetting(key, defaultValue = null) {
  const res = await pool.query('SELECT value FROM settings WHERE key = $1', [key]);
  return res.rows.length ? res.rows[0].value : defaultValue;
}

async function setSetting(key, value) {
  await pool.query(
    `INSERT INTO settings (key, value) VALUES ($1, $2)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    [key, value]
  );
}

module.exports = { getMessage, getButtons, getSetting, setSetting };
