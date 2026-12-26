// Adds (or updates) a game: node add-game.mjs <folder with the finished game> <slug> [--name "Name"] [--blurb "One line"] [--colour "#a33cff"] [--cover picture.jpg] [--store "https://play.google.com/..."] [--cats puzzle,chill] [--about "Two or three sentences"] [--how "Step one|Step two|Step three"] [--note "Age or content note"]
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { extname, join, relative } from 'node:path';
const here = import.meta.dirname, [src, slug, ...rest] = process.argv.slice(2), opt = {};
for (let i = 0; i < rest.length; i += 2) opt[rest[i].replace(/^--/, '')] = rest[i + 1];
if (!src || !/^[a-z0-9][a-z0-9-]*$/.test(slug || '') || !existsSync(join(src, 'index.html'))) { console.error('Usage: node add-game.mjs <folder containing index.html> <slug-like-this> [--name ..] [--blurb ..] [--colour ..] [--cover ..] [--store ..]'); process.exit(1) }
const dir = join(here, 'games', slug), info = join(dir, 'game.json'), old = existsSync(info) ? JSON.parse(readFileSync(info)) : {}, keep = ['thumb.webp', 'clip.mp4'].filter(f => existsSync(join(dir, f))).map(f => [f, readFileSync(join(dir, f))]), cover = existsSync(join(dir, 'cover.jpg')) ? readFileSync(join(dir, 'cover.jpg')) : null;
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
cpSync(src, dir, { recursive: true, filter: f => !/(^|[\\/])(tile\.webp|node_modules|\.git|\.env[^\\/]*|\.dev\.vars[^\\/]*|README\.md)$/.test(f) });
for (const [f, b] of keep) writeFileSync(join(dir, f), b);
const all = (d = dir) => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? all(join(d, f)) : [join(d, f)]);
const files = all().map(f => relative(dir, f).replaceAll('\\', '/')), rel = p => p.replace(/^\//, '');
// A game built for its own website points at "/file". Inside a shared site that has to be "file".
for (const f of files) if (['.html', '.js', '.css'].includes(extname(f)) && f !== 'sw.js') { const p = join(dir, f), up = '../'.repeat(f.split('/').length - 1), was = readFileSync(p, 'utf8'), now = was.replace(/([`"'(=])\/([A-Za-z0-9_][A-Za-z0-9_./-]*\.[a-z0-9]{2,12})(?=[`"')\s>])/g, (m, q, t) => files.includes(t) ? q + (extname(f) === '.js' ? '' : up) + t : m); if (now !== was) writeFileSync(p, now) }
const mf = files.find(f => /^manifest\.(webmanifest|json)$/.test(f)); let m = {};
if (mf) { m = JSON.parse(readFileSync(join(dir, mf))); m.id = `/games/${slug}/`; m.start_url = './'; m.scope = './'; for (const i of m.icons || []) i.src = rel(i.src); writeFileSync(join(dir, mf), JSON.stringify(m)) }
// Each game keeps its own offline copy and leaves the others alone.
if (files.includes('sw.js')) writeFileSync(join(dir, 'sw.js'), `// Plays offline: newest files when online, saved copy when not.
const CACHE = 'game-${slug}', FILES = ${JSON.stringify(['./', ...files.filter(f => f !== 'sw.js' && f !== 'index.html' && f !== 'game.json' && !['cover.jpg', 'tile.webp', 'thumb.webp', 'clip.mp4'].includes(f))])};
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return; e.respondWith((async () => { const c = await caches.open(CACHE), key = e.request.mode === 'navigate' ? './' : u.pathname; try { const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put(key, r.clone())); return r } catch { return (await c.match(key)) || Response.error() } })()) });
`);
if (opt.cover) cpSync(opt.cover, join(dir, 'cover.jpg')); else if (cover) writeFileSync(join(dir, 'cover.jpg'), cover);
// The site needs a type, a description and how to play. Anything not given is kept from last time, or read from the game.
const html = readFileSync(join(dir, 'index.html'), 'utf8'), tips = html.match(/tutorial:\s*\[([\s\S]*?)\]/)?.[1].match(/'([^']*)'/g)?.map(t => t.slice(1, -1)), given = (k, sep) => opt[k]?.split(sep).map(t => t.trim()).filter(Boolean);
const data = { ...old, name: opt.name ?? old.name ?? m.short_name ?? slug, blurb: opt.blurb ?? old.blurb ?? m.description ?? '', colour: opt.colour ?? old.colour ?? '#8a5cff', store: opt.store ?? old.store ?? '', added: old.added ?? new Date().toISOString(), cats: given('cats', ',') ?? old.cats ?? ['puzzle'], about: opt.about ?? old.about ?? '', how: given('how', '|') ?? old.how ?? tips ?? [], save: html.match(/key:'([^']*)'/)?.[1] ?? old.save, note: opt.note ?? old.note };
writeFileSync(info, JSON.stringify(data, null, 2) + '\n');
if (spawnSync('python3', [join(here, 'kit/tile.py'), dir]).status) console.log('No small picture made (needs Python with Pillow), so the site will use the full-size icon.');
if (!opt.cats && !old.cats) console.log('No --cats given, so it went under puzzle.');
console.log(`Added ${slug}`); await import('./build.mjs');
