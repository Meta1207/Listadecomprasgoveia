// Drinks do TheCocktailDB, traduzidos para portuguÃªs e com medidas em ml
// GET /api/bebidas?dia=AAAA-MM-DD[&n=1]      â†’ { drinks: [{ id, nome, base, foto }] }  (12 drinks do dia: whisky, vinho e cerveja)
// GET /api/bebidas?base=whisky&dia=...       â†’ { drinks: [...] }  (whisky, vinho, cerveja, cachaca, vodka, gin, rum, tequila, sem-alcool)
// GET /api/bebidas?id=11007                  â†’ { drink: { id, nome, foto, tipo, copo, cat, ingredientes:[{t,o}], passos:[{t,o}], traduzida } }
const CDB = 'https://www.thecocktaildb.com/api/json/v1/1/';
const UA = { 'User-Agent': 'Mozilla/5.0 (ListaDeCompras/1.0)', Accept: 'application/json' };

async function json(url, ms = 7000) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(String(r.status));
  const t = await r.text();
  try { return JSON.parse(t); } catch (e) { return {}; }
}

// Bebida base â†’ ingredientes do TheCocktailDB
const BASES = {
  whisky: ['Scotch', 'Bourbon', 'Blended whiskey', 'Irish whiskey', 'Whiskey', 'Rye whiskey'],
  vinho: ['Red wine', 'White wine', 'Wine', 'Champagne', 'Prosecco', 'Port', 'Sweet Vermouth', 'Dry Vermouth', 'Sherry'],
  cerveja: ['Beer', 'Lager', 'Ale', 'Guinness stout'],
  cachaca: ['Cachaca'],
  vodka: ['Vodka'],
  gin: ['Gin'],
  rum: ['Light rum', 'Dark rum', 'Rum', 'Spiced rum'],
  tequila: ['Tequila']
};
const NOME_BASE = { whisky: 'Whisky', vinho: 'Vinho', cerveja: 'Cerveja', cachaca: 'CachaÃ§a', vodka: 'Vodka', gin: 'G¶»§q«^