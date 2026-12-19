// Preços de combustível por posto em Belo Horizonte, Contagem e Betim,
// tirados do Levantamento de Preços da ANP (pesquisa semanal, planilha "revendas").
// GET /api/anp-postos → { atualizadoEm, semanas: [...], postos: [{ cnpj, nome, local, regiao, gasolina, alcool, atualizado }] }
// Junta as últimas 4 semanas e fica guardado na Vercel por 12 horas, para não
// baixar a planilha da ANP a cada pessoa que abre o aplicativo.
import { inflateRawSync } from 'node:zlib';

const PAGINA = 'https://www.gov.br/anp/pt-br/assuntos/precos-e-defesa-da-concorrencia/precos/levantamento-de-precos-de-combustiveis-ultimas-semanas-pesquisadas';
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; MotoristaUber/1.0)' };
const CIDADES = { 'BELO HORIZONTE': 'bh', 'CONTAGEM': 'contagem', 'BETIM': 'betim' };
const PRODUTOS = { 'GASOLINA COMUM': 'gasolina', 'ETANOL': 'alcool', 'ETANOL HIDRATADO': 'alcool' };
const BAIRROS_BARREIRO = ['BARREIRO', 'BETANIA', 'BONSUCESSO', 'ITAIPU', 'TIROL', 'MILIONARIOS', 'JATOBA', 'OLARIA', 'SANTA HELENA',
  'INDUSTRIAS', 'ATILA DE PAIVA', 'DIAMANTE', 'LINDEIA', 'CARDOSO', 'FLAVIO MARQUES LISBOA', 'TEIXEIRA DIAS', 'SOLAR DO BARREIRO',
  'MARILANDIA', 'MANGUEIRAS', 'PILAR', 'CASTANHEIRAS', 'PETROPOLIS', 'REGINA', 'BRASIL INDUSTRIAL', 'ESPERANCA', 'VILA PINHO'];
const BANDEIRAS = { VIBRA: 'Vibra', RAIZEN: 'Raízen', IPIRANGA: 'Ipiranga', BRANCA: 'Sem bandeira', ALESAT: 'Ale', NEXTA: 'Nexta', LARCO: 'Larco' };

const sem = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
function titulo(s) {
  const pequenas = new Set(['de', 'da', 'do', 'dos', 'das', 'e']);
  return String(s ?? '').toLowerCase().split(/\s+/).filter(Boolean)
    .map((w, i) => (i > 0 && pequenas.has(w)) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}
function regiaoDe(cidade, bairro) {
  const b = sem(bairro);
  if (cidade === 'contagem' && /ELDORAD/.test(b)) return 'eldorado';
  if (cidade === 'bh' && BAIRROS_BARREIRO.some(x => b.includes(x))) return 'barreiro';
  return cidade;
}

/* ---- leitura de .xlsx sem biblioteca: o arquivo é um zip com XMLs dentro ---- */
function arquivosDoZip(buf) {
  let fim = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 70000); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { fim = i; break; }
  }
  if (fim < 0) throw new Error('zip inválido');
  const total = buf.readUInt16LE(fim + 10);
  let p = buf.readUInt32LE(fim + 16);
  const arquivos = {};
  for (let n = 0; n < total; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('diretório do zip inválido');
    const metodo = buf.readUInt16LE(p + 10);
    const tamComp = buf.readUInt32LE(p + 20);
    const lenNome = buf.readUInt16LE(p + 28), lenExtra = buf.readUInt16LE(p + 30), lenCom = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const nome = buf.toString('utf8', p + 46, p + 46 + lenNome);
    arquivos[nome] = { metodo, tamComp, local };
    p += 46 + lenNome + lenExtra + lenCom;
  }
  return function ler(nome) {
    const a = arquivos[nome];
    if (!a) return null;
    const ini = a.local + 30 + buf.readUInt16LE(a.local + 26) + buf.readUInt16LE(a.local + 28);
    const dados = buf.subarray(ini, ini + a.tamComp);
    return (a.metodo === 0 ? dados : inflateRawSync(dados)).toString('utf8');
  };
}
const desfazXml = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&');
function lerPlanilha(buf) {
  const ler = arquivosDoZip(buf);
  const compart = [];
  const ss = ler('xl/sharedStrings.xml') || '';
  for (const m of ss.matchAll(/<si>([\s\S]*?)<\/si>/g)) {
    compart.push(desfazXml([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => x[1]).join('')));
  }
  const xml = ler('xl/worksheets/sheet1.xml');
  if (!xml) throw new Error('planilha sem a aba esperada');
  const linhas = [];
  for (const r of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const linha = [];
    for (const c of r[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const col = c[1].split('').reduce((t, ch) => t * 26 + ch.charCodeAt(0) - 64, 0) - 1;
      const tipo = (c[2].match(/t="(\w+)"/) || [])[1];
      const corpo = c[3] || '';
      let v = (corpo.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
      if (tipo === 's') v = compart[+v];
      else if (tipo === 'inlineStr') v = desfazXml((corpo.match(/<t[^>]*>([\s\S]*?)<\/t>/) || [])[1] || '');
      else if (v !== undefined && tipo !== 'str') v = Number(v);
      else if (v !== undefined) v = desfazXml(v);
      linha[col] = v;
    }
    linhas.push(linha);
  }
  return linhas;
}
function dataISO(v) {
  if (typeof v === 'number') { /* número de série do Excel */
    return new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000).toISOString().slice(0, 10);
  }
  const m = String(v || '').match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (m) return m[3] + '-' + m[2] + '-' + m[1];
  return String(v || '').slice(0, 10);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    const pagina = await fetch(PAGINA, { headers: UA, signal: AbortSignal.timeout(15000) });
    if (!pagina.ok) throw new Error('página da ANP respondeu ' + pagina.status);
    const html = await pagina.text();
    const links = [...new Set([...html.matchAll(/href="([^"]*revendas_lpc_[^"]+\.xlsx)"/gi)].map(m => new URL(m[1], PAGINA).href))].slice(0, 4);
    if (!links.length) throw new Error('não achei a planilha semanal na página da ANP');

    const planilhas = await Promise.all(links.map(async url => {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error('planilha da ANP respondeu ' + r.status);
      return lerPlanilha(Buffer.from(await r.arrayBuffer()));
    }));

    const postos = new Map();
    for (const linhas of planilhas) {
      const iCab = linhas.findIndex(l => l && sem(l[0]) === 'CNPJ');
      if (iCab < 0) continue;
      const col = {};
      linhas[iCab].forEach((nome, i) => { col[sem(nome)] = i; });
      const pega = (l, nome) => l[col[nome]];
      for (const l of linhas.slice(iCab + 1)) {
        if (!l || sem(pega(l, 'ESTADO')) !== 'MINAS GERAIS') continue;
        const cidade = CIDADES[sem(pega(l, 'MUNICIPIO'))];
        const produto = PRODUTOS[sem(pega(l, 'PRODUTO'))];
        if (!cidade || !produto) continue;
        const preco = Number(pega(l, 'PRECO DE REVENDA'));
        if (!(preco > 0 && preco < 30)) continue;
        const cnpj = String(pega(l, 'CNPJ')).replace(/\D/g, '').padStart(14, '0');
        const data = dataISO(pega(l, 'DATA DA COLETA'));
        let p = postos.get(cnpj);
        if (!p) {
          const num = String(pega(l, 'NUMERO') ?? '').trim();
          const numero = /^(S\/?N|0|)$/i.test(num) ? 's/n' : num;
          const bandeira = sem(pega(l, 'BANDEIRA')).split(' ')[0];
          const nome = titulo(pega(l, 'FANTASIA') || String(pega(l, 'RAZAO') || '').replace(/\b(LTDA|EIRELI|S\.?A\.?|ME|EPP)\b\.?/g, '').trim());
          p = {
            cnpj, nome,
            local: (BANDEIRAS[bandeira] || titulo(pega(l, 'BANDEIRA'))) + ' · ' + titulo(pega(l, 'ENDERECO')) + ', ' + numero +
              ' — ' + titulo(pega(l, 'BAIRRO')) + ', ' + titulo(pega(l, 'MUNICIPIO')),
            regiao: regiaoDe(cidade, pega(l, 'BAIRRO')),
            gasolina: null, alcool: null, atualizado: null
          };
          postos.set(cnpj, p);
        }
        const chaveData = produto + 'Data';
        if (!p[chaveData] || data >= p[chaveData]) { p[produto] = preco; p[chaveData] = data; }
        if (!p.atualizado || data > p.atualizado) p.atualizado = data;
      }
    }
    const lista = [...postos.values()].map(p => {
      const { gasolinaData, alcoolData, ...resto } = p;
      return resto;
    });
    if (!lista.length) throw new Error('a planilha não trouxe postos de BH, Contagem e Betim');
    res.setHeader('Cache-Control', 's-maxage=43200, stale-while-revalidate=86400');
    return res.status(200).json({
      atualizadoEm: new Date().toISOString(),
      semanas: links.map(u => (u.match(/revendas_lpc_([\d_-]+)\.xlsx/i) || [])[1]),
      coletaMaisRecente: lista.reduce((m, p) => (p.atualizado > m ? p.atualizado : m), ''),
      postos: lista
    });
  } catch (erro) {
    res.setHeader('Cache-Control', 's-maxage=600');
    return res.status(502).json({ erro: 'Não consegui buscar os preços da ANP agora.', detalhe: String(erro && erro.message || erro) });
  }
}
