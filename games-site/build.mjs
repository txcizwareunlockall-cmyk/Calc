// Rebuilds the home page from whatever is in games/. Run it after changing site.json or a game.json.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const here = import.meta.dirname, read = f => JSON.parse(readFileSync(join(here, f))), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), site = read('site.json');
const games = readdirSync(join(here, 'games')).filter(s => existsSync(join(here, 'games', s, 'game.json'))).map(slug => ({ slug, ...read(`games/${slug}/game.json`), cover: existsSync(join(here, 'games', slug, 'cover.jpg')) })).sort((a, b) => b.added.localeCompare(a.added));
const col = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#8a5cff';
const row = g => `<li style="--c:${col(g.colour)}"><a class="play" href="games/${g.slug}/">${g.cover ? `<img src="games/${g.slug}/cover.jpg" alt="${esc(g.name)} being played" width="960" height="600">` : ''}<h2>${esc(g.name)}</h2><p>${esc(g.blurb)}</p><b>Play</b></a>${/^https:\/\//.test(g.store) ? `<a class="store" href="${esc(g.store)}" rel="noopener">Get it on Google Play</a>` : ''}</li>`;
writeFileSync(join(here, 'index.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(site.name)}</title><meta name="description" content="${esc(site.tagline)}"><meta name="theme-color" content="#f3efe4">
<style>
*{box-sizing:border-box}body{margin:0;background:#f3efe4;color:#17150f;font:18px/1.45 system-ui,sans-serif}
header,main,footer{max-width:1240px;margin:auto;padding:0 clamp(16px,4vw,40px)}header{padding-top:clamp(28px,6vw,64px)}
h1{margin:0;font-size:clamp(44px,11vw,120px);line-height:.92;letter-spacing:-.045em;font-weight:900;text-wrap:balance}header p{margin:16px 0 0;font-size:clamp(18px,2.4vw,24px)}
ul{list-style:none;margin:clamp(28px,5vw,56px) 0;padding:0;display:grid;gap:clamp(18px,2.5vw,30px);grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))}
li{display:flex;flex-direction:column}.play{flex:1;grid-template-rows:auto auto 1fr;display:grid;grid-template-columns:1fr auto;column-gap:16px;color:inherit;text-decoration:none;background:#fff;border:3px solid #17150f;border-radius:22px;overflow:hidden;box-shadow:0 8px 0 var(--c);transition:transform .16s,box-shadow .16s}.play:hover{transform:translateY(-3px);box-shadow:0 11px 0 var(--c)}.play:active{transform:translateY(6px);box-shadow:0 2px 0 var(--c)}.play:focus-visible,.store:focus-visible{outline:4px solid #17150f;outline-offset:4px}
img{grid-column:1/-1;width:100%;height:auto;aspect-ratio:16/10;object-fit:cover;display:block;border-bottom:3px solid #17150f}h2{margin:18px 0 0 20px;font-size:30px;line-height:1.05;letter-spacing:-.025em;font-weight:850}.play p{margin:6px 0 20px 20px}.play b{grid-column:2;grid-row:2/4;align-self:center;margin:18px 20px 18px 0;background:#17150f;color:#fff;border-radius:99px;padding:13px 26px;font-size:19px}
.store{display:inline-block;margin:20px 0 0 4px;padding:8px 0;color:inherit;font-weight:700}footer{padding-bottom:40px;font-size:15px}
@media(prefers-reduced-motion:reduce){.play{transition:none}}
</style></head><body><header><h1>${esc(site.name)}</h1><p>${esc(site.tagline)}</p></header>
<main><ul>${games.map(row).join('\n')}</ul></main><footer>${games.length} game${games.length === 1 ? '' : 's'}, with more on the way.</footer></body></html>
`); console.log(`Home page lists ${games.length}: ${games.map(g => g.name).join(', ')}`);
