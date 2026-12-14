/**
 * Árvore de Natal do Rei 2K26 — Lógica Front-End (Fase 3: Fluxo Público)
 */

const ADMIN_STORAGE_KEY = 'arvore_admin_key';

const state = {
  enfeites: [],
  paginaAtual: 1,
  isAdmin: false,
  adminSenha: null,
  enfeiteSelecionadoAdmin: null,
  toastTimer: null
};

const dom = {
  ornamentsLayer: document.getElementById('ornaments-layer'),
  loadingSpinner: document.getElementById('loading-spinner'),
  btnPrevPage: document.getElementById('btn-prev-page'),
  btnNextPage: document.getElementById('btn-next-page'),
  pageIndicator: document.getElementById('page-indicator'),
  btnOpenDecorate: document.getElementById('btn-open-decorate'),
  btnCopyLink: document.getElementById('btn-copy-link'),
  btnAdminTrigger: document.getElementById('btn-admin-trigger'),
  modalDecorar: document.getElementById('modal-decorar'),
  formDecorar: document.getElementById('form-decorar'),
  pickerGrid: document.getElementById('ornament-picker-grid'),
  inputApelido: document.getElementById('input-apelido'),
  inputEmail: document.getElementById('input-email'),
  inputMensagem: document.getElementById('input-mensagem'),
  mensagemCounter: document.getElementById('mensagem-counter'),
  formDecorarErro: document.getElementById('form-decorar-erro'),
  btnSubmitDecorar: document.getElementById('btn-submit-decorar'),
  toastFeedback: document.getElementById('toast-feedback'),
  adminSessionBar: document.getElementById('admin-session-bar'),
  btnAdminLogout: document.getElementById('btn-admin-logout'),
  modalLoginAdmin: document.getElementById('modal-login-admin'),
  formLoginAdmin: document.getElementById('form-login-admin'),
  inputAdminSenha: document.getElementById('input-admin-senha'),
  formLoginErro: document.getElementById('form-login-erro'),
  btnSubmitLogin: document.getElementById('btn-submit-login'),
  modalLeituraAdmin: document.getElementById('modal-leitura-admin'),
  adminOrnamentIcon: document.getElementById('admin-ornament-icon'),
  adminOrnamentApelido: document.getElementById('admin-ornament-apelido'),
  adminOrnamentEmail: document.getElementById('admin-ornament-email'),
  adminOrnamentDate: document.getElementById('admin-ornament-date'),
  adminOrnamentMensagem: document.getElementById('admin-ornament-mensagem'),
  btnDeleteOrnament: document.getElementById('btn-delete-ornament')
};

document.addEventListener('DOMContentLoaded', () => {
  popularSeletorEnfeites();
  registrarEventos();

  const senhaSalva = sessionStorage.getItem(ADMIN_STORAGE_KEY);
  if (senhaSalva) {
    autenticarAdmin(senhaSalva, true);
  } else {
    carregarEnfeites();
  }
});

function registrarEventos() {
  dom.btnPrevPage.addEventListener('click', () => {
    if (state.paginaAtual > 1) {
      state.paginaAtual -= 1;
      renderizarPaginaAtual();
    }
  });

  dom.btnNextPage.addEventListener('click', () => {
    const totalPaginas = calcularTotalPaginas();
    if (state.paginaAtual < totalPaginas) {
      state.paginaAtual += 1;
      renderizarPaginaAtual();
    }
  });

  dom.btnOpenDecorate.addEventListener('click', () => {
    limparErroFormulario();
    abrirModal(dom.modalDecorar);
  });

  dom.btnCopyLink.addEventListener('click', copiarLinkArvore);

  // Fechar modais via botão [data-close-modal] ou clique no backdrop
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const modalId = btn.getAttribute('data-close-modal');
      fecharModal(document.getElementById(modalId));
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) {
        fecharModal(backdrop);
      }
    });
  });

  // Validação e contador em tempo real
  dom.inputMensagem.addEventListener('input', atualizarContadorMensagem);
  dom.inputApelido.addEventListener('input', limparErroFormulario);
  dom.inputEmail.addEventListener('input', limparErroFormulario);
  dom.formDecorar.addEventListener('submit', handleDecorarSubmit);

  // Módulo Administrativo (Fase 4)
  dom.btnAdminTrigger.addEventListener('click', onAdminTriggerClick);
  dom.btnAdminLogout.addEventListener('click', handleAdminLogout);
  dom.formLoginAdmin.addEventListener('submit', handleLoginAdminSubmit);
  dom.btnDeleteOrnament.addEventListener('click', handleDeleteOrnament);
}

/**
 * Popula dinamicamente o seletor visual de ícones no modal "Decorar Árvore".
 */
function popularSeletorEnfeites() {
  dom.pickerGrid.textContent = '';

  CATALOGO_ENFEITES.forEach((item, index) => {
    const label = document.createElement('label');
    label.className = 'picker-option';

    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'tipo_enfeite';
    radio.value = item.slug;
    if (index === 0) radio.required = true;
    radio.addEventListener('change', limparErroFormulario);

    const tile = document.createElement('span');
    tile.className = 'picker-tile';

    const img = document.createElement('img');
    img.src = item.svgPath;
    img.alt = item.nome;

    const nomeSpan = document.createElement('span');
    nomeSpan.textContent = item.nome;

    tile.appendChild(img);
    tile.appendChild(nomeSpan);
    label.appendChild(radio);
    label.appendChild(tile);
    dom.pickerGrid.appendChild(label);
  });
}

/**
 * Carrega a lista pública de enfeites da API (GET ?action=listar).
 */
async function carregarEnfeites(irParaUltimaPagina = false) {
  setLoading(true);
  try {
    const response = await fetch(`${API_URL}?action=listar`, { method: 'GET' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    if (data.status !== 'ok' || !Array.isArray(data.enfeites)) {
      throw new Error(data.message || 'Resposta inválida do servidor.');
    }

    state.enfeites = data.enfeites;
    const totalPaginas = calcularTotalPaginas();
    state.paginaAtual = irParaUltimaPagina ? totalPaginas : Math.min(state.paginaAtual, totalPaginas);
    renderizarPaginaAtual();
  } catch (err) {
    console.error('Erro ao carregar enfeites:', err);
    exibirToast('Não foi possível carregar os enfeites. Tente novamente em instantes.');
  } finally {
    setLoading(false);
  }
}

/**
 * Renderiza até 12 enfeites da página atual nos slots .slot-1 a .slot-12.
 * Usa exclusivamente textContent para prevenir XSS (RNF03).
 */
function renderizarPaginaAtual() {
  dom.ornamentsLayer.textContent = '';

  const inicio = (state.paginaAtual - 1) * ITENS_POR_PAGINA;
  const itensPagina = state.enfeites.slice(inicio, inicio + ITENS_POR_PAGINA);

  itensPagina.forEach((enfeite, index) => {
    const slotNum = index + 1;
    const catalogoItem = obterItemCatalogo(enfeite.tipo_enfeite);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = `ornament-slot slot-${slotNum}`;
    button.setAttribute('aria-label', `Enfeite de ${enfeite.apelido}`);
    button.addEventListener('click', () => onOrnamentClick(enfeite));

    const img = document.createElement('img');
    img.src = catalogoItem.svgPath;
    img.alt = catalogoItem.nome;
    img.className = 'ornament-icon';

    const label = document.createElement('span');
    label.className = 'ornament-label';
    label.textContent = enfeite.apelido;

    button.appendChild(img);
    button.appendChild(label);
    dom.ornamentsLayer.appendChild(button);
  });

  atualizarPaginacao();
}

function atualizarPaginacao() {
  const totalPaginas = calcularTotalPaginas();
  dom.pageIndicator.textContent = `${state.paginaAtual} / ${totalPaginas}`;
  dom.btnPrevPage.disabled = state.paginaAtual <= 1;
  dom.btnNextPage.disabled = state.paginaAtual >= totalPaginas;
}

function calcularTotalPaginas() {
  return Math.max(1, Math.ceil(state.enfeites.length / ITENS_POR_PAGINA));
}

function obterItemCatalogo(slug) {
  return CATALOGO_ENFEITES.find((item) => item.slug === slug) || CATALOGO_ENFEITES[0];
}

/**
 * Submissão do formulário "Decorar Árvore" (POST action: "decorar").
 */
async function handleDecorarSubmit(event) {
  event.preventDefault();
  limparErroFormulario();

  const tipoInput = dom.formDecorar.querySelector('input[name="tipo_enfeite"]:checked');
  const tipoEnfeite = tipoInput ? tipoInput.value : '';
  const apelido = dom.inputApelido.value.trim();
  const email = dom.inputEmail.value.trim();
  const mensagem = dom.inputMensagem.value.trim();

  const erro = validarFormularioDecorar({ tipoEnfeite, apelido, email, mensagem });
  if (erro) {
    exibirErroFormulario(erro);
    return;
  }

  dom.btnSubmitDecorar.disabled = true;
  dom.btnSubmitDecorar.textContent = 'Pendurando enfeite...';

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'decorar',
        tipo_enfeite: tipoEnfeite,
        apelido,
        email,
        mensagem
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    if (data.status !== 'ok') {
      throw new Error(data.message || 'Erro ao salvar enfeite.');
    }

    dom.formDecorar.reset();
    atualizarContadorMensagem();
    fecharModal(dom.modalDecorar);
    await carregarEnfeites(true);
    exibirToast('Enfeite pendurado na árvore com sucesso!');
  } catch (err) {
    console.error('Erro ao enviar enfeite:', err);
    exibirErroFormulario(err.message || 'Falha ao enviar enfeite. Tente novamente.');
  } finally {
    dom.btnSubmitDecorar.disabled = false;
    dom.btnSubmitDecorar.textContent = 'Pendurar Enfeite';
  }
}

function validarFormularioDecorar({ tipoEnfeite, apelido, email, mensagem }) {
  if (!tipoEnfeite) {
    return 'Escolha um ícone de enfeite para a árvore.';
  }
  if (!apelido || apelido.length > 25) {
    return 'Informe um nome ou apelido de até 25 caracteres.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
    return 'Informe um e-mail válido (máx. 120 caracteres).';
  }
  if (!mensagem || mensagem.length > 500) {
    return 'Escreva uma mensagem de até 500 caracteres.';
  }
  return null;
}

function atualizarContadorMensagem() {
  const atual = dom.inputMensagem.value.length;
  dom.mensagemCounter.textContent = `${atual} / 500`;
}

function exibirErroFormulario(texto) {
  dom.formDecorarErro.textContent = texto;
  dom.formDecorarErro.hidden = false;
}

function limparErroFormulario() {
  dom.formDecorarErro.textContent = '';
  dom.formDecorarErro.hidden = true;
}

/**
 * Copia a URL atual para a área de transferência com fallback para navegadores antigos.
 */
async function copiarLinkArvore() {
  const url = window.location.href;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(url);
    } else {
      copiarTextoFallback(url);
    }
    exibirToast('Link copiado!', 2500);
  } catch (err) {
    copiarTextoFallback(url);
    exibirToast('Link copiado!', 2500);
  }
}

function copiarTextoFallback(texto) {
  const textarea = document.createElement('textarea');
  textarea.value = texto;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

function setLoading(ativo) {
  dom.loadingSpinner.hidden = !ativo;
}

function abrirModal(modalEl) {
  if (modalEl) modalEl.hidden = false;
}

function fecharModal(modalEl) {
  if (modalEl) modalEl.hidden = true;
}

function exibirToast(mensagem, duracaoMs = 3000) {
  dom.toastFeedback.textContent = mensagem;
  dom.toastFeedback.hidden = false;

  if (state.toastTimer) {
    clearTimeout(state.toastTimer);
  }
  state.toastTimer = setTimeout(() => {
    dom.toastFeedback.hidden = true;
  }, duracaoMs);
}

/* ==========================================================================
   Módulo Administrativo (Fase 4 — RF05 a RF08)
   ========================================================================== */

function onAdminTriggerClick() {
  if (state.isAdmin) {
    exibirToast('Você já está no Modo Rei (Admin).');
    return;
  }
  limparErroLogin();
  dom.formLoginAdmin.reset();
  abrirModal(dom.modalLoginAdmin);
  dom.inputAdminSenha.focus();
}

async function handleLoginAdminSubmit(event) {
  event.preventDefault();
  limparErroLogin();

  const senha = dom.inputAdminSenha.value;
  if (!senha) {
    exibirErroLogin('Digite a senha do administrador.');
    return;
  }

  dom.btnSubmitLogin.disabled = true;
  dom.btnSubmitLogin.textContent = 'Entrando...';

  try {
    await autenticarAdmin(senha, false);
    dom.formLoginAdmin.reset();
    fecharModal(dom.modalLoginAdmin);
    exibirToast('Modo Rei ativado! Clique nos enfeites para ler as mensagens.');
  } catch (err) {
    exibirErroLogin(err.message || 'Senha incorreta.');
  } finally {
    dom.btnSubmitLogin.disabled = false;
    dom.btnSubmitLogin.textContent = 'Entrar';
  }
}

async function autenticarAdmin(senha, silencioso) {
  if (silencioso) setLoading(true);
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'login_admin',
        senha
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    if (data.status !== 'ok' || !Array.isArray(data.enfeites)) {
      throw new Error(data.message || 'Senha incorreta.');
    }

    sessionStorage.setItem(ADMIN_STORAGE_KEY, senha);
    state.isAdmin = true;
    state.adminSenha = senha;
    state.enfeites = data.enfeites;

    const totalPaginas = calcularTotalPaginas();
    state.paginaAtual = Math.min(state.paginaAtual, totalPaginas);

    atualizarEstadoVisualAdmin(true);
    renderizarPaginaAtual();
  } catch (err) {
    if (silencioso) {
      sessionStorage.removeItem(ADMIN_STORAGE_KEY);
      atualizarEstadoVisualAdmin(false);
      await carregarEnfeites();
    } else {
      throw err;
    }
  } finally {
    if (silencioso) setLoading(false);
  }
}

function onOrnamentClick(enfeite) {
  if (!state.isAdmin) {
    return;
  }

  state.enfeiteSelecionadoAdmin = enfeite;
  const catalogoItem = obterItemCatalogo(enfeite.tipo_enfeite);

  dom.adminOrnamentIcon.src = catalogoItem.svgPath;
  dom.adminOrnamentIcon.alt = catalogoItem.nome;
  dom.adminOrnamentApelido.textContent = enfeite.apelido || '';
  dom.adminOrnamentEmail.textContent = enfeite.email || '';
  dom.adminOrnamentDate.textContent = enfeite.data_envio || '';
  dom.adminOrnamentMensagem.textContent = enfeite.mensagem || '';

  abrirModal(dom.modalLeituraAdmin);
}

async function handleDeleteOrnament() {
  const enfeite = state.enfeiteSelecionadoAdmin;
  if (!state.isAdmin || !enfeite) {
    return;
  }

  const confirmado = window.confirm(`Deseja realmente excluir o enfeite de "${enfeite.apelido}"?`);
  if (!confirmado) {
    return;
  }

  dom.btnDeleteOrnament.disabled = true;
  dom.btnDeleteOrnament.textContent = 'Excluindo...';

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'deletar',
        senha: state.adminSenha,
        id: enfeite.id
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    if (data.status !== 'ok') {
      throw new Error(data.message || 'Erro ao excluir enfeite.');
    }

    state.enfeites = state.enfeites.filter((item) => item.id !== enfeite.id);
    const totalPaginas = calcularTotalPaginas();
    if (state.paginaAtual > totalPaginas) {
      state.paginaAtual = totalPaginas;
    }

    state.enfeiteSelecionadoAdmin = null;
    fecharModal(dom.modalLeituraAdmin);
    renderizarPaginaAtual();
    exibirToast('Enfeite excluído com sucesso.');
  } catch (err) {
    console.error('Erro ao excluir enfeite:', err);
    exibirToast(err.message || 'Não foi possível excluir o enfeite.');
  } finally {
    dom.btnDeleteOrnament.disabled = false;
    dom.btnDeleteOrnament.textContent = 'Excluir Enfeite';
  }
}

function handleAdminLogout() {
  sessionStorage.removeItem(ADMIN_STORAGE_KEY);
  state.isAdmin = false;
  state.adminSenha = null;
  state.enfeiteSelecionadoAdmin = null;
  state.enfeites = [];

  atualizarEstadoVisualAdmin(false);
  fecharModal(dom.modalLeituraAdmin);
  carregarEnfeites();
  exibirToast('Sessão administrativa encerrada.');
}

function atualizarEstadoVisualAdmin(ativo) {
  document.body.classList.toggle('is-admin', ativo);
  dom.adminSessionBar.hidden = !ativo;
}

function exibirErroLogin(texto) {
  dom.formLoginErro.textContent = texto;
  dom.formLoginErro.hidden = false;
}

function limparErroLogin() {
  dom.formLoginErro.textContent = '';
  dom.formLoginErro.hidden = true;
}
