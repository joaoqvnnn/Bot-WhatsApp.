const { pool, logEvent } = require('../database');
const { getMessage, getButtons } = require('../messages');
const { resolveVariables } = require('../variables');
const { sendMessageWithButtons } = require('../buttons');
const config = require('../config');

async function getOrCreateMember(phone, name = null) {
  let res = await pool.query('SELECT * FROM members WHERE phone_number = $1', [phone]);
  if (res.rows.length) {
    const m = res.rows[0];
    if (name && !m.name) {
      await pool.query('UPDATE members SET name = $1, updated_at = NOW() WHERE id = $2', [name, m.id]);
      m.name = name;
    }
    return m;
  }
  const insert = await pool.query(
    `INSERT INTO members (phone_number, name, status) VALUES ($1, $2, 'pending') RETURNING *`,
    [phone, name]
  );
  await logEvent('member_created', { phone });
  return insert.rows[0];
}

async function checkGroupMembership(sock, phone) {
  if (!config.GROUP_JID) return false;
  try {
    const metadata = await sock.groupMetadata(config.GROUP_JID);
    const participants = metadata?.participants || [];
    const target = `${phone}@s.whatsapp.net`;
    return participants.some((p) => p.id === target || (p.id || '').startsWith(phone));
  } catch (e) {
    await logEvent('group_check_error', { phone, error: e.message });
    return false;
  }
}

/**
 * Channel (newsletter) membership check.
 * Baileys does not expose a per-user subscription check for channels.
 * We validate that the channel is reachable by the bot, and rely on the user
 * having clicked "Verificar Participação" after being instructed to join.
 */
async function checkChannelMembership(sock, phone) {
  if (!config.CHANNEL_JID) return false;
  try {
    if (typeof sock.newsletterFetchInfo === 'function') {
      await sock.newsletterFetchInfo(config.CHANNEL_JID);
      return true;
    }
    // Fallback: assume reachable when channel JID is configured.
    return true;
  } catch (e) {
    await logEvent('channel_check_error', { phone, error: e.message });
    return false;
  }
}

async function sendAccessRestriction(sock, jid, member) {
  const text = await getMessage('access_restriction');
  const buttons = await getButtons('access_restriction');
  const rendered = await resolveVariables(text, {
    name: member?.name,
    phone: member?.phone_number,
  });
  await sendMessageWithButtons(sock, jid, rendered, buttons);
}

async function sendMainMenu(sock, jid, member) {
  const text = await getMessage('main_menu');
  const buttons = await getButtons('main_menu');
  const rendered = await resolveVariables(text, {
    name: member.name || 'Usuário',
    phone: member.phone_number,
    balance: member.balance,
    bonus: member.bonus_balance,
  });
  await sendMessageWithButtons(sock, jid, rendered, buttons);
}

async function sendPending(sock, jid, member, missingGroup, missingChannel) {
  const key = missingGroup && missingChannel
    ? 'verify_pending_both'
    : missingGroup
      ? 'verify_pending_group'
      : 'verify_pending_channel';

  const text = await getMessage(key);
  const buttons = await getButtons('access_restriction');
  const rendered = await resolveVariables(text, {
    name: member?.name,
    phone: member?.phone_number,
  });
  await sendMessageWithButtons(sock, jid, rendered, buttons);
}

async function handleIncomingMessage(sock, msg) {
  const jid = msg.key.remoteJid;
  if (!jid || !jid.endsWith('@s.whatsapp.net')) return;

  const phone = jid.split('@')[0];
  const pushName = msg.pushName || null;
  const member = await getOrCreateMember(phone, pushName);

  if (member.status === 'active') {
    await sendMainMenu(sock, jid, member);
    return;
  }
  await sendAccessRestriction(sock, jid, member);
}

async function handleVerifyButton(sock, jid, phone) {
  const member = await getOrCreateMember(phone);

  const inGroup = await checkGroupMembership(sock, phone);
  const inChannel = await checkChannelMembership(sock, phone);

  await logEvent('verify_attempt', { phone, inGroup, inChannel });

  if (inGroup && inChannel) {
    await pool.query(
      `UPDATE members
         SET status = 'active',
             verified_group = TRUE,
             verified_channel = TRUE,
             verified_at = NOW(),
             updated_at = NOW()
       WHERE id = $1`,
      [member.id]
    );
    const updated = await pool.query('SELECT * FROM members WHERE id = $1', [member.id]);
    await logEvent('member_activated', { phone });
    await sendMainMenu(sock, jid, updated.rows[0]);
  } else {
    await sendPending(sock, jid, member, !inGroup, !inChannel);
  }
}

module.exports = {
  handleIncomingMessage,
  handleVerifyButton,
  sendAccessRestriction,
  sendMainMenu,
  checkGroupMembership,
  checkChannelMembership,
  getOrCreateMember,
};
