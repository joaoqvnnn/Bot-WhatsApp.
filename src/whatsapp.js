const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');
const config = require('./config');
const module1 = require('./modules/module1');
const { extractButtonId } = require('./buttons');
const { logEvent } = require('./database');

const buttonHandlers = {
  verify_participation: async (sock, jid, phone) => {
    await module1.handleVerifyButton(sock, jid, phone);
  },
};

async function startWhatsApp() {
  const { state, saveCreds } = await useMultiFileAuthState(config.SESSION_DIR);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    logger: pino({ level: config.LOG_LEVEL }),
    auth: state,
    printQRInTerminal: false,
    browser: ['Store Bot', 'Chrome', '1.0'],
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) qrcode.generate(qr, { small: true });

    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = code !== DisconnectReason.loggedOut;
      console.log(`🔌 Connection closed (code=${code}). Reconnect=${shouldReconnect}`);
      if (shouldReconnect) startWhatsApp();
    } else if (connection === 'open') {
      console.log('✅ WhatsApp connected.');
      await logEvent('whatsapp_connected', { ts: new Date().toISOString() });
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const msg of messages) {
      if (!msg.message) continue;
      if (msg.key.fromMe) continue;

      const jid = msg.key.remoteJid;
      if (!jid || !jid.endsWith('@s.whatsapp.net')) continue;

      const phone = jid.split('@')[0];

      try {
        const buttonId = extractButtonId(msg);
        if (buttonId) {
          const handler = buttonHandlers[buttonId];
          if (handler) {
            await handler(sock, jid, phone);
            continue;
          }
          await logEvent('unhandled_button', { phone, buttonId });
          continue;
        }

        await module1.handleIncomingMessage(sock, msg);
      } catch (e) {
        await logEvent('message_handler_error', { phone, error: e.message });
        console.error('Message handler error:', e.message);
      }
    }
  });

  return sock;
}

module.exports = { startWhatsApp };
