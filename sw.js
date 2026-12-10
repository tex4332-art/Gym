// Guarda a app em cache para funcionar sem internet no ginásio.
const CACHE = 'gym-v11';
const FILES = ['./', './index.html', './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
// Só apaga caches antigas DESTA app (a app Finanças vive no mesmo site e tem as suas).
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('gym-') && k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
// Rede primeiro (até 4 s), senão a cópia guardada. Nunca devolve "nada": no pior caso abre o index.html guardado.
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== self.location.origin) return;
  if (u.pathname.includes('/financas/')) return; // não é desta app
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const net = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))]);
      if (net && net.ok && !net.redirected) cache.put(req, net.clone());
      if (net && (net.ok || !net.redirected)) return net;
      throw new Error('bad');
    } catch (err) {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') { const idx = await cache.match('./index.html'); if (idx) return idx; }
      return fetch(req);
    }
  })());
});
