module.exports = async (req, res) => {
  const token = process.env.COSMOS_TOKEN;
  if (!token) return res.status(503).json({ erro: 'sem token' });
  const gtin = String((req.query && req.query.gtin) || '');
  const q = String((req.query && req.query.q) || '').trim();
  let url;
  if (/^\d{8,14}$/.test(gtin)) url = 'https://api.cosmos.bluesoft.com.br/gtins/' + gtin + '.json';
  else if (q && q.length <= 80) url = 'https://api.cosmos.bluesoft.com.br/products?query=' + encodeURIComponent(q);
  else return res.status(400).json({ erro: 'parametro' });
  try {
    const r = await fetch(url, { headers: { 'X-Cosmos-Token': token, 'User-Agent': 'Cosmos-API-Request', 'Content-Type': 'application/json' } });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j) return res.status(r.status === 404 ? 404 : 502).json({ erro: 'cosmos', status: r.status });
    const p = gtin ? j : ((j.products || []).find(x => x && x.thumbnail) || (j.products || [])[0]);
    if (!p) return res.status(404).json({ erro: 'nada' });
    res.setHeader('Cache-Control', 's-maxage=604800, stale-while-revalidate=86400');
    return res.status(200).json({
      descricao: p.description || '',
      marca: (p.brand && p.brand.name) || '',
      foto: p.thumbnail || '',
      peso: p.net_weight || null
    });
  } catch (e) {
    return res.status(502).json({ erro: 'falha' });
  }
};
