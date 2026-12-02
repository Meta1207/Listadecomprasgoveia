/* Backup dos dados: salva tudo (lista, gastos, histórico, transporte, investimentos…) num arquivo
   que você guarda no Google Drive, WhatsApp ou e-mail, e restaura num celular novo. */
(function () {
  'use strict';
  const K_ULT = 'lc-backup-ultimo', K_DONO = 'lc-backup-dono';
  // Códigos do aparelho não vão no backup (cada celular tem o seu)
  const FORA = ['lc-aparelho-id', 'lc-acesso-dia', 'lc-instalar-fechado', K_ULT, K_DONO];
  const lista = document.getElementById('p-lista');
  if (!lista) return;
  const p2 = n => String(n).padStart(2, '0');
  const hojeISO = () => { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const dataBR = iso => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '';
  const ler = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };

  function juntar() {
    const dados = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && !FORA.includes(k)) dados[k] = localStorage.getItem(k);
      }
    } catch (e) {}
    return dados;
  }
  const temDados = () => Object.keys(juntar()).some(k => { const v = ler(k); return v && v !== '[]' && v !== '{}'; });

  const css = document.createElement('style');
  css.textContent = `
.bk{margin-top:16px;padding:16px;border-radius:20px;background:rgba(16,52,33,.55);border:1px solid rgba(120,230,160,.18)}
.bk h3{margin:0 0 4px;font-size:15px;font-weight:800;color:#fff}
.bk p{margin:0 0 12px;font-size:13px;color:#9cc2a9;line-height:1.4}
.bk p.alerta{color:#ffd23f}
.bk-bts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.bk-bts button{border:0;border-radius:14px;padding:13px 8px;font-size:15px;font-weight:800;cursor:pointer;font-family:inherit}
.bk-bts .sal{background:linear-gradient(180deg,#2fe07b,#1ebe5d);color:#03130a}
.bk-bts .res{background:transparent;color:#f2fff6;border:1px solid rgba(120,230,160,.35)}
.bk-msg{margin:10px 0 0!important;color:#cfe!important}
.bk-msg:empty{display:none}`;
  document.head.appendChild(css);

  const box = document.createElement('section');
  box.className = 'bk';
  box.setAttribute('aria-label', 'Backup dos dados');
  box.innerHTML = `<h3>💾 Backup dos seus dados</h3>
<p id="bkInfo"></p>
<div class="bk-bts"><button type="button" class="sal" id="bkSalvar">Salvar backup</button><button type="button" class="res" id="bkRest">Restaurar</button></div>
<input type="file" id="bkArq" accept="application/json,.json" hidden>
<p class="bk-msg" id="bkMsg" role="status" aria-live="polite"></p>`;
  lista.appendChild(box);
  const $ = id => document.getElementById(id);

  /* Só aparece no celular do dono: segure o título "Lista de Compras" por 3 segundos para ligar ou desligar */
  const ehDono = () => ler(K_DONO) === '1';
  const aplicar = () => { box.hidden = !ehDono(); box.style.display = ehDono() ? '' : 'none'; };
  aplicar();
  const h1 = document.querySelector('main h1');
  if (h1) {
    let t = null;
    const ini = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const liga = !ehDono();
        try { liga ? localStorage.setItem(K_DONO, '1') : localStorage.removeItem(K_DONO); } catch (e) {}
        aplicar();
        try { navigator.vibrate && navigator.vibrate(80); } catch (e) {}
        if (liga) { info(); setTimeout(() => { try { box.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {} }, 100); }
        setTimeout(() => alert(liga ? '💾 Backup ligado neste celular. Ele fica no fim da tela Lista.' : '💾 Backup escondido neste celular.'), 150);
      }, 3000);
    };
    const fim = () => clearTimeout(t);
    h1.addEventListener('touchstart', ini, { passive: true });
    h1.addEventListener('mousedown', ini);
    ['touchend', 'touchmove', 'touchcancel', 'mouseup', 'mouseleave'].forEach(ev => h1.addEventListener(ev, fim));
  }

  function info() {
    const ult = ler(K_ULT);
    const dias = ult ? Math.floor((new Date(hojeISO()) - new Date(ult)) / 864e5) : null;
    const el = $('bkInfo');
    const atrasado = temDados() && (dias === null || dias >= 7);
    el.className = atrasado ? 'alerta' : '';
    el.textContent = ult
      ? `Último backup: ${dataBR(ult)}.${atrasado ? ' Faça um novo, já tem mais de uma semana.' : ''}`
      : 'Seus dados ficam só neste celular. Salve um backup no Google Drive ou WhatsApp para não perder nada se trocar de aparelho.';
  }

  $('bkSalvar').addEventListener('click', async () => {
    const corpo = JSON.stringify({ app: 'lista-de-compras', versao: 1, data: new Date().toISOString(), dados: juntar() });
    const nome = 'backup-lista-de-compras-' + hojeISO() + '.json';
    const arq = new File([corpo], nome, { type: 'application/json' });
    let ok = false;
    try {
      if (navigator.canShare && navigator.canShare({ files: [arq] })) {
        await navigator.share({ files: [arq], title: 'Backup Lista de Compras' });
        ok = true;
      }
    } catch (e) { if (e && e.name === 'AbortError') { $('bkMsg').textContent = 'Backup cancelado.'; return; } }
    if (!ok) {
      const url = URL.createObjectURL(arq);
      const a = document.createElement('a');
      a.href = url; a.download = nome;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }
    try { localStorage.setItem(K_ULT, hojeISO()); } catch (e) {}
    $('bkMsg').textContent = ok ? '✓ Backup enviado. Guarde o arquivo num lugar seguro.' : '✓ Backup salvo na pasta Downloads.';
    info();
  });

  $('bkRest').addEventListener('click', () => $('bkArq').click());
  $('bkArq').addEventListener('change', async e => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (!j || j.app !== 'lista-de-compras' || !j.dados || typeof j.dados !== 'object') throw new Error('formato');
      const qd = j.data ? dataBR(String(j.data).slice(0, 10)) : '';
      if (!confirm(`Restaurar o backup${qd ? ' de ' + qd : ''}? Os dados atuais deste celular serão substituídos.`)) return;
      Object.entries(j.dados).forEach(([k, v]) => { if (!FORA.includes(k) && typeof v === 'string') localStorage.setItem(k, v); });
      $('bkMsg').textContent = '✓ Backup restaurado. Recarregando…';
      setTimeout(() => location.reload(), 700);
    } catch (err) {
      $('bkMsg').textContent = 'Esse arquivo não é um backup deste app.';
    }
  });

  info();
})();
