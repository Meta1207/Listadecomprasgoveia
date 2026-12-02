const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[Ì€-Í¯]/g, '');
const PARADAS = new Set(['de', 'do', 'da', 'dos', 'das', 'com', 'sem', 'e', 'em', 'tipo', 'un', 'und', 'unid', 'pct', 'pacote', 'cx', 'caixa']);
const palavras = s => norm(s).split(/[^a-z0-9]+/).filter(w => w.length > 1 && !PARADAS.has(w));
// Variacoes que mudam o produto: se aparecem no resultado sem terem sido pedidas, e outro produto
const DURAS = ['condensado', 'po', 'desnatado', 'semidesnatado', 'zero', 'lactose', 'light', 'diet', 'achocolatado', 'fermentado',
  'coco', 'soja', 'amendoa', 'aveia', 'sabor', 'creme', 'doce', 'chocolate', 'morango', 'baunilha', 'molho', 'extrato', 'polpa',
  'suco', 'biscoito', 'bolo', 'mistura', 'descafeinado', 'soluvel', 'capsula', 'capsulas', 'kids', 'infantil', 'risoto', 'farinha', 'passa', 'desidratada', 'chips', 'frita', 'mania'];
// Variacoes leves: so pesam contra
const LEVES = ['integral', 'parboilizado', 'arboreo', 'japones', 'preto', 'branco', 'vermelho', 'carioca', 'fradinho', 'mascavo',
  'demerara', 'cristal', 'refinado', 'organico', 'uht', 'pasteurizado', 'semi', 'tradicional', 'extra', 'forte'];
const PESO = /(\d+(?:[.,]\d+)?)\s*(kg|g|l|ml)(?![a-z])/i;
const CACHE = 's-maxage=604800, stale-while-revalidate=86400';

function escolher(hits, q) {
  const semPeso = q.replace(new RegExp(PESO.source, 'gi'), ' ');
  const qw = palavras(semPeso);
  if (!qw.length) return '';
  const pm = q.match(PESO);
  const pesoQ = pm ? (pm[1].replace(',', ¶»§q«^