/**
 * Árvore de Natal do Rei 2K26 — Back-End Serverless (Google Apps Script V8)
 * Persistência em Google Sheets (Arvore_Rei_2K26_DB).
 */

const SHEET_ENFEITES = 'Enfeites';
const SHEET_CATALOGO = 'Catalogo';
const TIMEZONE_BR = 'America/Sao_Paulo';

const CATALOGO_OFICIAL = [
  ['bola_dourada', 'Bola Dourada', 'bola_dourada.svg'],
  ['bengala', 'Bengala Doce', 'bengala.svg'],
  ['presente', 'Presente Real', 'presente.svg'],
  ['boneco_neve', 'Boneco de Neve', 'boneco_neve.svg'],
  ['biscoito', 'Biscoito Natalino', 'biscoito.svg'],
  ['estrela', 'Estrela Brilhante', 'estrela.svg'],
  ['meia', 'Meia de Natal', 'meia.svg'],
  ['chocotone', 'Chocotone', 'chocotone.svg']
];

const SLUGS_VALIDOS = CATALOGO_OFICIAL.map(function (item) {
  return item[0];
});

/**
 * Função utilitária de setup inicial.
 * Execute manualmente uma única vez no editor do Google Apps Script.
 */
function setupPlanilha() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Aba Enfeites
  let sheetEnfeites = ss.getSheetByName(SHEET_ENFEITES);
  if (!sheetEnfeites) {
    sheetEnfeites = ss.insertSheet(SHEET_ENFEITES);
  }
  if (sheetEnfeites.getLastRow() === 0) {
    const cabecalhosEnfeites = ['id', 'tipo_enfeite', 'apelido', 'email', 'mensagem', 'data_envio'];
    sheetEnfeites.appendRow(cabecalhosEnfeites);
    formatarCabecalho_(sheetEnfeites, cabecalhosEnfeites.length);
  }

  // 2. Aba Catalogo
  let sheetCatalogo = ss.getSheetByName(SHEET_CATALOGO);
  if (!sheetCatalogo) {
    sheetCatalogo = ss.insertSheet(SHEET_CATALOGO);
  }
  sheetCatalogo.clearContents();
  const cabecalhosCatalogo = ['slug', 'nome', 'arquivo_svg'];
  sheetCatalogo.appendRow(cabecalhosCatalogo);
  formatarCabecalho_(sheetCatalogo, cabecalhosCatalogo.length);

  sheetCatalogo
    .getRange(2, 1, CATALOGO_OFICIAL.length, 3)
    .setValues(CATALOGO_OFICIAL);
}

/**
 * Formata a primeira linha (cabeçalho) de uma aba.
 */
function formatarCabecalho_(sheet, numColunas) {
  const range = sheet.getRange(1, 1, 1, numColunas);
  range
    .setFontWeight('bold')
    .setBackground('#0d3b22')
    .setFontColor('#ffffff');
  sheet.setFrozenRows(1);
}

/**
 * Endpoint GET — Listagem Pública (RNF01 - Zero Leak).
 * Aceita ?action=listar e retorna apenas id, tipo_enfeite e apelido.
 */
function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : '';
    if (action !== 'listar') {
      return jsonResponse_({ status: 'error', message: 'Ação GET inválida.' });
    }

    const sheet = getSheetOrThrow_(SHEET_ENFEITES);
    const values = sheet.getDataRange().getValues();
    const enfeites = [];

    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      if (!row[0]) continue;
      enfeites.push({
        id: String(row[0]),
        tipo_enfeite: String(row[1]),
        apelido: String(row[2])
      });
    }

    return jsonResponse_({ status: 'ok', enfeites: enfeites });
  } catch (err) {
    return jsonResponse_({ status: 'error', message: err.message || 'Erro interno no servidor.' });
  }
}

/**
 * Endpoint POST — Operações de Escrita e Moderação Admin.
 * Interpreta corpo enviado como text/plain;charset=utf-8 (RNF05).
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ status: 'error', message: 'Corpo da requisição vazio.' });
    }

    const payload = JSON.parse(e.postData.contents);
    const action = payload && payload.action ? String(payload.action) : '';

    if (action === 'decorar') {
      return handleDecorar_(payload);
    }
    if (action === 'login_admin') {
      return handleLoginAdmin_(payload);
    }
    if (action === 'deletar') {
      return handleDeletar_(payload);
    }

    return jsonResponse_({ status: 'error', message: 'Ação POST desconhecida.' });
  } catch (err) {
    return jsonResponse_({ status: 'error', message: err.message || 'Erro ao processar requisição.' });
  }
}

/**
 * Ação pública: valida, sanitiza e grava um novo enfeite na aba Enfeites.
 */
function handleDecorar_(payload) {
  const tipoEnfeite = String(payload.tipo_enfeite || '').trim();
  const apelido = String(payload.apelido || '').trim();
  const email = String(payload.email || '').trim();
  const mensagem = String(payload.mensagem || '').trim();

  if (SLUGS_VALIDOS.indexOf(tipoEnfeite) === -1) {
    return jsonResponse_({ status: 'error', message: 'Tipo de enfeite inválido.' });
  }
  if (apelido.length < 1 || apelido.length > 25) {
    return jsonResponse_({ status: 'error', message: 'Apelido deve ter entre 1 e 25 caracteres.' });
  }
  if (!isValidEmail_(email) || email.length > 120) {
    return jsonResponse_({ status: 'error', message: 'E-mail inválido ou acima de 120 caracteres.' });
  }
  if (mensagem.length < 1 || mensagem.length > 500) {
    return jsonResponse_({ status: 'error', message: 'Mensagem deve ter entre 1 e 500 caracteres.' });
  }

  const id = Utilities.getUuid();
  const dataEnvio = Utilities.formatDate(new Date(), TIMEZONE_BR, 'dd/MM/yyyy HH:mm');

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheetOrThrow_(SHEET_ENFEITES);
    sheet.appendRow([
      id,
      tipoEnfeite,
      sanitizarFormula_(apelido),
      sanitizarFormula_(email),
      sanitizarFormula_(mensagem),
      dataEnvio
    ]);
  } finally {
    lock.releaseLock();
  }

  return jsonResponse_({ status: 'ok', id: id });
}

/**
 * Ação administrativa: valida senha mestra e retorna todos os dados dos enfeites.
 */
function handleLoginAdmin_(payload) {
  if (!validarSenhaAdmin_(payload.senha)) {
    return jsonResponse_({ status: 'error', message: 'Senha incorreta.' });
  }

  const sheet = getSheetOrThrow_(SHEET_ENFEITES);
  const values = sheet.getDataRange().getValues();
  const enfeites = [];

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (!row[0]) continue;
    enfeites.push({
      id: String(row[0]),
      tipo_enfeite: String(row[1]),
      apelido: String(row[2]),
      email: String(row[3]),
      mensagem: String(row[4]),
      data_envio: String(row[5])
    });
  }

  return jsonResponse_({ status: 'ok', enfeites: enfeites });
}

/**
 * Ação administrativa: valida senha mestra e remove a linha correspondente ao id.
 */
function handleDeletar_(payload) {
  if (!validarSenhaAdmin_(payload.senha)) {
    return jsonResponse_({ status: 'error', message: 'Senha incorreta.' });
  }

  const targetId = String(payload.id || '').trim();
  if (!targetId) {
    return jsonResponse_({ status: 'error', message: 'ID do enfeite não informado.' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheetOrThrow_(SHEET_ENFEITES);
    const values = sheet.getDataRange().getValues();

    for (let i = 1; i < values.length; i++) {
      if (String(values[i][0]) === targetId) {
        sheet.deleteRow(i + 1);
        return jsonResponse_({ status: 'ok' });
      }
    }
  } finally {
    lock.releaseLock();
  }

  return jsonResponse_({ status: 'error', message: 'Enfeite não encontrado.' });
}

/**
 * Verifica se a senha informada corresponde à propriedade ADMIN_PASSWORD.
 */
function validarSenhaAdmin_(senhaInformada) {
  const senhaMestra = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
  if (!senhaMestra || !senhaInformada) {
    return false;
  }
  return String(senhaInformada) === String(senhaMestra);
}

/**
 * Proteção contra Formula Injection (RNF03).
 * Prefixa com apóstrofo se o texto iniciar com =, +, - ou @.
 */
function sanitizarFormula_(texto) {
  if (/^[=+\-@]/.test(texto)) {
    return "'" + texto;
  }
  return texto;
}

/**
 * Valida formato básico de e-mail.
 */
function isValidEmail_(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Obtém uma aba pelo nome ou lança erro descritivo.
 */
function getSheetOrThrow_(nomeAba) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nomeAba);
  if (!sheet) {
    throw new Error('Aba "' + nomeAba + '" não encontrada. Execute setupPlanilha() primeiro.');
  }
  return sheet;
}

/**
 * Constrói resposta JSON padronizada para ContentService.
 */
function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
