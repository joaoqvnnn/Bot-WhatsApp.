const { getSetting } = require('./messages');

function formatMoney(v) {
  const n = Number(v) || 0;
  return 'R$ ' + n.toFixed(2).replace('.', ',');
}

function maskEmail(email) {
  if (!email) return '';
  const [local, domain] = email.split('@');
  if (!domain) return email;
  const visible = local.slice(0, Math.min(6, local.length));
  return `${visible}******@${domain}`;
}

async function resolveVariables(text, ctx = {}) {
  if (!text) return text;
  const storeName = await getSetting('store_name', 'Loja');

  return text
    .replace(/\{NOME_DA_LOJA\}/g, storeName)
    .replace(/\{nome_do_zap\}/g, ctx.name || '')
    .replace(/\{numero_do_usuario\}/g, ctx.phone || '')
    .replace(/\{SALDO_ATUAL\}/g, formatMoney(ctx.balance))
    .replace(/\{SALDO_BONUS\}/g, formatMoney(ctx.bonus))
    .replace(/\{NOVO_SALDO\}/g, formatMoney(ctx.newBalance ?? ctx.balance))
    .replace(/\{NOVO_BONUS\}/g, formatMoney(ctx.newBonus ?? ctx.bonus))
    .replace(/\{SALDO_COMISSAO\}/g, formatMoney(ctx.commission))
    .replace(/\{ID_DA_COMPRA\}/g, ctx.purchaseId || '')
    .replace(/\{ID_DO_PAGAMENTO\}/g, ctx.paymentId || '')
    .replace(/\{CODIGO_PIX\}/g, ctx.pixCode || '')
    .replace(/\{EMAIL_DO_USUARIO\}/g, maskEmail(ctx.email))
    .replace(/\{NOME_SERVIÇO\}/g, ctx.serviceName || '')
    .replace(/\{VALOR\}/g, ctx.value || '')
    .replace(/\{ESTOQUE\}/g, ctx.stock || '')
    .replace(/\{EMOJI_PRODUTO\}/g, ctx.productEmoji || '')
    .replace(/\{DATA_ABASTECIMENTO\}/g, ctx.restockDate || '')
    .replace(/\{DATA_VALIDADE\}/g, ctx.expiryDate || '')
    .replace(/\{DATA_COMPRA\}/g, ctx.purchaseDate || '');
}

module.exports = { resolveVariables, formatMoney, maskEmail };
