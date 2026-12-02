/* PG Art em Papel: vitrine de produtos personalizados com pedido pelo WhatsApp */
(function () {
  'use strict';
  // Número do WhatsApp da PG Art em Papel: 55 + DDD + número, só dígitos (ex: '5531999998888')
  const NUMERO = '5531988537190';
  // [nome, preço, extra, fotos] — a primeira foto é a que aparece primeiro; as outras a pessoa arrasta para o lado
  // Preço null = "Falar com o atendente" (sem valor na vitrine)
  const PRODUTOS = [
    ['Caderneta de vacinação', 50, '', ['caderneta']],
    ['Livro do bebê personalizado', 60, '', ['livro-bebe']],
    ['Kit curso', 20, 'a unidade', ['kit-curso', 'kit-presenca']],
    ['Agenda', 50, '', ['agenda']],
    ['Canecas personalizadas', 25, '', ['canecas', 'canecas-breno', 'canecas-camila']],
    ['Kit agenda com caneca', 90, '', ['kit-agenda-caneca']],
    ['Kit caneca com bloquinho', 50, '', ['kit-caneca-bloquinho']],
    ['Copo térmico com canudo 1,2 L', 110, '', ['copo-termico', 'copo-croche', 'copo-lena', 'copo-lider']],
    ['Bloquinho de anotações personalizado', 20, '', ['bloquinho-leanne', 'bloquinho-nomes']],
    ['Caixinha pirâmide bailarina personalizada', null, '', ['caixinha-bailarina']],
    ['Cofrinho bailarina personalizado', null, '', ['cofrinho-valentina']]
  ];
  // Fotos largas aparecem inteiras, sem corte
  const INTEIRAS = ['canecas-breno', 'kit-presenca', 'bloquinho-leanne'];
  // Instagram da PG Art em Papel: QR Code pequeno ao lado do botão do WhatsApp
  const INSTAGRAM = 'https://instagram.com/pgarteempapel';
  const QR_IG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 33 33" shape-rendering="crispEdges" aria-hidden="true"><rect width="33" height="33" fill="#fff"/><path d="M2 2h7v1h-7zM10 2h2v1h-2zM17 2h2v1h-2zM21 2h2v1h-2zM24 2h7v1h-7zM2 3h1v1h-1zM8 3h1v1h-1zM16 3h2v1h-2zM19 3h1v1h-1zM24 3h1v1h-1zM30 3h1v1h-1zM2 4h1v1h-1zM4 4h3v1h-3zM8 4h1v1h-1zM10 4h1v1h-1zM13 4h5v1h-5zM22 4h1v1h-1zM24 4h1v1h-1zM26 4h3v1h-3zM30 4h1v1h-1zM2 5h1v1h-1zM4 5h3v1h-3zM8 5h1v1h-1zM10 5h2v1h-2zM13 5h1v1h-1zM19 5h1v1h-1zM21 5h1v1h-1zM24 5h1v1h-1zM26 5h3v1h-3zM30 5h1v1h-1zM2 6h1v1h-1zM4 6h3v1h-3zM8 6h1v1h-1zM10 6h4v1h-4zM15 6h1v1h-1zM19 6h1v1h-1zM21 6h2v1h-2zM24 6h1v1h-1zM26 6h3v1h-3zM30 6h1v1h-1zM2 7h1v1h-1zM8 7h1v1h-1zM11 7h1v1h-1zM14 7h1v1h-1zM16 7h1v1h-1zM18 7h5v1h-5zM24 7h1v1h-1zM30 7h1v1h-1zM2 8h7v1h-7zM10 8h1v1h-1zM12 8h1v1h-1zM14 8h1v1h-1zM16 8h1v1h-1zM18 8h1v1h-1zM20 8h1v1h-1zM22 8h1v1h-1zM24 8h7v1h-7zM11 9h1v1h-1zM13 9h1v1h-1zM15 9h2v1h-2zM18 9h3v1h-3zM2 10h4v1h-4zM8 10h1v1h-1zM10 10h1v1h-1zM15 10h6v1h-6zM23 10h1v1h-1zM26 10h3v1h-3zM30 10h1v1h-1zM2 11h6v1h-6zM10 11h2v1h-2zM18 11h1v1h-1zM20 11h7v1h-7zM30 11h1v1h-1zM3 12h1v1h-1zM6 12h1v1h-1zM8 12h3v1h-3zM16 12h1v1h-1zM18 12h2v1h-2zM25 12h1v1h-1zM28 12h2v1h-2zM4 13h1v1h-1zM10 13h1v1h-1zM13 13h4v1h-4zM20 13h1v1h-1zM22 13h4v1h-4zM30 13h1v1h-1zM5 14h1v1h-1zM7 14h3v1h-3zM11 14h1v1h-1zM13 14h1v1h-1zM17 14h1v1h-1zM19 14h1v1h-1zM21 14h1v1h-1zM25 14h1v1h-1zM27 14h2v1h-2zM3 15h1v1h-1zM6 15h2v1h-2zM10 15h4v1h-4zM15 15h1v1h-1zM17 15h5v1h-5zM24 15h1v1h-1zM28 15h3v1h-3zM2 16h3v1h-3zM7 16h3v1h-3zM11 16h1v1h-1zM14 16h1v1h-1zM16 16h1v1h-1zM18 16h2v1h-2zM21 16h6v1h-6zM28 16h3v1h-3zM2 17h1v1h-1zM4 17h1v1h-1zM6 17h2v1h-2zM11 17h2v1h-2zM14 17h2v1h-2zM17 17h1v1h-1zM20 17h2v1h-2zM24 17h1v1h-1zM26 17h1v1h-1zM29 17h1v1h-1zM2 18h3v1h-3zM7 18h2v1h-2zM11 18h1v1h-1zM13 18h1v1h-1zM18 18h1v1h-1zM20 18h1v1h-1zM22 18h2v1h-2zM26 18h2v1h-2zM29 18h1v1h-1zM3 19h1v1h-1zM5 19h1v1h-1zM11 19h1v1h-1zM14 19h2v1h-2zM17 19h1v1h-1zM20 19h1v1h-1zM22 19h2v1h-2zM25 19h1v1h-1zM27 19h3v1h-3zM2 20h1v1h-1zM4 20h6v1h-6zM12 20h3v1h-3zM17 20h2v1h-2zM23 20h1v1h-1zM28 20h1v1h-1zM6 21h2v1h-2zM12 21h1v1h-1zM14 21h1v1h-1zM19 21h1v1h-1zM21 21h1v1h-1zM24 21h1v1h-1zM26 21h1v1h-1zM28 21h1v1h-1zM2 22h5v1h-5zM8 22h1v1h-1zM10 22h6v1h-6zM18 22h3v1h-3zM22 22h7v1h-7zM10 23h3v1h-3zM14 23h3v1h-3zM18 23h1v1h-1zM20 23h1v1h-1zM22 23h1v1h-1zM26 23h5v1h-5zM2 24h7v1h-7zM11 24h1v1h-1zM13 24h3v1h-3zM19 24h4v1h-4zM24 24h1v1h-1zM26 24h2v1h-2zM29 24h1v1h-1zM2 25h1v1h-1zM8 25h1v1h-1zM12 25h1v1h-1zM18 25h1v1h-1zM20 25h3v1h-3zM26 25h2v1h-2zM29 25h1v1h-1zM2 26h1v1h-1zM4 26h3v1h-3zM8 26h1v1h-1zM11 26h1v1h-1zM14 26h1v1h-1zM16 26h4v1h-4zM22 26h5v1h-5zM28 26h2v1h-2zM2 27h1v1h-1zM4 27h3v1h-3zM8 27h1v1h-1zM10 27h1v1h-1zM13 27h2v1h-2zM16 27h4v1h-4zM21 27h3v1h-3zM25 27h3v1h-3zM30 27h1v1h-1zM2 28h1v1h-1zM4 28h3v1h-3zM8 28h1v1h-1zM10 28h4v1h-4zM15 28h1v1h-1zM20 28h1v1h-1zM22 28h1v1h-1zM25 28h1v1h-1zM28 28h1v1h-1zM30 28h1v1h-1zM2 29h1v1h-1zM8 29h1v1h-1zM10 29h1v1h-1zM13 29h1v1h-1zM16 29h3v1h-3zM22 29h2v1h-2zM25 29h3v1h-3zM29 29h1v1h-1zM2 30h7v1h-7zM10 30h3v1h-3zM14 30h1v1h-1zM16 30h2v1h-2zM20 30h4v1h-4zM25 30h2v1h-2zM29 30h1v1h-1z" fill="#000"/></svg>';
  const painel = document.getElementById('p-pgart');
  if (!painel) return;
  const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const zap = txt => NUMERO ? 'https://wa.me/' + NUMERO + '?text=' + encodeURIComponent(txt) : '';
  const ICONE_ZAP = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3c-.2.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3 1.8.8 2.5.8 3.4.7.6-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3z"/></svg>';
  const botao = (txt, rotulo, cls) => {
    const url = zap(txt);
    return url
      ? `<a class="pg-zap ${cls || ''}" href="${url}" target="_blank" rel="noopener">${ICONE_ZAP}${rotulo}</a>`
      : `<span class="pg-zap off ${cls || ''}">WhatsApp em breve</span>`;
  };
  // Texto do pedido: produto sem preço (null) pede para falar com o atendente
  const textoPedido = (nome, preco, extra) => preco == null
    ? `Olá, PG Art em Papel! Vi no app o produto *${nome}* e gostaria de falar com o atendente para fazer um orçamento.`
    : `Olá, PG Art em Papel! Vi no app o produto *${nome}* (a partir de ${brl(preco)}${extra ? ' ' + extra : ''}) e gostaria de fazer um orçamento.`;
  // Bloco de preço do card
  const blocoPreco = (preco, extra) => preco == null
    ? '<strong class="pg-consulta">Falar com o atendente</strong>'
    : `<small>a partir de</small><strong>${brl(preco)}${extra ? ` <small>${esc(extra)}</small>` : ''}</strong>`;

  const css = document.createElement('style');
  css.textContent = `
.tabs button[data-tab="pgart"]{grid-column:1/-1;background:linear-gradient(90deg,#22c865,#14843f)!important;color:#fff!important}
.pg-topo{text-align:center;padding:20px 16px 18px;margin:12px 0 14px;border-radius:24px;background:linear-gradient(135deg,#22c865 0%,#14843f 100%);color:#fff;box-shadow:0 12px 28px rgba(20,132,63,.4)}
.pg-topo h2{margin:0;font-size:24px;font-weight:900;letter-spacing:-.01em}
.pg-topo p{margin:6px 0 14px;font-size:14px;opacity:.92}
.pg-topo .pg-zap.grande{background:#fff;color:#13703a;box-shadow:0 6px 16px rgba(0,0,0,.25)}
.pg-topo .pg-zap.grande svg{color:#1ebe5d}
.pg-grade{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.pg-card{background:var(--surface,rgba(16,52,33,.72));border:1px solid var(--line,rgba(120,230,160,.16));border-radius:20px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 10px 24px rgba(0,0,0,.25)}
.pg-fotos{position:relative}
.pg-principal{display:block;width:100%;padding:0;border:0;background:#0b2416;cursor:zoom-in}
.pg-principal img{width:100%;height:auto;aspect-ratio:1/1;object-fit:cover;display:block}
.pg-principal img.inteira{object-fit:contain}
.pg-qtd{position:absolute;top:8px;right:8px;background:rgba(0,0,0,.55);color:#fff;font-size:11px;font-weight:700;padding:3px 8px;border-radius:999px;pointer-events:none}
.pg-miniaturas{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:6px 6px 0}
.pg-miniaturas button{padding:0;border:2px solid transparent;border-radius:8px;overflow:hidden;background:#0b2416;aspect-ratio:1/1}
.pg-miniaturas button[aria-pressed="true"]{border-color:#2fe07b}
.pg-miniaturas img{width:100%;height:100%;object-fit:cover;display:block}
.pg-tela{position:fixed;inset:0;z-index:9999;background:rgba(2,10,6,.96);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;touch-action:pan-y}
.pg-tela[hidden]{display:none}
.pg-tela img{max-width:100%;max-height:72vh;object-fit:contain;border-radius:14px}
.pg-tela p{color:#fff;font-weight:700;margin:12px 0 0;text-align:center}
.pg-tela .pg-fechar{position:absolute;top:14px;right:14px;width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.15);color:#fff;font-size:24px}
.pg-tela .pg-seta{position:absolute;top:50%;transform:translateY(-50%);width:46px;height:46px;border-radius:50%;border:0;background:rgba(255,255,255,.15);color:#fff;font-size:26px}
.pg-tela .pg-ant{left:8px}.pg-tela .pg-prox{right:8px}
.pg-info{padding:10px 10px 12px;display:flex;flex-direction:column;gap:4px;flex:1}
.pg-info b{font-size:14px;line-height:1.25;color:#fff}
.pg-info small{font-size:12px;color:var(--muted,#9cc2a9)}
.pg-info strong{font-size:17px;font-weight:900;color:#2fe07b;font-variant-numeric:tabular-nums;margin-bottom:6px}
.pg-info strong.pg-consulta{font-size:14px;line-height:1.25}
.pg-zap{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:auto;min-height:40px;border-radius:12px;background:linear-gradient(180deg,#2fe07b,#1ebe5d);color:#03130a;font-weight:800;font-size:13.5px;text-decoration:none;box-shadow:0 6px 14px rgba(37,211,102,.3)}
.pg-zap svg{width:18px;height:18px;flex:none}
.pg-zap.grande{min-height:50px;font-size:16px;border-radius:16px;margin:0 auto;max-width:320px}
.pg-zap.grande svg{width:22px;height:22px}
.pg-zap.off{background:rgba(255,255,255,.1);color:var(--muted,#9cc2a9);box-shadow:none;font-weight:700}
.pg-acoes{display:flex;align-items:center;justify-content:center;gap:12px;max-width:360px;margin:0 auto}
.pg-acoes .pg-zap.grande{flex:1;min-width:0;margin:0;max-width:none}
.pg-ig{flex:none;display:flex;flex-direction:column;align-items:center;gap:3px;color:#fff;font-size:10px;font-weight:800;line-height:1;text-decoration:none}
.pg-ig svg{display:block;box-sizing:content-box;width:54px;height:54px;padding:3px;background:#fff;border-radius:8px;box-shadow:0 4px 10px rgba(0,0,0,.25)}
.pg-nota{text-align:center;font-size:12.5px;color:var(--muted,#9cc2a9);margin:14px 4px 0}`;
  document.head.appendChild(css);

  painel.innerHTML = `
<section class="pg-topo"><h2>🎨 PG Art em Papel</h2><p>Presentes e papelaria personalizados, feitos com carinho para cada ocasião.</p>
<div class="pg-acoes">${botao('Olá, PG Art em Papel! Vi seus produtos no app e gostaria de fazer um orçamento.', 'Chamar no WhatsApp', 'grande')}<a class="pg-ig" href="${INSTAGRAM}" target="_blank" rel="noopener" aria-label="Abrir o Instagram @pgarteempapel">${QR_IG}<span>Instagram</span></a></div></section>
<div class="pg-grade">${PRODUTOS.map(([nome, preco, extra, fotos]) => `
<article class="pg-card"><div class="pg-fotos"><button type="button" class="pg-principal" aria-label="Ver fotos de ${esc(nome)}"><img src="https://lista-de-compras-emiuiyv0x-goveia.vercel.app/src/pgart/${fotos[0]}.webp" alt="${esc(nome)}"${INTEIRAS.includes(fotos[0]) ? ' class="inteira"' : ''}></button>${fotos.length > 1 ? `<span class="pg-qtd">📷 ${fotos.length} fotos</span>` : ''}</div>${fotos.length > 1 ? `<div class="pg-miniaturas">${fotos.map((f, i) => `<button type="button" data-i="${i}" aria-pressed="${i === 0}" aria-label="Foto ${i + 1} de ${fotos.length}"><img src="https://lista-de-compras-emiuiyv0x-goveia.vercel.app/src/pgart/${f}.webp" alt=""></button>`).join('')}</div>` : ''}
<div class="pg-info"><b>${esc(nome)}</b>${blocoPreco(preco, extra)}
${botao(textoPedido(nome, preco, extra), preco == null ? 'Falar no WhatsApp' : 'Pedir no WhatsApp')}</div></article>`).join('')}
</div>
<p class="pg-nota">Todos os produtos são personalizados com nome, foto ou tema que você quiser. Os valores são a partir de e variam com o modelo e a quantidade.</p>`;

  // Galeria: miniaturas trocam a foto principal; tocar na foto abre em tela cheia
  const tela = document.createElement('div');
  tela.className = 'pg-tela'; tela.hidden = true;
  tela.innerHTML = '<button type="button" class="pg-fechar" aria-label="Fechar">✕</button><button type="button" class="pg-seta pg-ant" aria-label="Foto anterior">‹</button><img alt=""><button type="button" class="pg-seta pg-prox" aria-label="Próxima foto">›</button><p></p>';
  document.body.appendChild(tela);
  let atual = null, idx = 0;
  const mostrar = () => {
    const [nome, , , fotos] = atual;
    idx = (idx + fotos.length) % fotos.length;
    tela.querySelector('img').src = 'https://lista-de-compras-emiuiyv0x-goveia.vercel.app/src/pgart/' + fotos[idx] + '.webp';
    tela.querySelector('img').alt = nome;
    tela.querySelector('p').textContent = nome + (fotos.length > 1 ? ` · ${idx + 1} de ${fotos.length}` : '');
    tela.querySelectorAll('.pg-seta').forEach(b => b.hidden = fotos.length < 2);
  };
  const fechar = () => { tela.hidden = true; document.body.style.overflow = ''; };
  tela.querySelector('.pg-fechar').onclick = fechar;
  tela.querySelector('.pg-ant').onclick = e => { e.stopPropagation(); idx--; mostrar(); };
  tela.querySelector('.pg-prox').onclick = e => { e.stopPropagation(); idx++; mostrar(); };
  tela.addEventListener('click', e => { if (e.target === tela) fechar(); });
  let x0 = null;
  tela.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  tela.addEventListener('touchend', e => {
    if (x0 === null || !atual) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) { idx += dx < 0 ? 1 : -1; mostrar(); }
  }, { passive: true });
  document.addEventListener('keydown', e => { if (!tela.hidden && e.key === 'Escape') fechar(); });

  painel.querySelectorAll('.pg-card').forEach((card, n) => {
    const prod = PRODUTOS[n], fotos = prod[3];
    const principal = card.querySelector('.pg-principal img');
    let sel = 0;
    card.querySelectorAll('.pg-miniaturas button').forEach(b => b.addEventListener('click', () => {
      sel = +b.dataset.i;
      principal.src = 'https://lista-de-compras-emiuiyv0x-goveia.vercel.app/src/pgart/' + fotos[sel] + '.webp';
      principal.classList.toggle('inteira', INTEIRAS.includes(fotos[sel]));
      card.querySelectorAll('.pg-miniaturas button').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
    }));
    card.querySelector('.pg-principal').addEventListener('click', () => {
      atual = prod; idx = sel; mostrar(); tela.hidden = false; document.body.style.overflow = 'hidden';
    });
  });

  // Mostra a vitrine ao tocar no botão e esconde ao trocar de aba
  document.querySelectorAll('.tabs [role="tab"]').forEach(t => t.addEventListener('click', () => {
    const ativo = t.dataset.tab === 'pgart';
    painel.hidden = !ativo;
    if (ativo) {
      document.querySelectorAll('.tabs [role="tab"]').forEach(b => b.setAttribute('aria-selected', String(b === t)));
      document.querySelectorAll('.painel').forEach(p => { if (p !== painel) p.hidden = true; });
    }
  }));
  if (location.hash === '#pgart') { const b = document.getElementById('t-pgart'); if (b) b.click(); }
})();
