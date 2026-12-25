// Plays offline: newest files when online, saved copy when not.
const CACHE = 'fadecraft-v1', FILES = ['/', '/app.js', '/index.css', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/icon-fit-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return; e.respondWith((async () => { const c = await caches.open(CACHE), key = e.request.mode === 'navigate' ? '/' : u.pathname; try { const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put(key, r.clone())); return r } catch { return (await c.match(key)) || Response.error() } })()) });
