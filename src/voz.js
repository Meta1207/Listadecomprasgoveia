try { localStorage.removeItem('voz-pelo-teclado-v1'); } catch (e) {}
// Teclado NUNCA abre sozinho no comando de voz (online e offline) — permanente.
// O teclado só abre quando você toca num campo. Editar um item (✏️) continua abrindo o teclado.
(function () {
  const TKEY = 'voz-pelo-teclado-v1';
  const BLOQ = ['nome', 'preco', 'gvalor', 'estab', 'gdata'];

  // 1) O app não consegue mais "lembrar" de usar o teclado no lugar do microfone
  try {
    const setOrig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === TKEY) return;
      return setOrig.apply(this, arguments);
    };
  } catch (e) {}

  // 2) O app não coloca o cursor nesses campos por conta própria
  const focoOrig = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function () {
    if (BLOQ.includes(this.id)) return;
    return focoOrig.apply(this, arguments);
  };

  // 3) Rede de segurança: se algum campo ganhar foco sem você ter tocado nele, fecha o teclado
  let toqueEm = null, toqueHora = 0;
  const marcarToque = ev => { toqueEm = ev.target; toqueHora = Date.now(); };
  document.addEventListener('pointerdown', marcarToque, true);
  document.addEventListener('touchstart', marcarToque, true);
  document.addEventListener('mousedown', marcarToque, true);
  document.addEventListener('keydown', ev => { if (ev.key === 'Tab') { toqueEm = null; toqueHora = Date.now(); } }, true);
  document.addEventListener('focusin', ev => {
    const el = ev.target;
    if (!el || !BLOQ.includes(el.id)) return;
    const recente = Date.now() - toqueHora < 1500;
    const foiVoce = recente && (toqueEm === null || toqueEm === el || (toqueEm.closest && toqueEm.closest('label') && toqueEm.closest('label').contains(el)));
    if (!foiVoce) { try { el.blur(); } catch (e) {} }
  }, true);

  // 4) Sem mensagem mandando usar o microfone do teclado
  let ocupado = false;
  const limpar = () => {
    if (ocupado) return;
    const pt = document.getElementById('powerTxt');
    const m = document.getElementById('msg');
    const mic = document.getElementById('mic');
    if (!pt || !/teclado/i.test(pt.textContent)) return;
    ocupado = true;
    const motivo = m ? m.textContent.replace(/\s*Toque no 🎤 do teclado[\s\S]*$/, '').trim() : '';
    try { if (mic) mic.click(); } catch (e) {} // sai do "modo teclado" na hora
    if (/teclado/i.test(pt.textContent)) pt.textContent = 'Voz desligada';
    if (m) {
      m.textContent = (motivo ? motivo + ' ' : '') +
        (navigator.onLine === false ? 'Sem internet o reconhecimento de voz pode não funcionar. ' : '') +
        'Toque no power para tentar de novo.';
    }
    try { const a = document.activeElement; if (a && BLOQ.includes(a.id)) a.blur(); } catch (e) {}
    setTimeout(() => { ocupado = false; }, 0);
  };
  const vigiar = () => {
    ['powerTxt', 'msg'].forEach(id => {
      const el = document.getElementById(id);
      if (el) new MutationObserver(limpar).observe(el, { childList: true, characterData: true, subtree: true });
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vigiar); else vigiar();

  // Depois de adicionar (botão ou Enter), fecha o teclado
  document.addEventListener('submit', () => {
    setTimeout(() => { try { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); } catch (e) {} }, 0);
  }, true);
})();
