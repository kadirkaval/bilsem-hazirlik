const CACHE_NAME = 'bilsem-hazirlik-v1';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './icon.svg',
  './src/app.js',
  './src/storage.js',
  './src/sound.js',
  './src/generators/index.js',
  './src/generators/svgHelpers.js',
  './src/generators/matrix.js',
  './src/generators/sequence.js',
  './src/generators/analogy.js',
  './src/generators/cipher.js',
  './src/generators/spatial.js',
  './src/generators/memory.js',
  './src/generators/oddOneOut.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
