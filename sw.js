/* Service worker: o app abre mesmo sem internet. Sempre tenta a versão mais nova primeiro. */
const CACHE = 'gabarito-v6';
const ASSETS = ['./', 'index.html', 'style.css', 'js/base.js', 'js/desafios.js', 'js/questoes.js', 'js/capi.js', 'js/ui.js', 'js/telas.js', 'js/licao.js', 'js/widget.js', 'js/simulado.js', 'js/nuvem.js', 'js/acoes.js', 'js/main.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'favicon.png', 'questoes.csv', 'questoes-geral.csv'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
