// Version web : garde le jeu en cache pour jouer hors ligne.
const CACHE = 'ressac-1.0.0';
const FICHIERS = ['./', 'index.html', 'css/style.css', 'js/main.js', 'js/regles.js', 'js/ia.js', 'js/ia-worker.js', 'js/audio.js',
  'fonts/baloo2-800.woff2', 'fonts/nunito.woff2', 'assets/super-essence-mot.png', 'assets/super-essence-point.png',
  'icons/icone-192.png', 'manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => { e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request))); });
