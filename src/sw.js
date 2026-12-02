/* Service worker: deixa o app abrir sem internet e atualiza sozinho quando há versão nova */
const VERSAO = 'lc-app-v47';
const BASE = new URL('./', self.location).pathname;
const ARQUIVOS = [
  'index.html', 'style.css', 'extra.css', 'tema.css', 'pwa.css', 'transporte.css', 'investimentos.css', 'receitas.css', 'bebidas.css', 'paletas.css',
  'voz.js', 'app.js', 'fotos.js', 'transporte.js', 'investimentos.js', 'receitas.js', 'bebidas.js', 'pwa.js', 'contador.js', 'compartilhar.js', 'backup.js', 'qr.js', 'paletas.js',
  'manifest.webmanifest',
  'icons/icon-preta.svg',
  'manifest-preta.webmanifest',
  'icons/icon-verde.svg',
  'manifest-verde.webmanifest',
  'icons/icon-amarela.svg',
  'manifest-amarela.webmanifest',
  'icons/icon-azul.svg',
  'manifest-azul.webmanifest',
  'icons/icon-vermelha.svg',
  'manifest-vermelha.webmanifest',
  'icons/icon-rosa.svg',
  'manifest-rosa.webmanifest',
  'icons/icon-192.png', 'icons/icon.svg', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'
].map(f => BASE + f);

self.addEventListener('message', e => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('lc-app-') && k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Só cuida dos arquivos do próprio app; APIs e fotos externas seguem direto pela rede
  if (url.origin !== self.location.origin || url.pathname.includes('/api/')) return;

  // Páginas: tenta a rede primeiro (versão mais nova); sem internet, usa a cópia guardada
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(r => { const cp = r.clone(); caches.open(VERSAO).then(c => c.put(BASE + 'index.html', cp)); return r; })
        .catch(() => caches.match(BASE + 'index.html'))
    );
    return;
  }

  // CSS, JS e ícones: rede primeiro (até 4 s); se demorar ou estiver offline, usa o cache
  e.respondWith(
    caches.open(VERSAO).then(c => {
      const rede = fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; });
      const espera = new Promise(ok => setTimeout(ok, 4000));
      return Promise.race([rede, espera.then(() => c.match(req, { ignoreSearch: true }))])
        .then(r => r || rede)
        .catch(() => c.match(req, { ignoreSearch: true }));
    })
  );
});
