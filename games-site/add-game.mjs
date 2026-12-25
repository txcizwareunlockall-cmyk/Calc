// Adds (or updates) a game: node add-game.mjs <folder with the finished game> <slug> [--name "Name"] [--blurb "One line"] [--colour "#a33cff"] [--cover picture.jpg] [--store "https://play.google.com/..."]
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
const here = import.meta.dirname, [src, slug, ...rest] = process.argv.slice(2), opt = {};
for (let i = 0; i < rest.length; i += 2) opt[rest[i].replace(/^--/, '')] = rest[i + 1];
if (!src || !/^[a-z0-9][a-z0-9-]*$/.test(slug || '') || !existsSync(join(src, 'index.html'))) { console.error('Usage: node add-game.mjs <folder containing index.html> <slug-like-this> [--name ..] [--blurb ..] [--colour ..] [--cover ..] [--store ..]'); process.exit(1) }
const dir = join(here, 'games', slug), info = join(dir, 'game.json'), old = existsSync(info) ? JSON.parse(readFileSync(info)) : {}, cover = existsSync(join(dir, 'cover.jpg')) ? readFileSync(join(dir, 'cover.jpg')) : null;
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
cpSync(src, dir, { recursive: true, filter: f => !/(^|[\\/])(node_modules|\.git|\.env[^\\/]*|\.dev\.vars[^\\/]*|README\.md)$/.test(f) });
const all = (d = dir) => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? all(join(d, f)) : [join(d, f)]);
const files = all().map(f => relative(dir, f).replaceAll('\\', '/')), rel = p => p.replace(/^\//, '');
// A game built for its own website points at "/file". Inside a shared site that has to be "file".
for (const f of files) if (['.html', '.js', '.css'].includes(extname(f)) && f !== 'sw.js') { const p = join(dir, f), up = '../'.repeat(f.split('/').length - 1), was = readFileSync(p, 'utf8'), now = was.replace(/([`"'(=])\/([A-Za-z0-9_][A-Za-z0-9_./-]*\.[a-z0-9]{2,12})(?=[`"')\s>])/g, (m, q, t) => files.includes(t) ? q + (extname(f) === '.js' ? '' : up) + t : m); if (now !== was) writeFileSync(p, now) }
const mf = files.find(f => /^manifest\.(webmanifest|json)$/.test(f)); let m = {};
if (mf) { m = JSON.parse(readFileSync(join(dir, mf))); m.id = `/games/${slug}/`; m.start_url = './'; m.scope = './'; for (const i of m.icons || []) i.src = rel(i.src); writeFileSync(join(dir, mf), JSON.stringify(m)) }
// Each game keeps its own offline copy and leaves the others alone.
if (files.includes('sw.js')) writeFileSync(join(dir, 'sw.js'), `// Plays offline: newest files when online, saved copy when not.
const CACHE = 'game-${slug}', FILES = ${JSON.stringify(['./', ...files.filter(f => f !== 'sw.js' && f !== 'index.html' && f !== 'game.json' && f !== 'cover.jpg')])};
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return; e.respondWith((async () => { const c = await caches.open(CACHE), key = e.request.mode === 'navigate' ? './' : u.pathname; try { const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put(key, r.clone())); return r } catch { return (await c.match(key)) || Response.error() } })()) });
`);
if (opt.cover) cpSync(opt.cover, join(dir, 'cover.jpg')); else if (cover) writeFileSync(join(dir, 'cover.jpg'), cover);
writeFileSync(info, JSON.stringify({ name: opt.name ?? old.name ?? m.short_name ?? slug, blurb: opt.blurb ?? old.blurb ?? m.description ?? '', colour: opt.colour ?? old.colour ?? '#8a5cff', store: opt.store ?? old.store ?? '', added: old.added ?? new Date().toISOString() }, null, 2) + '\n');
console.log(`Added ${slug}`); await import('./build.mjs');
