// Builds the whole website from games/*/game.json and site.json: home, one page per type, one page per game, and the rest.
// Run it after changing either. "--preview" links to index.html files directly, for hosts that don't open folders.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
const here = import.meta.dirname, end = process.argv.includes('--preview') ? 'index.html' : '', has = f => existsSync(join(here, f)), read = f => JSON.parse(readFileSync(join(here, f)));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), site = read('site.json'), cats = Object.entries(site.cats).map(([id, c]) => ({ id, ...c }));
// best first: the hero, then the picks, then everything else, then the slow burners
const order = [site.hero, ...(site.picks || [])], rank = g => { const i = order.indexOf(g.slug); return i >= 0 ? i : (site.last || []).includes(g.slug) ? 900 + site.last.indexOf(g.slug) : 100 };
const games = readdirSync(join(here, 'games')).filter(s => has(`games/${s}/game.json`)).map(slug => { const g = { slug, ...read(`games/${slug}/game.json`) }; g.cats = (g.cats || []).filter(c => site.cats[c]); if (!g.cats.length) g.cats = [cats[0].id]; g.how ||= []; g.tile = `games/${slug}/${['thumb.webp', 'tile.webp', 'icon-512.png'].find(f => has(`games/${slug}/${f}`))}`; g.clip = has(`games/${slug}/clip.mp4`) ? `games/${slug}/clip.mp4` : undefined; g.cover = has(`games/${slug}/cover.jpg`) ? `games/${slug}/cover.jpg` : g.tile; return g }).sort((a, b) => rank(a) - rank(b) || b.added.localeCompare(a.added));
const base = site.url.replace(/\/$/, ''), pages = [], one = Object.fromEntries(cats.map(c => [c.id, c]));

const I = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const heart = I('<path d="M12 20.500C5 15.500 3 12 3 8.700A4.700 4.700 0 0 1 12 6.700 4.700 4.700 0 0 1 21 8.700C21 12 19 15.500 12 20.500z"/>'), lens = I('<circle cx="11" cy="11" r="7"/><path d="M16.500 16.500 21 21"/>'), dice = I('<rect x="3.500" y="3.500" width="17" height="17" rx="4"/><path d="M8.500 8.500h.01M15.500 15.500h.01M12 12h.01"/>'), wide = I('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), cross = I('<path d="M5 5l14 14M19 5 5 19"/>');

const tile = (g, r, cls = '') => `<li data-cats="${g.cats.join(' ')}" data-slug="${g.slug}"${cls ? ` class="${cls}"` : ''}><a class="game" href="${r}play/${g.slug}/${end}"><span class="art"><img src="${r}${g.tile}" alt="${esc(g.name)}" width="400" height="400" loading="lazy"></span></a></li>`;
const grid = (L, r, extra = '') => `<ul class="grid">${L.map(g => tile(g, r)).join('')}${extra}</ul>`;
const shelf = (id, title) => `<section class="wrap shelf" id="${id}" hidden><h2>${title}</h2><ul class="grid"></ul></section>`;

function page(path, { title, about, main, cls = '', cat = '', game = '', image, r = path ? '../'.repeat(path.split('/').length) : '', file, hide }) {
  const url = base && `${base}/${path ? path + '/' : ''}`, pic = base && image && `${base}/${image}`;
  const out = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(about)}"><meta name="claude:search" content="${esc(`${about} A games website: pick a game from the shelves, search by name, and play it in the browser on a phone or computer.`)}">
<meta name="theme-color" content="#ffd02e"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}"><meta property="og:type" content="website">${pic ? `<meta property="og:image" content="${esc(pic)}"><meta name="twitter:card" content="summary_large_image">` : ''}${url && !hide ? `<link rel="canonical" href="${esc(url)}">` : ''}${hide ? '<meta name="robots" content="noindex">' : ''}
<link rel="icon" href="${r}site/logo.svg" type="image/svg+xml"><link rel="icon" href="${r}site/logo-192.png"><link rel="apple-touch-icon" href="${r}site/logo-192.png"><link rel="manifest" href="${r}site.webmanifest"><link rel="preload" href="${r}site/fonts/chango.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${r}site/style.css">
</head><body class="${cls}" data-root="${r}" data-end="${end}"${game ? ` data-game="${game}"` : ''}>
<a class="skip" href="#main">Skip to the games</a>
<div class="top"><div class="wrap"><a class="logo" href="${r || './'}${end}"><img src="${r}site/logo.svg" alt="" width="46" height="46"><span class="word" aria-label="${esc(site.name)}">${[...site.name].map(l => `<i aria-hidden="true">${esc(l)}</i>`).join('')}</span></a>
<nav class="cats" aria-label="Types of game">${cats.map(c => `<a href="${r}${c.id}/${end}"${c.id === cat ? ' aria-current="page"' : ''}>${esc(c.name)}</a>`).join('')}</nav>
<form class="find" role="search">${lens}<input type="search" id="q" aria-label="Search games" placeholder="Search games" autocomplete="off"><button type="button" class="ic shut" aria-label="Close search">${cross}</button><div class="hits" hidden></div></form>
<button class="ic open" aria-label="Search">${lens}</button><a class="ic" href="${r}my-games/${end}" aria-label="Your games">${heart}</a></div></div>
<main id="main">${main(r)}</main>
<footer class="foot"><div class="wrap"><p>${games.length} games and counting.</p><a href="${r}parents/${end}">Parents and privacy</a><a href="${r}credits/${end}">Credits</a></div></footer>
<script src="${r}site/games.js"></script>${cls === 'home' ? `<script src="${r}site/matter.min.js"></script><script src="${r}site/ragdoll.js"></script>` : ''}<script src="${r}site/site.js"></script></body></html>
`; const f = join(here, file || join(path, 'index.html')); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, out); if (!hide) pages.push(url);
}

for (const d of ['play', ...cats.map(c => c.id)]) rmSync(join(here, d), { recursive: true, force: true });
writeFileSync(join(here, 'site/games.js'), `window.GAMES = ${JSON.stringify(games.map(g => ({ slug: g.slug, name: g.name, blurb: g.blurb, tile: g.tile, clip: g.clip, save: g.save, note: g.note ? 1 : undefined, words: [g.blurb, g.about, ...g.cats.map(c => one[c].name)].join(' ') })), null, 1)};\n`);

const hero = games.find(g => g.slug === site.hero), picks = (site.picks || []).map(s => games.find(g => g.slug === s)).filter(Boolean);
page('', { title: `${site.name}: free games in your browser`, about: `${games.length} free games to play in your browser. Nothing to install.`, cls: 'home', image: hero.tile, main: r => `<h1 class="skip">${esc(site.name)}: ${games.length} free games</h1>
<section class="rag" aria-label="${esc(hero.name)}"><canvas aria-hidden="true"></canvas><div class="say"><h2>${esc(hero.name)}</h2><p>Grab him. Fling him. Tap to punch. Then go in and use all 37 weapons.</p><a class="btn sun" href="${r}play/${hero.slug}/${end}">Play Ragbox</a><small>Rough stuff. Teens and up.</small></div><p class="dmg">Damage <b>0</b></p></section>
${shelf('recent', 'Carry on playing')}
<section class="wrap trophy" hidden><div class="case"></div></section>
<section class="wrap picks"><h2>Play these first</h2><ul class="bento">${picks.map((g, i) => tile(g, r, i === 0 ? 'big' : '')).join('')}<li data-lucky><button class="game lucky"><span class="art dice">${dice}<b>Surprise me</b></span></button></li></ul></section>
${cats.map(c => { const M = games.filter(g => g.cats.includes(c.id) && g !== hero), L = [...M.filter(g => g.cats[0] === c.id), ...M.filter(g => g.cats[0] !== c.id)], N = games.filter(g => g.cats.includes(c.id)).length; return `<section class="band" style="--c:${c.colour};--i:${c.ink}"><div class="wrap"><header><h2>${esc(c.name)}</h2><p>${esc(c.line)}</p><a class="btn all" href="${r}${c.id}/${end}">All ${N}</a></header></div><ul class="rail">${L.slice(0, 16).map(g => tile(g, r)).join('')}</ul></section>` }).join('')}
<section class="wrap" id="games"><h2>The whole lot</h2><div class="pick" role="group" aria-label="Show"><i style="--c:#22104a"></i><button aria-pressed="true" data-cat="" style="--c:#22104a;--i:#fff">All ${games.length}</button>${cats.map(c => `<button aria-pressed="false" data-cat="${c.id}" style="--c:${c.colour};--i:${c.ink}">${esc(c.name)}</button>`).join('')}</div>
${grid(games, r)}</section>` });

for (const c of cats) { const L = games.filter(g => g.cats.includes(c.id)); if (L.length) page(c.id, { title: `${c.name} games | ${site.name}`, about: `${L.length} free ${c.name.toLowerCase()} games. ${c.line}`, cat: c.id, image: L[0].tile, main: r => `<div class="band head" style="--c:${c.colour};--i:${c.ink}"><div class="wrap"><h1>${esc(c.name)}</h1><p>${esc(c.line)}</p></div></div><section class="wrap" id="games">${grid(L, r)}</section>` }) }

for (const g of games) { const c = one[g.cats[0]], more = [...games.filter(o => o !== g && o.cats[0] === c.id), ...games.filter(o => o !== g && o.cats[0] !== c.id && o.cats.some(x => g.cats.includes(x))), ...games.filter(o => o !== g)].filter((o, i, a) => !o.note && a.indexOf(o) === i).slice(0, 12);
  page(`play/${g.slug}`, { title: `${g.name}: play free | ${site.name}`, about: g.blurb, cls: 'play', game: g.slug, image: g.tile, main: r => `<section class="stage" style="--c:${c.colour};--i:${c.ink}"><div class="wrap">
<div class="box"><div class="bar">${esc(g.name)}<button>${cross}Close</button></div><img class="blur" src="${r}${g.tile}" alt=""><img class="cover" src="${r}${g.tile}" alt="${esc(g.name)}" width="480" height="480"><a class="go" href="${r}games/${g.slug}/${end}"><span class="btn sun">Play</span></a></div>
<div class="title"><img src="${r}${g.tile}" alt="" width="60" height="60"><div><h1>${esc(g.name)}</h1></div><button class="btn wide" hidden>${wide}Full screen</button><button class="btn fav" aria-pressed="false">${heart}<span>Add to your games</span></button></div></div></section>
<div class="wrap info" style="--c:${c.colour}"><section><h2>What it is</h2><p>${esc(g.about || g.blurb)}</p>${g.note ? `<p class="note">${esc(g.note)}</p>` : ''}${/^https:\/\//.test(g.store) ? `<p style="margin-top:16px"><a class="btn pale" href="${esc(g.store)}" rel="noopener">Get it on Google Play</a></p>` : ''}</section>
${g.how.length ? `<section><h2>How to play</h2><ul class="how">${g.how.map(h => `<li>${esc(h)}</li>`).join('')}</ul></section>` : ''}</div>
<section class="wrap shelf"><h2>More like this</h2>${grid(more, r)}</section>` }) }

page('my-games', { title: `Your games | ${site.name}`, about: 'The games you saved and the ones you played last, on this device.', hide: true, main: r => `<div class="wrap page" style="padding-bottom:0"><h1>Your games</h1><p>Kept on this device only. Clearing your browser clears this too.</p><div id="none" hidden style="padding-bottom:60px;display:grid;gap:16px;justify-items:start"><p>Nothing here yet. Play a game and it'll turn up, or press the heart on any game page to keep it.</p><button class="btn lucky">${dice}Surprise me</button></div></div><section class="wrap trophy all" hidden><div class="case"></div></section>${shelf('favs', 'Saved')}${shelf('recent', 'Played last')}` });
page('parents', { title: `Parents and privacy | ${site.name}`, about: `How ${site.name} treats privacy, ads, spending and age.`, main: r => `<div class="wrap page"><h1>Parents and privacy</h1>
<h2>What we collect</h2><p>Nothing. There are no accounts, no chat and no tracking on this site. Scores, saved games and settings stay in the browser on the device being used, and clearing the browser wipes them.</p><p>The company that hosts the site handles normal web traffic, such as the address of the device asking for a page, so that it can send the page back.</p>
<h2>Ads and spending</h2><p>No real ads run here and nothing can be bought. Most of the games have a shop and ad breaks inside them that are still in testing. They're marked as tests, and they never take money or card details.</p>
<h2>Age</h2><p>Most of the games are gentle puzzles and timing games.${games.filter(g => g.note).map(g => ` <a href="${r}play/${g.slug}/${end}">${esc(g.name)}</a> isn't: ${esc(g.note.replace(/^[^:]*: /, ''))}`).join('')}</p>${site.contact ? `<h2>Get in touch</h2><p><a href="mailto:${esc(site.contact)}">${esc(site.contact)}</a></p>` : ''}</div>` });
page('credits', { title: `Credits | ${site.name}`, about: 'The free fonts and code used on this site and in the games.', hide: true, main: () => `<div class="wrap page"><h1>Credits</h1><p>The site is set in Chango and Onest, both under the SIL Open Font Licence. The games use other fonts under the same kind of licence.</p><p>3D drawing uses three.js. The dummy on the home page and Crane Drop use Matter.js. Both are free under the MIT licence.</p></div>` });
page('', { title: `Page not found | ${site.name}`, about: 'That page is not here.', file: '404.html', r: end ? '' : '/', hide: true, main: () => `<div class="wrap page" style="justify-items:start;min-height:50vh;align-content:center"><h1>That page isn't here</h1><p>The game may have moved. Search for it above, or let us pick one.</p><button class="btn lucky">${dice}Surprise me</button></div>` });

writeFileSync(join(here, 'site.webmanifest'), JSON.stringify({ name: site.name, short_name: site.name, description: site.tagline, start_url: './', display: 'standalone', background_color: '#ffd02e', theme_color: '#ffd02e', icons: [192, 512].map(n => ({ src: `site/logo-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }) + '\n');
writeFileSync(join(here, 'robots.txt'), `User-agent: *\nAllow: /\n${base ? `Sitemap: ${base}/sitemap.xml\n` : ''}`);
if (base) writeFileSync(join(here, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(u => `<url><loc>${esc(u)}</loc></url>`).join('')}</urlset>\n`); else rmSync(join(here, 'sitemap.xml'), { force: true });
console.log(`Built ${games.length} game pages: ${games.map(g => g.name).join(', ')}`);
