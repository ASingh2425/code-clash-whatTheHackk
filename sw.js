// Keeps a copy of the app on the phone, so it opens with no internet.
// Tries the network first, so a new version is picked up straight away.
const CACHE = 'nkh-1';
const FILES = ['./', 'styles.css', 'icon.svg', 'manifest.webmanifest', ...['app', 'diff', 'words', 'notes', 'icons', 'voice'].map((f) => `src/${f}.js`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  e.respondWith((async () => {
    const saved = await caches.match(e.request, { ignoreSearch: true });
    try {
      const res = await fetch(e.request, saved ? { signal: AbortSignal.timeout(2500) } : {});
      if (res.ok) (await caches.open(CACHE)).put(e.request, res.clone());
      return res;
    } catch (err) { if (saved) return saved; throw err; }
  })());
});
