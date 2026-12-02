/* Receitas: novas todo dia, em português (TheMealDB traduzido), com favoritas e categorias */
(function () {
'use strict';
const RKEY = 'receitas-v1';
const API = '/api/receitas';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const hojeISO = () => { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
const fmtDia = iso => new Date(iso + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

const CATS = [
  ['Chicken', '🍗', 'Frango'], ['Beef', '🥩', 'Carne'], ['Pasta', '🍝', 'Massas'], ['Seafood', '🐟', 'Peixes'],
  ['Dessert', '🍰', 'Sobremesas'], ['Vegetarian', '🥗', 'Vegetariana'], ['Breakfast', '🍳', 'Café da manhã'],
  ['Pork', '🥓', 'Porco'], ['Side', '🥔', 'Acompanhamentos'], ['Starter', '🥟', 'Entradas'], ['Vegan', '🌱', 'Vegana'], ['Lamb', '🍖', 'Cordeiro']
];

function ler() { try { const v = JSON.parse(localStorage.getItem(RKEY) || 'null'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
const db = ler();
let dia = db.dia || '', lista = Array.isArray(db.lista) ? db.lista : [];
let fav = Array.isArray(db.fav) ? db.fav : [];
let cache = db.cache && typeof db.cache === 'object' ? db.cache : {};
let porCat = db.porCat && typeof db.porCat === 'object' ? db.porCat : {};
function salvar() {
  // guarda no máximo 30 receitas completas (as favoritas ficam sempre)
  const ids = Object.keys(cache);
  if (ids.length > 30) ids.filter(id => !fav.some(f => f.id === id)).slice(0, ids.length - 30).forEach(id => delete cache[id]);
  try { localStorage.setItem(RKEY, JSON.stringify({ dia, lista, fav, cache, porCat })); }
  catch (e) { cache = {}; try { localStorage.setItem(RKEY, JSON.stringify({ dia, lista, fav, cache, porCat })); } catch (x) {} }
}

let aba = 'dia', aberta = null, original = false, carregando = false, erro = '', feitos = new Set();

/* ---------- Monta a aba ---------- */
const painel = $('p-receitas');
if (!painel) return;
painel.innerHTML = `
<section class="rc-topo">
<div><span class="rc-sup">🍳 Receitas do dia</span><strong id="rcData"></strong><small id="rcInfo">Novas receitas todos os dias, em português</small></div>
<button type="button" class="rc-mais" id="rcMais" aria-label="Trocar por outras receitas">↻ Outras</button>
</section>
<div class="rc-chips" id="rcChips" role="group" aria-label="Escolher receitas"></div>
<p id="rcMsg" class="rc-msg" role="status" aria-live="polite"></p>
<div id="rcGrade" class="rc-grade" aria-label="Receitas"></div>
<article id="rcDet" class="rc-det" hidden aria-live="polite"></article>`;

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
    const j = await pegar('dia=' + hoje + (forcar ? '&n=' + Date.now() : ''));
    if (Array.isArray(j.receitas) && j.receitas.length) { lista = j.receitas; dia = hoje; salvar(); }
    else erro = 'Não encontrei receitas agora. Tente de novo daqui a pouco.';
  } catch (e) { erro = lista.length ? 'Sem internet: mostrando as últimas receitas salvas.' : 'Sem conexão. Conecte à internet para ver as receitas.'; }
  carregando = false; render();
}
async function atualizarCat(cat, forcar) {
  const hoje = hojeISO(), c = porCat[cat];
  if (carregando || (!forcar && c && c.dia === hoje && c.lista.length)) return;
  carregando = true; erro = ''; render();
  try {
    const j = await pegar('cat=' + encodeURIComponent(cat) + '&dia=' + hoje + (forcar ? '&n=' + (Date.now() % 1e9) : ''));
    if (Array.isArray(j.receitas)) { porCat[cat] = { dia: hoje, lista: j.receitas }; salvar(); }
  } catch (e) { erro = 'Sem conexão. Tente de novo.'; }
  carregando = false; render();
}
async function abrir(id) {
  aberta = id; original = false; feitos = new Set(); render();
  try { window.scrollTo({ top: painel.offsetTop - 8, behavior: 'smooth' }); } catch (e) {}
  if (cache[id]) return;
  try {
    const j = await pegar('id=' + encodeURIComponent(id));
    if (j.receita) { cache[id] = j.receita; if (j.receita.traduzida) salvar(); }
  } catch (e) { erro = 'Não consegui abrir a receita. Verifique a internet.'; }
  if (aberta === id) render();
}

/* ---------- Tela ---------- */
const listaAtual = () => aba === 'dia' ? lista : aba === 'fav' ? fav : ((porCat[aba] || {}).lista || []);
const ehFav = id => fav.some(f => f.id === id);
function cartao(r) {
  const sub = [r.cat, r.area].filter(Boolean).join(' · ');
  return `<button type="button" class="rc-card" data-abrir="${esc(r.id)}" aria-label="Abrir receita ${esc(r.nome)}">
<span class="rc-foto">${r.foto ? `<img src="${esc(r.foto)}" alt="" loading="lazy" decoding="async">` : ''}${ehFav(r.id) ? '<i class="rc-estrela" aria-hidden="true">⭐</i>' : ''}</span>
<b>${esc(r.nome || r.nomeEn)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
}
function detalhe() {
  const r = cache[aberta];
  const base = listaAtual().find(x => x.id === aberta) || fav.find(x => x.id === aberta) || {};
  const voltar = '<button type="button" class="rc-voltar" data-voltar>‹ Voltar</button>';
  if (!r) return `${voltar}<div class="rc-carr">${base.foto ? `<img src="${esc(base.foto)}" alt="">` : ''}<p>${erro ? esc(erro) : 'Abrindo e traduzindo a receita…'}</p></div>`;
  const t = x => original ? x.o : x.t;
  const sub = [r.cat, r.area && 'Cozinha ' + r.area.toLowerCase()].filter(Boolean).join(' · ');
  const fe = ehFav(r.id);
  return `${voltar}
<div class="rc-hero"><img src="${esc(r.foto)}" alt="Foto da receita ${esc(r.nome)}"></div>
<h2>${esc(original ? r.nomeEn : r.nome)}</h2>${sub ? `<p class="rc-sub">${esc(sub)}</p>` : ''}
<div class="rc-acoes">
<button type="button" data-fav="${esc(r.id)}" aria-pressed="${fe}">${fe ? '⭐ Favorita' : '☆ Favoritar'}</button>
${r.video ? `<a href="${esc(r.video)}" target="_blank" rel="noopener">▶ Ver vídeo</a>` : ''}
<button type="button" data-orig aria-pressed="${original}">${original ? '🇧🇷 Ver em português' : '🌐 Ver original (inglês)'}</button>
</div>
<section class="rc-bloco"><h3>🧺 Ingredientes <small>${r.ingredientes.length}</small></h3>
<ul class="rc-ing">${r.ingredientes.map((x, i) => `<li><label><input type="checkbox" data-ing="${i}"${feitos.has('i' + i) ? ' checked' : ''}><span>${esc(t(x))}</span></label></li>`).join('')}</ul></section>
<section class="rc-bloco"><h3>👩‍🍳 Modo de preparo</h3>
<ol class="rc-passos">${r.passos.map((x, i) => `<li class="${feitos.has('p' + i) ? 'feito' : ''}"><button type="button" data-passo="${i}" aria-pressed="${feitos.has('p' + i)}"><i>${i + 1}</i><span>${esc(t(x))}</span></button></li>`).join('')}</ol>
<p class="rc-dica">Toque em um passo para marcar como feito.</p></section>
${r.traduzida ? '' : '<p class="rc-msg">A tradução falhou desta vez. <button type="button" class="rc-voltar" data-retraduzir>🇧🇷 Tentar traduzir de novo</button></p>'}
<p class="rc-nota">Receita do TheMealDB${r.traduzida ? ', traduzida automaticamente' : ''}. Medidas: 1 xícara ≈ 240 ml · 1 colher de sopa ≈ 15 ml · 1 onça (oz) ≈ 28 g · 1 libra (lb) ≈ 450 g.${r.fonte ? ` <a href="${esc(r.fonte)}" target="_blank" rel="noopener">Fonte original</a>` : ''}</p>`;
}
function render() {
  $('rcData').textContent = fmtDia(hojeISO()).replace(/^./, c => c.toUpperCase());
  const nomeAba = aba === 'dia' ? 'Receitas do dia' : aba === 'fav' ? 'Suas favoritas' : (CATS.find(c => c[0] === aba) || [, , ''])[2];
  $('rcInfo').textContent = aba === 'dia' ? (dia === hojeISO() ? '12 receitas novas hoje, em português' : 'Novas receitas todos os dias, em português') : nomeAba;
  $('rcMais').hidden = aba === 'fav';
  $('rcMais').disabled = carregando;
  $('rcMais').textContent = carregando ? '… Buscando' : '↻ Outras';
  $('rcChips').innerHTML = [['dia', '✨', 'Do dia'], ['fav', '⭐', 'Favoritas' + (fav.length ? ' (' + fav.length + ')' : '')]].concat(CATS)
    .map(([k, ic, n]) => `<button type="button" data-aba="${k}" aria-pressed="${k === aba}">${ic} ${esc(n)}</button>`).join('');
  const det = $('rcDet'), grade = $('rcGrade');
  det.hidden = !aberta; grade.hidden = !!aberta; $('rcChips').hidden = !!aberta;
  if (aberta) { det.innerHTML = detalhe(); $('rcMsg').textContent = ''; return; }
  const ls = listaAtual();
  $('rcMsg').textContent = erro || (carregando && !ls.length ? 'Buscando receitas…' : '');
  grade.innerHTML = ls.length ? ls.map(cartao).join('')
    : aba === 'fav' ? '<p class="rc-vazio">Nenhuma favorita ainda. Abra uma receita e toque em ☆ Favoritar.</p>'
    : carregando ? Array.from({ length: 6 }, () => '<span class="rc-card rc-esq" aria-hidden="true"><span class="rc-foto"></span><b></b><small></small></span>').join('') : '';
}

/* ---------- Eventos ---------- */
painel.addEventListener('click', e => {
  const a = e.target.closest('[data-aba]');
  if (a) {
    aba = a.dataset.aba; erro = ''; render();
    if (aba === 'dia') atualizarDia(); else if (aba !== 'fav') atualizarCat(aba);
    try { a.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }); } catch (x) {}
    return;
  }
  const ab = e.target.closest('[data-abrir]');
  if (ab) { abrir(ab.dataset.abrir); return; }
  if (e.target.closest('[data-voltar]')) { aberta = null; erro = ''; render(); return; }
  if (e.target.closest('#rcMais')) { if (aba === 'dia') atualizarDia(true); else if (aba !== 'fav') atualizarCat(aba, true); return; }
  const f = e.target.closest('[data-fav]');
  if (f) {
    const id = f.dataset.fav, r = cache[id];
    if (ehFav(id)) fav = fav.filter(x => x.id !== id);
    else if (r) fav.unshift({ id: r.id, nome: r.nome, nomeEn: r.nomeEn, cat: r.cat, area: r.area, foto: r.foto && !/\/medium$/.test(r.foto) ? r.foto + '/medium' : (r.foto || '') });
    salvar(); render(); return;
  }
  if (e.target.closest('[data-retraduzir]')) { const id = aberta; delete cache[id]; abrir(id); return; }
  if (e.target.closest('[data-orig]')) { original = !original; render(); return; }
  const p = e.target.closest('[data-passo]');
  if (p) { const k = 'p' + p.dataset.passo; feitos.has(k) ? feitos.delete(k) : feitos.add(k); render(); }
});
painel.addEventListener('change', e => {
  const c = e.target.closest('[data-ing]');
  if (c) { const k = 'i' + c.dataset.ing; c.checked ? feitos.add(k) : feitos.delete(k); }
});

/* ---------- Abas do app ---------- */
document.querySelectorAll('.tabs [role="tab"]').forEach(t => t.addEventListener('click', () => {
  const ativo = t.dataset.tab === 'receitas';
  painel.hidden = !ativo;
  if (ativo) {
    t.setAttribute('aria-selected', 'true');
    document.querySelectorAll('.painel').forEach(p => { if (p !== painel) p.hidden = true; });
    render();
    if (aba === 'dia') atualizarDia(); else if (aba !== 'fav') atualizarCat(aba);
  }
}));
document.addEventListener('visibilitychange', () => { if (!document.hidden && !painel.hidden) { render(); if (aba === 'dia') atualizarDia(); } });

render();
// busca as receitas do dia em segundo plano para já estarem prontas
if (dia !== hojeISO()) setTimeout(() => atualizarDia(), 1500);
})();
