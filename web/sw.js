/* Fungal Roots — offline cache for field use.
   App shell is cached on install; photos and map data are cached as they are viewed. */
const V = 'fr-v51';
const SHELL = ['./', 'index.html', 'css/app.css', 'css/fonts.css', 'fonts/nourd-medium.woff2', 'fonts/nourd-bold.woff2', 'fonts/glacial-indifference-latin-400-normal.woff2', 'fonts/glacial-indifference-latin-700-normal.woff2', 'vendor/maplibre-gl.js', 'vendor/maplibre-gl.css', 'vendor/frtiles.js', 'js/loader.js', 'js/core.js', 'js/i18n.js', 'js/api.js', 'js/data.js', 'js/maps.js', 'js/public.js', 'js/contrib.js', 'js/inbox.js', 'js/messages.js', 'js/cards.js', 'js/tips.js', 'js/joinus.js', 'js/edit.js', 'js/staff.js', 'js/admin.js', 'js/gallery.js', 'js/cms.js', 'js/projects.js', 'js/native.js', 'js/avatar.js', 'js/boot.js', 'data/districts.json', 'img/mark-white.png', 'img/mark-green.png', 'img/logo-white.png', 'img/hero.jpg', 'favicon.ico', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const cdn = u.hostname === 'cdn.jsdelivr.net' || u.hostname.endsWith('fonts.googleapis.com') || u.hostname.endsWith('fonts.gstatic.com');
  if (u.origin !== location.origin && !cdn) return;
  // Account and record data is never cached: it is private and must be current.
  if (u.pathname.startsWith('/api/')) return;
  // Map tiles are read in pieces (range requests) from one large file; the browser handles those itself.
  if (u.pathname.startsWith('/tiles/') || r.headers.has('range')) return;
  // images and libraries: cache first; everything else: network first, cache as fallback
  if (cdn || /\.(jpg|png|webp|woff2?)$/.test(u.pathname)) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); return res; })));
  } else {
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); return res; }).catch(() => caches.match(r).then(hit => hit || caches.match('index.html'))));
  }
});
