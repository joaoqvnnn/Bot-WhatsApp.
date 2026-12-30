require('dotenv').config();

module.exports = {
  DATABASE_URL: process.env.DATABASE_URL,
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
  TELEGRAM_ADMIN_CHAT_ID: process.env.TELEGRAM_ADMIN_CHAT_ID,
  CHANNEL_JID: process.env.CHANNEL_JID,
  GROUP_JID: process.env.GROUP_JID,
  CHANNEL_INVITE_LINK: process.env.CHANNEL_INVITE_LINK,
  GROUP_INVITE_LINK: process.env.GROUP_INVITE_LINK,
  FLOW_STOCK_ID: process.env.FLOW_STOCK_ID,
  SESSION_DIR: process.env.SESSION_DIR || './session',
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
  PORT: process.env.PORT || 3000,
};
