import type { BeardGoal, Client, HairType, Personality, ProductId, StyleSpec, VipKind } from '../types';
import { PRODUCTS, STYLES, VIPS } from './data';
export function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const SKIN: [number, number, number][] = [[250, 218, 196], [240, 200, 172], [228, 184, 150], [214, 166, 128], [196, 146, 106], [172, 122, 84], [146, 100, 68], [118, 78, 52], [92, 60, 42], [70, 46, 34]];
const HAIR: [number, number, number][] = [[24, 20, 20], [38, 28, 24], [62, 42, 30], [92, 62, 40], [128, 88, 52], [178, 138, 84], [142, 66, 34], [120, 118, 118]];
const NAMES = 'Marcus,Leo,Dante,Theo,Jalen,Omar,Kenji,Mateo,Andre,Finn,Isaac,Ravi,Tyrese,Luca,Noah,Koa,Elias,Darius,Sam,Hugo,Malik,Jin,Rafael,Owen,Tane,Zaid,Cole,Amir,Dev,Xavier'.split(',');
const EYES = ['#4a2f1b', '#5b3a21', '#2f4f3a', '#3b5b78', '#6b5a3a'];
const guardName = (mm: number) => ({ 0: 'skin', .5: '#0', 1.5: '#½', 3: '#1', 6: '#2', 10: '#3', 13: '#4', 19: '#6', 25: '#8' } as Record<number, string>)[mm] ?? `${mm} mm`;
const OPEN: Record<Personality, string[]> = {
  Patient: ['No rush today.', 'Take your time with it.'], Picky: ['Last place got this wrong.', 'Please don’t go too high.'], Chatty: ['You would not believe my week.', 'So my cousin told me about this place.'],
  Rushed: ['I’ve got to be quick.', 'I’m on my lunch break.'], Perfectionist: ['Both sides need to match exactly.', 'I’ll be checking the mirror.'],
};
export function describe(s: StyleSpec, beard: BeardGoal, product: ProductId | null) {
  const sides = s.height === 'none' ? `${guardName(s.sideMm)} all over` : `${s.name}: ${s.baseMm ? guardName(s.baseMm) + ' at the bottom' : 'skin at the bottom'}, up to ${guardName(s.sideMm)}`;
  const out = [sides]; if (s.height !== 'none') out.push(`Top ${s.topMm} mm, fringe ${s.fringeMm} mm`); if (s.backMm) out.push(`Back left at ${s.backMm} mm`); if (s.design) out.push('Shaved line on the left side');
  out.push({ none: 'Clean hairline', shave: 'Clean shave', stubble: '#1 stubble, clean edges', shape: 'Beard at 8 mm, sharp edges' }[beard]); if (product) out.push('Finish with ' + PRODUCTS.find(p => p.id === product)!.name.toLowerCase()); return out;
}
export function makeClient(id: number, level: number, o: { vip?: VipKind | null; seed?: number; styleId?: string } = {}): Client {
  const seed = o.seed ?? (Math.random() * 1e9 | 0), r = rng(seed), pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const vip = o.vip ?? null, skinI = Math.floor(r() * SKIN.length), type = (skinI > 6 ? pick([3, 4, 4, 4]) : skinI > 3 ? pick([1, 2, 3, 3]) : pick([1, 1, 2, 2, 3])) as HairType;
  const hair = skinI > 4 ? pick(HAIR.slice(0, 3)) : pick(HAIR), pool = STYLES.filter(s => s.level <= level), recent = pool.slice(-6);
  let style = { ...(o.styleId ? STYLES.find(s => s.id === o.styleId)! : vip ? STYLES.find(s => s.id === VIPS[vip].style)! : pick(r() < .7 ? recent : pool)) };
  if (vip === 'musician') style.design = true;
  const startBeard = vip === 'athlete' || vip === 'groom' || (level > 1 && r() < .45);
  const beard: BeardGoal = !startBeard ? 'none' : vip === 'athlete' ? 'shape' : vip === 'groom' ? 'shave' : level < 6 ? pick(['stubble', 'shape'] as const) : pick(['stubble', 'shape', 'shave'] as const);
  const product: ProductId | null = vip === 'actor' ? 'pomade' : level >= 2 && style.height !== 'none' && r() < .4 ? pick(PRODUCTS).id : null;
  const personality = vip === 'athlete' ? 'Rushed' : vip ? 'Perfectionist' : pick(['Patient', 'Picky', 'Chatty', 'Rushed', 'Perfectionist'] as const);
  const ask = style.height === 'none' ? `Just a ${style.name.toLowerCase()}, ${guardName(style.sideMm)} everywhere.` : `Can I get a ${style.name.toLowerCase()}, ${guardName(style.sideMm)} on the sides and ${style.topMm > 40 ? 'keep some length' : 'keep it short'} on top?`;
  return {
    id, seed, name: vip ? pick(NAMES) : pick(NAMES), vip, type, style, beard, product, startBeard, personality, skin: SKIN[skinI], hair, highlight: hair.map(c => Math.min(255, c * 1.35 + 34)) as [number, number, number],
    shape: { width: .94 + r() * .12, jaw: .88 + r() * .26, ear: .85 + r() * .35, nose: .8 + r() * .5 }, density: .82 + r() * .18, recession: r() < .3 ? r() : r() * .25, eye: pick(EYES),
    dialogue: vip ? VIPS[vip].line : `${pick(OPEN[personality])} ${ask}${beard === 'shape' ? ' Line up the beard too.' : beard === 'shave' ? ' And shave the beard off.' : beard === 'stubble' ? ' Take the beard down to stubble.' : ''}`,
    specs: describe(style, beard, product), patience: Math.round((vip === 'athlete' ? 230 : { Patient: 420, Chatty: 390, Picky: 330, Perfectionist: 340, Rushed: 260 }[personality]) + (startBeard ? 40 : 0)), pay: vip ? VIPS[vip].pay : Math.round(22 + style.level * 3.2 + (startBeard ? 8 : 0)),
  };
}
