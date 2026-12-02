// Fonctionnement hors ligne : tout le jeu est mis en cache à l'installation.
const CACHE = 'hors-champ-v1.0.0';
const FICHIERS = [
  './', './index.html', './css/style.css', './manifest.webmanifest', './confidentialite.html',
  './fonts/baloo2-800.woff2', './fonts/nunito.woff2',
  './vendor/three.module.js', './vendor/BufferGeometryUtils.js',
  './js/main.js', './js/config.js', './js/save.js', './js/audio.js', './js/textures.js', './js/fx.js',
  './js/oeil.js', './js/input.js', './js/monde.js', './js/joueur.js', './js/acteurs.js', './js/modeles.js',
  './js/episodes.js', './js/ui.js', './js/splash.js',
  './assets/super-essence-mot.png', './assets/super-essence-point.png',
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
