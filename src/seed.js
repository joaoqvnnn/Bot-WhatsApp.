const { pool, initSchema } = require('./database');
const { setSetting } = require('./messages');

async function seed() {
  await initSchema();

  await setSetting('store_name', 'Minha Loja');

  const messages = [
    {
      key: 'access_restriction',
      text:
        '🔒 *ACESSO RESTRITO*\n\n' +
        'Para utilizar nosso serviço é obrigatório se inscrever no nosso *Canal* e no nosso *Grupo*.\n\n' +
        '1️⃣ Entre no Canal\n2️⃣ Entre no Grupo\n\n' +
        '⚡ A liberação é automática assim que você entrar nos dois!',
    },
    {
      key: 'verify_pending_group',
      text:
        '⚠️ *Verificação pendente*\n\n' +
        '❌ Você ainda não entrou no *Grupo*.\n\n' +
        'Entre nos locais indicados acima e toque em *Verificar Participação* novamente.',
    },
    {
      key: 'verify_pending_channel',
      text:
        '⚠️ *Verificação pendente*\n\n' +
        '❌ Você ainda não entrou no *canal*.\n\n' +
        'Entre nos locais indicados acima e toque em *Verificar Participação* novamente.',
    },
    {
      key: 'verify_pending_both',
      text:
        '⚠️ *Verificação pendente*\n\n' +
        '❌ Você ainda não entrou no *Grupo*.\n' +
        '❌ Você ainda não entrou no *Canal*.\n\n' +
        'Entre nos locais indicados acima e toque em *Verificar Participação* novamente.',
    },
    {
      key: 'main_menu',
      text:
        '🎉 *BEM-VINDO(A) À {NOME_DA_LOJA}!*\n' +
        '🙆 Usuário: {nome_do_zap}\n' +
        '👤 *NÚMERO:* {numero_do_usuario}\n' +
        '💰 *SALDO:* {SALDO_ATUAL}\n' +
        '━━━━━━━━━━━━━━━━━━━━\n\n' +
        '🚀 *STREAMINGS COM PREÇO DE REVENDA!*\n\n' +
        'Tenha acesso a contas de diversos serviços com preços especiais para uso próprio ou revenda. 💰\n\n' +
        '⚠️ Reembolso somente em saldo no bot.',
    },
  ];

  for (const m of messages) {
    await pool.query(
      `INSERT INTO messages (key, text) VALUES ($1, $2)
       ON CONFLICT (key) DO UPDATE SET text = EXCLUDED.text, updated_at = NOW()`,
      [m.key, m.text]
    );
  }

  const channelLink = process.env.CHANNEL_INVITE_LINK || '';
  const groupLink = process.env.GROUP_INVITE_LINK || '';
  const flowId = process.env.FLOW_STOCK_ID || '';

  const accessButtons = [
    { type: 'link',  label: '📢 Entrar no Canal',        value: channelLink,            order: 1 },
    { type: 'link',  label: '👥 Entrar no Grupo',        value: groupLink,              order: 2 },
    { type: 'reply', label: '✅ Verificar Participação', value: 'verify_participation', order: 3 },
  ];

  await pool.query('DELETE FROM buttons WHERE message_key = $1', ['access_restriction']);
  for (const b of accessButtons) {
    await pool.query(
      `INSERT INTO buttons (message_key, type, label, value, order_index) VALUES ($1, $2, $3, $4, $5)`,
      ['access_restriction', b.type, b.label, b.value, b.order]
    );
  }

  const mainButtons = [
    { type: 'reply', label: '💸 Adicionar Saldo',       value: 'add_balance',   order: 1 },
    { type: 'reply', label: '📁 Assinaturas Premium',   value: 'premium_subs',  order: 2 },
    { type: 'reply', label: '📋 Minha Conta',           value: 'my_account',    order: 3 },
    { type: 'reply', label: '🤝 Área de Associados',    value: 'associates',    order: 4 },
    { type: 'reply', label: '🆘 Contato de Suporte',    value: 'support',       order: 5 },
    { type: 'flow',  label: '📦 Aviso de Estoque',      value: flowId,          order: 6 },
  ];

  await pool.query('DELETE FROM buttons WHERE message_key = $1', ['main_menu']);
  for (const b of mainButtons) {
    await pool.query(
      `INSERT INTO buttons (message_key, type, label, value, order_index) VALUES ($1, $2, $3, $4, $5)`,
      ['main_menu', b.type, b.label, b.value, b.order]
    );
  }

  console.log('✅ Seed complete.');
  await pool.end();
}

seed().catch((e) => {
  console.error('Seed failed:', e);
  process.exit(1);
});
