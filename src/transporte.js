/* Transporte e Gasolina: aba própria, atalhos na tela inicial, saldo do mês e gráficos (cada tipo separado) */
(function () {
'use strict';
const TKEY = 'transporte-gasolina-v1';
const RKEY = 'renda-mes-v1';
const GKEY = 'gastos-compras-v1';
const $ = id => document.getElementById(id);
const r2 = v => Math.round(v * 100) / 100;
const brl = v => (+v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const curto = v => v >= 1000 ? 'R$' + (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'mil' : 'R$' + Math.round(v);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const hojeISO = () => { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
const mesAtual = () => hojeISO().slice(0, 7);
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const nomeMes = m => MESES[+m.slice(5, 7) - 1];
const abrevMes = m => nomeMes(m).slice(0, 3);
const fmtData = iso => iso.slice(8, 10) + '/' + iso.slice(5, 7);
function parseValor(s) {
  let v = String(s || '').trim().replace(/R\$|\s|L$/gi, '');
  if (v.includes(',')) v = v.replace(/\./g, '').replace(',', '.');
  return parseFloat(v);
}
function ler(k, def) { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? def : v; } catch (e) { return def; } }

let regs = ler(TKEY, []); if (!Array.isArray(regs)) regs = [];
let renda = ler(RKEY, {}); if (!renda || typeof renda !== 'object') renda = {};

/* Cada tipo tem seu ícone e sua cor */
const TIPOS = [
  ['Gasolina', '⛽', '#ff8a3d'], ['Ônibus', '🚌', '#3fa9ff'], ['Uber/99', '🚗', '#ffd23f'], ['Moto Uber', '🏍️', '#eeeeee'], ['Metrô/Trem', '🚇', '#a66bff'],
  ['Táxi', '🚕', '#ff5fa2'], ['Caminhão', '🚚', '#d2a06a'], ['Van escolar', '🚐', '#2ee6c9'], ['Estacionamento', '🅿️', '#ff5a52'],
  ['Pedágio', '🛣️', '#9be15d'], ['Outro', '🎫', '#b0bec5']
];
const NOMES = TIPOS.map(t => t[0]);
const icDe = k => (TIPOS.find(t => t[0] === k) || TIPOS[TIPOS.length - 1])[1];
const corDe = k => (TIPOS.find(t => t[0] === k) || TIPOS[TIPOS.length - 1])[2];
const chave = r => r.tipo === 'Gasolina' ? 'Gasolina' : (NOMES.includes(r.sub) ? r.sub : 'Outro');
const COR_COMPRAS = '#22d46f';

let sel = 'Gasolina', mes = mesAtual(), armado = null, armTimer = null, novo = null, editRenda = false;

const doMes = m => regs.filter(r => r && r.data && r.data.slice(0, 7) === m);
const somaArr = arr => r2(arr.reduce((s, r) => s + (+r.valor || 0), 0));
function porTipo(arr) {
  const t = {};
  arr.forEach(r => { const k = chave(r); t[k] = r2((t[k] || 0) + (+r.valor || 0)); });
  return t;
}
function compras(m) {
  const g = ler(GKEY, []);
  return Array.isArray(g) ? r2(g.filter(x => x && x.data && String(x.data).slice(0, 7) === m).reduce((s, x) => s + (+x.valor || 0), 0)) : 0;
}
const rendaDe = m => renda[m] != null ? renda[m] : (renda.padrao != null ? renda.padrao : null);
function mesesAte(m, n) {
  const [y, mm] = m.split('-').map(Number), out = [];
  for (let i = n - 1; i >= 0; i--) { const d = new Date(y, mm - 1 - i, 1); out.push(d.getFullYear() + '-' + p2(d.getMonth() + 1)); }
  return out;
}
const mesAnterior = m => mesesAte(m, 2)[0];
function salvar() { try { localStorage.setItem(TKEY, JSON.stringify(regs)); } catch (e) {} render(); }
function salvarRenda() { try { localStorage.setItem(RKEY, JSON.stringify(renda)); } catch (e) {} render(); }

/* ---------- Monta a aba ---------- */
const painel = $('p-transporte');
if (!painel) return;
painel.innerHTML = `
<div class="mes"><span>Mês</span><input type="month" id="tpMes" aria-label="Mês"></div>
<section class="tp-hero" id="tpHero" aria-live="polite"></section>
<div class="tp-sec"><h3>Gastos por tipo</h3><b id="tpTotTipos"></b></div>
<div class="tp-tiles" id="tpTiles"></div>
<section class="card tp-graf"><h3>Para onde foi o dinheiro</h3><div id="tpDonut"></div></section>
<section class="card tp-graf"><h3>Últimos 6 meses</h3><div id="tpBarras"></div></section>
<section class="card tp-add" id="tpAdd">
<h3>Adicionar gasto</h3>
<div class="tp-subs" id="tpSubs" role="group" aria-label="Tipo de gasto">${TIPOS.map(([s, i, c]) => `<button type="button" data-s="${esc(s)}" style="--sc:${c}">${i} ${esc(s)}</button>`).join('')}</div>
<form id="tpForm" class="tp-form" novalidate>
<input id="tpValor" placeholder="Valor (ex: 150,00)" inputmode="decimal" autocomplete="off" aria-label="Valor">
<input id="tpLitros" placeholder="Litros (opcional)" inputmode="decimal" autocomplete="off" aria-label="Litros">
<input id="tpDesc" class="full" placeholder="Posto (opcional)" autocomplete="off" aria-label="Descrição">
<input id="tpData" type="date" aria-label="Data">
<button type="submit">Adicionar</button>
</form>
<p id="tpMsg" role="status" aria-live="polite"></p>
</section>
<h3 class="tp-tit">Lançamentos do mês</h3>
<ul id="tpLista" aria-label="Lançamentos de transporte e gasolina"></ul>
<div id="tpVazio" class="vazio" hidden>Nenhum gasto com gasolina ou transporte neste mês.</div>`;
$('tpMes').value = mes;
$('tpData').value = hojeISO();

/* ---------- Atalhos na tela inicial ---------- */
const resumo = document.querySelector('#p-lista .resumo');
const atalhos = document.createElement('div');
atalhos.className = 'tp-atalhos';
atalhos.id = 'tpAtalhos';
if (resumo) resumo.insertAdjacentElement('afterend', atalhos);

/* ---------- Gráficos ---------- */
function donut(partes) {
  partes = partes.filter(p => p.v > 0);
  const total = partes.reduce((s, p) => s + p.v, 0);
  const R = 15.9155, C = 100;
  let off = 25, arcos = '';
  const gap = partes.length > 1 ? 0.8 : 0;
  partes.forEach(p => {
    const len = (p.v / total) * C, vis = Math.max(0.4, len - gap);
    arcos += `<circle cx="21" cy="21" r="${R}" fill="none" stroke="${p.cor}" stroke-width="5.2" stroke-dasharray="${vis.toFixed(2)} ${(C - vis).toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}"/>`;
    off -= len;
  });
  const svg = `<svg viewBox="0 0 42 42" class="tp-donut-svg" role="img" aria-label="Divisão dos gastos do mês">
<circle cx="21" cy="21" r="${R}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="5.2"/>${arcos}
<text x="21" y="19.6" text-anchor="middle" class="tp-dn-l">Total</text>
<text x="21" y="24.4" text-anchor="middle" class="tp-dn-v">${esc(curto(total))}</text></svg>`;
  const leg = partes.length ? partes.map(p => `<div class="tp-leg"><i style="background:${p.cor}"></i><span>${p.ic} ${esc(p.nome)}</span><b>${brl(p.v)}</b><small>${Math.round(p.v / total * 100)}%</small></div>`).join('')
    : '<p class="status" style="margin:0">Nenhum gasto neste mês ainda.</p>';
  return `<div class="tp-donut">${svg}<div class="tp-legs">${leg}</div></div>`;
}
function barras(m) {
  const ms = mesesAte(m, 6);
  const dados = ms.map(x => { const t = porTipo(doMes(x)); return { m: x, t, tot: r2(Object.values(t).reduce((a, b) => a + b, 0)) }; });
  const max = Math.max(1, ...dados.map(d => d.tot));
  const W = 320, H = 172, base = 142, topo = 20, larg = W / 6, bw = 26;
  let g = '';
  [0.5, 1].forEach(f => { const y = base - (base - topo) * f; g += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="rgba(255,255,255,.07)" stroke-dasharray="3 4"/>`; });
  dados.forEach((d, i) => {
    const cx = larg * i + larg / 2, atual = d.m === m, x = cx - bw / 2;
    let y = base;
    const fatias = NOMES.filter(k => d.t[k] > 0);
    fatias.forEach((k, j) => {
      const h = Math.max(2, (d.t[k] / max) * (base - topo));
      y -= h;
      const topoDaPilha = j === fatias.length - 1;
      g += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" fill="${corDe(k)}" opacity="${atual ? 1 : .6}"${topoDaPilha ? ' rx="0"' : ''}/>`;
      if (j > 0) g += `<line x1="${x}" x2="${x + bw}" y1="${y + h}" y2="${y + h}" stroke="#0b1f14" stroke-width="1"/>`;
    });
    if (d.tot > 0) g += `<text x="${cx}" y="${y - 5}" text-anchor="middle" class="tp-bv${atual ? '' : ' ap'}">${esc(curto(d.tot))}</text>`;
    g += `<text x="${cx}" y="${base + 18}" text-anchor="middle" class="tp-bm${atual ? ' at' : ''}">${abrevMes(d.m)}</text>`;
  });
  g += `<line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="rgba(255,255,255,.18)"/>`;
  const usados = NOMES.filter(k => dados.some(d => d.t[k] > 0));
  const leg = usados.map(k => `<span><i style="background:${corDe(k)}"></i>${icDe(k)} ${esc(k)}</span>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="tp-barras" role="img" aria-label="Gastos por tipo nos últimos 6 meses">${g}</svg>
${usados.length ? `<div class="tp-leg-l">${leg}</div>` : '<p class="status tp-sem">Os gastos vão aparecer aqui conforme você lança.</p>'}`;
}
function variacao(atual, ant) {
  if (!ant) return '';
  const d = r2(atual - ant);
  if (!d) return '<em class="tp-var">igual ao mês passado</em>';
  return `<em class="tp-var ${d > 0 ? 'sobe' : 'desce'}">${d > 0 ? '▲' : '▼'} ${brl(Math.abs(d))} vs ${abrevMes(mesAnterior(mes))}</em>`;
}

/* ---------- Render ---------- */
function render() {
  const d = doMes(mes), tMes = porTipo(d), tAnt = porTipo(doMes(mesAnterior(mes)));
  const gt = somaArr(d), gc = compras(mes);
  const total = r2(gt + gc), r = rendaDe(mes);

  // Saldo
  let hero = `<div class="tp-h-top"><span>💰 Saldo de ${nomeMes(mes)}</span>${r != null && !editRenda ? `<button type="button" class="tp-h-bt" data-renda>Renda ${brl(r)} ✎</button>` : ''}</div>`;
  if (r != null && !editRenda) {
    const saldo = r2(r - total), pct = r > 0 ? Math.min(100, total / r * 100) : 100;
    hero += `<strong class="tp-saldo${saldo < 0 ? ' neg' : ''}">${brl(saldo)}</strong>
<div class="tp-hbar"><i style="width:${pct.toFixed(1)}%;background:${pct < 70 ? '#fff' : pct < 90 ? '#ffd23f' : '#ff5a52'}"></i></div>
<div class="tp-h-rod"><span>Gastou ${brl(total)}</span><span>${r > 0 ? Math.round(total / r * 100) : 0}% da renda</span></div>
<p class="tp-h-msg">${saldo < 0 ? `Você passou ${brl(-saldo)} da sua renda este mês.` : `Ainda sobram ${brl(saldo)} para o resto do mês.`}</p>`;
  } else {
    hero += `<p class="tp-h-msg">${editRenda ? 'Quanto você recebe por mês?' : 'Informe quanto você recebe no mês para ver o saldo.'}</p>
<form id="tpRendaForm" class="tp-renda" novalidate><input id="tpRenda" inputmode="decimal" placeholder="Ex: 3.000,00" autocomplete="off" aria-label="Renda do mês" value="${r != null ? r.toFixed(2).replace('.', ',') : ''}"><button type="submit">Salvar</button></form>`;
  }
  $('tpHero').innerHTML = hero;

  // Um cartão para cada tipo usado no mês
  const usados = NOMES.filter(k => tMes[k] > 0).sort((a, b) => tMes[b] - tMes[a]);
  $('tpTotTipos').textContent = usados.length ? brl(gt) : '';
  // A Van escolar sempre aparece, mesmo sem gasto no mês
  const cartoes = usados.includes('Van escolar') ? usados : usados.concat('Van escolar');
  $('tpTiles').innerHTML = cartoes.map(k => {
    const regsK = d.filter(x => chave(x) === k);
    let info = regsK.length ? `${regsK.length} ${regsK.length === 1 ? 'lançamento' : 'lançamentos'}` : 'Nenhum lançamento · toque para lançar';
    if (k === 'Gasolina') {
      const litros = r2(regsK.reduce((s, x) => s + (+x.litros || 0), 0));
      const valComL = r2(regsK.filter(x => x.litros > 0).reduce((s, x) => s + x.valor, 0));
      if (litros) info += ` · ${litros.toLocaleString('pt-BR')} L · ${brl(valComL / litros)}/L`;
    }
    const v = tMes[k] || 0, pct = gt ? Math.round(v / gt * 100) : 0;
    return `<button type="button" class="tp-tile" data-novo="${esc(k)}" style="--c:${corDe(k)}"><i>${icDe(k)}</i><span>${esc(k)}</span><strong>${brl(v)}</strong><small>${info}</small>${variacao(v, tAnt[k] || 0)}<u style="width:${pct}%"></u></button>`;
  }).join('');

  $('tpDonut').innerHTML = donut([{ nome: 'Compras', ic: '🛒', v: gc, cor: COR_COMPRAS }]
    .concat(usados.map(k => ({ nome: k, ic: icDe(k), v: tMes[k], cor: corDe(k) }))));
  $('tpBarras').innerHTML = barras(mes);

  // Formulário
  document.querySelectorAll('#tpSubs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.s === sel)));
  const gas = sel === 'Gasolina';
  $('tpLitros').hidden = !gas;
  $('tpForm').classList.toggle('sem-litros', !gas);
  $('tpDesc').placeholder = gas ? 'Posto (opcional)' : 'Descrição (opcional, ex: ida ao trabalho)';
  $('tpAdd').style.setProperty('--c', corDe(sel));
  $('tpForm').querySelector('button[type="submit"]').textContent = 'Adicionar ' + icDe(sel) + ' ' + sel;

  // Lista
  const lista = d.slice().sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
  $('tpLista').innerHTML = lista.map(x => {
    const k = chave(x), cor = corDe(k), ic = icDe(k);
    const tit = k === 'Gasolina' ? (x.desc || 'Gasolina') : k;
    const det = [fmtData(x.data)];
    if (k === 'Gasolina') { if (x.desc) det.unshift('Gasolina'); if (x.litros > 0) det.push(`${(+x.litros).toLocaleString('pt-BR')} L · ${brl(x.valor / x.litros)}/L`); }
    else if (x.desc) det.push(x.desc);
    const rem = armado === x.id
      ? `<button type="button" class="danger" data-rm="${x.id}">Apagar?</button>`
      : `<button type="button" class="tp-rm" data-rm="${x.id}" aria-label="Remover ${esc(tit)}">✕</button>`;
    return `<li class="tp-li${novo === x.id ? ' novo' : ''}" style="--c:${cor}"><span class="tp-ic">${ic}</span><span class="tp-meio"><b>${esc(tit)}</b><small>${esc(det.join(' · '))}</small></span><span class="tp-val">${brl(x.valor)}</span>${rem}</li>`;
  }).join('');
  novo = null;
  $('tpVazio').hidden = lista.length > 0;

  renderAtalhos();
}
/* Quanto foi aplicado em investimentos no mês (compras de ações/FIIs e aplicações em renda fixa) */
const IKEY = 'investimentos-v1';
function investidoNoMes(m) {
  const db = ler(IKEY, {}), ativos = db && Array.isArray(db.ativos) ? db.ativos : [];
  let s = 0;
  ativos.forEach(a => {
    if (!a) return;
    if (a.diario && Array.isArray(a.lotes)) { a.lotes.forEach(l => { if (l && l.data && String(l.data).slice(0, 7) === m) s += +l.v || 0; }); return; }
    if (!a.data || String(a.data).slice(0, 7) !== m) return;
    s += a.aplicado != null ? (+a.aplicado || 0) : (+a.qtd || 0) * (+a.pm || 0);
  });
  return r2(s);
}
function renderAtalhos() {
  const m = mesAtual();
  const transp = somaArr(doMes(m));
  // Investir não é gastar: o investido no mês aparece à parte, embaixo do valor
  const gastos = r2(compras(m) + transp), inv = investidoNoMes(m);
  atalhos.innerHTML =
    `<button type="button" class="tp-at tp-at-gastos" data-ir="saldo" style="--c:#f5c518"><i>💰</i><span>Gastos</span><b>${brl(gastos)}</b>${inv > 0 ? `<em>+ ${brl(inv)} investido</em>` : ''}</button>`
    + `<button type="button" class="tp-at tp-at-transp" data-ir="saldo" style="--c:#3fa9ff"><i>🚗</i><span>Transporte</span><b>${brl(transp)}</b></button>`;
}

/* ---------- Abas ---------- */
const tab = $('t-transporte');
function irParaForm() { setTimeout(() => { try { $('tpAdd').scrollIntoView({ behavior: 'smooth', block: 'start' }); $('tpValor').focus({ preventScroll: true }); } catch (e) {} }, 60); }
function abrir(foco) {
  if (tab) tab.click();
  if (NOMES.includes(foco)) { sel = foco; render(); irParaForm(); }
  else if (foco === 'novo') irParaForm();
  else setTimeout(() => { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {} }, 30);
}
document.querySelectorAll('.tabs [role="tab"]').forEach(t => t.addEventListener('click', () => {
  const ativo = t.dataset.tab === 'transporte';
  painel.hidden = !ativo;
  if (ativo) {
    t.setAttribute('aria-selected', 'true');
    document.querySelectorAll('.painel').forEach(p => { if (p !== painel) p.hidden = true; });
    render();
  } else renderAtalhos();
}));
atalhos.addEventListener('click', e => { const b = e.target.closest('button[data-ir]'); if (b) abrir(b.dataset.ir); });

/* ---------- Eventos da aba ---------- */
$('tpMes').addEventListener('change', () => { mes = $('tpMes').value || mesAtual(); editRenda = false; render(); });
$('tpSubs').addEventListener('click', e => { const b = e.target.closest('button[data-s]'); if (b) { sel = b.dataset.s; render(); } });
$('tpForm').addEventListener('submit', e => {
  e.preventDefault();
  const gas = sel === 'Gasolina';
  const valor = parseValor($('tpValor').value), data = $('tpData').value;
  const lt = gas && $('tpLitros').value.trim() ? parseValor($('tpLitros').value) : null;
  const m = t => { $('tpMsg').textContent = t; };
  if (!isFinite(valor) || valor <= 0) { m('Digite um valor válido, como 150,00.'); return; }
  if (lt !== null && !(isFinite(lt) && lt > 0)) { m('Litros inválidos. Use um número como 35,5.'); return; }
  if (!data) { m('Escolha a data.'); return; }
  const reg = { id: Date.now(), tipo: gas ? 'Gasolina' : 'Transporte', valor: r2(valor), data, desc: $('tpDesc').value.trim().slice(0, 60) };
  if (!gas) reg.sub = sel;
  if (lt) reg.litros = r2(lt);
  regs.push(reg);
  novo = reg.id;
  mes = data.slice(0, 7); $('tpMes').value = mes;
  $('tpValor').value = ''; $('tpLitros').value = ''; $('tpDesc').value = '';
  m('✓ ' + icDe(sel) + ' ' + sel + ' de ' + brl(reg.valor) + ' adicionado.');
  salvar();
});
painel.addEventListener('click', e => {
  if (e.target.closest('[data-renda]')) { editRenda = true; render(); const i = $('tpRenda'); if (i) { i.focus(); i.select(); } return; }
  const t = e.target.closest('button[data-novo]');
  if (t) { sel = t.dataset.novo; render(); irParaForm(); return; }
  const b = e.target.closest('button[data-rm]');
  if (!b) return;
  const id = Number(b.dataset.rm);
  if (armado !== id) {
    armado = id; clearTimeout(armTimer);
    armTimer = setTimeout(() => { armado = null; render(); }, 4000);
    render(); return;
  }
  clearTimeout(armTimer); armado = null;
  regs = regs.filter(x => x.id !== id);
  salvar();
});
painel.addEventListener('submit', e => {
  if (!e.target || e.target.id !== 'tpRendaForm') return;
  e.preventDefault();
  const v = parseValor($('tpRenda').value);
  if (!isFinite(v) || v < 0) { $('tpRenda').setCustomValidity('Valor inválido'); $('tpRenda').reportValidity(); return; }
  renda[mes] = r2(v);
  if (mes >= mesAtual() || renda.padrao == null) renda.padrao = r2(v);
  editRenda = false;
  salvarRenda();
});

/* Atualiza saldo quando o app registra uma compra */
let pend = 0;
try {
  const orig = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    orig.call(this, k, v);
    if (k === GKEY || k === IKEY) { clearTimeout(pend); pend = setTimeout(() => { painel.hidden ? renderAtalhos() : render(); }, 0); }
  };
} catch (e) {}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { painel.hidden ? renderAtalhos() : render(); } });

render();
const porHash = () => { if (location.hash === '#transporte') abrir(); };
porHash();
window.addEventListener('hashchange', porHash);
})();
