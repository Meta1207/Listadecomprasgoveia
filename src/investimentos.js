/* Investimentos: FIIs, Ações, CDB (inclusive rendimento diário), LCI/LCA e Tesouro — carteira, rentabilidade, proventos e alocação */
(function () {
'use strict';
const IKEY = 'investimentos-v1';
const $ = id => document.getElementById(id);
const r2 = v => Math.round(v * 100) / 100;
const brl = v => (+v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const num = (v, d = 2) => (+v || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = v => (v > 0 ? '+' : '') + num(v, 2) + '%';
const curto = v => Math.abs(v) >= 1e6 ? 'R$' + (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'mi'
  : Math.abs(v) >= 1000 ? 'R$' + (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'mil' : 'R$' + Math.round(v);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const isoDe = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const hojeISO = () => isoDe(new Date());
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const fmtData = iso => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '';
const dias = (a, b) => Math.max(0, Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5));
function parseValor(s) {
  let v = String(s || '').trim().replace(/R\$|\s|%/gi, '');
  if (v.includes(',')) v = v.replace(/\./g, '').replace(',', '.');
  return parseFloat(v);
}
function ler() { try { const v = JSON.parse(localStorage.getItem(IKEY) || 'null'); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } }

/* Classes: nome, ícone, cor, tipo (rv = renda variável, rf = renda fixa) */
const CLASSES = [
  ['FIIs', '🏢', '#f5b942', 'rv'], ['Ações', '📈', '#4f9dff', 'rv'], ['CDB', '🏦', '#2fd08a', 'rf'],
  ['LCI/LCA', '🌾', '#9be15d', 'rf'], ['Tesouro', '🇧🇷', '#c58bff', 'rf']
];
const NOMES = CLASSES.map(c => c[0]);
const cl = k => CLASSES.find(c => c[0] === k) || CLASSES[0];
const icDe = k => cl(k)[1], corDe = k => cl(k)[2], ehRV = k => cl(k)[3] === 'rv';
const isento = k => k === 'LCI/LCA';
const ehDiario = a => !!(a && a.diario && Array.isArray(a.lotes));

let db = ler() || {};
let ativos = Array.isArray(db.ativos) ? db.ativos : [];
let prov = Array.isArray(db.prov) ? db.prov : [];
let ign = Array.isArray(db.ign) ? db.ign : []; // proventos automáticos que você apagou (não voltam)
let ref = Object.assign({ cdi: 13.65, ipca: 4.5, auto: true, div: true }, db.ref || {});
let live = Object.assign({ status: 'idle', hora: null, fonte: '' }, db.live || {}); live.status = live.hora ? 'velho' : 'idle';
let divInfo = Object.assign({ hora: null, n: 0 }, db.div || {}); divInfo.status = divInfo.hora ? 'ok' : 'idle';
function salvar() { try { localStorage.setItem(IKEY, JSON.stringify({ ativos, prov, ign, ref, live: { hora: live.hora, fonte: live.fonte }, div: { hora: divInfo.hora, n: divInfo.n } })); } catch (e) {} render(); }

let sel = 'FIIs', aberto = null, acao = null, armado = null, armTimer = null, novo = null, filtro = 'Todas';

/* ---------- Cálculos ---------- */
function taxaAnual(a) {
  const t = +a.taxa || 0;
  if (a.idx === 'CDI') return ref.cdi * t / 100;
  if (a.idx === 'IPCA+') return (1 + ref.ipca / 100) * (1 + t / 100) * 100 - 100;
  return t; // Pré
}
function aliquotaIR(d) { return d <= 180 ? 22.5 : d <= 360 ? 20 : d <= 720 ? 17.5 : 15; }
/* CDB de rendimento diário: cada aplicação (lote) rende desde a sua data e tem o seu próprio IR */
function calcDiario(a) {
  const hoje = hojeISO(), t = taxaAnual(a) / 100;
  let inv = 0, bruto = 0, ir = 0;
  a.lotes.forEach(l => {
    const d = dias(l.data, hoje), b = l.v * Math.pow(1 + t, d / 365);
    inv += l.v; bruto += b; ir += Math.max(0, b - l.v) * aliquotaIR(d) / 100;
  });
  inv = r2(inv); bruto = r2(bruto); ir = r2(ir);
  const ganho = bruto - inv, liq = r2(bruto - ir);
  const aliq = ganho > 0 ? ir / ganho * 100 : 22.5;
  const diaB = bruto * (Math.pow(1 + t, 1 / 252) - 1); // por dia útil
  const diaL = diaB * (1 - aliq / 100);
  const d0 = a.lotes.length ? dias(a.lotes.map(l => l.data).sort()[0], hoje) : 0;
  return { inv, atual: bruto, liq, lucro: r2(liq - inv), ir, aliq, dias: d0, pv: 0, rent: inv ? (liq - inv) / inv * 100 : 0, dia: diaL, mes: diaL * 21 };
}
function calc(a) {
  if (ehRV(a.classe)) {
    const inv = r2(a.qtd * a.pm), atual = r2(a.qtd * (a.cot > 0 ? a.cot : a.pm));
    const pv = r2(prov.filter(p => p.ativo === a.id).reduce((s, p) => s + (+p.valor || 0), 0));
    return { inv, atual, liq: atual, lucro: r2(atual - inv), pv, rent: inv ? (atual - inv) / inv * 100 : 0 };
  }
  if (ehDiario(a)) return calcDiario(a);
  const ate = a.venc && a.venc < hojeISO() ? a.venc : hojeISO();
  const d = dias(a.data, ate);
  const bruto = r2(a.aplicado * Math.pow(1 + taxaAnual(a) / 100, d / 365));
  const ganho = r2(bruto - a.aplicado);
  const ir = isento(a.classe) ? 0 : r2(Math.max(0, ganho) * aliquotaIR(d) / 100);
  const liq = r2(bruto - ir);
  return { inv: r2(a.aplicado), atual: bruto, liq, lucro: r2(liq - a.aplicado), ir, aliq: isento(a.classe) ? 0 : aliquotaIR(d), dias: d, pv: 0, rent: a.aplicado ? (liq - a.aplicado) / a.aplicado * 100 : 0 };
}
function mesesAte(n) {
  const d = new Date(), out = [];
  for (let i = n - 1; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(x.getFullYear() + '-' + p2(x.getMonth() + 1)); }
  return out;
}

/* ---------- Monta a aba ---------- */
const painel = $('p-investir');
if (!painel) return;
painel.innerHTML = `
<section class="iv-hero" id="ivHero" aria-live="polite"></section>
<section class="card iv-dollar" id="ivDollar" aria-live="polite"><div class="iv-dollar-loading">💵 Carregando cotação do dólar…</div></section>
<div class="iv-sec"><h3>Carteira por classe</h3><b id="ivTotCls"></b></div>
<div class="iv-tiles" id="ivTiles"></div>
<section class="card iv-graf"><h3>Alocação da carteira</h3><div id="ivDonut"></div></section>
<section class="card iv-graf"><h3>Proventos · últimos 12 meses</h3><div id="ivProv"></div><p class="iv-nota" id="ivProvInfo" aria-live="polite"></p></section>
<section class="card iv-add" id="ivAdd">
<h3>Novo investimento</h3>
<div class="iv-subs" id="ivSubs" role="group" aria-label="Classe do investimento">${CLASSES.map(([n, i, c]) => `<button type="button" data-c="${esc(n)}" style="--sc:${c}">${i} ${esc(n)}</button>`).join('')}</div>
<form id="ivForm" class="iv-form" novalidate>
<div class="iv-rv full">
<input id="ivTicker" class="full" placeholder="Código (ex: MXRF11)" autocomplete="off" autocapitalize="characters" aria-label="Código do ativo">
<input id="ivQtd" placeholder="Quantidade" inputmode="numeric" autocomplete="off" aria-label="Quantidade">
<input id="ivPm" placeholder="Preço pago (ex: 9,85)" inputmode="decimal" autocomplete="off" aria-label="Preço pago por cota">
<input id="ivCot" class="full" placeholder="Cotação atual (opcional)" inputmode="decimal" autocomplete="off" aria-label="Cotação atual">
</div>
<div class="iv-rf full" hidden>
<label class="iv-chk full" id="ivDiarioLbl"><input type="checkbox" id="ivDiario"> 💧 Rendimento diário (liquidez diária: resgata quando quiser)</label>
<input id="ivEmissor" class="full" placeholder="Banco / emissor (ex: Nubank)" autocomplete="off" aria-label="Banco ou emissor">
<input id="ivAplic" class="full" placeholder="Valor aplicado (ex: 1.000,00)" inputmode="decimal" autocomplete="off" aria-label="Valor aplicado">
<select id="ivIdx" aria-label="Indexador"><option value="CDI">% do CDI</option><option value="Pré">Prefixado</option><option value="IPCA+">IPCA +</option></select>
<input id="ivTaxa" placeholder="Taxa (ex: 110)" inputmode="decimal" autocomplete="off" aria-label="Taxa">
<label class="iv-lbl full" id="ivVencLbl">Vencimento (opcional)<input id="ivVenc" type="date" aria-label="Vencimento"></label>
</div>
<label class="iv-lbl full" id="ivDataLbl">Data da compra<input id="ivData" type="date" aria-label="Data"></label>
<button type="submit" class="full">Adicionar</button>
</form>
<p id="ivMsg" role="status" aria-live="polite"></p>
</section>
<div class="iv-sec"><h3>Meus ativos</h3><b id="ivQtdAtv"></b></div>
<div class="iv-filtro" id="ivFiltro" role="group" aria-label="Filtrar por classe"></div>
<ul id="ivLista" aria-label="Meus investimentos"></ul>
<div id="ivVazio" class="vazio" hidden>Nenhum investimento ainda. Escolha a classe acima e adicione o primeiro.</div>
<details class="card iv-ref"><summary>⚙️ Taxas de referência</summary>
<form id="ivRefForm" class="iv-form" novalidate>
<label class="iv-chk full"><input type="checkbox" id="ivAuto"> Atualizar CDI e IPCA automaticamente (Banco Central)</label>
<label class="iv-chk full"><input type="checkbox" id="ivDivAuto"> Lançar dividendos de FIIs e ações automaticamente</label>
<label class="iv-lbl">CDI (% ao ano)<input id="ivCdi" inputmode="decimal" autocomplete="off"></label>
<label class="iv-lbl">IPCA 12 meses (%)<input id="ivIpca" inputmode="decimal" autocomplete="off"></label>
<button type="submit" class="full">Salvar taxas</button>
</form>
<p class="iv-nota" id="ivRefInfo"></p>
<p class="iv-nota">Usadas para estimar o rendimento de CDB, LCI/LCA e Tesouro. O IR segue a tabela regressiva (22,5% a 15%); LCI/LCA são isentas. No CDB de rendimento diário, cada aplicação conta o seu próprio prazo de IR, o rendimento por dia é estimado por dia útil e o resgate sai proporcional das aplicações. Cotações de FIIs e ações vêm da B3 via Yahoo Finance, com atraso de até 15 minutos; fora do pregão mostra o último fechamento. Dividendos automáticos: valor por cota/ação (Yahoo Finance ou brapi) × a quantidade que você tem hoje, só para datas ex depois da sua compra. Confira com o extrato da corretora. Valores são estimativas, não recomendação de investimento.</p>
</details>`;
$('ivData').value = hojeISO();

/* ---------- Atalho na tela inicial ---------- */
const atalho = document.createElement('button');
atalho.type = 'button';
const fila = $('tpAtalhos');
if (fila) {
  // Entra como um cartão na mesma fila dos atalhos de transporte, logo depois do Saldo
  atalho.className = 'tp-at iv-at';
  atalho.style.setProperty('--c', '#14c2a8');
  const encaixar = () => { if (fila.children[1] !== atalho) fila.insertBefore(atalho, fila.children[1] || null); };
  encaixar();
  new MutationObserver(encaixar).observe(fila, { childList: true });
} else {
  atalho.className = 'iv-atalho';
  const ancora = document.querySelector('#p-lista .resumo');
  if (ancora) ancora.insertAdjacentElement('afterend', atalho);
}

/* ---------- Gráficos ---------- */
function donut(partes) {
  partes = partes.filter(p => p.v > 0);
  const total = partes.reduce((s, p) => s + p.v, 0);
  if (!total) return '<p class="status" style="margin:0">Adicione investimentos para ver a alocação.</p>';
  const R = 15.9155, C = 100, gap = partes.length > 1 ? 0.8 : 0;
  let off = 25, arcos = '';
  partes.forEach(p => {
    const len = p.v / total * C, vis = Math.max(0.4, len - gap);
    arcos += `<circle cx="21" cy="21" r="${R}" fill="none" stroke="${p.cor}" stroke-width="5.2" stroke-dasharray="${vis.toFixed(2)} ${(C - vis).toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}"/>`;
    off -= len;
  });
  return `<div class="iv-donut"><svg viewBox="0 0 42 42" class="iv-donut-svg" role="img" aria-label="Alocação da carteira">
<circle cx="21" cy="21" r="${R}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="5.2"/>${arcos}
<text x="21" y="19.6" text-anchor="middle" class="iv-dn-l">Patrimônio</text>
<text x="21" y="24.4" text-anchor="middle" class="iv-dn-v">${esc(curto(total))}</text></svg>
<div class="iv-legs">${partes.map(p => `<div class="iv-leg"><i style="background:${p.cor}"></i><span>${p.ic} ${esc(p.nome)}</span><b>${Math.round(p.v / total * 100)}%</b><small>${brl(p.v)}</small></div>`).join('')}</div></div>`;
}
function grafProv() {
  const ms = mesesAte(12), atual = ms[ms.length - 1];
  const dados = ms.map(m => {
    const t = {};
    prov.filter(p => p.data && p.data.slice(0, 7) === m).forEach(p => { const a = ativos.find(x => x.id === p.ativo); const k = a ? a.classe : 'FIIs'; t[k] = r2((t[k] || 0) + p.valor); });
    return { m, t, tot: r2(Object.values(t).reduce((a, b) => a + b, 0)) };
  });
  const tot12 = r2(dados.reduce((s, d) => s + d.tot, 0));
  if (!tot12) return buscandoPv
    ? '<p class="status iv-sem">Buscando os dividendos pagos pelos seus FIIs e ações…</p>'
    : '<p class="status iv-sem">Lance os dividendos e rendimentos dos seus FIIs e ações para acompanhar aqui.</p>';
  const max = Math.max(1, ...dados.map(d => d.tot));
  const W = 336, H = 168, base = 140, topo = 18, larg = W / 12, bw = 16;
  let g = '';
  [0.5, 1].forEach(f => { const y = base - (base - topo) * f; g += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="rgba(255,255,255,.07)" stroke-dasharray="3 4"/>`; });
  dados.forEach((d, i) => {
    const cx = larg * i + larg / 2, x = cx - bw / 2, at = d.m === atual;
    let y = base;
    NOMES.filter(k => d.t[k] > 0).forEach(k => {
      const h = Math.max(2, d.t[k] / max * (base - topo)); y -= h;
      g += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="2" fill="${corDe(k)}" opacity="${at ? 1 : .7}"/>`;
    });
    if (d.tot > 0) g += `<text x="${cx}" y="${y - 4}" text-anchor="middle" class="iv-bv">${esc(curto(d.tot).replace('R$', ''))}</text>`;
    g += `<text x="${cx}" y="${base + 16}" text-anchor="middle" class="iv-bm${at ? ' at' : ''}">${MESES[+d.m.slice(5) - 1]}</text>`;
  });
  g += `<line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="rgba(255,255,255,.18)"/>`;
  return `<div class="iv-prov-top"><span>Total 12 meses <b>${brl(tot12)}</b></span><span>Média/mês <b>${brl(tot12 / 12)}</b></span></div>
<svg viewBox="0 0 ${W} ${H}" class="iv-barras" role="img" aria-label="Proventos recebidos nos últimos 12 meses">${g}</svg>`;
}
function infoProv() {
  if (ref.div === false) return 'Dividendos automáticos desligados (ligue em ⚙️ Taxas de referência).';
  if (!ativos.some(a => ehRV(a.classe))) return '';
  if (buscandoPv) return '🤖 Buscando dividendos…';
  if (divInfo.status === 'erro') return '🤖 Não consegui buscar os dividendos agora. Tento de novo mais tarde.';
  if (!divInfo.hora) return '';
  const d = new Date(divInfo.hora), hoje = isoDe(d) === hojeISO();
  const quando = (hoje ? 'hoje' : fmtData(isoDe(d))) + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return `🤖 Dividendos lançados automaticamente · conferido ${quando}${divInfo.n ? ` · ${divInfo.n} ${divInfo.n === 1 ? 'novo' : 'novos'}` : ''}`;
}


/* ---------- Dólar comercial intradiário ---------- */
let dolarAtual = null, buscandoDolar = false, erroDolar = false;
const usdBrl = v => (+v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 4, maximumFractionDigits: 4 });
function renderDolar() {
  const el = $('ivDollar');
  if (!el) return;
  if (buscandoDolar && !dolarAtual) {
    el.innerHTML = '<div class="iv-dollar-loading">💵 Buscando cotação do dólar…</div>';
    return;
  }
  if (!dolarAtual) {
    el.innerHTML = '<div class="iv-dollar-head"><span>🇺🇸 Dólar comercial</span><button type="button" class="iv-dollar-refresh" data-usd-refresh>↻ Atualizar</button></div><p class="iv-dollar-error">Não foi possível carregar a cotação agora.</p>';
    return;
  }
  const alta = (+dolarAtual.pctChange || 0) >= 0;
  const hora = dolarAtual.timestamp ? new Date(Number(dolarAtual.timestamp) * 1000) : new Date();
  const horario = hora.toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' });
  el.innerHTML = `
    <div class="iv-dollar-head"><span>🇺🇸 Dólar comercial <small>USD/BRL</small></span><button type="button" class="iv-dollar-refresh" data-usd-refresh ${buscandoDolar ? 'disabled' : ''} aria-label="Atualizar cotação do dólar">${buscandoDolar ? '…' : '↻'}</button></div>
    <div class="iv-dollar-main"><strong>${usdBrl(dolarAtual.bid)}</strong><span class="${alta ? 'sobe' : 'desce'}">${alta ? '▲' : '▼'} ${Math.abs(+dolarAtual.pctChange || 0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}% hoje</span></div>
    <div class="iv-dollar-grid"><div><small>Compra</small><b>${usdBrl(dolarAtual.bid)}</b></div><div><small>Venda</small><b>${usdBrl(dolarAtual.ask)}</b></div><div><small>Máxima</small><b>${usdBrl(dolarAtual.high)}</b></div><div><small>Mínima</small><b>${usdBrl(dolarAtual.low)}</b></div></div>
    <div class="iv-dollar-foot"><span>${erroDolar ? '⚠️ Exibindo última cotação recebida' : '● Atualização automática a cada 60 s'}</span><span>Atualizado: ${horario}</span></div>
    <div class="iv-dollar-source">Fonte: AwesomeAPI · cotação comercial indicativa, não é PTAX nem cotação de cartão</div>`;
}
async function atualizarDolar(forcar) {
  if (buscandoDolar || (!forcar && dolarAtual && Date.now() - Number(dolarAtual.timestamp || 0) * 1000 < 55e3)) return;
  buscandoDolar = true; renderDolar();
  try {
    const r = await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL', { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    if (!j || !j.USDBRL || !(+j.USDBRL.bid > 0) || !(+j.USDBRL.ask > 0)) throw new Error('Cotação inválida');
    dolarAtual = j.USDBRL; erroDolar = false;
  } catch (e) { erroDolar = true; }
  buscandoDolar = false; renderDolar();
}

/* ---------- Render ---------- */
function render() {
  const cs = ativos.map(a => ({ a, c: calc(a) }));
  const inv = r2(cs.reduce((s, x) => s + x.c.inv, 0));
  const pat = r2(cs.reduce((s, x) => s + x.c.liq, 0));
  const lucro = r2(pat - inv);
  const pv12 = r2(prov.filter(p => p.data >= mesesAte(12)[0] + '-01').reduce((s, p) => s + p.valor, 0));
  const pvTot = r2(prov.reduce((s, p) => s + p.valor, 0));
  const rent = inv ? lucro / inv * 100 : 0;
  const rentPv = inv ? (lucro + pvTot) / inv * 100 : 0;
  const rvs = ativos.filter(a => ehRV(a.classe) && a.ant > 0 && a.cot > 0);
  const hojeV = r2(rvs.reduce((s, a) => s + a.qtd * (a.cot - a.ant), 0));
  const hojeBase = rvs.reduce((s, a) => s + a.qtd * a.ant, 0);
  const hojeP = hojeBase ? hojeV / hojeBase * 100 : 0;
  const dds = cs.filter(x => ehDiario(x.a));
  const rendeDia = dds.reduce((s, x) => s + x.c.dia, 0);

  // Destaque: patrimônio
  const porCls = {};
  cs.forEach(x => { porCls[x.a.classe] = r2((porCls[x.a.classe] || 0) + x.c.liq); });
  const seg = NOMES.filter(k => porCls[k] > 0).map(k => `<i style="width:${(porCls[k] / pat * 100).toFixed(2)}%;background:${corDe(k)}" title="${esc(k)}"></i>`).join('');
  $('ivHero').innerHTML = `<div class="iv-h-top"><span>💹 Patrimônio investido</span><span class="iv-h-tag">${ativos.length} ${ativos.length === 1 ? 'ativo' : 'ativos'}</span></div>
<strong class="iv-pat">${brl(pat)}</strong>
<div class="iv-h-rent ${lucro >= 0 ? 'sobe' : 'desce'}">${lucro >= 0 ? '▲' : '▼'} ${brl(Math.abs(lucro))} <span>(${pct(rent)})</span></div>
${rvs.length ? `<div class="iv-hoje">Hoje na bolsa: <b class="${hojeV >= 0 ? 'sobe' : 'desce'}">${hojeV >= 0 ? '▲' : '▼'} ${brl(Math.abs(hojeV))} (${pct(hojeP)})</b></div>` : ''}
${dds.length ? `<div class="iv-hoje">💧 CDB diário rende ≈ <b class="sobe">${brl(rendeDia)}</b> por dia útil</div>` : ''}
${pat > 0 ? `<div class="iv-seg">${seg}</div>` : ''}
<div class="iv-h-grid">
<div><span>Aplicado</span><b>${brl(inv)}</b></div>
<div><span>Proventos 12m</span><b>${brl(pv12)}</b></div>
<div><span>Retorno c/ proventos</span><b class="${rentPv >= 0 ? 'sobe' : 'desce'}">${pct(rentPv)}</b></div>
</div>${statusLive()}`;

  // Cartões por classe
  $('ivTotCls').textContent = pat ? brl(pat) : '';
  $('ivTiles').innerHTML = CLASSES.map(([k, ic, cor]) => {
    const xs = cs.filter(x => x.a.classe === k);
    const v = r2(xs.reduce((s, x) => s + x.c.liq, 0)), i = r2(xs.reduce((s, x) => s + x.c.inv, 0));
    const rr = i ? (v - i) / i * 100 : 0, part = pat ? Math.round(v / pat * 100) : 0;
    const info = xs.length ? `${xs.length} ${xs.length === 1 ? 'ativo' : 'ativos'} · ${part}% da carteira` : 'Toque para adicionar';
    return `<button type="button" class="iv-tile" data-novo="${esc(k)}" style="--c:${cor}"><i>${ic}</i><span>${esc(k)}</span><strong>${brl(v)}</strong><small>${info}</small>${xs.length ? `<em class="iv-var ${rr >= 0 ? 'sobe' : 'desce'}">${rr >= 0 ? '▲' : '▼'} ${pct(rr)}</em>` : ''}<u style="width:${part}%"></u></button>`;
  }).join('');

  $('ivDonut').innerHTML = donut(NOMES.map(k => ({ nome: k, ic: icDe(k), v: porCls[k] || 0, cor: corDe(k) })));
  $('ivProv').innerHTML = grafProv();
  $('ivProvInfo').textContent = infoProv();

  // Formulário
  document.querySelectorAll('#ivSubs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === sel)));
  const rv = ehRV(sel);
  const diario = sel === 'CDB' && $('ivDiario').checked;
  painel.querySelector('.iv-rv').hidden = !rv;
  painel.querySelector('.iv-rf').hidden = rv;
  $('ivDiarioLbl').style.display = sel === 'CDB' ? '' : 'none';
  $('ivVencLbl').style.display = diario ? 'none' : '';
  $('ivTicker').placeholder = sel === 'FIIs' ? 'Código do FII (ex: MXRF11)' : 'Código da ação (ex: PETR4)';
  $('ivPm').placeholder = sel === 'FIIs' ? 'Preço por cota (ex: 9,85)' : 'Preço por ação (ex: 37,40)';
  $('ivEmissor').placeholder = sel === 'Tesouro' ? 'Título (ex: Tesouro Selic 2029)' : diario ? 'Banco (ex: Nubank, Mercado Pago, PicPay)' : 'Banco / emissor (ex: Nubank)';
  $('ivTaxa').placeholder = $('ivIdx').value === 'CDI' ? (diario ? 'Taxa: ex. 100' : 'Taxa: ex. 110') : $('ivIdx').value === 'IPCA+' ? 'Taxa: ex. 6,5' : 'Taxa: ex. 13,5';
  $('ivDataLbl').firstChild.textContent = rv ? 'Data da compra' : 'Data da aplicação';
  $('ivAdd').style.setProperty('--c', corDe(sel));
  $('ivForm').querySelector('button[type="submit"]').textContent = 'Adicionar ' + icDe(sel) + ' ' + sel + (diario ? ' diário' : '');

  // Filtro
  const usadas = NOMES.filter(k => ativos.some(a => a.classe === k));
  if (filtro !== 'Todas' && !usadas.includes(filtro)) filtro = 'Todas';
  $('ivFiltro').hidden = usadas.length < 2;
  $('ivFiltro').innerHTML = ['Todas'].concat(usadas).map(k => `<button type="button" data-f="${esc(k)}" aria-pressed="${k === filtro}" style="--sc:${k === 'Todas' ? '#cfe' : corDe(k)}">${k === 'Todas' ? '📊' : icDe(k)} ${esc(k)}</button>`).join('');
  $('ivQtdAtv').textContent = ativos.length ? ativos.length + (ativos.length === 1 ? ' ativo' : ' ativos') : '';

  // Lista
  const lista = cs.filter(x => filtro === 'Todas' || x.a.classe === filtro).sort((a, b) => b.c.liq - a.c.liq);
  $('ivLista').innerHTML = lista.map(({ a, c }) => {
    const cor = corDe(a.classe), rv2 = ehRV(a.classe), dd = ehDiario(a), part = pat ? (c.liq / pat * 100) : 0;
    const tit = rv2 ? a.nome : a.nome || a.classe;
    const sub = rv2
      ? `${num(a.qtd, 0)} ${a.classe === 'FIIs' ? 'cotas' : 'ações'} · PM ${brl(a.pm)}${a.cot > 0 ? ' · cot. ' + brl(a.cot) : ''}`
      : `${a.idx === 'CDI' ? num(a.taxa, 0) + '% do CDI' : a.idx === 'IPCA+' ? 'IPCA + ' + num(a.taxa) + '%' : num(a.taxa) + '% a.a.'}${dd ? ' · 💧 diário · +' + brl(c.dia) + '/dia' : a.venc ? ' · vence ' + fmtData(a.venc) : ''}`;
    let det = '';
    if (aberto === a.id) {
      const linhas = rv2
        ? [['Investido', brl(c.inv)], ['Cotação', a.cot > 0 ? brl(a.cot) + (a.vdia != null ? ` <small class="${a.vdia >= 0 ? 'sobe' : 'desce'}">${pct(a.vdia)}</small>` : '') : '—'], ['Valor atual', brl(c.atual)], ['Resultado', `<span class="${c.lucro >= 0 ? 'sobe' : 'desce'}">${brl(c.lucro)} (${pct(c.rent)})</span>`],
          ['Proventos recebidos', brl(c.pv)], ['Yield on cost', c.inv ? num(c.pv / c.inv * 100) + '%' : '—'], ['Participação', num(part, 1) + '%'], ['Compra', fmtData(a.data)]]
        : dd
        ? [['Aplicado', brl(c.inv)], ['Valor bruto (estimado)', brl(c.atual)], ['IR', `${brl(c.ir)} (${num(c.aliq, 1)}%)`],
          ['Disponível p/ resgate', `<b>${brl(c.liq)}</b>`], ['Rendimento líquido', `<span class="${c.lucro >= 0 ? 'sobe' : 'desce'}">${brl(c.lucro)} (${pct(c.rent)})</span>`],
          ['Rende por dia útil', `<span class="sobe">≈ ${brl(c.dia)}</span>`], ['Rende por mês', `<span class="sobe">≈ ${brl(c.mes)}</span>`],
          ['Taxa anual estimada', num(taxaAnual(a)) + '%'], ['Aplicações', `${a.lotes.length} · desde ${fmtData(a.lotes.map(l => l.data).sort()[0])}`], ['Participação', num(part, 1) + '%']]
        : [['Aplicado', brl(c.inv)], ['Valor bruto (estimado)', brl(c.atual)], ['IR', isento(a.classe) ? 'Isento' : `${brl(c.ir)} (${num(c.aliq, 1)}%)`],
          ['Valor líquido', `<b>${brl(c.liq)}</b>`], ['Rendimento líquido', `<span class="${c.lucro >= 0 ? 'sobe' : 'desce'}">${brl(c.lucro)} (${pct(c.rent)})</span>`],
          ['Taxa anual estimada', num(taxaAnual(a)) + '%'], ['Aplicação', fmtData(a.data) + ` · ${c.dias} dias`], ['Participação', num(part, 1) + '%']];
      const pvs = rv2 ? prov.filter(p => p.ativo === a.id).sort((x, y) => y.data.localeCompare(x.data)).slice(0, 6) : [];
      const form = acao === 'cot'
        ? `<form class="iv-mini" data-cot="${a.id}"><input inputmode="decimal" placeholder="Nova cotação (ex: 10,12)" aria-label="Nova cotação" autocomplete="off"><button type="submit">Salvar</button></form>`
        : acao === 'prov'
        ? `<form class="iv-mini" data-prov="${a.id}"><input inputmode="decimal" placeholder="Valor recebido (ex: 12,40)" aria-label="Valor do provento" autocomplete="off"><input type="date" value="${hojeISO()}" aria-label="Data do provento"><button type="submit">Lançar</button></form>`
        : acao === 'comprar'
        ? `<form class="iv-mini" data-comprar="${a.id}"><input inputmode="numeric" placeholder="Qtd" aria-label="Quantidade comprada" autocomplete="off"><input inputmode="decimal" placeholder="Preço" aria-label="Preço pago" autocomplete="off"><button type="submit">Somar</button></form>`
        : acao === 'aporte'
        ? `<form class="iv-mini" data-aporte="${a.id}"><input inputmode="decimal" placeholder="Novo valor aplicado total" aria-label="Valor aplicado" autocomplete="off"><button type="submit">Salvar</button></form>`
        : acao === 'aplicar'
        ? `<form class="iv-mini" data-aplicar="${a.id}"><input inputmode="decimal" placeholder="Valor (ex: 200,00)" aria-label="Valor a aplicar" autocomplete="off"><input type="date" value="${hojeISO()}" aria-label="Data da aplicação"><button type="submit">Aplicar</button></form>`
        : acao === 'resgatar'
        ? `<form class="iv-mini" data-resgatar="${a.id}"><input inputmode="decimal" placeholder="Valor (até ${brl(c.liq)})" aria-label="Valor a resgatar" autocomplete="off"><button type="submit">Resgatar</button></form>` : '';
      const botoes = rv2
        ? `<button type="button" data-acao="cot" aria-pressed="${acao === 'cot'}">📊 Cotação</button><button type="button" data-acao="prov" aria-pressed="${acao === 'prov'}">💰 Provento</button><button type="button" data-acao="comprar" aria-pressed="${acao === 'comprar'}">➕ Comprar</button>`
        : dd
        ? `<button type="button" data-acao="aplicar" aria-pressed="${acao === 'aplicar'}">➕ Aplicar</button><button type="button" data-acao="resgatar" aria-pressed="${acao === 'resgatar'}">💸 Resgatar</button>`
        : `<button type="button" data-acao="aporte" aria-pressed="${acao === 'aporte'}">✎ Valor aplicado</button>`;
      det = `<div class="iv-det"><div class="iv-dl">${linhas.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
${pvs.length ? `<div class="iv-pvs"><span>Últimos proventos</span>${pvs.map(p => `<div><small>${fmtData(p.data)}${p.auto ? ` · 🤖 ${num(p.qtd, 0)} × ${brl(p.pa)}` : ''}</small><b>${brl(p.valor)}</b><button type="button" class="iv-x" data-rmprov="${p.id}" aria-label="Apagar provento">✕</button></div>`).join('')}</div>` : ''}
<div class="iv-acoes">${botoes}</div>${form}</div>`;
    }
    const rem = armado === a.id
      ? `<button type="button" class="danger" data-rm="${a.id}">Apagar?</button>`
      : `<button type="button" class="iv-rm" data-rm="${a.id}" aria-label="Remover ${esc(tit)}">✕</button>`;
    return `<li class="iv-li${novo === a.id ? ' novo' : ''}${aberto === a.id ? ' aberto' : ''}" style="--c:${cor}">
<button type="button" class="iv-linha" data-abrir="${a.id}" aria-expanded="${aberto === a.id}"><span class="iv-ic">${dd ? '💧' : icDe(a.classe)}</span><span class="iv-meio"><b>${esc(tit)}</b><small>${esc(sub)}</small></span><span class="iv-dir"><b>${brl(c.liq)}</b><small class="${c.lucro >= 0 ? 'sobe' : 'desce'}">${pct(c.rent)}</small>${rv2 && a.vdia != null ? `<small class="iv-dia ${a.vdia >= 0 ? 'sobe' : 'desce'}">hoje ${pct(a.vdia)}</small>` : ''}</span></button>${rem}${det}</li>`;
  }).join('');
  novo = null;
  $('ivVazio').hidden = ativos.length > 0;
  $('ivCdi').value = num(ref.cdi); $('ivIpca').value = num(ref.ipca);
  $('ivAuto').checked = ref.auto !== false;
  $('ivDivAuto').checked = ref.div !== false;
  $('ivCdi').disabled = $('ivIpca').disabled = ref.auto !== false;
  $('ivRefInfo').textContent = ref.auto !== false && ref.refData ? `Atualizado pelo Banco Central em ${ref.refData}${ref.selic ? ` · Selic ${num(ref.selic)}%` : ''}.` : '';
  renderAtalho(pat, lucro, rent);
}
function renderAtalho(pat, lucro, rent) {
  atalho.setAttribute('aria-label', 'Abrir investimentos');
  if (atalho.classList.contains('iv-at')) {
    atalho.innerHTML = `<i>💹</i><span>Investimentos</span><b>${ativos.length ? brl(pat) : 'Começar'}</b>${ativos.length ? `<em class="${lucro >= 0 ? 'sobe' : 'desce'}">${lucro >= 0 ? '▲' : '▼'} ${pct(rent)}</em>` : '<em>FIIs · Ações · CDB</em>'}`;
    return;
  }
  atalho.innerHTML = `<i>💹</i><span class="iv-at-t"><small>Investimentos</small><b>${ativos.length ? brl(pat) : 'Comece sua carteira'}</b></span>${ativos.length ? `<em class="${lucro >= 0 ? 'sobe' : 'desce'}">${lucro >= 0 ? '▲' : '▼'} ${pct(rent)}</em>` : '<em>FIIs · Ações · CDB</em>'}<span class="iv-at-seta" aria-hidden="true">›</span>`;
  atalho.setAttribute('aria-label', 'Abrir investimentos');
}

/* ---------- Abas ---------- */
const tab = $('t-investir');
function irParaForm() { setTimeout(() => { try { $('ivAdd').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 60); }
function abrir(foco) {
  if (tab) tab.click();
  if (NOMES.includes(foco)) { sel = foco; render(); irParaForm(); }
  else setTimeout(() => { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {} }, 30);
}
document.querySelectorAll('.tabs [role="tab"]').forEach(t => t.addEventListener('click', () => {
  const ativo = t.dataset.tab === 'investir';
  painel.hidden = !ativo;
  if (ativo) {
    t.setAttribute('aria-selected', 'true');
    document.querySelectorAll('.painel').forEach(p => { if (p !== painel) p.hidden = true; });
    render();
  }
}));
atalho.addEventListener('click', () => abrir());

/* ---------- Eventos ---------- */
const msg = t => { $('ivMsg').textContent = t; };
$('ivSubs').addEventListener('click', e => { const b = e.target.closest('button[data-c]'); if (b) { sel = b.dataset.c; msg(''); render(); } });
$('ivIdx').addEventListener('change', render);
$('ivDiario').addEventListener('change', () => {
  if ($('ivDiario').checked) { $('ivIdx').value = 'CDI'; $('ivVenc').value = ''; }
  render();
});
$('ivFiltro').addEventListener('click', e => { const b = e.target.closest('button[data-f]'); if (b) { filtro = b.dataset.f; render(); } });
$('ivTicker').addEventListener('input', e => { const p = e.target.selectionStart; e.target.value = e.target.value.toUpperCase().replace(/\s/g, ''); try { e.target.setSelectionRange(p, p); } catch (x) {} });
$('ivForm').addEventListener('submit', e => {
  e.preventDefault();
  const data = $('ivData').value || hojeISO();
  if (data > hojeISO()) { msg('A data não pode ser no futuro.'); return; }
  if (ehRV(sel)) {
    const nome = $('ivTicker').value.trim().toUpperCase().slice(0, 12);
    const qtd = parseValor($('ivQtd').value), pm = parseValor($('ivPm').value);
    const cot = $('ivCot').value.trim() ? parseValor($('ivCot').value) : null;
    if (!/^[A-Z0-9]{4,12}$/.test(nome)) { msg('Digite o código do ativo, como MXRF11 ou PETR4.'); return; }
    if (!(qtd > 0)) { msg('Digite a quantidade comprada.'); return; }
    if (!(pm > 0)) { msg('Digite o preço pago, como 9,85.'); return; }
    if (cot !== null && !(cot > 0)) { msg('Cotação inválida.'); return; }
    const ex = ativos.find(a => a.classe === sel && a.nome === nome);
    if (ex) {
      const q = ex.qtd + qtd;
      ex.pm = r2((ex.qtd * ex.pm + qtd * pm) / q); ex.qtd = q;
      if (cot) ex.cot = r2(cot);
      novo = ex.id;
      msg(`✓ ${nome}: agora ${num(q, 0)} ${sel === 'FIIs' ? 'cotas' : 'ações'}, preço médio ${brl(ex.pm)}.`);
    } else {
      const a = { id: Date.now(), classe: sel, nome, qtd, pm: r2(pm), cot: cot ? r2(cot) : null, data };
      ativos.push(a); novo = a.id;
      msg(`✓ ${icDe(sel)} ${nome} adicionado: ${num(qtd, 0)} × ${brl(pm)} = ${brl(qtd * pm)}.`);
    }
    $('ivTicker').value = ''; $('ivQtd').value = ''; $('ivPm').value = ''; $('ivCot').value = '';
  } else {
    const diario = sel === 'CDB' && $('ivDiario').checked;
    const nome = $('ivEmissor').value.trim().slice(0, 40);
    const aplicado = parseValor($('ivAplic').value), taxa = parseValor($('ivTaxa').value);
    const idx = $('ivIdx').value, venc = diario ? null : $('ivVenc').value || null;
    if (!(aplicado > 0)) { msg('Digite o valor aplicado, como 1.000,00.'); return; }
    if (!(taxa > 0)) { msg('Digite a taxa contratada.'); return; }
    if (venc && venc <= data) { msg('O vencimento deve ser depois da data de aplicação.'); return; }
    const a = { id: Date.now(), classe: sel, nome: nome || (diario ? 'CDB diário' : sel), aplicado: r2(aplicado), idx, taxa: r2(taxa), data, venc };
    if (diario) { a.diario = true; a.lotes = [{ data, v: r2(aplicado) }]; }
    ativos.push(a); novo = a.id;
    msg(diario
      ? `✓ 💧 ${a.nome} de ${brl(aplicado)} adicionado. Rende ≈ ${brl(calc(a).dia)} por dia útil.`
      : `✓ ${icDe(sel)} ${a.nome} de ${brl(aplicado)} adicionado.`);
    $('ivEmissor').value = ''; $('ivAplic').value = ''; $('ivTaxa').value = ''; $('ivVenc').value = '';
  }
  filtro = 'Todas';
  salvar();
  if (ehRV(sel)) { atualizar(true); atualizarProventos(true); }
});
painel.addEventListener('click', e => {
  const t = e.target.closest('button[data-novo]');
  if (t) { sel = t.dataset.novo; render(); irParaForm(); return; }
  const ab = e.target.closest('button[data-abrir]');
  if (ab) { const id = Number(ab.dataset.abrir); aberto = aberto === id ? null : id; acao = null; render(); return; }
  const ac = e.target.closest('button[data-acao]');
  if (ac) { acao = acao === ac.dataset.acao ? null : ac.dataset.acao; render(); const i = painel.querySelector('.iv-mini input'); if (i) i.focus(); return; }
  const rp = e.target.closest('button[data-rmprov]');
  if (rp) {
    const id = Number(rp.dataset.rmprov), p = prov.find(x => x.id === id);
    if (p && p.auto && p.chave && !ign.includes(p.chave)) ign.push(p.chave); // não lança de novo
    prov = prov.filter(x => x.id !== id); salvar(); return;
  }
  const b = e.target.closest('button[data-rm]');
  if (!b) return;
  const id = Number(b.dataset.rm);
  if (armado !== id) {
    armado = id; clearTimeout(armTimer);
    armTimer = setTimeout(() => { armado = null; render(); }, 4000);
    render(); return;
  }
  clearTimeout(armTimer); armado = null;
  ativos = ativos.filter(a => a.id !== id);
  prov = prov.filter(p => p.ativo !== id);
  ign = ign.filter(k => !k.startsWith(id + '|'));
  if (aberto === id) aberto = null;
  salvar();
});
painel.addEventListener('submit', e => {
  const f = e.target;
  if (!f || !f.classList.contains('iv-mini')) return;
  e.preventDefault();
  const ins = f.querySelectorAll('input');
  const bad = el => { el.setCustomValidity('Valor inválido'); el.reportValidity(); setTimeout(() => el.setCustomValidity(''), 1500); };
  const a = ativos.find(x => x.id === Number(f.dataset.cot || f.dataset.prov || f.dataset.comprar || f.dataset.aporte || f.dataset.aplicar || f.dataset.resgatar));
  if (!a) return;
  const v = parseValor(ins[0].value);
  if (!(v > 0)) return bad(ins[0]);
  if (f.dataset.cot) a.cot = r2(v);
  else if (f.dataset.prov) {
    const d = ins[1].value || hojeISO();
    prov.push({ id: Date.now(), ativo: a.id, valor: r2(v), data: d });
  } else if (f.dataset.comprar) {
    const p = parseValor(ins[1].value);
    if (!(p > 0)) return bad(ins[1]);
    const q = a.qtd + v; a.pm = r2((a.qtd * a.pm + v * p) / q); a.qtd = q;
  } else if (f.dataset.aporte) a.aplicado = r2(v);
  else if (f.dataset.aplicar && ehDiario(a)) {
    const d = ins[1].value || hojeISO();
    if (d > hojeISO()) return bad(ins[1]);
    a.lotes.push({ data: d, v: r2(v) });
    a.aplicado = r2(a.lotes.reduce((s, l) => s + l.v, 0));
    msg(`✓ ${brl(v)} aplicados no ${a.nome}.`);
  } else if (f.dataset.resgatar && ehDiario(a)) {
    const disp = calc(a).liq;
    if (v > disp + 0.005) return bad(ins[0]);
    if (v >= disp - 0.005) {
      // Resgatou tudo: sai da carteira
      ativos = ativos.filter(x => x.id !== a.id);
      aberto = null;
      msg(`✓ Resgatado tudo do ${a.nome}: ${brl(disp)}.`);
    } else {
      const fator = 1 - v / disp; // resgate proporcional de cada aplicação
      a.lotes.forEach(l => { l.v = Math.round(l.v * fator * 1e4) / 1e4; });
      a.aplicado = r2(a.lotes.reduce((s, l) => s + l.v, 0));
      msg(`✓ Resgatados ${brl(v)} do ${a.nome}.`);
    }
  }
  acao = null;
  salvar();
});
const msg2 = t => { $('ivRefInfo').textContent = t; };
$('ivAuto').addEventListener('change', () => { ref.auto = $('ivAuto').checked; salvar(); if (ref.auto) atualizarRef(true); });
$('ivDivAuto').addEventListener('change', () => { ref.div = $('ivDivAuto').checked; salvar(); if (ref.div) atualizarProventos(true); });
$('ivRefForm').addEventListener('submit', e => {
  e.preventDefault();
  const c = parseValor($('ivCdi').value), i = parseValor($('ivIpca').value);
  if (!(c > 0 && c < 100)) return bad2($('ivCdi'));
  if (!(i > -10 && i < 100)) return bad2($('ivIpca'));
  ref.cdi = r2(c); ref.ipca = r2(i);
  salvar();
  msg2('Taxas salvas.');
  function bad2(el) { el.setCustomValidity('Valor inválido'); el.reportValidity(); setTimeout(() => el.setCustomValidity(''), 1500); }
});
/* ---------- Cotações ao vivo ---------- */
const API = '/api/cotacao';
let buscando = false;
const horaDe = ms => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
function pregaoAberto() {
  const d = new Date(), sp = new Date(d.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  const dia = sp.getDay(), m = sp.getHours() * 60 + sp.getMinutes();
  return dia > 0 && dia < 6 && m >= 600 && m <= 1030;
}
function statusLive() {
  if (!ativos.some(a => ehRV(a.classe))) return '';
  const bt = `<button type="button" class="iv-sync" data-sync aria-label="Atualizar cotações agora"${buscando ? ' disabled' : ''}>${buscando ? '…' : '↻'}</button>`;
  if (buscando && !live.hora) return `<div class="iv-live"><i class="iv-dot"></i><span>Buscando cotações…</span>${bt}</div>`;
  if (live.status === 'erro') return `<div class="iv-live erro"><i class="iv-dot"></i><span>Sem conexão com a bolsa${live.hora ? ` · último valor das ${horaDe(live.hora)}` : ''}</span>${bt}</div>`;
  if (!live.hora) return `<div class="iv-live"><i class="iv-dot"></i><span>Cotações ainda não carregadas</span>${bt}</div>`;
  const aberto = pregaoAberto();
  return `<div class="iv-live${aberto ? ' on' : ''}"><i class="iv-dot"></i><span>${aberto ? 'Ao vivo' : 'Bolsa fechada'} · atualizado às ${horaDe(live.hora)}${aberto ? ' · atraso até 15 min' : ' · último fechamento'}</span>${bt}</div>`;
}
async function atualizar(forcar) {
  const ts = [...new Set(ativos.filter(a => ehRV(a.classe)).map(a => a.nome))];
  if (!ts.length || buscando) return;
  if (!forcar && live.hora && Date.now() - live.hora < 55e3) return;
  buscando = true; if (!painel.hidden) render();
  try {
    const r = await fetch(API + '?t=' + encodeURIComponent(ts.join(',')), { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json(), cot = j.cotacoes || {};
    let n = 0;
    ativos.forEach(a => {
      const c = ehRV(a.classe) && cot[a.nome];
      if (!c) return;
      a.cot = r2(c.preco); a.ant = c.anterior ? r2(c.anterior) : null; a.vdia = c.var; n++;
      if (c.fonte) live.fonte = c.fonte;
    });
    live.status = n ? 'ok' : 'erro';
    if (n) live.hora = Date.now();
  } catch (e) { live.status = 'erro'; }
  buscando = false;
  salvar();
}
async function atualizarRef(forcar) {
  if (ref.auto === false) return;
  if (!forcar && ref.refEm && Date.now() - ref.refEm < 6 * 36e5) return;
  try {
    const r = await fetch(API + '?ref=1');
    if (!r.ok) return;
    const j = (await r.json()).ref || {};
    if (j.cdi > 0) ref.cdi = r2(j.cdi);
    if (j.ipca != null && isFinite(j.ipca)) ref.ipca = r2(j.ipca);
    if (j.selic > 0) ref.selic = r2(j.selic);
    ref.refData = j.data || ''; ref.refEm = Date.now();
    salvar();
  } catch (e) {}
}
/* ---------- Dividendos automáticos ---------- */
// Busca os dividendos pagos por cota/ação e lança: valor por cota × quantidade que você tem.
// Só entra quem tem data ex DEPOIS da data da compra e já foi pago (data até hoje).
const API_PV = '/api/proventos';
var buscandoPv = false; // var: usado pelo grafProv antes desta linha
let seqPv = 0;
async function atualizarProventos(forcar) {
  if (ref.div === false || buscandoPv) return;
  const rvs = ativos.filter(a => ehRV(a.classe) && a.qtd > 0);
  if (!rvs.length) return;
  if (!forcar && divInfo.hora && Date.now() - divInfo.hora < 6 * 36e5) return;
  const desde = rvs.map(a => a.data || hojeISO()).sort()[0];
  const ts = [...new Set(rvs.map(a => a.nome))];
  buscandoPv = true; if (!painel.hidden) render();
  try {
    const r = await fetch(API_PV + '?t=' + encodeURIComponent(ts.join(',')) + '&desde=' + desde, { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const pv = (await r.json()).proventos || {};
    const hoje = hojeISO();
    let n = 0;
    rvs.forEach(a => {
      (pv[a.nome] || []).forEach(d => {
        if (!d || !d.ex || !(d.valor > 0) || !(String(a.data || '') < d.ex)) return;
        const data = d.pag || d.ex;
        if (data > hoje) return; // ainda não pago
        const chave = a.id + '|' + d.ex;
        if (ign.includes(chave) || prov.some(p => p.chave === chave)) return;
        // Se você já lançou à mão neste mês, não duplica
        if (prov.some(p => !p.auto && p.ativo === a.id && p.data && p.data.slice(0, 7) === data.slice(0, 7))) return;
        const valor = r2(a.qtd * d.valor);
        if (!(valor > 0)) return;
        prov.push({ id: Date.now() * 1000 + (seqPv++ % 1000), ativo: a.id, valor, data, auto: true, chave, pa: d.valor, qtd: a.qtd });
        n++;
      });
    });
    divInfo = { hora: Date.now(), n, status: 'ok' };
  } catch (e) { divInfo.status = 'erro'; }
  buscandoPv = false;
  salvar();
}
painel.addEventListener('click', e => { if (e.target.closest('[data-sync]')) { atualizar(true); atualizarProventos(true); } });
painel.addEventListener('click', e => { if (e.target.closest('[data-usd-refresh]')) atualizarDolar(true); });
setInterval(() => { if (!document.hidden && pregaoAberto()) atualizar(); }, 60e3);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); atualizar(); atualizarRef(); atualizarProventos(); } });
tab && tab.addEventListener('click', () => { atualizar(); atualizarProventos(); }); atualizarDolar();

render();
renderDolar(); atualizarDolar(true);
setInterval(() => { if (!document.hidden) atualizarDolar(); }, 60e3);
atualizar(); atualizarRef(); atualizarProventos();
const porHash = () => { if (location.hash === '#investimentos') abrir(); };
porHash();
window.addEventListener('hashchange', porHash);
})();
