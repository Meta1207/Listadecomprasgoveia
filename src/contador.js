/* Contador de instalações (anônimo): quantos aparelhos instalaram o app.
   Cada aparelho ganha um código aleatório; nada pessoal é enviado.
   Para ver: segure o dedo no título "Lista de Compras" por 1 segundo. */
(function () {
  'use strict';
  const URL_SB = 'https://ltouszzxcbqpgrfzqrxd.supabase.co/rest/v1/rpc/';
  const CHAVE = 'sb_publishable_zfRbcNloaYxTDOpCob1R8g_vQd2hNkG'; // chave pública (pode ficar no site)
  const K_ID = 'lc-aparelho-id', K_DIA = 'lc-acesso-dia';
  const hoje = new Date().toISOString().slice(0, 10);
  const instalado = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

  const rpc = (fn, corpo) => fetch(URL_SB + fn, {
    method: 'POST',
    headers: { 'apikey': CHAVE, 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo || {})
  });

  function idAparelho() {
    let id = null;
    try { id = localStorage.getItem(K_ID); } catch (e) {}
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
      id = (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
        const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16);
      }));
      try { localStorage.setItem(K_ID, id); } catch (e) {}
    }
    return id;
  }

  // Conta só quem INSTALOU o app (uma vez por aparelho). Quem só abre no navegador não conta.
  function registrar(forcar) {
    if (!instalado && !forcar) return;
    let ja = '';
    try { ja = localStorage.getItem(K_DIA) || ''; } catch (e) {}
    if (ja === 'instalado') return;
    rpc('registrar_acesso', { p_id: idAparelho(), p_instalado: true })
      .then(r => { if (r.ok) try { localStorage.setItem(K_DIA, 'instalado'); } catch (e) {} })
      .catch(() => {});
  }
  // Android/Chrome avisam na hora em que a pessoa instala
  window.addEventListener('appinstalled', () => registrar(true));

  // Mostra o número escondido ao segurar o título
  const h1 = document.querySelector('main h1');
  let aviso = null, timer = null, some = null;
  function mostrar(txt) {
    if (!aviso) {
      aviso = document.createElement('div');
      aviso.setAttribute('role', 'status');
      aviso.style.cssText = 'font-size:11px;opacity:.55;text-align:center;margin:-6px 0 8px;letter-spacing:.2px;transition:opacity .3s';
      h1.insertAdjacentElement('afterend', aviso);
    }
    aviso.textContent = txt;
    aviso.hidden = false;
    clearTimeout(some);
    some = setTimeout(() => { aviso.hidden = true; }, 7000);
  }
  /* Online agora: cada aparelho com o app aberto (na tela) entra numa "sala" do Supabase Realtime.
     A sala sabe quantos estão conectados neste momento. Nada pessoal é enviado, só o código aleatório. */
  let canal = null, online = null, onlineOk = false;
  function ligarOnline() {
    if (canal || !navigator.onLine) return;
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
    s.onload = () => {
      try {
        const sb = window.supabase.createClient(URL_SB.replace('/rest/v1/rpc/', ''), CHAVE, { auth: { persistSession: false, autoRefreshToken: false } });
        canal = sb.channel('lc-online', { config: { presence: { key: idAparelho() } } });
        const entrar = () => { if (!document.hidden) canal.track({ desde: Date.now() }).catch(() => {}); };
        canal.on('presence', { event: 'sync' }, () => {
          online = Object.keys(canal.presenceState()).length;
          onlineOk = true;
        }).subscribe(st => { if (st === 'SUBSCRIBED') entrar(); });
        // Só conta quem está com o app na tela
        document.addEventListener('visibilitychange', () => {
          if (!canal) return;
          if (document.hidden) canal.untrack().catch(() => {}); else entrar();
        });
      } catch (e) { canal = null; }
    };
    document.head.appendChild(s);
  }
  const esperarOnline = () => new Promise(ok => {
    const t0 = Date.now();
    const v = () => (onlineOk || Date.now() - t0 > 4000) ? ok() : setTimeout(v, 150);
    v();
  });
  async function contar() {
    mostrar('📲 contando…');
    let txt = '';
    const n = v => (+v || 0).toLocaleString('pt-BR');
    try {
      const r = await rpc('contar_acessos');
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      txt = `📲 ${n(j.instalados)} ${+j.instalados === 1 ? 'pessoa instalou' : 'pessoas instalaram'} o app`;
    } catch (e) { txt = '📲 sem conexão para contar agora'; }
    ligarOnline();
    await esperarOnline();
    txt += onlineOk ? ` · 🟢 ${n(online)} online agora` : ' · 🟢 online indisponível';
    mostrar(txt);
  }
  if (h1) {
    h1.style.webkitUserSelect = h1.style.userSelect = 'none';
    h1.style.webkitTouchCallout = 'none';
    const inicio = () => { clearTimeout(timer); timer = setTimeout(contar, 900); };
    const fim = () => clearTimeout(timer);
    h1.addEventListener('touchstart', inicio, { passive: true });
    h1.addEventListener('mousedown', inicio);
    ['touchend', 'touchmove', 'touchcancel', 'mouseup', 'mouseleave'].forEach(ev => h1.addEventListener(ev, fim));
    h1.addEventListener('contextmenu', e => e.preventDefault());
  }

  if (document.readyState === 'complete') setTimeout(() => { registrar(); ligarOnline(); }, 1500);
  else window.addEventListener('load', () => setTimeout(() => { registrar(); ligarOnline(); }, 1500));
  window.addEventListener('online', ligarOnline);
})();
