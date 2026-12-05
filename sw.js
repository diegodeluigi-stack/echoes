/* Service worker: rende ECHOES installabile e giocabile anche offline */
const VERSION = '18';
const CACHE = 'echoes-v' + VERSION;
const ASSETS = [
  './', './index.html', './manifest.webmanifest', './style.css?v=' + VERSION,
  './config.js?v=' + VERSION, './i18n.js?v=' + VERSION, './supabase.js?v=' + VERSION, './db.js?v=' + VERSION, './cloud.js?v=' + VERSION, './online.js?v=' + VERSION, './gfx.js?v=' + VERSION, './game.js?v=' + VERSION, './app.js?v=' + VERSION,
  './icon.svg', './icon-192.png', './icon-512.png', './icon-maskable-512.png',
  './er-diagram.svg', './er-estensioni.svg', './schema.sql', './privacy.html', './termini.html',
];
self.addEventListener('install', (e) => {
  // 'reload' = scarica dal server ignorando la cache HTTP del browser
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASSETS.map(a => fetch(new Request(a, { cache: 'reload' })).then(r => r.ok && c.put(a, r)).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('.supabase.co') || url.pathname.includes('/auth/v1/') || url.pathname.includes('/rest/v1/')) return;
  if (url.origin === location.origin) {
    // rete prima (verificando sempre col server), cache solo se offline
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
  } else if (url.hostname.includes('fonts.g')) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })));
  }
});
