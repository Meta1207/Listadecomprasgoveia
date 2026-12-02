// Receitas do TheMealDB traduzidas para português
// GET /api/receitas?dia=AAAA-MM-DD[&n=1]   → { receitas: [{ id, nome, cat, area, foto }] }  (12 receitas do dia)
// GET /api/receitas?cat=Chicken            → { receitas: [...] }  (receitas de uma categoria)
// GET /api/receitas?id=52772               → { receita: { id, nome, cat, area, foto, video, fonte, ingredientes:[{t,o}], passos:[{t,o}], original } }
const MDB = 'https://www.themealdb.com/api/json/v1/1/';
const UA = { 'User-Agent': 'Mozilla/5.0 (ListaDeCompras/1.0)', Accept: 'application/json' };

async function json(url, ms = 7000) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

const CATS = { Beef: 'Carne bovina', Chicken: 'Frango', Dessert: 'Sobremesa', Lamb: 'Cordeiro', Miscellaneous: 'Diversos', Pasta: 'Massas',
  Pork: 'Porco', Seafood: 'Peixes e frutos do mar', Side: 'Acompanhamento', Starter: 'Entrada', Vegan: 'Vegana', Vegetarian: 'Vegetariana',
  Breakfast: 'Café da manhã', Goat: 'Cabrito' };
const AREAS = { American: 'Americana', British: 'Britânica', Canadian: 'Canadense', Chinese: 'Chinesa', Croatian: 'Croata', Dutch: 'Holandesa',
  Egyptian: 'Egípcia', Filipino: 'Filipina', French: 'Francesa', Greek: 'Grega', Indian: 'Indiana', Irish: 'Irlandesa', Italian: 'Italiana',
  Jamaican: 'Jamaicana', Japanese: 'Japonesa', Kenyan: 'Queniana', Malaysian: 'Malaia', Mexican: 'Mexicana', Moroccan: 'Marroq���q�^