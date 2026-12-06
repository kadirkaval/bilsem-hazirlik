const CACHE_NAME = 'bilsem-hazirlik-v19';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './src/app.js',
  './src/plan.js',
  './src/storage.js',
  './src/sound.js',
  './src/speech.js',
  './src/generators/index.js',
  './src/generators/svgHelpers.js',
  './src/generators/matrix.js',
  './src/generators/sequence.js',
  './src/generators/analogy.js',
  './src/generators/cipher.js',
  './src/generators/spatial.js',
  './src/generators/memory.js',
  './src/generators/oddOneOut.js',
  './src/generators/shadowPart.js',
  './src/generators/logic.js',
  './src/generators/auditory.js',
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

// Network-first so daily test updates appear immediately on tablet, with offline cache fallback
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
