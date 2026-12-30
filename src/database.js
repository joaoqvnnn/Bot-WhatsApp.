const { Pool } = require('pg');
const config = require('./config');

const isLocal = !config.DATABASE_URL || config.DATABASE_URL.includes('localhost') || config.DATABASE_URL.includes('127.0.0.1');

const pool = new Pool({
  connectionString: config.DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

async function initSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS members (
      id SERIAL PRIMARY KEY,
      phone_number TEXT UNIQUE NOT NULL,
      name TEXT,
      balance NUMERIC(12,2) DEFAULT 0,
      bonus_balance NUMERIC(12,2) DEFAULT 0,
      commission_balance NUMERIC(12,2) DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      verified_group BOOLEAN DEFAULT FALSE,
      verified_channel BOOLEAN DEFAULT FALSE,
      verified_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id SERIAL PRIMARY KEY,
      key TEXT UNIQUE NOT NULL,
      text TEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS buttons (
      id SERIAL PRIMARY KEY,
      message_key TEXT NOT NULL,
      type TEXT NOT NULL,
      label TEXT NOT NULL,
      value TEXT,
      order_index INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_buttons_message_key ON buttons(message_key);
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS logs (
      id SERIAL PRIMARY KEY,
      event TEXT NOT NULL,
      payload JSONB,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);
}

async function logEvent(event, payload = null) {
  try {
    await pool.query('INSERT INTO logs (event, payload) VALUES ($1, $2)', [event, payload]);
  } catch (_) {}
}

module.exports = { pool, initSchema, logEvent };
