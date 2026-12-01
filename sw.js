/* Service Worker: speichert die App-Dateien auf dem Gerät, damit sie offline startet.
   Er lädt nur Dateien dieser App selbst – keine fremden Adressen.
   WICHTIG: Bei jeder Änderung an den App-Dateien die Versionsnummer unten erhöhen. */
const VERSION = 'bilanz-v16';
const FILES = ['./', './index.html', './style.css', './app.js', './aktien-kern.js', './aktien.js', './aktien-detail.js', './aktien-mehr.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  // cache: 'reload' – frisch vom Server holen, nicht aus dem Browser-Cache (sonst kann eine alte Datei hängen bleiben)
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)));
});
