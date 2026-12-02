(function () {
const CK = 'lc_fotos_v4';
let cache = {};
try { cache = JSON.parse(localStorage.getItem(CK) || '{}') || {}; } catch (e) {}
const salvar = () => { try { localStorage.setItem(CK, JSON.stringify(cache)); } catch (e) {} };
const chave = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const COSMOS = /\.vercel\.app$/.test(location.hostname);
const fetchOrig = window.fetch.bind(window);
const fila = [], pend = new Set();
let ocupado = false;
async function getJson(u, ms) {
const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms || 8000);
try {
const r = await fetchOrig(u, { signal: ctl.signal });
if (!r.ok) return null;
return await r.json();
} catch (e) { return null; } finally { clearTimeout(t); }
}
async function cosmos(params) {
if (!COSMOS) return null;
const j = await getJson('/api/cosmos?' + new URLSearchParams(params).toString(), 9000);
return j && (j.foto || j.descricao) ? j : null;
}
const DURAS = 'condensado po desnatado semidesnatado zero lactose light diet achocolatado fermentado coco soja amendoa aveia sabor creme doce chocolate morango baunilha molho extrato polpa suco biscoito bolo mistura descafeinado soluvel capsula capsulas kids infantil risoto farinha passa desidratada chips frita'.split(' ');
const pals = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 1 && !['de', 'do', 'da', 'com', 'tipo'].includes(w));
async function off(q) {
const j = await getJson('https://search.openfoodfacts.org/search?q=' + encodeURIComponent(q) + '&page_size=40&langs=pt&fields=product_name,brands,image_url,image_front_small_url');
if (!j) return null;
const qw = pals(q);
const h = (j.hits || []).find(h => {
if (!h || !(h.image_url || h.image_front_small_url)) return false;
const tw = pals((h.product_name || '') + ' ' + [].concat(h.brands || []).join(' '));
if (!qw.every(w => tw.includes(w))) return false;
return !pals(h.product_name).some(w => !qw.includes(w) && DURAS.includes(w));
});
return h ? (h.image_url || h.image_front_small_url) : '';
}
async function buscar(nome) {
if (COSMOS) {
const j = await getJson('/api/foto?v=2&q=' + encodeURIComponent(nome), 12000);
return j ? (j.foto || '') : null;
}
return off(nome.replace(/\d+(?:,\d+)?\s*(?:kg|g|mg|l|ml)(?![a-z])/gi, '').replace(/\s+/g, ' ').trim() || nome);
}
async function processar() {
if (ocupado) return;
ocupado = true;
while (fila.length) {
const nome = fila.shift(), k = chave(nome);
if (!(k in cache)) {
const img = await buscar(nome);
if (img !== null) { cache[k] = img; salvar(); aplicar(); }
await new Promise(r => setTimeout(r, 600));
}
pend.delete(k);
}
ocupado = false;
}
function aplicar() {
document.querySelectorAll('#lista li[data-idx]').forEach(li => {
const n = li.querySelector('.nome'), ico = li.querySelector('.ico');
if (!n || !ico) return;
const nome = n.textContent.trim(), k = chave(nome);
if (!(k in cache)) {
if (!pend.has(k)) { pend.add(k); fila.push(nome); processar(); }
return;
}
const url = cache[k];
if (!url) return;
let img = ico.querySelector('img.foto');
if (!img) {
img = document.createElement('img');
img.className = 'foto'; img.alt = nome; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
img.onerror = () => img.remove();
ico.prepend(img);
}
if (img.getAttribute('src') !== url) img.src = url;
});
}
// Codigo de barras: consulta primeiro o Cosmos (base brasileira) e guarda a foto
const RX_OFF = /^https:\/\/world\.openfoodfacts\.org\/api\/v2\/product\/(\d{8,14})\.json/;
const falarNome = n => {
try {
const sy = window.speechSynthesis;
if (!sy || !n) return;
sy.cancel();
const u = new SpeechSynthesisUtterance(n);
u.lang = 'pt-BR';
const v = (sy.getVoices() || []).find(v => /^pt[-_]BR$/i.test(v.lang));
if (v) u.voice = v;
sy.speak(u);
} catch (e) {}
};
window.fetch = async function (input, init) {
const u = typeof input === 'string' ? input : (input && input.url) || '';
const m = u.match(RX_OFF);
if (!m) return fetchOrig(input, init);
const c = await cosmos({ gtin: m[1] });
if (c && c.descricao) {
let nome = c.descricao.toLowerCase().replace(/\s+/g, ' ').trim();
nome = nome.charAt(0).toUpperCase() + nome.slice(1);
const marca = (c.marca || '').trim();
if (marca && !chave(nome).includes(chave(marca))) nome += ' ' + marca.charAt(0).toUpperCase() + marca.slice(1).toLowerCase();
if (c.foto) { cache[chave(nome)] = c.foto; salvar(); }
falarNome(nome);
return new Response(JSON.stringify({ product: { product_name_pt: nome, brands: '', quantity: '' } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}
const r = await fetchOrig(input, init);
try {
const j = await r.clone().json();
const p = j && j.product;
const base = p && (p.product_name_pt || p.product_name || '').trim();
if (base) {
const marca = (p.brands || '').split(',')[0].trim();
let nome = base;
if (marca && !base.toLowerCase().includes(marca.toLowerCase())) nome += ' ' + marca;
if (p.quantity && !nome.includes(p.quantity)) nome += ' ' + p.quantity;
falarNome(nome);
}
} catch (e) {}
return r;
};
const alvo = document.getElementById('lista');
if (alvo) { new MutationObserver(aplicar).observe(alvo, { childList: true }); aplicar(); }
})();
