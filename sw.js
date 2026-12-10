// Guarda la app en el celular para que abra sin internet.
// Siempre muestra lo guardado al instante y, si hay internet, baja la versión nueva
// por detrás: la verás la próxima vez que abras la app.
const CACHE = 'mi-quincena-v10';
const ARCHIVOS = [
  './',
  './index.html',
  './styles.css',
  './alertas.js',
  './app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const clave = req.mode === 'navigate' ? './index.html' : req;
  e.respondWith(
    caches.open(CACHE).then(async c => {
      const guardado = await c.match(clave, { ignoreSearch: true });
      const red = fetch(req, { cache: 'no-cache' })
        .then(r => { if (r && r.ok) c.put(clave, r.clone()); return r; })
        .catch(() => null);
      if (guardado) { e.waitUntil(red); return guardado; }
      return (await red) || new Response('Sin conexión', { status: 503 });
    })
  );
});
