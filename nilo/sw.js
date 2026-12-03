// Fonctionnement hors ligne : tout le jeu est mis en cache à l'installation.
const CACHE = 'nilo-v1.5.0';
const FICHIERS = [
  './', './index.html', './css/style.css', './manifest.webmanifest', './confidentialite.html',
  './fonts/baloo2-800.woff2', './fonts/nunito.woff2', './vendor/three.module.js',
  './js/main.js', './js/config.js', './js/save.js', './js/splash.js', './js/audio.js', './js/input.js', './js/gfx.js',
  './js/models.js', './js/levels.js', './js/niveau.js', './js/entites.js', './js/joueur.js', './js/carte.js', './js/comete.js', './js/musique.js', './js/rendu.js', './js/postfx.js', './js/shaders.js', './js/evenements.js', './js/pouvoirs2.js', './vendor/BufferGeometryUtils.js',
  './icons/icone-192.png', './icons/icone-512.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
