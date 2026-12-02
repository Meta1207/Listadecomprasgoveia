// Cotação USD/BRL obtida da página pública do Google Finance
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=30');
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    const response = await fetch('https://www.google.com/finance/quote/USD-BRL?hl=pt-BR', {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ListaDeCompras/1.0)', 'Accept-Language': 'pt-BR,pt;q=0.9' },
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error('Google Finance HTTP ' + response.status);
    const html = await response.text();
    const patterns = [
      /class="YMlKec fxKbKc">\s*([0-9.,]+)/,
      /"price"\s*:\s*([0-9]+(?:\.[0-9]+)?)/,
      /"regularMarketPrice"\s*:\s*([0-9]+(?:\.[0-9]+)?)/
    ];
    let value = null;
    for (const re of patterns) {
      const m = html.match(re);
      if (m) { const raw = m[1].trim(); const normalized = raw.includes(',') && !raw.includes('.') ? raw.replace(',', '.') : raw.replace(/,/g, ''); const n = Number(normalized); if (n > 0 && n < 100) { value = n; break; } }
    }
    if (!value) throw new Error('Não foi possível interpretar a cotação do Google Finance');
    return res.status(200).json({ value, timestamp: Date.now(), source: 'Google Finance', symbol: 'USD/BRL' });
  } catch (error) {
    return res.status(502).json({ error: 'Cotação do Google Finance indisponível no momento.', detail: String(error && error.message || error) });
  }
}
