// Cotações da B3 (FIIs e ações) e taxas do Banco Central (CDI, Selic, IPCA)
// GET /api/cotacao?t=MXRF11,PETR4   → { cotacoes: { MXRF11: { preco, anterior, var, hora, fonte } } }
// GET /api/cotacao?ref=1            → { ref: { cdi, selic, ipca, data } }
const UA = { 'User-Agent': 'Mozilla/5.0 (ListaDeCompras/1.0)', Accept: 'application/json' };

async function json(url, ms = 6000, headers = UA) {
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

async function yahoo(t) {
  const j = await json('https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(t) + '.SA?range=1d&interval=5m');
  const m = j && j.chart && j.chart.result && j.chart.result[0] && j.chart.result[0].meta;
  if (!m || !(m.regularMarketPrice > 0)) throw new Error('sem preço');
  const ant = m.chartPreviousClose || m.previousClose || null;
  return { preco: m.regularMarketPrice, anterior: ant, hora: (m.regularMarketTime || 0) * 1000, nome: m.shortName || m.longName || '', fonte: 'Yahoo Finance' };
}

async function brapi(t) {
  const tok = process.env.BRAPI_TOKEN ? '?token=' + encodeURIComponent(process.env.BRAPI_TOKEN) : '';
  const j = await json('https://brapi.dev/api/quote/' + encodeURIComponent(t) + tok);
  const q = j && j.results && j.results[0];
  if (!q || !(q.regularMarketPrice > 0)) throw new Error('sem preço');
  return { preco: q.regularMarketPrice, anterior: q.regularMarketPre���q�^