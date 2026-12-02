/* Compartilhar o resumo da compra pelo WhatsApp.
   Arquivo independente: não altera o app.js. Ele observa o botão "Finalizar compra",
   confere se a compra foi salva em Gastos e então mostra o resumo com o botão do WhatsApp. */
(function () {
  'use strict';
  const KEY = 'lista-compras-v1';
  const GKEY = 'gastos-compras-v1';
  const CATS = ['Compras', 'Padaria', 'Hortifruti', 'Açougue', 'Limpeza', 'Higiene pessoal', 'Outros'];
  if (!document.getElementById('finalizar')) return;

  const lerArr = k => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const r2 = v => Math.round(v * 100) / 100;
  const qtdDe = it => (it && it.qtd > 0 ? it.qtd : 1);
  const subtotal = it => r2(Number(it.preco) * qtdDe(it));
  const soma = arr => r2(arr.reduce((s, it) => s + subtotal(it), 0));
  // Formata em reais com espaço comum (o Intl usa espaço especial, que alguns apps mostram estranho)
  const brl = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/\s/g, ' ');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dataBR = iso => { const [y, m, d] = String(iso).split('-'); return d && m && y ? `${d}/${m}/${y}` : ''; };
  const hojeISO = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  const limpos = arr => arr
    .filter(it => it && it.nome && isFinite(Number(it.preco)) && Number(it.preco) > 0)
    .map(it => ({ nome: String(it.nome).trim(), preco: r2(Number(it.preco)), qtd: qtdDe(it), cat: it.cat }));

  // ---------- 1) Antes do app finalizar: guarda uma cópia da lista ----------
  let antes = null;
  document.addEventListener('click', e => {
    if (!e.target || !e.target.closest || !e.target.closest('#finalizar')) return;
    try {
      antes = {
        itens: limpos(lerArr(KEY)),
        compras: new Set(lerArr(GKEY).map(g => g && g.compra).filter(Boolean))
      };
    } catch (err) { antes = null; }
    // ---------- 2) Depois que o app terminou: confere se a compra foi salva ----------
    setTimeout(conferir, 0);
  }, true);

  function conferir() {
    if (!antes) return;
    const snap = antes; antes = null;
    const gastos = lerArr(GKEY);
    const novas = gastos.filter(g => g && g.compra && !snap.compras.has(g.compra));
    if (!novas.length) return; // não finalizou (ex.: faltou o estabelecimento)
    const id = Math.max(...novas.map(g => g.compra));
    const partes = novas.filter(g => g.compra === id);
    const totalSalvo = r2(partes.reduce((s, g) => s + (Number(g.valor) || 0), 0));
    const doGasto = limpos(partes
      .slice().sort((a, b) => CATS.indexOf(a.cat) - CATS.indexOf(b.cat))
      .flatMap(g => Array.isArray(g.itens) ? g.itens : []));
    // Usa a ordem da lista se ela bate com o que foi salvo; senão, usa o que está em Gastos
    const confere = snap.itens.length === doGasto.length && soma(snap.itens) === totalSalvo;
    const itens = confere ? snap.itens : doGasto;
    if (!itens.length) return;
    abrir({
      itens,
      total: soma(itens),
      local: (partes[0] && partes[0].local) || '',
      data: (partes[0] && partes[0].data) || hojeISO()
    });
  }

  // ---------- 3) Mensagem do WhatsApp ----------
  function montarMensagem(c) {
    const linhas = ['🛒 *COMPRA FINALIZADA*'];
    if (c.local) linhas.push('🏪 Local: ' + c.local);
    linhas.push('', '📋 *Resumo da compra:*', '');
    c.itens.forEach((it, i) => {
      linhas.push(
        `${i + 1}. ${it.nome}`,
        `   Quantidade: ${it.qtd}`,
        `   Valor unitário: ${brl(it.preco)}`,
        `   Total do item: ${brl(subtotal(it))}`,
        ''
      );
    });
    linhas.push('------------------------', '', `💰 *TOTAL DA COMPRA: ${brl(c.total)}*`, '', 'Data: ' + dataBR(c.data));
    return linhas.join('\n');
  }
  const linkWhatsApp = texto => 'https://wa.me/?text=' + encodeURIComponent(texto);

  // ---------- 4) Janela com o resumo ----------
  const css = document.createElement('style');
  css.textContent = `
.zap-ov{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.72);display:flex;align-items:flex-end;justify-content:center;padding:12px;padding-bottom:max(12px,env(safe-area-inset-bottom));box-sizing:border-box}
.zap-ov[hidden]{display:none}
.zap-box{width:100%;max-width:480px;max-height:92vh;display:flex;flex-direction:column;background:#0b2416;border:1px solid rgba(120,230,160,.22);border-radius:22px;box-shadow:0 18px 50px rgba(0,0,0,.5);color:#f2fff6;overflow:hidden;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.zap-top{padding:18px 18px 10px;text-align:center}
.zap-top h2{margin:0;font-size:20px;font-weight:800;color:#fff}
.zap-top p{margin:6px 0 0;color:#9cc2a9;font-size:14px}
.zap-itens{overflow:auto;padding:0 14px;flex:1 1 auto}
.zap-it{display:flex;justify-content:space-between;gap:10px;padding:10px 4px;border-bottom:1px solid rgba(120,230,160,.12)}
.zap-it b{display:block;font-size:15px;color:#fff;overflow-wrap:anywhere}
.zap-it small{color:#9cc2a9;font-size:13px}
.zap-it span.v{font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums;color:#fff}
.zap-tot{display:flex;justify-content:space-between;align-items:center;margin:10px 14px 0;padding:14px 16px;background:rgba(16,52,33,.72);border:1px solid rgba(120,230,160,.16);border-radius:16px}
.zap-tot span{font-weight:700}
.zap-tot strong{color:#2fe07b;font-size:22px;font-variant-numeric:tabular-nums}
.zap-acoes{display:grid;gap:10px;padding:14px}
.zap-btn{display:flex;align-items:center;justify-content:center;gap:10px;min-height:52px;border-radius:16px;font-size:16px;font-weight:800;text-decoration:none;border:0;cursor:pointer;font-family:inherit}
.zap-btn.zap{background:linear-gradient(180deg,#2fe07b,#1ebe5d);color:#03130a;box-shadow:0 8px 20px rgba(37,211,102,.35);letter-spacing:.02em}
.zap-btn.zap svg{width:24px;height:24px}
.zap-btn.sec{background:transparent;color:#f2fff6;border:1px solid rgba(120,230,160,.35);font-weight:700}
.zap-btn:focus-visible{outline:3px solid #fff;outline-offset:2px}
.zap-dica{margin:0;color:#9cc2a9;font-size:12.5px;text-align:center}`;
  document.head.appendChild(css);

  const ov = document.createElement('div');
  ov.className = 'zap-ov';
  ov.hidden = true;
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-modal', 'true');
  ov.setAttribute('aria-labelledby', 'zapTit');
  ov.innerHTML = `<div class="zap-box">
<div class="zap-top"><h2 id="zapTit">✅ Compra finalizada</h2><p id="zapSub"></p></div>
<div class="zap-itens" id="zapItens"></div>
<div class="zap-tot"><span>Total da compra</span><strong id="zapTotal"></strong></div>
<div class="zap-acoes">
<a class="zap-btn zap" id="zapEnviar" href="#" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3c-.2.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3 1.8.8 2.5.8 3.4.7.6-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3z"/></svg>COMPARTILHAR NO WHATSAPP</a>
<button type="button" class="zap-btn sec" id="zapOutros" hidden>📤 Outros apps</button>
<button type="button" class="zap-btn sec" id="zapFechar">Fechar</button>
<p class="zap-dica">O WhatsApp abre com a mensagem pronta. Você escolhe o contato ou grupo e confirma o envio.</p>
</div></div>`;
  document.body.appendChild(ov);
  const $ = id => document.getElementById(id);
  let textoAtual = '';

  function abrir(c) {
    textoAtual = montarMensagem(c);
    const unid = c.itens.reduce((s, it) => s + it.qtd, 0);
    $('zapSub').textContent = [c.local, dataBR(c.data), `${c.itens.length} ${c.itens.length === 1 ? 'produto' : 'produtos'}${unid !== c.itens.length ? ` · ${unid} un.` : ''}`].filter(Boolean).join(' · ');
    $('zapItens').innerHTML = c.itens.map((it, i) =>
      `<div class="zap-it"><div><b>${i + 1}. ${esc(it.nome)}</b><small>${it.qtd} × ${esc(brl(it.preco))}</small></div><span class="v">${esc(brl(subtotal(it)))}</span></div>`
    ).join('');
    $('zapTotal').textContent = brl(c.total);
    $('zapEnviar').href = linkWhatsApp(textoAtual);
    $('zapOutros').hidden = !navigator.share;
    ov.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    try { $('zapEnviar').focus({ preventScroll: true }); } catch (e) {}
  }
  function fechar() {
    ov.hidden = true;
    document.documentElement.style.overflow = '';
    const f = $('finalizar'); try { f && f.focus({ preventScroll: true }); } catch (e) {}
  }
  $('zapFechar').addEventListener('click', fechar);
  ov.addEventListener('click', e => { if (e.target === ov) fechar(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !ov.hidden) fechar(); });
  $('zapOutros').addEventListener('click', () => {
    if (!navigator.share) return;
    navigator.share({ text: textoAtual }).catch(() => {});
  });

  // Para testes e para outras partes do app poderem reaproveitar
  window.ResumoWhatsApp = { montarMensagem, linkWhatsApp, abrir };
})();
