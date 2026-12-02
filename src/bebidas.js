/* Drinks: novos todo dia, com whisky, vinho e cerveja (TheCocktailDB traduzido, medidas em ml) */
(function () {
'use strict';
const BKEY = 'bebidas-v1';
const API = '/api/bebidas';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const hojeISO = () => { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
const fmtDia = iso => new Date(iso + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

const BASES = [
  ['whisky', '🥃', 'Whisky'], ['vinho', '🍷', 'Vinho'], ['cerveja', '🍺', 'Cerveja'], ['cachaca', '🍋', 'Cachaça'],
  ['vodka', '🍸', 'Vodka'], ['gin', '🫒', 'Gin'], ['rum', '🏝️', 'Rum'], ['tequila', '🌵', 'Tequila'], ['sem-alcool', '🧃', 'Sem álcool']
];
const ICB = { Whisky: '🥃', Vinho: '🍷', Cerveja: '🍺', 'Cachaça': '🍋', Vodka: '🍸', Gin: '🫒', Rum: '🏝️', Tequila: '🌵', 'Sem álcool': '🧃' };

function ler() { try { const v = JSON.parse(localStorage.getItem(BKEY) || 'null'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
const db = ler();
let dia = db.dia || '', lista = Array.isArray(db.lista) ? db.lista : [];
let fav = Array.isArray(db.fav) ? db.fav : [];
let cache = db.cache && typeof db.cache === 'object' ? db.cache : {};
let porBase = db.porBase && typeof db.porBase === 'object' ? db.porBase : {};
function salvar() {
  const ids = Object.keys(cache);
  if (ids.length > 30) ids.filter(id => !fav.some(f => f.id === id)).slice(0, ids.length - 30).forEach(id => delete cache[id]);
  try { localStorage.setItem(BKEY, JSON.stringify({ dia, lista, fav, cache, porBase })); }
  catch (e) { cache = {}; try { localStorage.setItem(BKEY, JSON.stringify({ dia, lista, fav, cache, porBase })); } catch (x) {} }
}

let aba = 'dia', aberta = null, original = false, carregando = false, erro = '', feitos = new Set();

/* ---------- Monta a aba ---------- */
const painel = $('p-bebidas');
if (!painel) return;
painel.innerHTML = `
<section class="rc-topo bb-topo">
<div><span class="rc-sup">🍹 Drinks do dia</span><strong id="bbData"></strong><small id="bbInfo">Drinks com whisky, vinho e cerveja</small></div>
<button type="button" class="rc-mais" id="bbMais" aria-label="Trocar por outros drinks">↻ Outros</button>
</section>
<div class="rc-chips bb-chips" id="bbChips" role="group" aria-label="Escolher drinks"></div>
<p id="bbMsg" class="rc-msg" role="status" aria-live="polite"></p>
<div id="bbGrade" class="rc-grade" aria-label="Drinks"></div>
<section id="bbPreco" class="pz" hidden aria-live="polite"></section>
<article id="bbDet" class="rc-det bb-det" hidden aria-live="polite"></article>
<p class="rc-nota bb-aviso">🔞 Bebida alcoólica é proibida para menores de 18 anos. Beba com moderação e, se beber, não dirija.</p>`;

/* ---------- Busca no servidor ---------- */
async function pegar(qs) {
  const r = await fetch(API + '?' + qs, { cache: 'no-store' });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
async function atualizarDia(forcar) {
  const hoje = hojeISO();
  if (carregando || (!forcar && dia === hoje && lista.length)) return;
  carregando = true; erro = ''; render();
  try {
    const j = await pegar('dia=' + hoje + (forcar ? '&n=' + (Date.now() % 1e9) : ''));
    if (Array.isArray(j.drinks) && j.drinks.length) { lista = j.drinks; dia = hoje; salvar(); }
    else erro = 'Não encontrei drinks agora. Tente de novo daqui a pouco.';
  } catch (e) { erro = lista.length ? 'Sem internet: mostrando os últimos drinks salvos.' : 'Sem conexão. Conecte à internet para ver os drinks.'; }
  carregando = false; render();
}
async function atualizarBase(base, forcar) {
  const hoje = hojeISO(), c = porBase[base];
  if (carregando || (!forcar && c && c.dia === hoje && c.lista.length)) return;
  carregando = true; erro = ''; render();
  try {
    const j = await pegar('base=' + encodeURIComponent(base) + '&dia=' + hoje + (forcar ? '&n=' + (Date.now() % 1e9) : ''));
    if (Array.isArray(j.drinks)) { porBase[base] = { dia: hoje, lista: j.drinks }; salvar(); }
  } catch (e) { erro = 'Sem conexão. Tente de novo.'; }
  carregando = false; render();
}
async function abrir(id) {
  aberta = id; original = false; feitos = new Set(); erro = ''; render();
  try { window.scrollTo({ top: painel.offsetTop - 8, behavior: 'smooth' }); } catch (e) {}
  if (cache[id]) return;
  try {
    const j = await pegar('id=' + encodeURIComponent(id));
    if (j.drink) { cache[id] = j.drink; if (j.drink.traduzida) salvar(); }
  } catch (e) { erro = 'Não consegui abrir o drink. Verifique a internet.'; }
  if (aberta === id) render();
}

/* ---------- Tela ---------- */
const listaAtual = () => aba === 'dia' ? lista : aba === 'fav' ? fav : ((porBase[aba] || {}).lista || []);
const ehFav = id => fav.some(f => f.id === id);
function cartao(d) {
  return `<button type="button" class="rc-card" data-abrir="${esc(d.id)}" aria-label="Abrir drink ${esc(d.nome)}">
<span class="rc-foto">${d.foto ? `<img src="${esc(d.foto)}" alt="" loading="lazy" decoding="async">` : ''}${ehFav(d.id) ? '<i class="rc-estrela" aria-hidden="true">⭐</i>' : ''}</span>
<b>${esc(d.nome)}</b>${d.base ? `<small>${ICB[d.base] || ''} ${esc(d.base)}</small>` : ''}</button>`;
}
function detalhe() {
  const d = cache[aberta];
  const base = listaAtual().find(x => x.id === aberta) || fav.find(x => x.id === aberta) || {};
  const voltar = '<button type="button" class="rc-voltar" data-voltar>‹ Voltar</button>';
  if (!d) return `${voltar}<div class="rc-carr">${base.foto ? `<img src="${esc(base.foto)}" alt="">` : ''}<p>${erro ? esc(erro) : 'Abrindo e traduzindo o drink…'}</p></div>`;
  const t = x => original ? x.o : x.t;
  const fe = ehFav(d.id);
  const tags = [d.tipo, d.cat, d.copo && '🥂 ' + d.copo].filter(Boolean);
  return `${voltar}
<div class="rc-hero bb-hero"><img src="${esc(d.foto)}" alt="Foto do drink ${esc(d.nome)}"></div>
<h2>${esc(d.nome)}</h2>${tags.length ? `<p class="rc-sub">${tags.map(esc).join(' · ')}</p>` : ''}
<div class="rc-acoes">
<button type="button" data-fav="${esc(d.id)}" aria-pressed="${fe}">${fe ? '⭐ Favorito' : '☆ Favoritar'}</button>
<button type="button" data-orig aria-pressed="${original}">${original ? '🇧🇷 Ver em português' : '🌐 Ver original (inglês)'}</button>
</div>
<section class="rc-bloco"><h3>🧾 Ingredientes <small>${d.ingredientes.length}</small></h3>
<ul class="rc-ing">${d.ingredientes.map((x, i) => `<li><label><input type="checkbox" data-ing="${i}"${feitos.has('i' + i) ? ' checked' : ''}><span>${esc(t(x))}</span></label></li>`).join('')}</ul></section>
<section class="rc-bloco"><h3>🍸 Como preparar</h3>
<ol class="rc-passos">${d.passos.map((x, i) => `<li class="${feitos.has('p' + i) ? 'feito' : ''}"><button type="button" data-passo="${i}" aria-pressed="${feitos.has('p' + i)}"><i>${i + 1}</i><span>${esc(t(x))}</span></button></li>`).join('')}</ol>
<p class="rc-dica">Toque em um passo para marcar como feito.</p></section>
${d.traduzida ? '' : '<p class="rc-msg">A tradução falhou desta vez. <button type="button" class="rc-voltar" data-retraduzir>🇧🇷 Tentar traduzir de novo</button></p>'}
<p class="rc-nota">Drink do TheCocktailDB${d.traduzida ? ', traduzido automaticamente' : ''}. Medidas convertidas para ml (1 dose ≈ 45 ml).</p>`;
}
function render() {
  $('bbData').textContent = fmtDia(hojeISO()).replace(/^./, c => c.toUpperCase());
  const b = BASES.find(x => x[0] === aba);
  $('bbInfo').textContent = aba === 'dia' ? 'Drinks com whisky, vinho e cerveja' : aba === 'fav' ? 'Seus favoritos' : aba === 'precos' ? 'Compare preços de vinhos importados' : 'Drinks com ' + b[2].toLowerCase();
  $('bbMais').hidden = aba === 'fav' || aba === 'precos';
  $('bbMais').disabled = carregando;
  $('bbMais').textContent = carregando ? '… Buscando' : '↻ Outros';
  $('bbChips').innerHTML = [['dia', '✨', 'Do dia'], ['precos', '🍷', 'Preços de vinho'], ['fav', '⭐', 'Favoritos' + (fav.length ? ' (' + fav.length + ')' : '')]].concat(BASES)
    .map(([k, ic, n]) => `<button type="button" data-aba="${k}" aria-pressed="${k === aba}">${ic} ${esc(n)}</button>`).join('');
  const det = $('bbDet'), grade = $('bbGrade');
  det.hidden = !aberta; grade.hidden = !!aberta; $('bbChips').hidden = !!aberta;
  $('bbPreco').hidden = !!aberta || aba !== 'precos';
  if (aberta) { det.innerHTML = detalhe(); $('bbMsg').textContent = ''; return; }
  if (aba === 'precos') { grade.hidden = true; grade.innerHTML = ''; $('bbMsg').textContent = ''; renderPreco(); return; }
  const ls = listaAtual();
  $('bbMsg').textContent = erro || (carregando && !ls.length ? 'Buscando drinks…' : '');
  grade.innerHTML = ls.length ? ls.map(cartao).join('')
    : aba === 'fav' ? '<p class="rc-vazio">Nenhum favorito ainda. Abra um drink e toque em ☆ Favoritar.</p>'
    : carregando ? Array.from({ length: 6 }, () => '<span class="rc-card rc-esq" aria-hidden="true"><span class="rc-foto"></span><b></b><small></small></span>').join('') : '';
}

/* ---------- 🍷 Comparador de preços de vinhos importados ---------- */
const API_P = '/api/precos';
const PAISES = [
  ['', '🌍', 'Todos'], ['chile', '🇨🇱', 'Chile'], ['argentina', '🇦🇷', 'Argentina'], ['portugal', '🇵🇹', 'Portugal'], ['italia', '🇮🇹', 'Itália'],
  ['franca', '🇫🇷', 'França'], ['espanha', '🇪🇸', 'Espanha'], ['africa', '🇿🇦', 'África do Sul'], ['uruguai', '🇺🇾', 'Uruguai'],
  ['eua', '🇺🇸', 'EUA'], ['australia', '🇦🇺', 'Austrália'], ['novazelandia', '🇳🇿', 'Nova Zelândia'], ['alemanha', '🇩🇪', 'Alemanha']
];
const BANDEIRA = Object.fromEntries(PAISES.map(p => [p[0], p[1]]));
const TIPOS = ['Tinto', 'Branco', 'Rosé', 'Espumante', 'Licoroso'];
const brl = v => (+v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const semAc = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’`´]/g, '');
const fmtMl = ml => ml >= 1000 ? (ml / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' L' : ml + ' ml';
const pz = { pais: 'chile', q: '', res: null, carregando: false, erro: '', ordem: 'preco', tipo: '', ok: '' };
const pzCache = new Map();
let pzSeq = 0;
async function buscarPreco() {
  const q = String(pz.q || '').trim().slice(0, 60);
  if (!pz.pais && q.length < 2) { pz.erro = 'Escolha um país ou digite o nome do vinho, ex: Casillero del Diablo.'; pz.res = null; render(); return; }
  pz.erro = ''; pz.ok = ''; pz.tipo = '';
  const qs = (pz.pais ? 'pais=' + pz.pais : '') + (q ? (pz.pais ? '&' : '') + 'q=' + encodeURIComponent(q) : '');
  const c = pzCache.get(qs);
  if (c && Date.now() - c.t < 30 * 6e4) { pz.res = c.j; render(); return; }
  const seq = ++pzSeq;
  pz.carregando = true; pz.res = null; render();
  try {
    const r = await fetch(API_P + '?' + qs, { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    if (seq === pzSeq) { pz.res = j; pzCache.set(qs, { t: Date.now(), j }); }
  } catch (e) { if (seq === pzSeq) pz.erro = 'Não consegui buscar os preços agora. Verifique a internet e tente de novo.'; }
  if (seq === pzSeq) { pz.carregando = false; render(); }
}
function pagos(q) {
  // o que você já pagou, pelas compras finalizadas na aba Lista
  let gs = [];
  try { gs = JSON.parse(localStorage.getItem('gastos-compras-v1') || '[]'); } catch (e) {}
  const ws = semAc(q).split(/\s+/).filter(w => w.length > 2 && !['vinho', 'tinto', 'branco', 'del', 'de', 'da', 'do'].includes(w));
  if (!ws.length || !Array.isArray(gs)) return [];
  const out = [];
  gs.forEach(g => (Array.isArray(g.itens) ? g.itens : []).forEach(it => {
    const n = semAc(it && it.nome);
    if (ws.every(w => n.includes(w))) out.push({ nome: it.nome, preco: it.preco, local: g.local || '', data: g.data || '' });
  }));
  return out.sort((a, b) => b.data.localeCompare(a.data)).slice(0, 4);
}
function renderPreco() {
  const el = $('bbPreco');
  const paises = `<div class="rc-chips pz-paises" role="group" aria-label="País do vinho">${PAISES.map(([k, f, n]) => `<button type="button" data-pais="${k}" aria-pressed="${pz.pais === k}">${f} ${esc(n)}</button>`).join('')}</div>`;
  const busca = `<form id="pzForm" class="pz-busca" role="search"><input id="pzQ" value="${esc(pz.q)}" placeholder="Nome do vinho, ex: Casillero, Malbec" aria-label="Buscar vinho" autocomplete="off" enterkeyhint="search"><button type="submit" aria-label="Buscar">🔎</button></form>`;
  const nomePais = (PAISES.find(p => p[0] === pz.pais) || [])[2];
  const alvo = (pz.q ? '“' + pz.q + '”' : 'vinhos') + (pz.pais ? ' de ' + nomePais : ' importados');
  let corpo = '';
  if (pz.carregando) corpo = `<p class="pz-carr">🍷 Comparando preços de <b>${esc(alvo)}</b> em 5 supermercados…</p>`;
  else if (pz.erro) corpo = `<p class="rc-msg">${esc(pz.erro)}</p>`;
  else if (!pz.res && !pz.pais) corpo = '<p class="rc-vazio">Escolha um país acima ou digite o nome do vinho.</p>';
  else if (pz.res) {
    const todos = pz.res.itens || [];
    const tipos = TIPOS.filter(t => todos.some(x => x.tipo === t));
    let its = pz.tipo ? todos.filter(x => x.tipo === pz.tipo) : todos.slice();
    if (pz.ordem === 'litro') its.sort((a, b) => (a.porLitro || 1e9) - (b.porLitro || 1e9));
    else its.sort((a, b) => a.preco - b.preco);
    const lojasOk = (pz.res.lojas || []).filter(l => l.ok && l.n);
    const top = its[0];
    const hora = new Date(pz.res.hora || Date.now()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    corpo = !todos.length
      ? `<p class="rc-vazio">Nenhum vinho encontrado para <b>${esc(alvo)}</b> agora. Tente outro nome ou outro país.</p>`
      : `${top ? `<div class="pz-top"><span>🏆 ${pz.ordem === 'litro' ? 'Melhor preço por litro' : 'Mais barato'}${pz.tipo ? ' · ' + pz.tipo : ''}</span><strong>${brl(top.preco)}</strong><small>${esc(top.nome)} · ${esc(top.loja)}</small></div>` : ''}
<div class="pz-ctrl"><div class="pz-seg pz-ordem" role="group" aria-label="Ordenar">${[['preco', 'Menor preço'], ['litro', 'Preço por litro']].map(([k, n]) => `<button type="button" data-ordem="${k}" aria-pressed="${pz.ordem === k}">${n}</button>`).join('')}</div></div>
${tipos.length > 1 ? `<div class="rc-chips pz-tam" role="group" aria-label="Tipo de vinho"><button type="button" data-vtipo="" aria-pressed="${!pz.tipo}">Todos</button>${tipos.map(t => `<button type="button" data-vtipo="${t}" aria-pressed="${pz.tipo === t}">${t}</button>`).join('')}</div>` : ''}
<p class="pz-info">${its.length} ${its.length === 1 ? 'vinho' : 'vinhos'} em ${lojasOk.length} supermercados · atualizado às ${hora}</p>
<ul class="pz-lista">${its.map((x, i) => `<li class="${i === 0 ? 'pz-melhor' : ''}">
<span class="pz-foto">${x.foto ? `<img src="${esc(x.foto)}" alt="" loading="lazy">` : '🍷'}</span>
<div class="pz-meio"><b>${esc(x.nome)}</b><small>🏪 ${esc(x.loja)}${x.regiao ? ' · ' + esc(x.regiao) : ''}</small>
<small class="pz-tags">${x.paisNome ? `<i>${BANDEIRA[x.pais] || '🌍'} ${esc(x.paisNome)}</i>` : ''}${x.tipo ? `<i>${esc(x.tipo)}</i>` : ''}${x.ml && x.ml !== 750 ? `<i>${fmtMl(x.ml)}</i>` : ''}${x.porLitro ? `<i>${brl(x.porLitro)}/L</i>` : ''}</small>
<span class="pz-acoes"><a href="${esc(x.link)}" target="_blank" rel="noopener">Ver na loja ↗</a><button type="button" data-plista="${i}">🛒 Pôr na lista</button></span></div>
<div class="pz-preco">${i === 0 ? '<em>🏆</em>' : ''}<strong>${brl(x.preco)}</strong>${x.de ? `<s>${brl(x.de)}</s>` : ''}</div></li>`).join('')}</ul>`;
    const pg = pz.q ? pagos(pz.q) : [];
    if (pg.length) corpo += `<section class="rc-bloco pz-pagos"><h3>🧾 Você já pagou</h3>${pg.map(x => `<div><span>${esc(x.nome)}<small>${esc(x.local || 'Sem loja')}${x.data ? ' · ' + x.data.split('-').reverse().join('/') : ''}</small></span><b>${brl(x.preco)}</b></div>`).join('')}</section>`;
    pz.vis = its;
  }
  el.innerHTML = paises + busca + (pz.ok ? `<p class="pz-ok" role="status">${esc(pz.ok)}</p>` : '') + corpo +
    '<p class="rc-nota">Só vinhos importados (nacionais ficam de fora). Preços das lojas online de Atacadão, Super Nosso (BH), Giassi (SC), Mambo (SP) e Savegnago (interior SP). Podem mudar na loja física e a qualquer momento — confira antes de comprar.</p>';
}

/* ---------- Eventos ---------- */
painel.addEventListener('click', e => {
  const a = e.target.closest('[data-aba]');
  if (a) {
    aba = a.dataset.aba; erro = ''; render();
    if (aba === 'dia') atualizarDia(); else if (aba === 'precos') { if (!pz.res && !pz.carregando) buscarPreco(); } else if (aba !== 'fav') atualizarBase(aba);
    try { a.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }); } catch (x) {}
    return;
  }
  const ab = e.target.closest('[data-abrir]');
  if (ab) { abrir(ab.dataset.abrir); return; }
  if (e.target.closest('[data-voltar]')) { aberta = null; erro = ''; render(); return; }
  if (e.target.closest('#bbMais')) { if (aba === 'dia') atualizarDia(true); else if (aba !== 'fav') atualizarBase(aba, true); return; }
  const f = e.target.closest('[data-fav]');
  if (f) {
    const id = f.dataset.fav, d = cache[id];
    if (ehFav(id)) fav = fav.filter(x => x.id !== id);
    else if (d) {
      const b = listaAtual().find(x => x.id === id) || {};
      fav.unshift({ id: d.id, nome: d.nome, base: b.base || '', foto: d.foto && !/\/medium$/.test(d.foto) ? d.foto + '/medium' : (d.foto || '') });
    }
    salvar(); render(); return;
  }
  if (e.target.closest('[data-retraduzir]')) { const id = aberta; delete cache[id]; abrir(id); return; }
  if (e.target.closest('[data-orig]')) { original = !original; render(); return; }
  const p = e.target.closest('[data-passo]');
  if (p) { const k = 'p' + p.dataset.passo; feitos.has(k) ? feitos.delete(k) : feitos.add(k); render(); }
});
painel.addEventListener('click', e => {
  const t = e.target.closest('[data-pais]');
  if (t) { pz.pais = t.dataset.pais; if (!pz.pais && !pz.q) { pz.res = null; pz.ok = ''; pz.carregando = false; pzSeq++; render(); return; } buscarPreco(); return; }
  const o = e.target.closest('[data-ordem]');
  if (o) { pz.ordem = o.dataset.ordem; render(); return; }
  const z = e.target.closest('[data-vtipo]');
  if (z) { pz.tipo = z.dataset.vtipo; render(); return; }
  const l = e.target.closest('[data-plista]');
  if (l) {
    const x = (pz.vis || [])[+l.dataset.plista];
    const f = $('form'), n = $('nome'), p = $('preco');
    if (!x || !f || !n || !p) return;
    n.value = x.nome; p.value = x.preco.toFixed(2).replace('.', ',');
    try { f.requestSubmit(); } catch (er) { f.dispatchEvent(new Event('submit', { cancelable: true })); }
    pz.ok = '✓ ' + x.nome + ' (' + brl(x.preco) + ') foi para a sua Lista.';
    render();
  }
});
painel.addEventListener('submit', e => {
  if (e.target && e.target.id === 'pzForm') { e.preventDefault(); const i = $('pzQ'); pz.q = String(i && i.value || '').trim(); buscarPreco(); try { i.blur(); } catch (x) {} }
});
painel.addEventListener('change', e => {
  const c = e.target.closest('[data-ing]');
  if (c) { const k = 'i' + c.dataset.ing; c.checked ? feitos.add(k) : feitos.delete(k); }
});

/* ---------- Abas do app ---------- */
document.querySelectorAll('.tabs [role="tab"]').forEach(t => t.addEventListener('click', () => {
  const ativo = t.dataset.tab === 'bebidas';
  painel.hidden = !ativo;
  if (ativo) {
    t.setAttribute('aria-selected', 'true');
    document.querySelectorAll('.painel').forEach(p => { if (p !== painel) p.hidden = true; });
    render();
    if (aba === 'dia') atualizarDia(); else if (aba !== 'fav' && aba !== 'precos') atualizarBase(aba);
  }
}));
document.addEventListener('visibilitychange', () => { if (!document.hidden && !painel.hidden) { render(); if (aba === 'dia') atualizarDia(); } });

render();
if (dia !== hojeISO()) setTimeout(() => atualizarDia(), 2500);
})();
