// Keeps a copy of the whole site, so it opens with no signal. Online, pages always come fresh.
const C = 'ute-a727aff831', F = ["./","about/","privacy/","concrete/","decking/","fence/","tiles/","paint/","plasterboard/","gravel/","quote/","invoice/","hourly-rate/","gst/","markup/","style.css","sums.js","app.js","paper.js","jspdf.umd.min.js","fonts/overpass.woff2","icon.svg"];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ute-') && x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return; e.respondWith(fetch(e.request).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error())) });
