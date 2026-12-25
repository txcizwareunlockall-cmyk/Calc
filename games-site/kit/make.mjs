// Builds one game: node kit/make.mjs <slug>. Reads kit/src/<slug>.js (rules, 3D drawing, words), kit/shell.html (menus, shop, ads, sound) and kit/themes.json (its look).
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { css, theme } from './theme.mjs';
const K = import.meta.dirname, [slug, out = K + '/../games/' + slug] = process.argv.slice(2), src = readFileSync(`${K}/src/${slug}.js`, 'utf8'), info = JSON.parse(src.match(/^\/\*(\{[\s\S]*?\})\*\//)[1]), t = theme(slug);
let s = readFileSync(K + '/shell.html', 'utf8'); const put = (a, b) => { s = s.split(a).join(b) };
put('/*THEME*/', css(slug)); put('//{{GAME}}', (info.use || []).map(f => readFileSync(`${K}/src/${f}.js`, 'utf8')).join('') + src); put('/*LINE*/', t.line); put('{{NAME}}', info.name); put('{{BLURB}}', info.blurb); put('{{COLOUR}}', info.colour); put("const FONT='Lilita,", "const FONT='Toy,");
const libs = ['three.min.js', 'toy3d.js', ...(info.libs || [])]; if (info.libs) put('<script src="toy3d.js"></script>', '<script src="toy3d.js"></script>\n' + info.libs.map(l => `<script src="${l}"></script>`).join('\n'));
mkdirSync(out, { recursive: true }); writeFileSync(out + '/index.html', s); for (const l of libs) copyFileSync(`${K}/${l}`, `${out}/${l}`);
writeFileSync(out + '/manifest.webmanifest', JSON.stringify({ name: info.name, short_name: info.name, description: info.blurb, start_url: './', scope: './', display: 'standalone', orientation: 'portrait', background_color: t.menu[1], theme_color: t.menu[1], icons: [['192', 'any'], ['512', 'any'], ['512', 'maskable']].map(([n, p]) => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: p })) }));
if (!existsSync(out + '/sw.js')) writeFileSync(out + '/sw.js', '// filled in by add-game.mjs\n'); console.log('built', slug, Math.round(s.length / 1024) + ' KB');
