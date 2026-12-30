const { generateWAMessageFromContent } = require('@whiskeysockets/baileys');

function buildNativeButton(btn) {
  const t = btn.type;
  const label = btn.label;
  const value = btn.value || '';

  if (t === 'reply') {
    return {
      name: 'quick_reply',
      buttonParamsJson: JSON.stringify({ display_text: label, id: value || label }),
    };
  }
  if (t === 'link') {
    return {
      name: 'cta_url',
      buttonParamsJson: JSON.stringify({
        display_text: label,
        url: value,
        merchant_url: value,
      }),
    };
  }
  if (t === 'copy') {
    return {
      name: 'cta_copy',
      buttonParamsJson: JSON.stringify({ display_text: label, copy_code: value }),
    };
  }
  if (t === 'list') {
    let sections = [];
    try { sections = JSON.parse(value); } catch (_) {}
    return {
      name: 'single_select',
      buttonParamsJson: JSON.stringify({ title: label, sections }),
    };
  }
  if (t === 'flow') {
    return {
      name: 'flow',
      buttonParamsJson: JSON.stringify({
        flow_message_version: '3',
        flow_token: value,
        flow_id: value,
        flow_cta: label,
        flow_action: 'navigate',
        flow_action_payload: { screen: 'WELCOME' },
      }),
    };
  }
  return null;
}

async function sendMessageWithButtons(sock, jid, text, buttons = []) {
  const userJid = sock.user?.id || sock.authState?.creds?.me?.id || '';

  if (!buttons || buttons.length === 0) {
    return sock.sendMessage(jid, { text });
  }

  const nativeButtons = buttons.map(buildNativeButton).filter(Boolean);

  const msg = generateWAMessageFromContent(
    jid,
    {
      viewOnceMessage: {
        message: {
          interactiveMessage: {
            body: { text },
            footer: { text: '' },
            header: { title: '', hasMediaAttachment: false },
            nativeFlowMessage: {
              buttons: nativeButtons,
              messageParamsJson: JSON.stringify({}),
            },
          },
        },
      },
    },
    { userJid }
  );

  await sock.relayMessage(jid, msg.message, { messageId: msg.key.id });
  return msg;
}

function extractButtonId(msg) {
  const m = msg?.message;
  if (!m) return null;

  if (m.interactiveResponseMessage?.nativeFlowResponseMessage) {
    try {
      const params = JSON.parse(m.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson || '{}');
      return params.id || null;
    } catch (_) {
      return null;
    }
  }
  if (m.buttonsResponseMessage) return m.buttonsResponseMessage.selectedButtonId || null;
  if (m.templateButtonReplyMessage) return m.templateButtonReplyMessage.selectedId || null;
  if (m.listResponseMessage) return m.listResponseMessage.singleSelectReply?.selectedRowId || null;

  return null;
}

module.exports = { sendMessageWithButtons, extractButtonId };
