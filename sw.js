// Keeps a copy of the app on the device so it opens without a connection.
// The saved copy opens first; a newer one is fetched behind it for the next visit.
// If you add or rename a file, update FILES and raise the number in CACHE.
const PREFIX = 'flip7-scorer-', CACHE = PREFIX + '1';
const FILES = [
  './',
  'manifest.webmanifest',
  'apple-touch-icon.png',
  'favicon-48.png',
  'icon-192.png',
  'icon-512.png',
  'fonts/figtree-latin-ext.woff2',
  'fonts/figtree-latin.woff2',
  'fonts/titan-one-latin-ext.woff2',
  'fonts/titan-one-latin.woff2',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  // Other sites on the same github.io address share this storage, so only remove our own old copies.
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const key = request.mode === 'navigate' ? self.registration.scope : request.url.split(/[?#]/)[0];
  const saved = caches.open(CACHE).then(cache => cache.match(key));
  const fresh = fetch(key, {cache: 'no-cache'}).then(async response => {
    if (response.ok && await saved) await (await caches.open(CACHE)).put(key, response.clone());
    return response;
  });
  event.waitUntil(fresh.catch(() => {}));
  event.respondWith(saved.then(hit => hit || fresh));
});
