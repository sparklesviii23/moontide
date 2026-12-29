// Keeps a copy of the page so the bookmark still opens when the Moontide app is closed.
const CACHE = 'moontide-5', FILES = ['./', 'style.css', 'summon.html', 'js/summon.js', 'icon-32.png', 'icon-512.png', 'manifest.webmanifest', 'fonts/moontide.ttf', ...['icons', 'store', 'isles', 'agents', 'compose', 'extract', 'bottle', 'shore', 'media', 'craft', 'lab', 'sound', 'cat', 'boat', 'isle-kit', 'isle-cove', 'isle-snow', 'isle-observatory', 'isle-harbor', 'isle-garden', 'isle-lagoon', 'isle-hollow', 'voyage', 'beach', 'scene', 'disc', 'map', 'world', 'app'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('moontide-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /\/(api|media)\//.test(u.pathname)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
