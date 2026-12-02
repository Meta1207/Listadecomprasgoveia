// Dividendos e rendimentos pagos por FIIs e aÃ§Ãµes da B3
// GET /api/proventos?t=MXRF11,PETR4&desde=2025-01-01
//   â†’ { proventos: { MXRF11: [{ ex, pag, valor, tipo }] }, fonte: { MXRF11: 'Yahoo Finance' } }
// ex = data ex (quem comprou ANTES dela recebe); pag = data de pagamento (quando conhecida); valor = R$ por cota/aÃ§Ã£o
const UA = { 'User-Agent': 'Mozilla/5.0 (ListaDeCompras/1.0)', Accept: 'application/json' };
const iso = ms => new Date(ms).toISOString().slice(0, 10);

async function json(url, ms = 7000) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

async function yahoo(t, desde) {
  const p1 = Math.floor(new Date(desde + 'T00:00:00Z').getTime() / 1000);
  const p2 = Math.floor(Date.now() / 1000) + 86400;
  const j = await json('https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(t) +
    '.SA?period1=' + p1 + '&period2=' + p2 + '&interval=1mo&events=div');
  const res = j && j.chart && j.chart.result && j.chart.result[0];
  if (!res) throw new Error('sem dados');
  const dv = (res.events && res.events.dividends) || {};
  return Object.values(dv)
    .filter(d => d && d.amount > 0 && d.date)
    .map(d => ({ ex: iso(d.date * 1000), pag: null, valor: Math.round(d.amount * 1e8) / 1e8, tipo: 'Dividendo' }));
}

async function brapi(t, desde) {
  const tok = process.env.BRAPI_TOKEN ? '&token=' + encodeURIComponent(process.env.BRAPI_TOKEN) : ''¶»§q«^