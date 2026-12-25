// Plays offline: newest files when online, saved copy when not.
const CACHE = 'game-crane-drop', FILES = ["./","icon-192.png","icon-512.png","manifest.webmanifest","matter.min.js","three.min.js","toy3d.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return; e.respondWith((async () => { const c = await caches.open(CACHE), key = e.request.mode === 'navigate' ? './' : u.pathname; try { const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put(key, r.clone())); return r } catch { return (await c.match(key)) || Response.error() } })()) });
