// Makes the public website: node live/build.mjs <out folder> [https://address]
// Same games, minus every pretend ad and pretend price (they stay in games/ for the app versions).
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
const here = join(import.meta.dirname, '..'), [out, url = 'https://wobblecade.pages.dev'] = process.argv.slice(2); if (!out) throw 'Give an output folder';
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
cpSync(here, out, { recursive: true, filter: f => !/[\\/](kit|app|live|README\.md|add-game\.mjs|cover\.jpg|node_modules|\.git)$/.test(f) });
const cfg = JSON.parse(readFileSync(join(out, 'site.json'))); cfg.url = url; writeFileSync(join(out, 'site.json'), JSON.stringify(cfg));
// pages: the privacy page says what is true here
const b = join(out, 'build.mjs'); let s = readFileSync(b, 'utf8');
const sub = (a, c) => { if (!s.includes(a)) throw 'Site text not found: ' + a; s = s.replace(a, c) };
sub('No real ads run here and nothing can be bought.', 'There are no ads and nothing can be bought.');
const i = s.indexOf(' Most of the games have a shop'), j = s.indexOf('never take money or card details.', i); if (i < 0 || j < 0) throw 'Shop text not found';
s = s.slice(0, i) + ' The coins in the games are earned by playing and only work inside that game.' + s.slice(j + 'never take money or card details.'.length); writeFileSync(b, s);
const r = spawnSync('node', [b], { encoding: 'utf8' }); if (r.status) throw r.stderr; rmSync(b); rmSync(join(out, 'site.json'));
const web = readFileSync(join(import.meta.dirname, 'web.js'), 'utf8'), css = readFileSync(join(import.meta.dirname, 'web.css'), 'utf8');
let n = 0;
for (const g of readdirSync(join(out, 'games'))) {
  rmSync(join(out, 'games', g, 'game.json'), { force: true });
  const p = join(out, 'games', g, 'index.html'); let h = readFileSync(p, 'utf8'); if (!h.includes('createPromos(')) continue;
  const R = (a, c, all) => { if (!h.includes(a)) throw `${g}: not found: ${a}`; h = all ? h.replaceAll(a, () => c) : h.replace(a, () => c) };
  h = h.replace(/<head>/i, m => `${m}<style>${css}</style><script>${web}</script>`);
  R('function promoPop(id){', 'function promoPop(id){return;');
  R('bannerList(){', "bannerList(){return['daily_challenge'];");
  R('save.data.settings.consent===null&&this.level', 'false&&this.level');
  R('function askConsent(){', 'function askConsent(){return Promise.resolve(false);');
  R('function buyCard(id){', 'function buyCard(id){return;'); R('async function buy(id){', 'async function buy(id){return;');
  R("const ids=['classic','s2','s3','s4','s5','s6','s7','founder','x1','x2','x3'];", "const ids=['classic','s2','s3','s4','s5','s6','s7','founder','x1','x2','x3'].filter(k=>k==='classic'||CONFIG.skinPrices[k]||save.data.skins.includes(k));");
  R('shopS(){', "shopS(){return`${UI.top('Shop',()=>UI.leaveShop())}<div class=\"body\"><h2 class=\"sect\">Boosters</h2>${GAME.boosters.map((B,i)=>`<div class=\"card\">${artCv('boost:'+i)}<div class=\"t\"><b>${B.name}</b><p>${B.desc} You have ${save.data.boosters[BOOSTER_IDS[i]]}.</p></div><button class=\"price\" ${bind(()=>{if(spend(save.data,B.price)){save.data.boosters[BOOSTER_IDS[i]]++;save.write();Snd.play('good');toast('+1 '+B.name);Screens.show(true)}else toast('Not enough coins yet. Win a few more levels')},true)}>${coinTag(B.price)}</button></div>`).join('')}<h2 class=\"sect\">More</h2>${GAME.ups?`<div class=\"card\">${artCv('up:0')}<div class=\"t\"><b>Upgrades</b><p>They last forever.</p></div><button class=\"price blue\" ${bind(()=>Money.ups(),true)}>Open</button></div>`:''}<div class=\"card\">${artCv('gift')}<div class=\"t\"><b>Daily gift</b><p>${claimable()?'Ready to collect':'Collected today'}</p></div><button class=\"price blue\" ${bind(()=>{if(State.shopFrom==='HOME')State.go('DAILY');else toast('Find it on the Home screen')},true)}>Open</button></div></div>${State.shopFrom==='HOME'?this.gap()+UI.nav('SHOP'):''}`;");
  h = h.replace(/UI\.info\('Privacy Policy','[^']*'\)/, "UI.info('Privacy','Your progress stays in this browser on this device. The game has no ads, sells nothing and sends nothing about you anywhere.')").replace(/\$\{B\('Terms',.*?store launch\.'\)\)\}/, '').replace(/\$\{B\('Support',.*?store launch\.'\)\)\}/, '').replace('v1.0 test build', 'v1.0').replace('version 1.0.0 (test build)', 'v1.0');
  R("${B('Privacy Choices',()=>askConsent())}", ''); R("${B('Restore Purchases',()=>restore())}", '');
  writeFileSync(p, h); n++;
}
writeFileSync(join(out, '_worker.js'), readFileSync(join(import.meta.dirname, 'worker.js'), 'utf8').replace('/*SLUGS*/', JSON.stringify(readdirSync(join(out, 'games')))));
writeFileSync(join(out, '_routes.json'), JSON.stringify({ version: 1, include: ['/api/*'], exclude: [] }));
writeFileSync(join(out, '_headers'), `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n/games/*/clip.mp4\n  Cache-Control: public, max-age=86400\n/games/*/thumb.webp\n  Cache-Control: public, max-age=86400\n/stats/*\n  X-Robots-Tag: noindex\n  Cache-Control: no-store\n  Referrer-Policy: no-referrer\n`);
mkdirSync(join(out, 'stats')); writeFileSync(join(out, 'stats', 'index.html'), readFileSync(join(import.meta.dirname, 'stats.html'), 'utf8'));
console.log(`Website edition: ${n} games cleaned, for ${url}`);
