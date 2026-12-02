(function () {
const KEY = 'lista-compras-v1';
const GKEY = 'gastos-compras-v1';
const LKEY = 'limites-compras-v1';
const CATS = ['Compras', 'Padaria', 'Hortifruti', 'Açougue', 'Limpeza', 'Higiene pessoal', 'Outros'];
const CAT_IDS = { Compras: 'lCompras', Padaria: 'lPadaria', Hortifruti: 'lHortifruti', 'Açougue': 'lAcougue', Limpeza: 'lLimpeza', 'Higiene pessoal': 'lHigiene', Outros: 'lOutros' };
let itens = [], gastos = [], limites = { total: null, cats: {} };
try { itens = JSON.parse(localStorage.getItem(KEY) || '[]'); if (!Array.isArray(itens)) itens = []; } catch (e) { itens = []; }
try { gastos = JSON.parse(localStorage.getItem(GKEY) || '[]'); if (!Array.isArray(gastos)) gastos = []; } catch (e) { gastos = []; }
try { const l = JSON.parse(localStorage.getItem(LKEY) || 'null'); if (l && typeof l === 'object') limites = { total: l.total ?? null, cats: l.cats || {} }; } catch (e) {}
const $ = id => document.getElementById(id);
const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const msg = t => { $('msg').textContent = t || ''; };
const gmsg = t => { $('gmsg').textContent = t || ''; };
const lmsg = t => { $('lmsg').textContent = t || ''; };
const r2 = v => Math.round(v * 100) / 100;
const qtdDe = it => (it && it.qtd > 0 ? it.qtd : 1);
const subtotal = it => r2(it.preco * qtdDe(it));
const somaItens = arr => r2(arr.reduce((s, it) => s + subtotal(it), 0));
const hojeISO = () => {
const d = new Date(), p = n => String(n).padStart(2, '0');
return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
};
const mesAtual = () => hojeISO().slice(0, 7);
const formatData = iso => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };
const formatMes = mes => { const [y, m] = mes.split('-'); return `${m}/${y}`; };
function parsePreco(s) {
let v = String(s).trim().replace(/R\$|\s/g, '');
if (v.includes(',')) v = v.replace(/\./g, '').replace(',', '.');
return parseFloat(v);
}
const UNI_PESO = [[/^(?:quilogramas?|quilos?|kilos?|kgs?)$/i, 'kg'], [/^(?:miligramas?|mg)$/i, 'mg'], [/^(?:mililitros?|ml)$/i, 'ml'],
[/^(?:litros?|lts?|l)$/i, 'L'], [/^(?:gramas?|grs?|g)$/i, 'g']];
const RX_PESO = /(\d+(?:[.,]\d+)?)\s*(quilogramas?|quilos?|kilos?|kgs?|miligramas?|mg|mililitros?|ml|litros?|lts?|gramas?|grs?|g|l)(?![a-zà-ú0-9])/gi;
function padronizarPeso(nome) {
let s = String(nome || '').trim().replace(/\s+/g, ' ');
if (!s) return s;
s = s.replace(/(^|\s)meio\s+(?:quilo|kilo|kg)(?![a-zà-ú])/gi, '$1500 g')
.replace(/(^|\s)meio\s+(?:litro|l)(?![a-zà-ú])/gi, '$1500 ml')
.replace(/(^|\s)(?:um|uma|1)\s+(quilo|kilo|quilograma|litro|grama)(?![a-zà-ú])/gi, '$11 $2');
s = s.replace(RX_PESO, (m, n, u) => {
const par = UNI_PESO.find(([r]) => r.test(u));
return n.replace('.', ',') + ' ' + (par ? par[1] : u);
});
const m = s.match(/^(\d+(?:,\d+)? (?:kg|g|mg|L|ml))\s+(?:de\s+|do\s+|da\s+)?(.+)$/);
if (m) s = m[2] + ' ' + m[1];
return s.replace(/\s+/g, ' ').trim();
}
const pesoDe = nome => { const m = String(nome || '').match(/\d+(?:,\d+)? (?:kg|g|mg|L|ml)(?![a-zà-ú0-9])/i); return m ? m[0] : ''; };
const semAcento = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/-/g, ' ');
const FORA = ['suco', 'molho', 'extrato', 'geleia', 'iogurte', 'bolacha', 'biscoito recheado', 'refrigerante', 'sorvete',
'tempero', 'caldo', 'racao', 'oleo', 'chips', 'gelatina', 'achocolatado', 'refresco',
'leite de coco', 'coco ralado', 'batata palha', 'mistura', 'sabor', 'essencia', 'doce de', 'salgadinho'];
const PALAVRAS = {
'Higiene pessoal': ['sabonete', 'shampoo', 'xampu', 'condicionador', 'creme de pentear', 'creme dental', 'pasta de dente',
'escova de dente', 'escova dental', 'fio dental', 'enxaguante bucal', 'antisseptico bucal', 'desodorante', 'antitranspirante',
'papel higienico', 'absorvente', 'protetor diario', 'fralda', 'lenco umedecido', 'cotonete', 'hastes flexiveis', 'algodao',
'aparelho de barbear', 'barbeador', 'lamina de barbear', 'espuma de barbear', 'gilete', 'hidratante', 'creme hidratante',
'protetor solar', 'filtro solar', 'repelente', 'alcool gel', 'talco', 'perfume', 'colonia', 'esmalte', 'acetona',
'removedor de esmalte', 'tintura', 'gel de cabelo', 'pomada de cabelo', 'lenco de papel', 'curativo', 'band aid'],
'Limpeza': ['detergente', 'sabao', 'sabao em po', 'sabao liquido', 'sabao em barra', 'lava roupa', 'lava roupas', 'lava loucas',
'amaciante', 'agua sanitaria', 'cloro', 'alvejante', 'tira manchas', 'desinfetante', 'multiuso', 'limpador', 'limpa vidro',
'limpa vidros', 'lustra moveis', 'cera', 'desengordurante', 'saponaceo', 'pedra sanitaria', 'bloco sanitario', 'alcool',
'esponja', 'palha de aco', 'bombril', 'pano de chao', 'pano de prato', 'flanela', 'perfex', 'vassoura', 'rodo', 'pa de lixo',
'balde', 'escova sanitaria', 'saco de lixo', 'sacos de lixo', 'papel toalha', 'luva', 'luvas', 'inseticida', 'naftalina',
'odorizador', 'aromatizador', 'neutralizador', 'veja', 'ype', 'omo'],
'Padaria': ['pao', 'paes', 'pao frances', 'pao de queijo', 'pao de forma', 'pao doce', 'bisnaga', 'bisnaguinha', 'broa',
'bolo', 'rosca', 'croissant', 'sonho', 'baguete', 'torrada', 'salgado', 'coxinha', 'esfirra', 'esfiha', 'biscoito de polvilho', 'brioche'],
'Açougue': ['carne', 'carne moida', 'bife', 'picanha', 'alcatra', 'maminha', 'patinho', 'acem', 'musculo', 'costela', 'costelinha',
'contrafile', 'contra file', 'file mignon', 'cupim', 'fraldinha', 'lagarto', 'coxao', 'chuleta', 'figado', 'coracao', 'moela',
'frango', 'coxa', 'sobrecoxa', 'asa', 'asinha', 'peito de frango', 'linguica', 'salsicha', 'calabresa', 'bacon', 'pernil',
'lombo', 'porco', 'suino', 'bisteca', 'panceta', 'cordeiro', 'carneiro', 'hamburguer', 'almondega', 'kafta', 'peru', 'chester',
'peixe', 'tilapia', 'salmao', 'bacalhau', 'merluza', 'pescada', 'sardinha', 'camarao', 'miudos', 'mocoto', 'rabada', 'torresmo', 'file'],
'Hortifruti': ['fruta', 'verdura', 'legume', 'alface', 'tomate', 'cebola', 'alho', 'alho poro', 'batata', 'cenoura', 'beterraba',
'abobrinha', 'abobora', 'chuchu', 'pepino', 'pimentao', 'repolho', 'couve', 'brocolis', 'espinafre', 'rucula', 'agriao',
'cheiro verde', 'salsinha', 'salsa', 'cebolinha', 'coentro', 'hortela', 'manjericao', 'mandioca', 'aipim', 'macaxeira', 'inhame',
'quiabo', 'jilo', 'berinjela', 'vagem', 'milho verde', 'gengibre', 'banana', 'maca', 'laranja', 'limao', 'limoes', 'mamao', 'manga',
'abacaxi', 'melancia', 'melao', 'uva', 'morango', 'pera', 'abacate', 'goiaba', 'maracuja', 'tangerina', 'mexerica', 'bergamota',
'kiwi', 'coco', 'ameixa', 'pessego', 'acerola', 'caju', 'caqui', 'graviola', 'pitaya', 'cogumelo']
};
const temPalavra = (txt, w) =>
new RegExp('(^|[^a-z0-9])' + w.replace(/ /g, '\\s+') + '(s|es)?(?=$|[^a-z0-9])').test(txt);
const OUTROS = ['racao', 'areia de gato', 'areia sanitaria', 'pilha', 'bateria', 'lampada', 'carvao', 'botijao', 'gas de cozinha', 'vela', 'fosforo', 'isqueiro',
'remedio', 'medicamento', 'dipirona', 'paracetamol', 'cigarro', 'presente', 'brinquedo', 'carregador', 'cabo usb', 'fita adesiva', 'durex',
'caneta', 'caderno', 'papel sulfite', 'tesoura', 'copo descartavel', 'prato descartavel', 'guardanapo', 'papel aluminio', 'filme plastico',
'planta', 'adubo', 'chinelo', 'recarga'];
function categoria(nome) {
const t = semAcento(nome);
for (const c of ['Higiene pessoal', 'Limpeza']) {
if (PALAVRAS[c].some(w => temPalavra(t, w))) return c;
}
if (OUTROS.some(w => temPalavra(t, w))) return 'Outros';
if (FORA.some(w => temPalavra(t, w))) return 'Compras';
for (const c of ['Padaria', 'Açougue', 'Hortifruti']) {
if (PALAVRAS[c].some(w => temPalavra(t, w))) return c;
}
return 'Compras';
}
const ICONES = [
['leite condensado', 'lata', '#2f6db5', 'LEITE CONDENSADO', '395g'], ['creme de leite', 'caixinha', '#2f6db5', 'CREME DE LEITE', '200g', 'creme'],
['molho de tomate', 'sache', '#c0392b', 'MOLHO DE TOMATE', '300g', 'tomate'], ['extrato', 'lata', '#c0392b', 'EXTRATO DE TOMATE', '340g'],
['milho', 'lata', '#e0a800', 'MILHO VERDE', '170g'], ['ervilha', 'lata', '#3f9a45', 'ERVILHA', '170g'],
['sardinha', 'lata', '#2f7fd1', 'SARDINHA', '125g'], ['atum', 'lata', '#1f5fa8', 'ATUM', '170g'],
['achocolatado', 'lata', '#6b3e26', 'ACHOCOLATADO', '400g'], ['cerveja', 'lata', '#d79a00', 'CERVEJA', '350ml'],
['oleo', 'pet', '#e0a800', 'ÓLEO DE SOJA', '900ml', 'oleo'], ['azeite', 'garrafa', '#3f6a1f', 'AZEITE', '500ml', 'azeite'],
['vinagre', 'pet', '#b5651d', 'VINAGRE', '750ml', 'vinagre'], ['refrigerante', 'pet', '#c0392b', 'REFRIGERANTE', '2L', 'cola'],
['agua sanitaria', 'frasco', '#2f7fd1', 'ÁGUA SANITÁRIA', '1L'], ['agua', 'pet', '#4ab0e0', 'ÁGUA MINERAL', '1,5L', 'agua'],
['vinho', 'garrafa', '#6b1d3a', 'VINHO', '750ml', 'vinho'],
['macarrao', 'saco', '#e0a800', 'MACARRÃO', '500g', 'massa'], ['espaguete', 'saco', '#e0a800', 'ESPAGUETE', '500g', 'massa'],
['massa', 'saco', '#e0a800', 'MACARRÃO', '500g', 'massa'], ['lasanha', 'caixa', '#e0a800', 'LASANHA', '500g'],
['arroz', 'saco', '#d9413a', 'ARROZ', 'TIPO 1 · 5kg', 'arroz'], ['feijao', 'saco', '#7a4a2a', 'FEIJÃO', 'CARIOCA · 1kg', 'feijao'],
['cafe', 'tijolo', '#5a3a22', 'CAFÉ', 'TRADICIONAL · 500g'], ['acucar', 'saco', '#e0457b', 'AÇÚCAR', 'REFINADO · 1kg', 'acucar'],
['sal', 'saco', '#2f7fd1', 'SAL', 'REFINADO · 1kg', 'acucar'], ['farinha', 'saco', '#d98b2b', 'FARINHA', 'DE TRIGO · 1kg', 'farinha'],
['fuba', 'saco', '#e0a800', 'FUBÁ', '1kg', 'fuba'], ['pipoca', 'saco', '#d9413a', 'MILHO PIPOCA', '500g', 'fuba'],
['biscoito', 'saco', '#e7772b', 'BISCOITO', '200g', 'biscoito'], ['bolacha', 'saco', '#e7772b', 'BOLACHA', '200g', 'biscoito'],
['esponja', 'saco', '#2e9e5b', 'ESPONJA', '3 UNID.', 'esponja'],
['leite', 'caixinha', '#2f7fd1', 'LEITE', 'INTEGRAL · 1L', 'leite'], ['suco', 'caixinha', '#e7772b', 'SUCO', 'LARANJA · 1L', 'suco'],
['iogurte', 'pote', '#e0457b', 'IOGURTE', '170g'], ['manteiga', 'pote', '#e0a800', 'MANTEIGA', '200g'],
['margarina', 'pote', '#e0a800', 'MARGARINA', '500g'], ['requeijao', 'pote', '#2f7fd1', 'REQUEIJÃO', '200g'],
['sorvete', 'pote', '#e0457b', 'SORVETE', '1,5L'], ['doce de leite', 'pote', '#b5651d', 'DOCE DE LEITE', '400g'],
['chocolate', 'barra', '#5a3a22', 'CHOCOLATE', '90g'], ['cereal', 'caixa', '#e7772b', 'CEREAL', '300g'],
['gelatina', 'caixa', '#d9413a', 'GELATINA', '20g'], ['hamburguer', 'caixa', '#b8322a', 'HAMBÚRGUER', '672g'],
['bolo', 'caixa', '#e0457b', 'MISTURA BOLO', '400g'], ['sabao em po', 'caixa', '#2f7fd1', 'SABÃO EM PÓ', '1,6kg', 'bolhas'],
['sabao', 'caixa', '#2f7fd1', 'SABÃO EM BARRA', '5 UNID.', 'bolhas'], ['sabonete', 'caixa', '#8e5bd6', 'SABONETE', '85g', 'bolhas'],
['pasta de dente', 'caixa', '#d9413a', 'CREME DENTAL', '90g'], ['creme dental', 'caixa', '#d9413a', 'CREME DENTAL', '90g'],
['escova', 'caixa', '#2f7fd1', 'ESCOVA DENTAL', '1 UNID.'],
['detergente', 'frasco', '#e0a800', 'DETERGENTE', '500ml'], ['desinfetante', 'frasco', '#2e9e5b', 'DESINFETANTE', '2L'],
['amaciante', 'frasco', '#4ab0e0', 'AMACIANTE', '2L'], ['shampoo', 'frasco', '#8e5bd6', 'SHAMPOO', '350ml'],
['condicionador', 'frasco', '#e0457b', 'CONDICIONADOR', '350ml'], ['desodorante', 'frasco', '#6b7b8c', 'DESODORANTE', '150ml'],
['papel higienico', 'rolos', '#2f7fd1', 'PAPEL HIGIÊNICO', '4 ROLOS'], ['papel toalha', 'rolos', '#2e9e5b', 'PAPEL TOALHA', '2 ROLOS'],
['pao', 'pao', '#c8955a', 'PÃO', 'PADARIA'], ['croissant', 'pao', '#c8955a', 'CROISSANT', 'PADARIA'],
['ovo', 'ovos', '#f3e2c3', 'OVOS', '12 UNID.'], ['queijo', 'bandeja', '#f2c230', 'QUEIJO', 'kg', 'queijo'],
['presunto', 'bandeja', '#e89a9a', 'PRESUNTO', 'kg', 'frios'], ['bacon', 'bandeja', '#c0563b', 'BACON', 'kg', 'frios'],
['linguica', 'bandeja', '#b5523b', 'LINGUIÇA', 'kg', 'linguica'], ['salsicha', 'bandeja', '#d9534a', 'SALSICHA', 'kg', 'linguica'],
['frango', 'bandeja', '#f0c08a', 'FRANGO', 'kg', 'frango'], ['coxa', 'bandeja', '#f0c08a', 'FRANGO', 'kg', 'frango'],
['peixe', 'bandeja', '#a9c4d6', 'PEIXE', 'kg', 'peixe'], ['tilapia', 'bandeja', '#f1e3d6', 'TILÁPIA', 'kg', 'peixe'],
['salmao', 'bandeja', '#f08a5d', 'SALMÃO', 'kg', 'peixe'], ['camarao', 'bandeja', '#f08a5d', 'CAMARÃO', 'kg', 'camarao'],
['carne', 'bandeja', '#b8322a', 'CARNE', 'kg', 'carne'], ['bife', 'bandeja', '#b8322a', 'BIFE', 'kg', 'carne'],
['picanha', 'bandeja', '#b8322a', 'PICANHA', 'kg', 'carne'], ['cogumelo', 'bandeja', '#d8c3a5', 'COGUMELO', '200g', 'cogumelo'],
['alface', 'bandeja', '#6abf4b', 'ALFACE', 'UNID.', 'folhas'], ['brocolis', 'bandeja', '#3f8f3f', 'BRÓCOLIS', 'UNID.', 'brocolis'],
['tomate', 'rede', '#d9413a', 'TOMATE', 'kg'], ['banana', 'rede', '#f2d03b', 'BANANA', 'kg'], ['maca', 'rede', '#d9413a', 'MAÇÃ', 'kg'],
['laranja', 'rede', '#f0912b', 'LARANJA', 'kg'], ['limao', 'rede', '#7cc242', 'LIMÃO', 'kg'], ['uva', 'rede', '#7d3c98', 'UVA', '500g'],
['morango', 'rede', '#e0303b', 'MORANGO', '250g'], ['melancia', 'rede', '#2e9e5b', 'MELANCIA', 'kg'], ['abacaxi', 'rede', '#d9a521', 'ABACAXI', 'UNID.'],
['manga', 'rede', '#f0a030', 'MANGA', 'kg'], ['abacate', 'rede', '#4f7a28', 'ABACATE', 'kg'], ['batata', 'rede', '#c8955a', 'BATATA', 'kg'],
['cenoura', 'rede', '#f07a1e', 'CENOURA', 'kg'], ['cebola', 'rede', '#c98b4b', 'CEBOLA', 'kg'], ['alho', 'rede', '#e6dfcf', 'ALHO', '200g'],
['pimentao', 'rede', '#3fa34d', 'PIMENTÃO', 'kg'], ['pepino', 'rede', '#3f8f3f', 'PEPINO', 'kg']
];
const PACOTE_CAT = { Compras: ['caixa', '#6b7b8c'], Padaria: ['pao', '#c8955a'], Hortifruti: ['rede', '#6abf4b'], 'Açougue': ['bandeja', '#b8322a', 'carne'],
Limpeza: ['frasco', '#2f7fd1'], 'Higiene pessoal': ['frasco', '#8e5bd6'], Outros: ['caixa', '#6b7b8c'] };
const ICONE_CAT = { Compras: '🛒', Padaria: '🥖', Hortifruti: '🥬', 'Açougue': '🥩', Limpeza: '🧽', 'Higiene pessoal': '🧴', Outros: '📦' };
const NAO_ROTULO = ['pacote', 'pacotes', 'pct', 'lata', 'latas', 'caixa', 'caixas', 'garrafa', 'garrafas', 'saco', 'sacos', 'pote', 'potes',
'frasco', 'frascos', 'bandeja', 'kg', 'g', 'l', 'ml', 'de', 'do', 'da', 'dos', 'das', 'um', 'uma'];
function rotuloDe(nome) {
const w = String(nome).split(/\s+/).find(p => p && !NAO_ROTULO.includes(semAcento(p)) && !/^\d/.test(p));
return (w || nome || '').toUpperCase();
}
function tx(r, x, y, maxW, cor, peso, max) {
r = String(r);
const fs = Math.min(max || 6.4, maxW / Math.max(1, r.length * 0.76)).toFixed(2);
return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-size="${fs}" font-weight="${peso || 800}" font-family="system-ui,-apple-system,Roboto,sans-serif" fill="${cor || '#1c261e'}">${esc(r)}</text>`;
}
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
let svgSeq = 0;
function conteudo(tipo, x, y, w, h) {
const R = rnd(tipo.length * 977 + 13), out = [];
const graos = (n, rx, ry, cores, bg, borda) => {
out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${bg}"/>`);
for (let i = 0; i < n; i++) {
const cx = (x + R() * w).toFixed(1), cy = (y + R() * h).toFixed(1), a = Math.round(R() * 180);
out.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${cx} ${cy})" fill="${cores[i % cores.length]}"${borda ? ` stroke="${borda}" stroke-width=".25"` : ''}/>`);
}
};
switch (tipo) {
case 'arroz': graos(70, 1.25, .48, ['#fffdf7', '#f6f1e3', '#fbf8ef'], '#e9e2d0', '#cfc6b0'); break;
case 'feijao': graos(30, 1.5, 1, ['#c99c6c', '#b5835a', '#d6ae80'], '#8a5c3a', '#6e4527');
for (let i = 0; i < 18; i++) out.push(`<circle cx="${(x + R() * w).toFixed(1)}" cy="${(y + R() * h).toFixed(1)}" r=".35" fill="#6e4527"/>`); break;
case 'acucar': graos(90, .45, .45, ['#ffffff', '#f1f1f1', '#e4e4e4'], '#f7f7f7'); break;
case 'farinha': out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f7f2e8"/>`);
for (let i = 0; i < 25; i++) out.push(`<circle cx="${(x + R() * w).toFixed(1)}" cy="${(y + R() * h).toFixed(1)}" r=".3" fill="#e6dccb"/>`); break;
case 'fuba': graos(80, .55, .5, ['#f5c542', '#e8b22c', '#f8d468'], '#eeb93a'); break;
case 'massa': out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f1cf75"/>`);
for (let i = -4; i < w + 4; i += 1.3) out.push(`<path d="M${x + i} ${y + h} l${(h * .35).toFixed(1)} ${-h}" stroke="${i % 2.6 < 1.3 ? '#e2b54a' : '#f7dc8c'}" stroke-width=".7"/>`); break;
case 'biscoito': out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#c9893f"/>`);
for (let i = 0; i < 3; i++) { const cx = x + w * (i + .5) / 3, cy = y + h / 2; out.push(`<circle cx="${cx}" cy="${cy}" r="${Math.min(w / 6.5, h / 2.4)}" fill="#e2aa62" stroke="#b9762f" stroke-width=".5"/><circle cx="${cx - 1}" cy="${cy - .8}" r=".35" fill="#b9762f"/><circle cx="${cx + 1}" cy="${cy + .6}" r=".35" fill="#b9762f"/>`); } break;
case 'esponja': out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f2d34a"/><rect x="${x}" y="${y + h * .62}" width="${w}" height="${h * .38}" fill="#3f9a45"/>`); break;
}
return out.join('');
}
function bandejaConteudo(t, c) {
switch (t) {
case 'carne': return `<path d="M8 30q1-7 11-7 10 0 13 5 1 6-8 8-12 2-16-6z" fill="#b3302a"/><path d="M11 29q2-4 9-4" stroke="#f3d3c7" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M22 31q4-1 7-3" stroke="#f3d3c7" stroke-width=".8" fill="none" stroke-linecap="round"/><path d="M10 31q3-3 6-2" stroke="#8c201b" stroke-width=".5" fill="none"/>`;
case 'frango': return `<ellipse cx="14" cy="30" rx="6" ry="4.5" fill="#f2c28e"/><ellipse cx="25" cy="29.5" rx="6.5" ry="4.8" fill="#eab37a"/><circle cx="12" cy="28.5" r="1" fill="#fbe0bf"/><circle cx="23" cy="28" r="1.2" fill="#f7d4ab"/>`;
case 'peixe': return `<path d="M7 30q7-7 17-2l5-4v11l-5-4q-10 5-17-1z" fill="${c}"/><circle cx="10.5" cy="29.3" r=".8" fill="#333"/><path d="M14 27q4 3 0 6" stroke="#0003" fill="none" stroke-width=".5"/>`;
case 'camarao': return [10, 18, 26].map(x => `<path d="M${x} 33q-3-5 1-8 5-2 6 2" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M${x} 33q-3-5 1-8 5-2 6 2" stroke="#fff" stroke-opacity=".35" stroke-width=".6" fill="none" stroke-dasharray="1 1.2"/>`).join('');
case 'linguica': return [27, 31, 35].map(y => `<rect x="7" y="${y - 2.2}" width="26" height="4.2" rx="2.1" fill="${c}"/><rect x="9" y="${y - 1.7}" width="20" height="1" rx=".5" fill="#fff" opacity=".25"/>`).join('');
case 'frios': return [0, 1, 2, 3].map(i => `<ellipse cx="${12 + i * 5}" cy="30" rx="6" ry="5" fill="${c}" stroke="#fff" stroke-opacity=".6" stroke-width=".5"/>`).join('');
case 'queijo': return `<path d="M8 34l14-11 11 8v3z" fill="${c}"/><path d="M8 34h25v1.5H8z" fill="#d9a520"/><circle cx="19" cy="30" r="1.3" fill="#d9a520"/><circle cx="26" cy="31" r=".9" fill="#d9a520"/>`;
case 'cogumelo': return [10, 17, 24, 30].map((x, i) => `<rect x="${x}" y="${30 - i % 2}" width="2.2" height="4" fill="#efe6d8"/><ellipse cx="${x + 1.1}" cy="${29.5 - i % 2}" rx="3.6" ry="2.4" fill="${c}"/>`).join('');
case 'folhas': return `<circle cx="20" cy="30" r="8" fill="${c}"/><path d="M13 29q7-6 14 0M14 33q6-4 12 0" stroke="#d8f0c8" stroke-width=".7" fill="none"/>`;
case 'brocolis': return [[13, 28], [19, 26], [25, 28], [16, 31], [23, 31]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${c}"/><circle cx="${x - 1}" cy="${y - 1}" r="1" fill="#5cb85c"/>`).join('');
}
return `<path d="M8 30q2-8 12-8t12 6q-2 7-12 7T8 30z" fill="${c}"/>`;
}
function liquido(t) {
return ({ oleo: ['#f6c628', '#e2a90f'], azeite: ['#9fae2c', '#6f7d16'], vinagre: ['#f3d9a8', '#d6b27a'], cola: ['#4a1d0f', '#2b0e06'],
agua: ['#e3f4fc', '#bfe3f5'], vinho: ['#7a1630', '#4d0b1d'] })[t] || ['#dddddd', '#bbbbbb'];
}
function desenho(tipo, c, nome, info, cont) {
const id = 'p' + (++svgSeq);
const sh = `url(#${id}s)`;
const defs = `<defs><linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset=".22" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>` +
`<linearGradient id="${id}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>`;
let d = '';
switch (tipo) {
case 'saco': {
const corpo = 'M7.5 7q12.5-1.6 25 0l1.6 33.5q-14 3.4-28.2 0z';
d = `<path d="${corpo}" fill="${c}"/>
<clipPath id="${id}w"><rect x="10" y="24.5" width="20" height="13.5" rx="5"/></clipPath>
<g clip-path="url(#${id}w)">${conteudo(cont || 'arroz', 10, 24.5, 20, 13.5)}</g>
<rect x="10" y="24.5" width="20" height="13.5" rx="5" fill="none" stroke="#fff" stroke-width=".9"/>
<path d="M10 11.5h20" stroke="#fff" stroke-opacity=".5" stroke-width=".5"/>
${tx(nome, 20, 16.2, 21, '#fff', 900, 7)}${tx(info, 20, 21.2, 20, '#fff', 700, 3.3)}
<path d="${corpo}" fill="${sh}"/>
<path d="M6.5 3h27v5q-13.5-1.5-27 0z" fill="${c}"/><path d="M6.5 3h27v5q-13.5-1.5-27 0z" fill="#000" opacity=".22"/>
${Array.from({ length: 13 }, (_, i) => `<path d="M${8 + i * 2} 3.4v3.8" stroke="#fff" stroke-opacity=".25" stroke-width=".5"/>`).join('')}
<path d="M5.9 40.5q14.1 3.4 28.2 0l.4 3.5q-14.5 3.4-29 0z" fill="${c}"/><path d="M5.9 40.5q14.1 3.4 28.2 0l.4 3.5q-14.5 3.4-29 0z" fill="#000" opacity=".22"/>
<path d="M11 9l-1.2 30" stroke="#fff" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/>`;
break;
}
case 'tijolo': d = `<rect x="8" y="5" width="24" height="39" rx="2.5" fill="${c}"/>
<path d="M8 9h24M8 40h24" stroke="#000" stroke-opacity=".25" stroke-width=".6"/>
<rect x="8" y="14" width="24" height="5" fill="#d4a63a"/>
${tx(nome, 20, 25.5, 20, '#fff', 900, 7.5)}${tx(info, 20, 31, 21, '#f1d9a0', 700, 3)}
${[[16, 36], [20, 37.2], [24, 36]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.9" ry="1.3" fill="#3a2414"/><path d="M${x - 1.3} ${y}h2.6" stroke="#7a5233" stroke-width=".4"/>`).join('')}
<rect x="8" y="5" width="24" height="39" rx="2.5" fill="${sh}"/>`; break;
case 'lata': d = `<rect x="8" y="7" width="24" height="36" rx="2.5" fill="#c9ced3"/>
<rect x="8" y="11" width="24" height="28" fill="${c}"/>
<rect x="8" y="17" width="24" height="15" fill="#fff" opacity=".92"/>
${tx(nome, 20, 22.5, 21, c, 900, 5.2)}${tx(info, 20, 28.5, 20, '#555', 700, 3.6)}
<rect x="8" y="7" width="24" height="36" rx="2.5" fill="${sh}"/>
<ellipse cx="20" cy="7" rx="12" ry="2.8" fill="#e8ebee" stroke="#9aa1a8" stroke-width=".7"/><ellipse cx="20" cy="7" rx="9" ry="1.8" fill="none" stroke="#b9bfc5" stroke-width=".5"/>
<path d="M8 40.5v2q12 4.8 24 0v-2" fill="#9aa1a8"/>`; break;
case 'pet': case 'garrafa': {
const [l1, l2] = liquido(cont), pet = tipo === 'pet';
const corpo = pet ? 'M16.5 10h7q8 3 8.5 10v22q0 4-4 4h-16q-4 0-4-4V20q.5-7 8.5-10z' : 'M17.5 11h5q9 4.5 9 12v19q0 4-4 4h-15q-4 0-4-4V23q0-7.5 9-12z';
d = `<linearGradient id="${id}l" x1="0" x2="1"><stop offset="0" stop-color="${l2}"/><stop offset=".35" stop-color="${l1}"/><stop offset="1" stop-color="${l2}"/></linearGradient>
<rect x="17" y="5" width="6" height="6" fill="${pet ? '#ffffff' : l2}" opacity="${pet ? .55 : 1}"/>
<rect x="15.8" y="1.5" width="8.4" height="4.5" rx="1.2" fill="${pet ? c : '#2b2b2b'}"/><rect x="15.8" y="1.5" width="8.4" height="4.5" rx="1.2" fill="${sh}"/>
<path d="${corpo}" fill="url(#${id}l)" ${pet ? 'opacity=".95"' : ''}/>
${pet ? `<path d="M9 17q11-1.5 22 0" stroke="#fff" stroke-opacity=".35" stroke-width=".6" fill="none"/>` : ''}
<rect x="8" y="${pet ? 24 : 26}" width="24" height="${pet ? 13 : 12}" fill="#fff"/>
<rect x="8" y="${pet ? 24 : 26}" width="24" height="3" fill="${c}"/>
${tx(nome, 20, pet ? 30.5 : 32, 18.5, c, 900, 5)}${tx(info, 20, pet ? 34.6 : 35.8, 18, '#555', 700, 3)}
${pet ? `<path d="M8 40.5q12 1.6 24 0" stroke="#fff" stroke-opacity=".35" stroke-width=".6" fill="none"/>` : ''}
<path d="${corpo}" fill="${sh}"/>
<path d="M11.5 20v19" stroke="#fff" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/>`;
break;
}
case 'caixinha': d = `<path d="M10 13l10-7 10 7z" fill="#f3f3f3"/><path d="M20 6l10 7h-4z" fill="#ccc"/>
<rect x="22.5" y="7.5" width="4" height="3" rx="1" fill="${c}"/>
<rect x="10" y="13" width="20" height="33" fill="#fff"/>
<rect x="10" y="13" width="20" height="10" fill="${c}"/>
${tx(nome, 20, 17.2, 18, '#fff', 900, 6.5)}${tx(info, 20, 21, 18, '#fff', 700, 3)}
${cont === 'suco' ? `<circle cx="20" cy="33" r="6" fill="#f0912b"/><circle cx="20" cy="33" r="4.6" fill="#f8b552"/>${[0, 60, 120].map(a => `<path d="M20 28.4v9.2" transform="rotate(${a} 20 33)" stroke="#f0912b" stroke-width=".5"/>`).join('')}`
: cont === 'creme' ? `<path d="M13 37q7-8 14 0z" fill="#fbfaf6" stroke="#e2ddd2" stroke-width=".5"/>`
: `<path d="M15.5 26h9l-1 14h-7z" fill="#fbfbfb" stroke="#d0d6dc" stroke-width=".6"/><path d="M15.8 29.5q2-1 4.2 0t4-.3" stroke="#e9eef2" stroke-width=".8" fill="none"/><path d="M24 27q4 1 3 5" stroke="${c}" stroke-opacity=".5" stroke-width="1.2" fill="none" stroke-linecap="round"/>`}
<rect x="10" y="42" width="20" height="4" fill="${c}"/>
<rect x="10" y="13" width="20" height="33" fill="${sh}"/>`; break;
case 'caixa': d = `<path d="M7 9l4-4h23l-4 4z" fill="${c}"/><path d="M7 9l4-4h23l-4 4z" fill="#fff" opacity=".3"/>
<path d="M30 9l4-4v35l-4 4z" fill="${c}"/><path d="M30 9l4-4v35l-4 4z" fill="#000" opacity=".3"/>
<rect x="7" y="9" width="23" height="35" fill="${c}"/>
${cont === 'bolhas' ? `<circle cx="13" cy="37" r="4" fill="#fff" opacity=".35"/><circle cx="22" cy="39" r="2.6" fill="#fff" opacity=".35"/><circle cx="25" cy="33" r="1.8" fill="#fff" opacity=".35"/>
<path d="M18.5 15l2 3.2 3.6-.9-1.2 3.4 3 2.2-3.6.6-.1 3.7-3.1-2-3.1 2-.1-3.7-3.6-.6 3-2.2-1.2-3.4 3.6.9z" fill="#ffd23f"/>` : `<rect x="9" y="30" width="19" height="11" rx="1.5" fill="#fff" opacity=".25"/>`}
<rect x="7" y="22" width="23" height="9" fill="#fff"/>
${tx(nome, 18.5, 26.6, 21.5, c, 900, 5)}
<rect x="8.8" y="11" width="9" height="3.6" rx="1.8" fill="#fff"/>${tx(info, 13.3, 12.9, 8, c, 800, 2.6)}
<rect x="7" y="9" width="23" height="35" fill="url(#${id}v)"/>`; break;
case 'barra': d = `<rect x="4" y="16" width="32" height="18" rx="1.5" fill="${c}"/>
<path d="M4 16h7v18H4z" fill="#c9a24a"/><path d="M29 16h7v18h-7z" fill="#c9a24a"/>
${tx(nome, 20, 23.5, 17, '#fff', 900, 4.6)}${tx(info, 20, 28.5, 12, '#e8d3a2', 700, 3)}
<rect x="4" y="16" width="32" height="18" rx="1.5" fill="url(#${id}v)"/>`; break;
case 'pote': d = `<path d="M8 20h24l-2.5 22q-.4 2.5-3 2.5H13.5q-2.6 0-3-2.5z" fill="#fbfaf6"/>
<rect x="8.6" y="27" width="22.8" height="11" fill="${c}"/>
${tx(nome, 20, 31.5, 19, '#fff', 900, 4.6)}${tx(info, 20, 35.6, 12, '#fff', 700, 3)}
<path d="M8 20h24l-2.5 22q-.4 2.5-3 2.5H13.5q-2.6 0-3-2.5z" fill="${sh}"/>
<rect x="6" y="14" width="28" height="7" rx="2.5" fill="${c}"/><rect x="6" y="14" width="28" height="7" rx="2.5" fill="url(#${id}v)"/>`; break;
case 'frasco': d = `<rect x="16" y="2" width="8" height="3" rx="1" fill="#fff"/><rect x="14.5" y="4.5" width="11" height="5" rx="1.5" fill="#f4f1ea"/>
<rect x="10" y="9" width="20" height="37" rx="6" fill="${c}"/>
<rect x="12" y="20" width="16" height="16" rx="2" fill="#fff"/>
${tx(nome, 20, 25.2, 13.5, c, 900, 4.4)}${tx(info, 20, 31.5, 13, '#555', 700, 3.2)}
<rect x="10" y="9" width="20" height="37" rx="6" fill="${sh}"/>`; break;
case 'sache': d = `<path d="M9 6h22q2 0 2 2v34q0 2-2 2H9q-2 0-2-2V8q0-2 2-2z" fill="${c}"/>
<circle cx="20" cy="31" r="7" fill="#e5352b"/><path d="M17 25q3-3 6 0" stroke="#3f9a45" stroke-width="1.5" fill="none"/><ellipse cx="17.5" cy="29" rx="2" ry="1.2" fill="#fff" opacity=".35"/>
<rect x="7" y="12" width="26" height="9" fill="#fff"/>${tx(nome, 20, 16.5, 24, c, 900, 4)}
${tx(info, 20, 41, 10, '#fff', 700, 3)}
<path d="M9 6h22q2 0 2 2v34q0 2-2 2H9q-2 0-2-2V8q0-2 2-2z" fill="${sh}"/>`; break;
case 'rolos': d = `<rect x="4" y="7" width="32" height="38" rx="5" fill="${c}" opacity=".22"/>
${[[13, 16], [27, 16], [13, 36], [27, 36]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.2" fill="#fff"/><circle cx="${x}" cy="${y}" r="2.3" fill="#d9cfbf"/><circle cx="${x}" cy="${y}" r="5" fill="none" stroke="#eee" stroke-width=".5"/>`).join('')}
<rect x="4" y="21" width="32" height="10" fill="${c}"/>${tx(nome, 20, 24.8, 29, '#fff', 900, 3.6)}${tx(info, 20, 28.6, 20, '#fff', 700, 2.8)}
<rect x="4" y="7" width="32" height="38" rx="5" fill="${sh}"/>`; break;
case 'pao': d = `<path d="M9 9h22l2.5 35h-27z" fill="#d9b88e"/>
<path d="M9 9h22l.4 5H8.6z" fill="#000" opacity=".1"/>
<rect x="12" y="18" width="16" height="12" rx="6" fill="#f4e8d4" stroke="#bfa07a" stroke-width=".4"/>
<ellipse cx="20" cy="24" rx="6.5" ry="3.6" fill="#c98a45"/><path d="M16 23l1.5 2M19.5 22.5l1.5 2M23 23l1.5 2" stroke="#f0c98d" stroke-width=".8" stroke-linecap="round"/>
${tx(nome, 20, 35, 18, '#7a4f25', 900, 5)}${tx(info, 20, 39.5, 14, '#7a4f25', 700, 2.8)}
<path d="M9 9h22l2.5 35h-27z" fill="${sh}"/>`; break;
case 'ovos': d = `${[8, 16, 24, 32].map(x => `<ellipse cx="${x}" cy="19.5" rx="3.6" ry="4.6" fill="#f2e1c4"/><ellipse cx="${x - 1}" cy="18" rx="1" ry="1.6" fill="#fff" opacity=".6"/>`).join('')}
<path d="M3 21h34l-2.5 19H5.5z" fill="#c9b694"/>${[8, 16, 24, 32].map(x => `<path d="M${x - 4} 21q4 5 8 0" fill="#b5a07c"/>`).join('')}
<rect x="8" y="28" width="24" height="9" rx="1.5" fill="#fff"/>${tx(nome, 20, 31.5, 20, '#7a5a2a', 900, 4.4)}${tx(info, 20, 35, 14, '#7a5a2a', 700, 2.6)}
<path d="M3 21h34l-2.5 19H5.5z" fill="${sh}"/>`; break;
case 'bandeja': d = `<rect x="3" y="20" width="34" height="20" rx="3.5" fill="#f4f1ea" stroke="#0002" stroke-width=".7"/>
<rect x="5" y="22" width="30" height="16" rx="2.5" fill="#e8e3d8"/>
${bandejaConteudo(cont, c)}
<rect x="3" y="20" width="34" height="20" rx="3.5" fill="#cfeaff" opacity=".16"/>
<path d="M6 23.5l7-2.5M29 37l5-2" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>
<rect x="17" y="33" width="19" height="10" rx="1.5" fill="#fff" stroke="#0002" stroke-width=".5"/>
${tx(nome, 26.5, 36.6, 17, '#1c261e', 900, 3.6)}${tx('R$/' + info, 26.5, 40.3, 14, '#777', 700, 2.6)}`; break;
case 'rede': {
const R = rnd(nome.length * 31 + 7);
const frutas = [[14, 23], [24, 22], [12, 32], [21, 31], [29, 32], [17, 39], [25, 39]];
d = `<path d="M9 11h22l3 25q0 8-14 8T6 36z" fill="${c}" opacity=".2"/>
${frutas.map(([x, y]) => `<circle cx="${(x + R() - .5).toFixed(1)}" cy="${y}" r="5.2" fill="${c}"/><circle cx="${x}" cy="${y}" r="5.2" fill="url(#${id}f)"/>`).join('')}
<radialGradient id="${id}f" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></radialGradient>
<path d="M8 22l22 22M14 22l18 18M20 22l13 13M26 22l7 7M8 28l14 14M8 34l8 8M32 22L10 44M26 22L8 40M20 22L8 34M14 22l-5 5M33 28L17 44M33 34l-10 10" stroke="#e9e1c8" stroke-opacity=".7" stroke-width=".55"/>
<path d="M11 6h18l-1.5 5h-15z" fill="#e9e1c8"/>
<rect x="9" y="11.5" width="22" height="9" rx="1.5" fill="#fff"/>${tx(nome, 20, 15, 20, '#1c261e', 900, 4.6)}${tx('R$/' + info, 20, 18.7, 14, '#777', 700, 2.6)}`;
break;
}
}
return defs + d;
}
function icone(it) {
const t = semAcento(it.nome);
const a = ICONES.find(([w]) => temPalavra(t, w));
let tipo, cor, nome, info, cont;
if (a) [, tipo, cor, nome, info, cont] = a;
else { [tipo, cor, cont] = PACOTE_CAT[it.cat] || PACOTE_CAT.Compras; nome = rotuloDe(it.nome); info = ''; }
const peso = pesoDe(it.nome);
if (peso && tipo !== 'bandeja') {
const p = peso.replace(' ', '');
info = /\d+(?:,\d+)?\s*(?:kg|g|ml|L)\b/i.test(info || '') ? info.replace(/\d+(?:,\d+)?\s*(?:kg|g|ml|L)\b/i, p) : (info && !/^(?:kg|unid\.)$/i.test(info) ? info + ' · ' + p : p);
}
return `<svg viewBox="0 0 40 48" width="40" height="48" role="img" aria-label="${esc(nome)}">${desenho(tipo, cor, nome, info || '', cont)}</svg>`;
}
function salvar() { try { localStorage.setItem(KEY, JSON.stringify(itens)); } catch (e) {} renderLista(); }
function salvarGastos() { try { localStorage.setItem(GKEY, JSON.stringify(gastos)); } catch (e) {} renderGastos(); renderLimite(); renderHistorico(); }
function salvarLimites() { try { localStorage.setItem(LKEY, JSON.stringify(limites)); } catch (e) {} renderLimite(); }
function mostrarAba(nome) {
document.querySelectorAll('.tabs [role="tab"]').forEach(t => {
const sel = t.dataset.tab === nome;
t.setAttribute('aria-selected', sel ? 'true' : 'false');
});
['lista', 'gastos', 'limite', 'historico'].forEach(n => { $('p-' + n).hidden = n !== nome; });
if (nome === 'limite') renderLimite();
if (nome === 'historico') renderHistorico();
}
document.querySelectorAll('.tabs [role="tab"]').forEach(t =>
t.addEventListener('click', () => mostrarAba(t.dataset.tab)));
let editando = -1;
let filtro = 'Todos';
function renderFiltros() {
$('filtros').hidden = itens.length === 0;
const rolagem = $('filtros').scrollLeft;
$('filtros').innerHTML = ['Todos', ...CATS].map(c => {
const n = c === 'Todos' ? itens.length : itens.filter(it => it.cat === c).length;
return `<button type="button" data-f="${esc(c)}" data-n="${n}" aria-pressed="${c === filtro}">${c === 'Todos' ? '🛒 ' : (ICONE_CAT[c] || '') + ' '}${esc(c)} (${n})</button>`;
}).join('');
$('filtros').scrollLeft = rolagem;
const vazioCat = filtro !== 'Todos' && itens.length && !itens.some(it => it.cat === filtro);
$('vazioCat').hidden = !vazioCat;
if (vazioCat) $('vazioCat').textContent = 'Nenhum item em ' + filtro + ' na lista.';
}
function renderResumo() {
const tot = somaItens(itens);
const unid = itens.reduce((s, it) => s + qtdDe(it), 0);
$('rTotal').textContent = brl(tot);
$('rItens').textContent = itens.length;
$('rItensLbl').textContent = (itens.length === 1 ? 'Item' : 'Itens') + (unid !== itens.length ? ` · ${unid} un.` : '');
const loja = $('estab').value.trim();
$('rLoja').textContent = loja || 'Sem estabelecimento';
$('rLoja').classList.toggle('vazio-b', !loja);
}
function renderLista() {
if (editando >= itens.length) editando = -1;
renderFiltros();
$('lista').innerHTML = itens.map((it, i) => {
if (filtro !== 'Todos' && it.cat !== filtro && i !== editando) return '';
if (i === editando) {
return `<li class="editando" data-idx="${i}"><div class="edit-campos"><input class="ed-nome" value="${esc(it.nome)}" aria-label="Nome do produto" autocomplete="off"><div class="lin2"><input class="ed-preco" value="${it.preco.toFixed(2).replace('.', ',')}" inputmode="decimal" aria-label="Preço unitário" autocomplete="off"><input class="ed-qtd" value="${qtdDe(it)}" inputmode="numeric" aria-label="Quantidade" autocomplete="off"></div></div><div class="btns"><button type="button" class="b-salvar" data-salvar="${i}">Salvar</button><button type="button" class="b-cancelar" data-cancelar="${i}">Cancelar</button></div></li>`;
}
const q = qtdDe(it);
return `<li data-idx="${i}"><span class="ico">${icone(it)}</span><div class="meio"><span class="nome">${esc(it.nome)}</span><div class="linha2"><div class="qtd"><span>Qtd:</span><button type="button" data-menos="${i}" aria-label="Diminuir quantidade de ${esc(it.nome)}">−</button><b>${q}</b><button type="button" data-mais="${i}" aria-label="Aumentar quantidade de ${esc(it.nome)}">+</button></div><div class="precos"><span class="unit">${brl(it.preco)}</span>${q > 1 ? `<span class="sub">Subtotal <b>${brl(subtotal(it))}</b></span>` : ''}</div></div><select class="catsel" data-ci="${i}" data-cat="${esc(it.cat)}" aria-label="Categoria de ${esc(it.nome)}">${CATS.map(c => `<option${c === it.cat ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></div><div class="btns"><button type="button" class="b-editar" data-e="${i}" aria-label="Editar ${esc(it.nome)}">Editar</button><button type="button" class="b-remover" data-i="${i}" aria-label="Remover ${esc(it.nome)}">Remover</button></div></li>`;
}).join('');
$('vazio').hidden = itens.length > 0;
$('total').textContent = brl(somaItens(itens));
const unid = itens.reduce((s, it) => s + qtdDe(it), 0);
$('contagem').textContent = itens.length ? itens.length + (itens.length === 1 ? ' item' : ' itens') + (unid !== itens.length ? ` (${unid} unidades)` : '') : '';
$('limpar').disabled = itens.length === 0;
$('finalizar').disabled = itens.length === 0;
renderResumo();
}
function adicionar(nome, preco) {
nome = padronizarPeso(nome);
if (!nome) { msg('Digite o nome do produto.'); return false; }
if (!isFinite(preco) || preco <= 0) { msg('Digite um preço válido, como 5,50.'); return false; }
nome = nome.charAt(0).toUpperCase() + nome.slice(1);
preco = r2(preco);
let it = itens.find(x => semAcento(x.nome) === semAcento(nome) && x.preco === preco);
if (it) it.qtd = qtdDe(it) + 1;
else { it = { nome, preco, qtd: 1, cat: categoria(nome) }; itens.push(it); }
msg('');
if (filtro !== 'Todos' && filtro !== it.cat) filtro = 'Todos';
salvar();
return it;
}
const ok = t => { $('msg').textContent = t; $('msg').classList.add('ok'); };
const TIPOS_LOJA = /^(?:super\s?mercado|hiper\s?mercado|mercado|mercadinho|mercearia|atacad[aã]o|atacarejo|sacol[aã]o|emp[oó]rio|feira|loja|farm[aá]cia|drogaria|padaria|a[çc]ougue|hortifruti|quitanda)(?![a-zà-ú])/i;
function comoMercado(texto) {
let t = String(texto || '').trim().replace(/[.,!?]+$/, '').trim();
if (!t) return null;
const m = t.match(/^(?:o\s+|a\s+)?(?:estabelecimento|local)(?:\s+(?:é|e))?\s+(?:o\s+|a\s+)?(.+)$/i)
|| t.match(/^(?:estou|tô|to|t[ôo]|comprando|compras?)\s+n[oa]\s+(.+)$/i);
if (m) t = m[1].trim();
else if (!TIPOS_LOJA.test(t) || interpretarFala(t)) return null;
return t ? t.charAt(0).toUpperCase() + t.slice(1) : null;
}
function definirMercado(nome) {
$('estab').value = nome;
renderResumo();
ok('🏪 Estabelecimento: ' + nome);
falar('Estabelecimento: ' + nome + '.');
}
function enviarCampos() {
$('msg').classList.remove('ok');
let n = $('nome').value;
const pv = $('preco').value.trim();
let preco = /^(?:R\$\s*)?\d+(?:[.,]\d{1,2})?$/i.test(pv) ? parsePreco(pv) : NaN;
if (!(isFinite(preco) && preco > 0)) {
const tudo = (n + ' ' + pv).trim();
const r = interpretarFala(tudo);
if (r && r.nome) { n = r.nome; preco = r.preco; }
else if (pv) {
n = numerosFalados(tudo).replace(/(?<!\d),|,(?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
$('nome').value = n; $('preco').value = '';
}
}
if (!(isFinite(preco) && preco > 0)) {
const merc = comoMercado(n);
if (merc) { $('nome').value = ''; $('preco').value = ''; definirMercado(merc); return true; }
}
const it = adicionar(n, preco);
if (!it) return false;
$('nome').value = ''; $('preco').value = '';
const li = $('lista').querySelector(`li[data-idx="${itens.indexOf(it)}"]`);
if (li) li.classList.add('novo');
const q = qtdDe(it);
ok('✓ ' + it.nome + ' (' + brl(it.preco) + ')' + (q > 1 ? ' — quantidade: ' + q : ' adicionado.'));
reiniciarContagem();
const tot = somaItens(itens);
falar(it.nome + ', ' + valorFalado(it.preco) + (q > 1 ? ', agora são ' + q : ', adicionado') + '. Total: ' + valorFalado(tot) + '.');
return true;
}
$('form').addEventListener('submit', e => {
e.preventDefault();
if (enviarCampos()) $('nome').focus();
});
const TEM_ADD = /(^|[\s.,!?])(?:adicion(?:a|ar|e|ado|ou)|pronto|lança|lançar)(?![a-zà-ú])[.,!?]*/i;
['nome', 'preco'].forEach(id => {
const el = $(id);
let t;
const verificar = () => {
clearTimeout(t);
t = setTimeout(() => {
if (!TEM_ADD.test(el.value)) return;
el.blur();
setTimeout(() => {
const m = el.value.match(TEM_ADD);
if (!m) return;
const antes = el.value.slice(0, m.index + m[1].length).trim();
const depois = el.value.slice(m.index + m[0].length).trim();
el.value = antes;
const foi = enviarCampos();
if (foi && depois) $('nome').value = depois;
$('nome').focus();
}, 80);
}, 600);
};
['input', 'compositionend', 'change', 'keyup'].forEach(ev => el.addEventListener(ev, verificar));
});
function salvarEdicao(i, li) {
const it = itens[i];
if (!it) return;
let nome = padronizarPeso(li.querySelector('.ed-nome').value);
const preco = parsePreco(li.querySelector('.ed-preco').value);
const qtd = parseInt(li.querySelector('.ed-qtd').value, 10);
$('msg').classList.remove('ok');
if (!(qtd >= 1)) { msg('Digite uma quantidade de 1 para cima.'); return; }
if (!nome) { msg('Digite o nome do produto.'); return; }
if (!isFinite(preco) || preco <= 0) { msg('Digite um preço válido, como 5,50.'); return; }
nome = nome.charAt(0).toUpperCase() + nome.slice(1);
if (nome !== it.nome) it.cat = categoria(nome);
it.nome = nome; it.preco = r2(preco); it.qtd = qtd;
editando = -1;
salvar();
ok('✓ ' + it.nome + ' atualizado.');
}
$('filtros').addEventListener('click', e => {
const b = e.target.closest('button[data-f]');
if (!b) return;
filtro = b.dataset.f;
const x = $('filtros').scrollLeft;
renderLista();
$('filtros').scrollLeft = x;
const sel = $('filtros').querySelector('[aria-pressed="true"]');
if (sel) try { sel.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }); } catch (e) {}
});
$('estab').addEventListener('input', renderResumo);
$('lista').addEventListener('click', e => {
const mais = e.target.closest('button[data-mais]');
if (mais) { const it = itens[Number(mais.dataset.mais)]; if (it) { it.qtd = qtdDe(it) + 1; salvar(); } return; }
const menos = e.target.closest('button[data-menos]');
if (menos) { const it = itens[Number(menos.dataset.menos)]; if (it && qtdDe(it) > 1) { it.qtd = qtdDe(it) - 1; salvar(); } return; }
const ed = e.target.closest('button[data-e]');
if (ed) {
editando = Number(ed.dataset.e);
renderLista();
const inp = $('lista').querySelector('.ed-nome');
if (inp) { inp.focus(); inp.select(); }
return;
}
const sv = e.target.closest('button[data-salvar]');
if (sv) { salvarEdicao(Number(sv.dataset.salvar), sv.closest('li')); return; }
if (e.target.closest('button[data-cancelar]')) { editando = -1; msg(''); renderLista(); return; }
const b = e.target.closest('button[data-i]');
if (!b) return;
const i = Number(b.dataset.i);
if (editando === i) editando = -1; else if (editando > i) editando--;
itens.splice(i, 1);
salvar();
});
$('lista').addEventListener('keydown', e => {
const li = e.target.closest('li.editando');
if (!li) return;
if (e.key === 'Enter') { e.preventDefault(); salvarEdicao(Number(li.querySelector('[data-salvar]').dataset.salvar), li); }
if (e.key === 'Escape') { editando = -1; renderLista(); }
});
$('lista').addEventListener('change', e => {
const s = e.target.closest('select[data-ci]');
if (!s) return;
const it = itens[Number(s.dataset.ci)];
if (!it) return;
it.cat = s.value;
salvar();
});
let armado = null;
function resetLimpar() {
armado = null;
const b = $('limpar');
b.textContent = 'Limpar lista';
b.classList.add('ghost'); b.classList.remove('danger');
}
$('limpar').addEventListener('click', () => {
const b = $('limpar');
if (!armado) {
b.textContent = 'Toque de novo para apagar';
b.classList.remove('ghost'); b.classList.add('danger');
armado = setTimeout(resetLimpar, 4000);
return;
}
clearTimeout(armado);
resetLimpar();
itens = [];
salvar();
msg('');
});
$('finalizar').addEventListener('click', () => {
const local = $('estab').value.trim().replace(/\s+/g, ' ');
if (!itens.length) { msg('A lista está vazia.'); return; }
if (!local) { msg('Informe o estabelecimento antes de finalizar.'); return; }
const hoje = hojeISO();
const grupos = {};
itens.forEach(it => {
const c = CATS.includes(it.cat) ? it.cat : categoria(it.nome);
(grupos[c] = grupos[c] || []).push(it);
});
let id = Date.now();
const compra = id;
CATS.forEach(c => {
const g = grupos[c];
if (!g) return;
gastos.push({
id: id++,
cat: c,
valor: somaItens(g),
data: hoje,
local,
compra,
itens: g.map(it => ({ nome: it.nome, preco: it.preco, qtd: qtdDe(it) }))
});
});
itens = [];
$('estab').value = '';
$('mesSel').value = hoje.slice(0, 7);
msg('');
salvar();
salvarGastos();
abertos.add('c' + compra);
destaque = 'c' + compra;
renderGastos();
mostrarAba('gastos');
$('gastos').firstElementChild && $('gastos').firstElementChild.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
const abertos = new Set();
$('mesSel').value = mesAtual();
$('gdata').value = hojeISO();
function gastosDoMes() {
const mes = $('mesSel').value || mesAtual();
return gastos.filter(g => g.data.slice(0, 7) === mes);
}
function totaisPorCat() {
const t = {};
CATS.forEach(c => t[c] = 0);
gastosDoMes().forEach(g => { t[g.cat] = (t[g.cat] || 0) + g.valor; });
return t;
}
function renderGastos() {
const doMes = gastosDoMes();
const porCat = totaisPorCat();
$('cats').innerHTML = CATS.map(c =>
`<div class="cat"><span>${esc(c)}</span><strong>${brl(r2(porCat[c]))}</strong></div>`
).join('');
const grupos = new Map();
doMes.forEach(g => {
const k = g.compra ? 'c' + g.compra : (g.local && Array.isArray(g.itens) && g.itens.length ? 'l' + g.data + '|' + g.local + '|' + Math.floor(g.id / 1000) : 'g' + g.id);
let c = grupos.get(k);
if (!c) { c = { k, data: g.data, local: g.local || '', id: g.id, valor: 0, partes: [] }; grupos.set(k, c); }
c.valor = r2(c.valor + g.valor); c.id = Math.max(c.id, g.id); c.partes.push(g);
});
const lista = [...grupos.values()].sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
$('gastos').innerHTML = lista.map(c => {
const partes = c.partes.slice().sort((a, b) => CATS.indexOf(a.cat) - CATS.indexOf(b.cat));
const itensTodos = partes.flatMap(g => Array.isArray(g.itens) ? g.itens : []);
const n = itensTodos.reduce((s, it) => s + qtdDe(it), 0);
const aberto = abertos.has(c.k);
const chips = partes.map(g => `<i class="gchip" style="--c:${COR_CAT[g.cat] || '#6b7b8c'}">${ICONE_CAT[g.cat] || ''} ${esc(g.cat)}</i>`).join('');
const titulo = c.local || partes[0].cat;
const det = aberto ? `<div class="gdet">${partes.map(g => `<div class="gcat" style="--c:${COR_CAT[g.cat] || '#6b7b8c'}"><div class="gcat-h"><span>${ICONE_CAT[g.cat] || ''} ${esc(g.cat)}</span><b>${brl(g.valor)}</b></div>${Array.isArray(g.itens) && g.itens.length
? `<ul class="itens">${g.itens.map(it => `<li><span>${qtdDe(it) > 1 ? qtdDe(it) + '× ' : ''}${esc(it.nome)}</span><span>${brl(subtotal(it))}</span></li>`).join('')}</ul>` : ''}</div>`).join('')}<div class="gtot"><span>Total da compra${n ? ` · ${n} ${n === 1 ? 'item' : 'itens'}` : ''}</span><b>${brl(c.valor)}</b></div></div>` : '';
const temDet = itensTodos.length || partes.length > 1;
const bt = temDet ? `<button type="button" data-abrir="${esc(c.k)}" class="ghost">${aberto ? 'Fechar' : 'Itens'}</button>` : '';
const rem = armadoGasto === c.k
? `<button type="button" data-rem="${esc(c.k)}" class="danger">Apagar?</button>`
: `<button type="button" data-rem="${esc(c.k)}" aria-label="Remover ${esc(titulo)}">Remover</button>`;
return `<li class="gasto${c.k === destaque ? ' novo' : ''}"><div class="gtop"><b>${esc(titulo)}</b><span class="preco">${brl(c.valor)}</span></div><small class="gsub">${formatData(c.data)}${n ? ` · ${n} ${n === 1 ? 'item' : 'itens'}` : ''}</small><div class="gchips">${chips}</div><div class="gbtns">${bt}${rem}</div>${det}</li>`;
}).join('');
destaque = null;
$('gvazio').hidden = doMes.length > 0;
$('gtotal').textContent = brl(r2(doMes.reduce((s, g) => s + g.valor, 0)));
}
$('gform').addEventListener('submit', e => {
e.preventDefault();
const valor = parsePreco($('gvalor').value);
const data = $('gdata').value;
if (!data) { gmsg('Escolha a data da compra.'); return; }
if (!isFinite(valor) || valor <= 0) { gmsg('Digite um valor válido, como 42,90.'); return; }
gastos.push({ id: Date.now(), cat: $('gcat').value, valor: r2(valor), data });
gmsg('');
$('gvalor').value = '';
$('mesSel').value = data.slice(0, 7);
salvarGastos();
$('gvalor').focus();
});
let armadoGasto = null, armadoTimer = null, destaque = null;
$('gastos').addEventListener('click', e => {
const ab = e.target.closest('button[data-abrir]');
if (ab) {
const k = ab.dataset.abrir;
if (abertos.has(k)) abertos.delete(k); else abertos.add(k);
renderGastos();
return;
}
const b = e.target.closest('button[data-rem]');
if (!b) return;
const k = b.dataset.rem;
if (armadoGasto !== k) {
armadoGasto = k; clearTimeout(armadoTimer);
armadoTimer = setTimeout(() => { armadoGasto = null; renderGastos(); }, 4000);
renderGastos();
return;
}
clearTimeout(armadoTimer); armadoGasto = null;
const ids = new Set();
gastosDoMes().forEach(g => {
const kk = g.compra ? 'c' + g.compra : (g.local && Array.isArray(g.itens) && g.itens.length ? 'l' + g.data + '|' + g.local + '|' + Math.floor(g.id / 1000) : 'g' + g.id);
if (kk === k) ids.add(g.id);
});
gastos = gastos.filter(g => !ids.has(g.id));
abertos.delete(k);
salvarGastos();
});
$('mesSel').addEventListener('change', () => { renderGastos(); renderLimite(); });
let hPer = 'semana', hSub = 'hist';
const hAbertos = new Set();
const COR_CAT = { Compras: '#2e9e5b', Padaria: '#f2b705', Hortifruti: '#e7772b', 'Açougue': '#d9413a', Limpeza: '#2f7fd1', 'Higiene pessoal': '#8e5bd6', Outros: '#6b7b8c' };
function inicioPeriodo() {
const d = new Date();
d.setDate(d.getDate() - (hPer === 'semana' ? 6 : hPer === 'mes' ? 29 : 364));
const p = n => String(n).padStart(2, '0');
return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
function comprasDoPeriodo() {
const ini = inicioPeriodo(), fim = hojeISO();
const mapa = new Map();
gastos.filter(g => g.data >= ini && g.data <= fim).forEach(g => {
const k = g.compra ? 'c' + g.compra : (g.local && g.itens ? g.data + '|' + g.local : 'g' + g.id);
let c = mapa.get(k);
if (!c) { c = { k, data: g.data, local: g.local || '', cats: [], valor: 0, itens: [], id: g.id }; mapa.set(k, c); }
c.valor = r2(c.valor + g.valor);
if (!c.cats.includes(g.cat)) c.cats.push(g.cat);
if (Array.isArray(g.itens)) c.itens.push(...g.itens);
c.id = Math.max(c.id, g.id);
});
return [...mapa.values()].sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
}
function linhaBarra(rot, valor, max, cor, extra) {
const pct = max > 0 ? Math.max(2, (valor / max) * 100) : 0;
return `<div class="an-lin"><div class="an-top"><span>${rot}</span><b>${brl(r2(valor))}${extra || ''}</b></div><div class="an-bar"><i style="width:${pct}%;background:${cor}"></i></div></div>`;
}
function renderHistorico() {
document.querySelectorAll('#hPer button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === hPer)));
document.querySelectorAll('.subtabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.sub === hSub)));
$('hSecHist').hidden = hSub !== 'hist';
$('hSecAnal').hidden = hSub !== 'anal';
const compras = comprasDoPeriodo();
const total = r2(compras.reduce((s, c) => s + c.valor, 0));
$('hQtd').textContent = compras.length;
$('hTotal').textContent = brl(total);
$('hMedia').textContent = brl(compras.length ? r2(total / compras.length) : 0);
renderDetalhe(compras, total);
$('hLista').innerHTML = compras.map(c => {
const n = c.itens.reduce((s, it) => s + qtdDe(it), 0);
const aberto = hAbertos.has(c.k);
const titulo = c.local || c.cats.join(', ');
const sub = formatData(c.data) + (n ? ` · ${n} ${n === 1 ? 'item' : 'itens'}` : (c.local ? ' · ' + c.cats.join(', ') : ''));
const det = aberto && c.itens.length
? `<ul class="itens">${c.itens.map(it => `<li><span>${qtdDe(it) > 1 ? qtdDe(it) + '× ' : ''}${esc(it.nome)}</span><span>${brl(subtotal(it))}</span></li>`).join('')}</ul>` : '';
const bt = c.itens.length ? `<button type="button" class="ghost" data-h="${esc(c.k)}">${aberto ? 'Fechar' : 'Itens'}</button>` : '';
return `<li><div class="linha"><span class="nome"><b>${esc(titulo)}</b><small>${esc(sub)}</small></span><span class="preco">${brl(c.valor)}</span>${bt}</div>${det}</li>`;
}).join('');
$('hVazio').hidden = compras.length > 0;
const porCat = {};
const prod = new Map(), lojas = new Map();
compras.forEach(c => {
if (c.local) lojas.set(c.local, { v: r2((lojas.get(c.local)?.v || 0) + c.valor), n: (lojas.get(c.local)?.n || 0) + 1 });
c.itens.forEach(it => {
const k = semAcento(it.nome);
const p = prod.get(k) || { nome: it.nome, v: 0, q: 0 };
p.v = r2(p.v + subtotal(it)); p.q += qtdDe(it); prod.set(k, p);
});
});
const ini = inicioPeriodo(), fim = hojeISO();
gastos.filter(g => g.data >= ini && g.data <= fim).forEach(g => { porCat[g.cat] = r2((porCat[g.cat] || 0) + g.valor); });
const cats = CATS.filter(c => porCat[c] > 0).sort((a, b) => porCat[b] - porCat[a]);
const vazioAn = '<p class="status" style="margin:0">Sem dados neste período.</p>';
$('anCats').innerHTML = cats.length ? cats.map(c =>
linhaBarra(esc(c), porCat[c], porCat[cats[0]], COR_CAT[c] || '#7470b5', total ? ` · ${Math.round(porCat[c] / total * 100)}%` : '')).join('') : vazioAn;
const top = [...prod.values()].sort((a, b) => b.v - a.v).slice(0, 5);
$('anProd').innerHTML = top.length ? top.map(p =>
linhaBarra(`${esc(p.nome)} <small>(${p.q} un.)</small>`, p.v, top[0].v, '#7470b5')).join('') : vazioAn;
const ls = [...lojas.entries()].sort((a, b) => b[1].v - a[1].v);
$('anLojas').innerHTML = ls.length ? ls.map(([nome, x]) =>
linhaBarra(`${esc(nome)} <small>(${x.n} ${x.n === 1 ? 'compra' : 'compras'})</small>`, x.v, ls[0][1].v, '#f2b705')).join('') : vazioAn;
}
let hDet = null;
const NOME_PER = { semana: 'últimos 7 dias', mes: 'últimos 30 dias', ano: 'últimos 365 dias' };
const DIAS_PER = { semana: 7, mes: 30, ano: 365 };
function totalPeriodoAnterior() {
const d = new Date(), p = n => String(n).padStart(2, '0'), iso = x => x.getFullYear() + '-' + p(x.getMonth() + 1) + '-' + p(x.getDate());
const fim = new Date(d); fim.setDate(d.getDate() - DIAS_PER[hPer]);
const ini = new Date(d); ini.setDate(d.getDate() - 2 * DIAS_PER[hPer] + 1);
return r2(gastos.filter(g => g.data >= iso(ini) && g.data <= iso(fim)).reduce((s, g) => s + g.valor, 0));
}
function renderDetalhe(compras, total) {
document.querySelectorAll('button.hstat').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.det === hDet)));
const box = $('hDet');
if (!hDet) { box.hidden = true; box.innerHTML = ''; return; }
box.hidden = false;
box.dataset.cor = hDet;
const lin = (rot, val, sub) => `<div class="lin"><span>${rot}</span><b>${val}${sub ? `<small>${sub}</small>` : ''}</b></div>`;
const fechar = '<button type="button" data-fechar>Fechar</button>';
const nomeC = c => esc(c.local || c.cats.join(', '));
let h = '';
if (!compras.length) {
h = `<h3>${hDet === 'media' ? 'Média' : hDet === 'compras' ? 'Compras' : 'Total'} ${fechar}</h3><p class="status" style="margin:0">Nenhuma compra nos ${NOME_PER[hPer]}.</p>`;
} else if (hDet === 'media') {
const ord = compras.slice().sort((a, b) => b.valor - a.valor);
const maior = ord[0], menor = ord[ord.length - 1];
const nItens = compras.reduce((s, c) => s + c.itens.reduce((t, it) => t + qtdDe(it), 0), 0);
h = `<h3>Média dos ${NOME_PER[hPer]} ${fechar}</h3>`
+ lin('Média por compra', brl(r2(total / compras.length)))
+ lin('Média por dia', brl(r2(total / DIAS_PER[hPer])))
+ (hPer !== 'semana' ? lin('Média por semana', brl(r2(total / DIAS_PER[hPer] * 7))) : '')
+ (nItens ? lin('Média por item', brl(r2(compras.filter(c => c.itens.length).reduce((s, c) => s + c.valor, 0) / nItens)), nItens + ' itens') : '')
+ lin('Maior compra', brl(maior.valor), nomeC(maior) + ' · ' + formatData(maior.data))
+ (compras.length > 1 ? lin('Menor compra', brl(menor.valor), nomeC(menor) + ' · ' + formatData(menor.data)) : '');
} else if (hDet === 'compras') {
h = `<h3>${compras.length} ${compras.length === 1 ? 'compra' : 'compras'} nos ${NOME_PER[hPer]} ${fechar}</h3>`
+ compras.map(c => {
const n = c.itens.reduce((s, it) => s + qtdDe(it), 0);
return lin(`${nomeC(c)}<small>${formatData(c.data)}${n ? ' · ' + n + (n === 1 ? ' item' : ' itens') : ''}</small>`, brl(c.valor));
}).join('');
} else {
const ant = totalPeriodoAnterior();
const dif = r2(total - ant);
const porCat = {};
const ini = inicioPeriodo(), fim = hojeISO();
gastos.filter(g => g.data >= ini && g.data <= fim).forEach(g => { porCat[g.cat] = r2((porCat[g.cat] || 0) + g.valor); });
h = `<h3>Total dos ${NOME_PER[hPer]} ${fechar}</h3>`
+ lin('Total gasto', brl(total))
+ lin('Período anterior', brl(ant), ant > 0 ? `<span class="${dif > 0 ? 'sobe' : 'desce'}">${dif > 0 ? '▲ ' + brl(dif) + ' a mais' : dif < 0 ? '▼ ' + brl(-dif) + ' a menos' : 'igual'}</span>` : 'sem gastos')
+ CATS.filter(c => porCat[c] > 0).sort((a, b) => porCat[b] - porCat[a]).map(c => lin(esc(c), brl(porCat[c]), Math.round(porCat[c] / total * 100) + '%')).join('');
}
box.innerHTML = h;
}
document.querySelector('.hstats').addEventListener('click', e => {
const b = e.target.closest('button[data-det]');
if (!b) return;
hDet = hDet === b.dataset.det ? null : b.dataset.det;
renderHistorico();
});
$('hDet').addEventListener('click', e => { if (e.target.closest('[data-fechar]')) { hDet = null; renderHistorico(); } });
$('hPer').addEventListener('click', e => { const b = e.target.closest('button[data-p]'); if (b) { hPer = b.dataset.p; renderHistorico(); } });
document.querySelector('.subtabs').addEventListener('click', e => { const b = e.target.closest('button[data-sub]'); if (b) { hSub = b.dataset.sub; renderHistorico(); } });
$('hLista').addEventListener('click', e => {
const b = e.target.closest('button[data-h]');
if (!b) return;
const k = b.dataset.h;
if (hAbertos.has(k)) hAbertos.delete(k); else hAbertos.add(k);
renderHistorico();
});
function lerValor(id) {
const s = $(id).value.trim();
if (!s) return null;
const v = parsePreco(s);
return isFinite(v) && v > 0 ? r2(v) : NaN;
}
function preencherLimites() {
$('lTotal').value = limites.total != null ? limites.total.toFixed(2).replace('.', ',') : '';
CATS.forEach(c => {
const v = limites.cats[c];
$(CAT_IDS[c]).value = v != null ? v.toFixed(2).replace('.', ',') : '';
});
}
function corProgresso(p) {
const verde = [35, 102, 63], vermelho = [168, 50, 42];
const t = Math.max(0, Math.min(1, (p - 50) / 50));
const c = verde.map((v, i) => Math.round(v + (vermelho[i] - v) * t));
return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function barra(gasto, limite) {
const bruto = (gasto / limite) * 100;
const pct = Math.min(100, bruto);
return { pct, cor: corProgresso(bruto), cls: '' };
}
function renderLimite() {
const mes = $('mesSel').value || mesAtual();
$('limMes').textContent = formatMes(mes);
const porCat = totaisPorCat();
const gastoTotal = r2(gastosDoMes().reduce((s, g) => s + g.valor, 0));
if (limites.total != null) {
const b = barra(gastoTotal, limites.total);
$('limBarra').style.width = b.pct + '%';
$('limBarra').className = '';
$('limBarra').style.background = '#d9413a';
$('limTxt').textContent = `${brl(gastoTotal)} de ${brl(limites.total)}`;
const restante = r2(limites.total - gastoTotal);
$('limStatus').textContent = restante >= 0
? `Faltam ${brl(restante)} para o limite.`
: `Passou do limite em ${brl(-restante)}.`;
} else {
$('limBarra').style.width = '0%';
$('limBarra').className = '';
$('limTxt').textContent = `${brl(gastoTotal)} gastos`;
$('limStatus').textContent = 'Defina um limite total acima para acompanhar.';
}
$('limCats').innerHTML = CATS.map(c => {
const lim = limites.cats[c];
if (lim == null) {
return `<div class="cat"><span>${esc(c)}</span><strong>${brl(r2(porCat[c]))}</strong><span>sem limite</span></div>`;
}
const b = barra(porCat[c], lim);
return `<div class="cat"><span>${esc(c)}</span><strong>${brl(r2(porCat[c]))}</strong><span>de ${brl(lim)}</span><div class="barra" style="margin-top:6px"><i style="width:${b.pct}%;background:${b.cor}"></i></div></div>`;
}).join('');
}
$('lform').addEventListener('submit', e => {
e.preventDefault();
const total = lerValor('lTotal');
if (Number.isNaN(total)) { lmsg('Limite total inválido. Use um valor como 1.200,00.'); return; }
const cats = {};
for (const c of CATS) {
const v = lerValor(CAT_IDS[c]);
if (Number.isNaN(v)) { lmsg(`Limite de ${c} inválido.`); return; }
if (v != null) cats[c] = v;
}
limites = { total, cats };
lmsg('Limites salvos.');
salvarLimites();
});
const UNID = new Map(Object.entries({
zero: 0, um: 1, uma: 1, dois: 2, duas: 2, três: 3, tres: 3, quatro: 4, cinco: 5, seis: 6,
sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14,
quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30,
quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100
}));
const SEP = new Set(['vírgula', 'virgula', 'ponto', 'reais', 'real']);
const IGN = new Set(['centavos', 'centavo']);
function numerosFalados(texto) {
texto = String(texto)
.replace(/R\$\s*/gi, ' ')
.replace(/(\d)\.(\d{1,2})(?!\d)/g, '$1,$2')
.replace(/(\d)(?=[a-zà-ú])/gi, '$1 ');
const t = [], orig = [];
texto.split(/\s+/).forEach(b => {
const o = b.replace(/^[^\wà-úÀ-Ú]+|[^\wà-úÀ-Ú]+$/g, '');
if (o) { t.push(o.toLowerCase()); orig.push(o); }
});
const val = w => UNID.has(w) ? UNID.get(w) : (/^\d+$/.test(w) ? Number(w) : undefined);
const ehNum = w => w !== undefined && val(w) !== undefined;
const out = [];
let acc = null, accO = [];
const flush = () => { if (acc !== null) { out.push({ v: String(acc), o: accO, n: true }); acc = null; accO = []; } };
const ultimo = () => out.length ? out[out.length - 1].v : '';
for (let i = 0; i < t.length; i++) {
const w = t[i], ow = orig[i], prox = t[i + 1];
if ((w === 'um' || w === 'uma') && !(prox && (ehNum(prox) || SEP.has(prox)))) { flush(); out.push({ v: ow, o: [ow] }); continue; }
if (ehNum(w)) { acc = (acc || 0) + val(w); accO.push(ow); continue; }
if (w === 'e' && acc !== null && acc < 100 && ehNum(prox) && val(prox) >= 10 && val(prox) < 100 && ultimo() !== ',') { flush(); out.push({ v: ',', o: [ow], n: true }); continue; }
if (w === 'e' && ehNum(prox) && (acc !== null || ultimo() === ',')) { accO.push(ow); continue; }
if (SEP.has(w)) { flush(); out.push({ v: ',', o: [ow], n: true }); continue; }
if (IGN.has(w)) { if (out.length) out[out.length - 1].o.push(ow); continue; }
flush(); out.push({ v: ow, o: [ow] });
}
flush();
for (let i = 0; i < out.length;) {
if (!out[i].n) { i++; continue; }
let j = i;
while (j < out.length && out[j].n) j++;
const prox = out[j];
if (prox && !UNIDADE.test(prox.v)) for (let k = i; k < j; k++) { out[k].v = out[k].o.join(' '); out[k].n = false; }
i = j;
}
let s = '';
for (const x of out) s += (x.n && x.v === ',') ? ',' : (s && !s.endsWith(',') ? ' ' : '') + x.v;
return s;
}
const UNIDADE = /^\s*(?:kg|kgs|quilos?|kilos?|quilogramas?|g|gr|gramas?|mg|l|lt|lts|litros?|ml|mililitros?|un|und|unid|unidades?|pct|pcts|pacotes?|cx|caixas?|d[uú]zias?|latas?|garrafas?|rolos?|fardos?|m|metros?|cm|sacos?|bandejas?|vidros?|potes?|ma[çc]os?|pe[çc]as?|x|vezes)(?![a-zà-ú])/i;
function interpretarFala(texto) {
const s = numerosFalados(texto);
const QTD = new RegExp('\\d+(?:,\\d+)?' + UNIDADE.source.replace(/^\^/, ''), 'gi');
const m = [...s.matchAll(/\d+(?:,\d+)?/g)].filter(x => {
const resto = s.slice(x.index + x[0].length);
return !UNIDADE.test(resto) && /^[\s.,!?]*$/.test(resto.replace(QTD, ' '));
});
if (!m.length) return null;
const ult = m[m.length - 1];
const nome = (s.slice(0, ult.index) + ' ' + s.slice(ult.index + ult[0].length))
.replace(/(?<!\d),|,(?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
return { nome, preco: parsePreco(ult[0]) };
}
const TTS = window.speechSynthesis;
let vozGoogle = null, vozLigada = false, falandoAgora = false;
let pausarEscuta = () => {}, retomarEscuta = () => {}, reiniciarContagem = () => {};
function escolherVoz() {
if (!TTS) return;
const vs = TTS.getVoices() || [];
const pt = vs.filter(v => /^pt[-_]BR$/i.test(v.lang) || /portugu[eê]s do brasil/i.test(v.name));
vozGoogle = pt.find(v => /google/i.test(v.name)) || vs.find(v => /google/i.test(v.name) && /^pt/i.test(v.lang)) || pt[0] || null;
const el = $('powerVoz');
if (el) el.textContent = '';
}
if (TTS) { escolherVoz(); try { TTS.addEventListener('voiceschanged', escolherVoz); } catch (e) { TTS.onvoiceschanged = escolherVoz; } }
function valorFalado(v) {
const reais = Math.floor(v + 1e-9), cent = Math.round((v - reais) * 100);
const r = reais ? reais + (reais === 1 ? ' real' : ' reais') : '';
const c = cent ? cent + (cent === 1 ? ' centavo' : ' centavos') : '';
return r && c ? r + ' e ' + c : (r || c || 'zero reais');
}
function falar(texto) {}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const mic = $('mic');
const status = t => { $('powerTxt').textContent = t; };
const atualizarPower = (ligado, texto) => {
mic.classList.toggle('ligado', ligado);
mic.setAttribute('aria-pressed', String(ligado));
mic.setAttribute('aria-label', ligado ? 'Desligar assistente de voz' : 'Ligar assistente de voz');
status(texto || (ligado ? '🎙️ Ouvindo… pode falar' : 'Voz desligada'));
};
const TEMPO = 30;
let restam = 0, relogio = null, aoAcabar = null;
const mostrarSeg = () => { const el = $('cronoSeg'); el.textContent = restam; el.style.setProperty('--p', Math.max(0, restam) / TEMPO); };
function pararContagem() {
clearInterval(relogio); relogio = null; aoAcabar = null;
$('mic').classList.remove('contando');
}
function iniciarContagem(fim, noTopo) {
clearInterval(relogio);
aoAcabar = fim; restam = TEMPO; mostrarSeg();
$('mic').classList.add('contando');
relogio = setInterval(() => {
restam--;
mostrarSeg();
if (restam <= 0) {
const f = aoAcabar;
pararContagem();
if (f) f();
msg('Tempo esgotado. Toque no power para falar de novo.');
}
}, 1000);
}
reiniciarContagem = () => { if (relogio) { restam = TEMPO; mostrarSeg(); } };
let modoTeclado = false;
const TKEY = 'voz-pelo-teclado-v1';
const usarTecladoDireto = () => { try { return localStorage.getItem(TKEY) === '1'; } catch (e) { return false; } };
const lembrarTeclado = v => { try { v ? localStorage.setItem(TKEY, '1') : localStorage.removeItem(TKEY); } catch (e) {} };
function ligarModoTeclado(motivo) {
modoTeclado = true; vozLigada = true;
escolherVoz();
atualizarPower(true, '⌨️ Toque no 🎤 do teclado e fale');
iniciarContagem(() => {
modoTeclado = false; vozLigada = false;
atualizarPower(false);
try { document.activeElement && document.activeElement.blur(); } catch (e) {}
}, true);
$('msg').classList.remove('ok');
msg((motivo ? motivo + ' ' : '') + 'Toque no 🎤 do teclado (comando de voz do Google) e fale: “arroz cinco e cinquenta, adiciona”.');
try { const n = $('nome'); n.focus(); n.scrollIntoView({ block: 'center' }); } catch (e) {}
}
function desligarModoTeclado() {
modoTeclado = false;
pararContagem();
falar('Voz desligada.');
vozLigada = false;
atualizarPower(false); msg('');
}
const politica = document.permissionsPolicy || document.featurePolicy;
const micBloqueadoNaPagina = !!(politica && politica.allowsFeature && !politica.allowsFeature('microphone'));
if (!SR || micBloqueadoNaPagina) {
if (!SR && !TTS) { mic.disabled = true; atualizarPower(false, 'Voz indisponível neste aparelho'); }
mic.addEventListener('click', () => {
if (modoTeclado) { desligarModoTeclado(); return; }
ligarModoTeclado(micBloqueadoNaPagina
? 'Aqui o navegador não deixa a página usar o microfone direto.'
: 'Este navegador não tem reconhecimento de voz.');
});
} else {
const rec = new SR();
rec.lang = 'pt-BR';
rec.continuous = false;
rec.interimResults = true;
rec.maxAlternatives = 1;
let ouvindo = false, ativo = false, semFala = 0, falhasRede = 0, timer = null;
let recebeuAudio = false, vigia = null;
const iniciar = () => {
if (!ouvindo || ativo || falandoAgora) return;
try { rec.start(); ativo = true; } catch (e) {}
};
retomarEscuta = () => { clearTimeout(timer); timer = setTimeout(iniciar, 300); };
pausarEscuta = () => { clearTimeout(timer); if (ativo) { try { rec.abort(); } catch (e) {} } };
function desligar(aviso) {
ouvindo = false;
clearTimeout(vigia);
pararContagem();
pausarEscuta();
atualizarPower(false);
if (aviso) msg(aviso);
}
function irParaTeclado(motivo) {
lembrarTeclado(true);
desligar();
ligarModoTeclado(motivo);
}
function preencher(t) {
t = t.trim().replace(/[.,!?]+$/, '');
if (!t) return null;
$('msg').classList.remove('ok');
const r = interpretarFala(t);
if (r && r.nome) {
$('nome').value = padronizarPeso(r.nome);
$('preco').value = r.preco.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
} else if (r) {
$('preco').value = r.preco.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
} else {
$('nome').value = numerosFalados(t).replace(/(?<!\d),|,(?!\d)/g, ' ').replace(/\s+/g, ' ').trim() || t;
}
const temPreco = parsePreco($('preco').value) > 0;
msg('Ouvi: “' + t + '”. ' + (temPreco ? 'Agora diga “adiciona”.' : 'Agora fale o preço e diga “adiciona”.'));
return r;
}
function processarFala(texto) {
const RE = /(^|[\s.,!?])(?:adicion(?:a|ar|e|ado|ou)|pronto|lança|lançar)(?![a-zà-ú])[.,!?]*/gi;
const merc = comoMercado(texto.replace(RE, ' '));
if (merc) { definirMercado(merc); return; }
let ini = 0, m, adicionou = false;
while ((m = RE.exec(texto))) {
preencher(texto.slice(ini, m.index + m[1].length));
if (enviarCampos()) adicionou = true;
else { msg('Ouvi “adiciona”, mas falta o produto ou o preço.'); falar('Faltou o produto ou o preço.'); }
ini = RE.lastIndex;
}
const resto = texto.slice(ini).trim();
if (!resto) return;
const r = preencher(resto);
if (adicionou) return;
const nome = $('nome').value.trim();
const preco = parsePreco($('preco').value);
if (nome && isFinite(preco) && preco > 0) falar('Ouvi ' + nome + ', ' + valorFalado(preco) + '. Diga adiciona.');
else if (nome) falar('Ouvi ' + nome + '. Agora fale o preço.');
else if (r) falar('Ouvi ' + valorFalado(r.preco) + '. Agora fale o produto.');
}
const marcarAudio = () => { recebeuAudio = true; clearTimeout(vigia); };
const funcionou = () => lembrarTeclado(false);
rec.onstart = () => { ativo = true; if (ouvindo && !falandoAgora) status('🎙️ Ouvindo… pode falar'); };
rec.onaudiostart = () => { marcarAudio(); if (ouvindo && !falandoAgora) status('🎙️ Microfone ligado — pode falar'); };
rec.onsoundstart = marcarAudio;
rec.onspeechstart = () => { marcarAudio(); if (ouvindo) status('🎙️ Escutando você…'); };
rec.onresult = e => {
marcarAudio();
if (falandoAgora) return;
semFala = 0; falhasRede = 0;
let parcial = '';
for (let i = e.resultIndex; i < e.results.length; i++) {
const r = e.results[i];
if (r.isFinal) { funcionou(); processarFala(r[0].transcript); }
else parcial += r[0].transcript;
}
if (parcial) { $('msg').classList.remove('ok'); msg('… ' + parcial); }
};
rec.onend = () => {
ativo = false;
if (ouvindo) retomarEscuta();
else if (!modoTeclado) atualizarPower(false);
};
rec.onerror = e => {
const err = e && e.error;
if (err === 'aborted') return;
if (err === 'no-speech') {
semFala++;
if (semFala >= 3 && !recebeuAudio) irParaTeclado('Não consegui ouvir sua voz pelo navegador.');
else if (semFala >= 2) msg('Não estou ouvindo sua voz. Fale perto do microfone.');
return;
}
if (err === 'network') {
if (++falhasRede >= 3) desligar('O reconhecimento de voz do Google precisa de internet. Verifique a conexão e toque no power de novo.');
return;
}
if (err === 'not-allowed' || err === 'service-not-allowed') { irParaTeclado('O navegador bloqueou o microfone desta página.'); return; }
if (err === 'audio-capture') { irParaTeclado('O navegador não conseguiu abrir o microfone.'); return; }
irParaTeclado('O reconhecimento de voz não funcionou aqui (' + (err || 'erro') + ').');
};
mic.addEventListener('click', () => {
if (modoTeclado) { desligarModoTeclado(); return; }
if (ouvindo) {
desligar();
msg('');
falar('Voz desligada.');
vozLigada = false;
return;
}
if (usarTecladoDireto()) { ligarModoTeclado(); return; }
ouvindo = true; vozLigada = true; semFala = 0; falhasRede = 0; recebeuAudio = false;
escolherVoz();
atualizarPower(true, '🎙️ Ligando o microfone…');
$('msg').classList.remove('ok');
msg('Diga o produto e o preço, depois “adiciona”. Ex: “arroz cinco e cinquenta, adiciona”.');
iniciar();
iniciarContagem(() => {
desligar(); vozLigada = false;
$('msg').classList.remove('ok');
});
clearTimeout(vigia);
vigia = setTimeout(() => {
if (ouvindo && !recebeuAudio) irParaTeclado('O microfone direto não respondeu aqui.');
}, 4000);
});
}
(() => {
const CKEY = 'lc_codigos';
let codigos = {};
try { codigos = JSON.parse(localStorage.getItem(CKEY) || '{}') || {}; } catch (e) {}
const salvarCodigos = () => { try { localStorage.setItem(CKEY, JSON.stringify(codigos)); } catch (e) {} };
const ov = document.createElement('div');
ov.className = 'scan-ov'; ov.hidden = true;
ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Leitor de código de barras');
ov.innerHTML = '<div class="scan-vis"><video id="scanVid" playsinline muted></video><div class="scan-mira"></div></div>' +
'<p id="scanTxt" class="scan-txt" aria-live="polite"></p>' +
'<div class="scan-acoes"><button type="button" class="foto" id="scanFoto">📷 Tirar foto</button><button type="button" class="fechar" id="scanFechar">Fechar</button></div>' +
'<input id="scanArq" type="file" accept="image/*" capture="environment" hidden>';
document.body.appendChild(ov);
const vid = $('scanVid'), txt = t => { $('scanTxt').textContent = t; };
let stream = null, loop = 0, zxReader = null, codigoPendente = null, ativo = false;
const FORMATOS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf'];
let zxPromessa = null;
const carregarZXing = () => zxPromessa || (zxPromessa = new Promise((ok, erro) => {
if (window.ZXing) return ok(window.ZXing);
const s = document.createElement('script');
s.src = 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
s.onload = () => window.ZXing ? ok(window.ZXing) : erro(new Error('zxing'));
s.onerror = () => { zxPromessa = null; erro(new Error('zxing')); };
document.head.appendChild(s);
}));
let detector = null;
const pegarDetector = async () => {
if (detector) return detector;
if (!('BarcodeDetector' in window)) return null;
try {
const sup = await BarcodeDetector.getSupportedFormats();
const f = FORMATOS.filter(x => sup.includes(x));
if (f.length) detector = new BarcodeDetector({ formats: f });
} catch (e) {}
return detector;
};
const parar = () => {
cancelAnimationFrame(loop); loop = 0;
if (zxReader) { try { zxReader.reset(); } catch (e) {} zxReader = null; }
if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
vid.srcObject = null;
};
const fechar = () => { ativo = false; parar(); ov.hidden = true; $('scan').classList.remove('lendo'); $('scan').focus(); };
async function abrir() {
ativo = true; ov.hidden = false; $('scan').classList.add('lendo');
txt('Abrindo a câmera…');
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
txt('A câmera ao vivo não está disponível aqui. Toque em “Tirar foto” e fotografe o código.');
return;
}
const cons = { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false };
const det = await pegarDetector();
try {
if (det) {
stream = await navigator.mediaDevices.getUserMedia(cons);
if (!ativo) return parar();
vid.srcObject = stream; await vid.play();
txt('Aponte para o código de barras');
let ocupado = false;
const tick = async () => {
if (!ativo) return;
if (!ocupado && vid.readyState >= 2) {
ocupado = true;
try { const r = await det.detect(vid); if (r && r[0] && r[0].rawValue) return achou(r[0].rawValue); } catch (e) {}
ocupado = false;
}
loop = requestAnimationFrame(tick);
};
tick();
} else {
const ZX = await carregarZXing();
if (!ativo) return;
zxReader = new ZX.BrowserMultiFormatReader();
await zxReader.decodeFromConstraints(cons, vid, (res) => { if (res && ativo) achou(res.getText()); });
stream = vid.srcObject;
txt('Aponte para o código de barras');
}
} catch (e) {
parar();
const negado = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
if (negado) { try { localStorage.setItem(FKEY, '1'); } catch (x) {} }
txt(negado
? 'Sem permissão para a câmera ao vivo aqui. Toque em “Tirar foto” e fotografe o código de perto.'
: (e && e.message === 'zxing' ? 'Não consegui carregar o leitor. Verifique a internet.' : 'Não consegui abrir a câmera. Toque em “Tirar foto”.'));
}
}
async function lerFoto(arq) {
if (!arq) return;
ativo = true; ov.hidden = false; $('scan').classList.add('lendo');
txt('Lendo a foto…');
const url = URL.createObjectURL(arq);
try {
const det = await pegarDetector();
if (det) {
const bmp = await createImageBitmap(arq);
const r = await det.detect(bmp);
if (r && r[0]) return achou(r[0].rawValue);
}
const ZX = await carregarZXing();
const res = await new ZX.BrowserMultiFormatReader().decodeFromImageUrl(url);
return achou(res.getText());
} catch (e) {
txt('Não achei um código nessa foto. Tente de novo, mais perto e com boa luz.');
} finally { URL.revokeObjectURL(url); $('scanArq').value = ''; }
}
async function buscarNome(cod) {
if (codigos[cod]) return codigos[cod];
try {
const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000);
const r = await fetch('https://world.openfoodfacts.org/api/v2/product/' + encodeURIComponent(cod) + '.json?fields=product_name_pt,product_name,brands,quantity', { signal: ctl.signal });
clearTimeout(t);
if (!r.ok) return null;
const j = await r.json();
const p = j && j.product;
if (!p) return null;
const base = (p.product_name_pt || p.product_name || '').trim();
if (!base) return null;
const marca = (p.brands || '').split(',')[0].trim();
let nome = base;
if (marca && !base.toLowerCase().includes(marca.toLowerCase())) nome += ' ' + marca;
if (p.quantity && !nome.includes(p.quantity)) nome += ' ' + p.quantity;
return nome;
} catch (e) { return null; }
}
async function achou(cod) {
if (!ativo && ov.hidden) return;
cod = String(cod).trim();
try { navigator.vibrate && navigator.vibrate(120); } catch (e) {}
fechar();
msg('🔎 Código ' + cod + ' lido. Buscando o produto…');
const nome = await buscarNome(cod);
codigoPendente = cod;
if (nome) {
$('nome').value = nome;
$('msg').classList.remove('aviso');
$('msg').classList.add('ok');
msg('✅ ' + nome + ' — agora digite ou fale o preço.');
try { falar(nome + '. Qual o preço?'); } catch (e) {}
$('preco').focus();
} else {
$('nome').value = '';
$('msg').classList.remove('ok');
$('msg').classList.add('aviso');
msg('🔎 Código ' + cod + ' ainda não está na base. Digite o nome uma vez — da próxima vez eu lembro.');
$('nome').focus();
}
}
const lembrar = () => {
const n = $('nome').value.trim();
if (codigoPendente && n) { codigos[codigoPendente] = n; salvarCodigos(); codigoPendente = null; }
};
document.addEventListener('submit', e => { if (e.target && e.target.id === 'form') lembrar(); }, true);
$('nome').addEventListener('change', () => { if (codigoPendente && $('nome').value.trim()) { codigos[codigoPendente] = $('nome').value.trim(); salvarCodigos(); } });
const FKEY = 'lc_scan_foto';
const semCameraAoVivo = () => {
try { if (localStorage.getItem(FKEY) === '1') return true; } catch (e) {}
const pol = document.permissionsPolicy || document.featurePolicy;
try { if (pol && pol.allowsFeature && !pol.allowsFeature('camera')) return true; } catch (e) {}
return !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
};
$('nome').addEventListener('input', () => $('msg').classList.remove('aviso'));
document.addEventListener('submit', () => $('msg').classList.remove('aviso'));
$('scan').addEventListener('click', () => {
if (semCameraAoVivo()) { $('scanArq').click(); return; }
abrir();
});
$('scanFechar').addEventListener('click', fechar);
$('scanFoto').addEventListener('click', () => { parar(); $('scanArq').click(); });
$('scanArq').addEventListener('change', e => lerFoto(e.target.files && e.target.files[0]));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !ov.hidden) fechar(); });
})();
const cap = n => n ? n.charAt(0).toUpperCase() + n.slice(1) : n;
itens.forEach(it => { it.nome = cap(padronizarPeso(it.nome)); if (!CATS.includes(it.cat)) it.cat = categoria(it.nome); if (!(it.qtd >= 1)) it.qtd = 1; });
gastos.forEach(g => { if (Array.isArray(g.itens)) g.itens.forEach(it => { if (it && it.nome) it.nome = cap(padronizarPeso(it.nome)); }); });
try { localStorage.setItem(KEY, JSON.stringify(itens)); localStorage.setItem(GKEY, JSON.stringify(gastos)); } catch (e) {}
preencherLimites();
renderLista();
renderGastos();
renderLimite();
renderHistorico();
})();
