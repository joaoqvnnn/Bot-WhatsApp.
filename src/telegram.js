const TelegramBot = require('node-telegram-bot-api');
const config = require('./config');
const { getSetting, setSetting } = require('./messages');
const { pool } = require('./database');

let bot = null;

function startTelegram() {
  if (!config.TELEGRAM_BOT_TOKEN) {
    console.log('⚠️ Telegram not configured (TELEGRAM_BOT_TOKEN missing).');
    return null;
  }
  bot = new TelegramBot(config.TELEGRAM_BOT_TOKEN, { polling: true });

  bot.on('message', async (msg) => {
    const chatId = String(msg.chat.id);
    const adminId = String(config.TELEGRAM_ADMIN_CHAT_ID || '');

    if (!adminId || chatId !== adminId) return;

    const text = (msg.text || '').trim();

    try {
      if (text === '/start' || text === '/status') {
        const count = await pool.query("SELECT COUNT(*)::int AS c FROM members WHERE status = 'active'");
        await bot.sendMessage(chatId, `✅ Bot online.\n👥 Membros ativos: ${count.rows[0].c}`);
        return;
      }
      if (text.startsWith('/set ')) {
        // /set chave valor
        const [, key, ...rest] = text.split(' ');
        const value = rest.join(' ');
        if (!key || !value) {
          await bot.sendMessage(chatId, 'Uso: /set chave valor');
          return;
        }
        await setSetting(key, value);
        await bot.sendMessage(chatId, `✅ Setting "${key}" atualizado.`);
        return;
      }
      if (text.startsWith('/get ')) {
        const key = text.slice(5).trim();
        const value = await getSetting(key, '(vazio)');
        await bot.sendMessage(chatId, `📌 ${key} = ${value}`);
        return;
      }
    } catch (e) {
      await bot.sendMessage(chatId, `❌ Erro: ${e.message}`);
    }
  });

  console.log('✅ Telegram admin bot connected.');
  return bot;
}

function getBot() { return bot; }

module.exports = { startTelegram, getBot };
