// Fonctionnement hors ligne : tout le jeu est mis en cache à l'installation.
const CACHE = 'hors-boucle-v1.1.0';
const FICHIERS = [
  './', './index.html', './css/style.css', './manifest.webmanifest', './confidentialite.html',
  './fonts/baloo2-800.woff2', './fonts/nunito.woff2',
  './vendor/three.module.js', './vendor/cannon-es.js', './vendor/BufferGeometryUtils.js',
  './js/main.js', './js/config.js', './js/save.js', './js/audio.js', './js/textures.js', './js/fx.js',
  './js/camera.js', './js/input.js', './js/world.js', './js/player.js', './js/powers.js',
  './js/actors.js', './js/levels.js', './js/ui.js', './js/splash.js', './js/musique.js',
  './icons/icone-192.png', './icons/icone-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
