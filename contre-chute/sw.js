// Hors ligne : tous les fichiers du jeu sont mis en cache à l'installation.
const CACHE = 'contrechute-v1.0.0';
const FICHIERS = [
  './',
  "assets/super-essence-mot.png",
  "assets/super-essence-point.png",
  "css/style.css",
  "fonts/barlow-condensed-500.woff2",
  "fonts/barlow-condensed-700.woff2",
  "fonts/cinzel-700.woff2",
  "icons/icone-192.png",
  "icons/icone-512.png",
  "icons/icone-masquable-512.png",
  "icons/icone.svg",
  "index.html",
  "js/audio.js",
  "js/entree.js",
  "js/main.js",
  "js/niveau-data.js",
  "js/physique.js",
  "js/rendu.js",
  "js/sauvegarde.js",
  "js/textes.js",
  "js/textures.js",
  "manifest.webmanifest",
  "vendor/three.module.js",
];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => { if (e.request.method === 'GET') e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request))); });
