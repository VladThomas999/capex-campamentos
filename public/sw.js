// Service worker: permite abrir la app sin internet.
// Al instalarse descarga index.html y todos los archivos que este referencia (JS, CSS, íconos).
// Para publicar una versión nueva basta con cambiar VERSION.
const VERSION = 'capex-v0.8.1-beta'
const CORE = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/apple-touch-icon.png', '/logo-mark.png', '/logo-full.png', '/plantilla_capex.xlsx', '/planos/BIOREY/bloque1_min.jpg', '/planos/BIOREY/bloque2_min.jpg', '/planos/BIOREY/bloque3_min.jpg']

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION)
    await cache.addAll(CORE)
    // Precarga de los archivos compilados por Vite (nombres con hash) leyendo index.html
    const html = await (await fetch('/index.html', { cache: 'no-store' })).text()
    const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
    await Promise.all(assets.map((a) => cache.add(a).catch(() => null)))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  // Páginas: primero internet (para recibir actualizaciones); sin señal, la copia guardada.
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(req)
        const cache = await caches.open(VERSION)
        cache.put('/index.html', res.clone())
        return res
      } catch {
        return (await caches.match('/index.html')) || (await caches.match('/'))
      }
    })())
    return
  }
  // Archivos: primero la copia guardada; si no existe, se descarga y se guarda.
  event.respondWith((async () => {
    const hit = await caches.match(req)
    if (hit) return hit
    const res = await fetch(req)
    if (res.ok) (await caches.open(VERSION)).put(req, res.clone())
    return res
  })())
})
