// Gives every game its own face: font, colours, button shape and background pattern. The settings are in themes.json.
import { readFileSync } from 'node:fs';
const here = import.meta.dirname, T = JSON.parse(readFileSync(here + '/themes.json'));
const enc = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const svg = (w, h, b) => enc(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${b}</svg>`), W = "#fff' fill-opacity='.1";
const PAT = {
  dots: 'radial-gradient(rgba(255,255,255,.16) 28%,transparent 31%) 0 0/9px 9px',
  stripes: 'repeating-linear-gradient(115deg,rgba(255,255,255,.09) 0 22px,transparent 22px 44px)',
  checks: 'repeating-conic-gradient(rgba(255,255,255,.1) 0 25%,transparent 0 50%) 0 0/46px 46px',
  hazard: 'linear-gradient(transparent 0 0),repeating-linear-gradient(135deg,rgba(0,0,0,.07) 0 16px,transparent 16px 32px)',
  rays: 'repeating-conic-gradient(from 0deg at 50% 30%,rgba(255,255,255,.08) 0 9deg,transparent 0 18deg)',
  road: svg(80, 120, `<path d='M38 8h6v44h-6zM-2 68h6v44h-6zM78 68h6v44h-6z' fill='${W}'/>`),
  rivets: svg(64, 64, `<path d='M0 63h64v1H0zM63 0h1v64h-1z' fill='#000' fill-opacity='.14'/><circle cx='7' cy='7' r='3' fill='#000' fill-opacity='.16'/><circle cx='56' cy='56' r='3' fill='#000' fill-opacity='.16'/>`),
  waves: svg(60, 30, `<g fill='none' stroke='#fff' stroke-opacity='.12' stroke-width='2.5'><circle cx='30' cy='30' r='28'/><circle cx='30' cy='30' r='19'/><circle cx='30' cy='30' r='10'/><circle cx='0' cy='15' r='28'/><circle cx='60' cy='15' r='28'/></g>`),
  comb: svg(56, 97, `<path d='M28 1l27 15.500v32L28 64 1 48.500v-32zM28 64v32M1 48.500' fill='none' stroke='#fff' stroke-opacity='.2' stroke-width='3'/>`),
  bubbles: svg(120, 120, `<g fill='none' stroke='#fff' stroke-opacity='.25' stroke-width='3'><circle cx='26' cy='30' r='17'/><circle cx='88' cy='20' r='8'/><circle cx='80' cy='84' r='24'/><circle cx='28' cy='98' r='7'/></g>`),
  shards: svg(130, 130, `<path d='M10 0l34 40-40 22zM80 14l44 12-30 40zM40 80l36 44-50-6zM100 90l26 6-10 30z' fill='#fff' fill-opacity='.16'/>`),
  wallpaper: svg(60, 90, `<path d='M30 10c9 9 9 17 0 26-9-9-9-17 0-26zM0 55c9 9 9 17 0 26-9-9-9-17 0-26zM60 55c9 9 9 17 0 26-9-9-9-17 0-26z' fill='${W}'/><path d='M14 0v90M44 0v90' stroke='#fff' stroke-opacity='.05' stroke-width='6'/>`) };
const SHAPE = {
  hex: '#play.btn::before,#play.btn::after{clip-path:polygon(11% 0,89% 0,100% 50%,89% 100%,11% 100%,0 50%)}',
  pill: '#play.btn::before,#play.btn::after{clip-path:none;border-radius:99px}.btn{border-radius:99px!important}.card,#promo,.pop{border-radius:26px}',
  slab: '#play.btn::before,#play.btn::after{clip-path:polygon(4% 0,100% 6%,96% 100%,0 94%)}.btn{border-radius:7px!important}.card,#promo{border-radius:9px}.pop{border-radius:12px}.ic,#boost button,#tools button{border-radius:9px}',
  plate: '#play.btn::before,#play.btn::after{clip-path:polygon(7% 0,93% 0,100% 20%,100% 80%,93% 100%,7% 100%,0 80%,0 20%)}.btn{border-radius:10px!important}.card,#promo{border-radius:12px}.ic,#boost button,#tools button{border-radius:11px}',
  tag: '#play.btn::before,#play.btn::after{clip-path:polygon(0 0,90% 0,100% 50%,90% 100%,0 100%,5% 50%)}.btn{border-radius:14px 26px 26px 14px!important}.card,#promo{border-radius:12px 28px 28px 12px}',
  round: '#play.btn::before,#play.btn::after{clip-path:none;border-radius:26px}.btn{border-radius:22px!important}.card,#promo{border-radius:22px}' };
export const theme = slug => { if (!T[slug]) throw Error('Add "' + slug + '" to kit/themes.json first'); return T[slug] };
export const fontFace = slug => { const t = theme(slug); return `@font-face{font-family:Toy;font-display:block;size-adjust:${t.adj}%;src:url(data:font/woff2;base64,${readFileSync(`${here}/fonts/${t.font}.woff2`).toString('base64')}) format("woff2")}` };
export function css(slug) { const t = theme(slug); let s = readFileSync(here + '/toy-ui.css', 'utf8').replace(/@font-face\{[^}]*\}\s*/g, '').replaceAll('Lilita,', 'Toy,');
  // soft tints and shadows follow the game's own accent instead of one fixed purple
  s = s.replace(/#(dcd8ff|d9d5fb|cfc7ff|cfc9ff|d5d0ff|dfdcff|e7e4ff|c9c4fb|ecebff|cfcbe8)/gi, 'var(--tint1)').replace(/rgba\((?:80,50,190|60,40,140),([\d.]+)\)/g, (m, a) => `color-mix(in srgb,var(--pur3) ${Math.round(a * 100)}%,transparent)`).replace(/linear-gradient\(var\(--pur1\),#5a6bff 55%,#33b6ff\)/, 'linear-gradient(var(--m1),var(--m2) 55%,var(--m3))').replace(/linear-gradient\(#9b4dff,#6257ff 34%,#2f8bff 68%,#19c3ff\)/, 'linear-gradient(var(--m1),var(--m2) 52%,var(--m3))').replace(/linear-gradient\(var\(--pur1\),#4a7bff 60%,#27c0ff\)/, 'linear-gradient(var(--m1),var(--m2) 60%,var(--m3))').replace(/linear-gradient\(#3a2b78,#5b3fb0 50%,#7d4fd0\)/, 'linear-gradient(color-mix(in srgb,var(--m3) 60%,#1a1426),color-mix(in srgb,var(--m2) 45%,#2a2238))').replace(/#0f9bff|#1fe0ff/g, m => m === '#1fe0ff' ? 'var(--pur1)' : 'var(--pur2)').replace(/rgba\(0,90,255,\.3\d?\)/g, 'rgba(255,255,255,.25)').replace(/#2a1473|#3b1c9e/g,'color-mix(in srgb,var(--pur3) 80%,#000)').replace(/rgba\(44,22,140,([\d.]+)\)/g,(m,a)=>`color-mix(in srgb,var(--line) ${Math.round(a*100)}%,transparent)`).replace(/#5a4aa8/g, 'var(--pur3)').replace(/content:"Your loot"/, `content:"${t.loot}"`).replace(/#8f86c9,#6a5fae/, 'color-mix(in srgb,var(--m2) 60%,#777),color-mix(in srgb,var(--m3) 60%,#444)').replace(/#cap::before\{[^}]*\}/, '#cap::before{content:"";position:absolute;left:2px;bottom:0;width:80px;height:96px;background:var(--helper) center bottom/contain no-repeat}');
  return fontFace(slug) + '\n' + s + `
:root{--line:${t.line};--ink:${t.line};--titleEdge:${t.line};--titleCol:${t.title};--m1:${t.menu[0]};--m2:${t.menu[1]};--m3:${t.menu[2]};--pur1:${t.accent[0]};--pur2:${t.accent[1]};--pur3:${t.accent[2]};--go1:${t.go[0]};--go2:${t.go[1]};--go3:${t.go[2]};--goInk:${t.goInk};--mainInk:${t.goInk};--main:${t.go[1]};--tint1:color-mix(in srgb,${t.accent[0]} 24%,#fff);--dots:${PAT[t.pattern] || PAT.dots}}
${SHAPE[t.shape] || ''}${t.ws ? `#app{word-spacing:${t.ws}}` : ''}${t.goInk === '#ffffff' ? '.btn.main,.btn.good{text-shadow:0 2px 0 var(--go3)!important}' : ''}
` }
