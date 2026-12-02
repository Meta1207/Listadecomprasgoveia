/* Recursos de aplicativo: instalação, funcionamento offline e atalhos */
(function () {
  const instalado = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const FECHOU = 'lc-instalar-fechado';
  if (instalado()) document.documentElement.classList.add('modo-app');

  // Offline + atualização automática
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js?v=46', { updateViaCache: 'none' }).then(reg => { reg.update().catch(() => {}); if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' }); }).catch(() => {});
    });
  }

  // Pede ao navegador para não apagar os dados salvos (lista, gastos, histórico)
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}

  // Atalhos do ícone (ex.: #gastos, #historico) abrem direto na aba
  const abrirAba = () => {
    const aba = (location.hash || '').slice(1);
    const bt = aba && document.querySelector('.tabs [data-tab="' + aba + '"]');
    if (bt) bt.click();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', abrirAba); else abrirAba();

  // Faixa "Instalar app"
  let pedido = null;
  const faixa = document.createElement('div');
  faixa.className = 'instalar';
  faixa.hidden = true;
  faixa.setAttribute('role', 'region');
  faixa.setAttribute('aria-label', 'Instalar aplicativo');
  faixa.innerHTML =
    '<img src="icons/icon-192.png" alt="" width="40" height="40">' +
    '<div class="instalar-txt"><b>Instale o app</b><span id="instalarDica">Abra direto da tela inicial, mesmo sem internet.</span></div>' +
    '<button type="button" id="instalarBt">Instalar</button>' +
    '<button type="button" class="instalar-x" aria-label="Fechar">✕</button>';
  const montar = () => document.body.appendChild(faixa);
  if (document.body) montar(); else document.addEventListener('DOMContentLoaded', montar);

  const fechada = () => { try { return localStorage.getItem(FECHOU) === '1'; } catch (e) { return false; } };
  const mostrar = () => { if (!instalado() && !fechada()) faixa.hidden = false; };

  faixa.addEventListener('click', async ev => {
    if (ev.target.closest('.instalar-x')) {
      faixa.hidden = true;
      try { localStorage.setItem(FECHOU, '1'); } catch (e) {}
      return;
    }
    if (!ev.target.closest('#instalarBt')) return;
    if (pedido) {
      pedido.prompt();
      try { await pedido.userChoice; } catch (e) {}
      pedido = null;
      faixa.hidden = true;
    } else if (ios) {
      faixa.querySelector('#instalarDica').innerHTML = 'Toque em <b>Compartilhar</b> <span aria-hidden="true">⎋</span> e depois em <b>Adicionar à Tela de Início</b>.';
      faixa.querySelector('#instalarBt').hidden = true;
    }
  });

  // Android / Chrome / Edge: o navegador avisa quando dá para instalar
  window.addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); pedido = ev; mostrar(); });
  window.addEventListener('appinstalled', () => { faixa.hidden = true; document.documentElement.classList.add('modo-app'); });

  // iPhone/iPad (Safari): não existe aviso automático, então mostramos a dica
  if (ios && !instalado()) setTimeout(mostrar, 1500);
})();
