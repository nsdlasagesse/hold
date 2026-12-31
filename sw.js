/** Offline cache. The build fills in the version and the list of files. */
const CACHE = 'hold-' + "8affa037186d";
const FILES = ["./","assets/index-Bm_CNDjJ.css","assets/index-DnxlrxtR.js","fonts/BricolageGrotesque-latin.woff2","fonts/licenses/BricolageGrotesque-OFL.txt","icon-180.png","icon-192.png","icon-512.png","icon.svg","index.html","manifest.webmanifest"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('hold-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

let refill = null;
/** Saved copy first: the app opens at once, computer on or off. The browser looks for a new sw.js by itself. */
async function saved(event, key) {
  const hit = await caches.match(key);
  if (hit) return hit;
  // The phone emptied the cache: save the whole app again, not only this file.
  refill ??= caches.open(CACHE).then((c) => c.addAll(FILES)).catch(() => {}).finally(() => { refill = null; });
  event.waitUntil(refill);
  return fetch(event.request);
}

// Built files never change under the same name: cache first.
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith(saved(e, request.mode === 'navigate' ? './' : request));
});
