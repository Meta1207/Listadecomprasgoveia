// Compara preços de vinhos importados (por país) nas lojas online (VTEX) que respondem
// GET /api/precos?pais=chile[&q=casillero] → { itens: [{ loja, regiao, nome, preco, de, link, foto, ml, un, porLitro, pais, tipo }], lojas, hora }
const UA = { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36', Accept: 'application/json' };
const LOJAS = [
  { id: 'atacadao', nome: 'Atacadão', regiao: 'online', host: 'www.atacadao.com.br', link: 'https://www.atacadao.com.br' },
  { id: 'supernosso', nome: 'Super Nosso', regiao: 'BH · MG', host: 'www.supernossoemcasa.com.br', link: 'https://www.supernosso.com' },
  { id: 'giassi', nome: 'Giassi', regiao: 'SC', host: 'www.giassi.com.br' },
  { id: 'mambo', nome: 'Mambo', regiao: 'São Paulo', host: 'www.mambo.com.br' },
  { id: 'savegnago', nome: 'Savegnago', regiao: 'interior SP', host: 'www.savegnago.com.br' }
];
const sem = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’`´]/g, '');

// países: termos de busca e palavras que identificam o país no nome / na ficha do produto
const PAISES = {
  chile: { nome: 'Chile', busca: ['vinho chileno', 'vinho chile'], p: ['chileno', 'chilena', 'chile', 'valle central', 'colchagua', 'maipo', 'casablanca', 'carmenere'] },
  argentina: { nome: 'Argentina', busca: ['vinho argentino', 'vinho argentina'], p: ['argentino', 'argentina', 'mendoza', 'malbec', 'torrontes', 'patagonia'] },
  portugal: { nome: 'Por���q�^