// Guarda la app para que funcione sin conexión. Sube el número de versión al cambiar index.html.
const CACHE = 'mis-entrenos-v5';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'fonts/barlow-400.woff2', 'fonts/barlow-500.woff2', 'fonts/barlow-600.woff2', 'fonts/barlow-700.woff2',
  'fonts/barlow-condensed-600.woff2', 'fonts/barlow-condensed-700.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Solo se guarda una respuesta buena: un error de la web (404, 500…) nunca sustituye la copia guardada.
const save = (key, r) => { if (r.ok) caches.open(CACHE).then(c => c.put(key, r.clone())); };

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // La página: primero la red, para recibir mejoras. Si no hay conexión o la web da error, la copia guardada.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(async r => {
      if (r.ok) { save('index.html', r); return r; }
      return (await caches.match('index.html')) || r;
    }).catch(async () => (await caches.match('index.html')) || Response.error()));
    return;
  }
  // Lo demás (iconos, tipografías): la copia guardada, y se actualiza por detrás.
  if (url.origin === location.origin) {
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(r => {
        if (r.ok) { save(req, r); return r; }
        return hit || r;
      }).catch(() => hit || Response.error());
      return hit || net;
    }));
  }
});
