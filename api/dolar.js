// Cotação intradiária do dólar comercial (USD/BRL) via AwesomeAPI
// GET /api/dolar -> { USDBRL: { bid, ask, high, low, pctChange, timestamp, create_date } }
module.exports = async function handler(req, res) {
  try {
    const r = await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL', { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error('Fonte de câmbio respondeu ' + r.status);
    const data = await r.json();
    const q = data && data.USDBRL;
    if (!q || !(Number(q.bid) > 0) || !(Number(q.ask) > 0)) throw new Error('Cotação indisponível');
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=30');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.status(200).json(data);
  } catch (e) {
    return res.status(502).json({ error: 'Não foi possível obter a cotação do dólar.' });
  }
};
