import type { BladeId, Branch, DyeId, ProductId, StyleSpec, ToolId, UpgradeId, VipKind } from '../types';
export interface Guard { id: string; label: string; closed: number; half?: number; open: number }
export const GUARDS: Guard[] = [
  { id: '0', label: '#0', closed: .5, half: .8, open: 1.5 }, { id: '0.5', label: '#½', closed: 1.5, open: 2.3 }, { id: '1', label: '#1', closed: 3, open: 4 }, { id: '1.5', label: '#1½', closed: 4.5, open: 5.5 },
  { id: '2', label: '#2', closed: 6, open: 7 }, { id: '3', label: '#3', closed: 10, open: 11 }, { id: '4', label: '#4', closed: 13, open: 14 }, { id: '6', label: '#6', closed: 19, open: 19 }, { id: '8', label: '#8', closed: 25, open: 25 },
];
/** Cutting length for a guard and lever position (0 closed, 1 open). */
export function guardMm(g: Guard, lever: number) {
  if (g.half !== undefined) return lever < .5 ? g.closed + (g.half - g.closed) * lever * 2 : g.half + (g.open - g.half) * (lever - .5) * 2;
  return g.closed + (g.open - g.closed) * lever;
}
/** Tactile notches: the lever sticks near every quarter. */
export const snapLever = (v: number) => { const c = Math.min(1, Math.max(0, v)), q = Math.round(c * 4) / 4; return Math.abs(c - q) < .035 ? q : c };
export const SHEAR_MM = [12, 18, 25, 35, 45, 55, 70, 90];

export interface Tool { id: ToolId; name: string; short: string; level: number; w: number; h: number; round?: boolean; tip: string; key: string }
export const TOOLS: Tool[] = [
  { id: 'clipper', name: 'Clippers', short: 'Clippers', level: 1, w: .17, h: .055, key: '1', tip: 'Pick a guard, then stroke upwards. Keep moving as you let go to feather the edge.' },
  { id: 'trimmer', name: 'T-blade trimmer', short: 'Trimmer', level: 1, w: .085, h: .04, key: '2', tip: 'Cuts to 0.1 mm. Use it to clean up the hairline, temples, neck and beard edges.' },
  { id: 'foil', name: 'Foil shaver', short: 'Foil', level: 4, w: .13, h: .07, key: '3', tip: 'Takes stubble under 1 mm down to skin. Keep it moving or the skin goes red.' },
  { id: 'razor', name: 'Straight razor', short: 'Razor', level: 6, w: .11, h: .035, key: '4', tip: 'Put foam on first, then use slow strokes. Dry or fast strokes cause nicks.' },
  { id: 'shears', name: 'Shears', short: 'Shears', level: 1, w: .12, h: .1, round: true, key: '5', tip: 'Hold to snip the top down to the length you set.' },
  { id: 'comb', name: 'Comb', short: 'Comb', level: 1, w: .17, h: .06, key: '6', tip: 'Drag to lay the hair in that direction.' },
  { id: 'spray', name: 'Water spray', short: 'Spray', level: 1, w: .27, h: .24, round: true, key: '7', tip: 'Wet hair cuts cleaner with shears, but slows clippers.' },
  { id: 'duster', name: 'Neck duster', short: 'Duster', level: 1, w: .3, h: .22, round: true, key: '8', tip: 'Brush loose hair off the cape and neck before you finish.' },
  { id: 'foam', name: 'Lather brush', short: 'Foam', level: 1, w: .15, h: .13, round: true, key: '9', tip: 'Lather the skin before using the razor.' },
  { id: 'thinning', name: 'Thinning shears', short: 'Thinning', level: 8, w: .13, h: .11, round: true, key: '0', tip: 'Takes out 15% of the bulk with each snip and keeps the length.' },
  { id: 'dryer', name: 'Blow dryer', short: 'Dryer', level: 2, w: .28, h: .25, round: true, key: '-', tip: 'Dries wet hair and adds lift.' },
  { id: 'product', name: 'Styling product', short: 'Product', level: 2, w: .2, h: .18, round: true, key: '=', tip: 'Work it through the top for a finishing bonus.' },
  { id: 'dye', name: 'Colour brush', short: 'Colour', level: 7, w: .17, h: .15, round: true, key: '\\', tip: 'Brush colour through the hair. Do it after cutting, so none is wasted.' },
  { id: 'towel', name: 'Hot towel', short: 'Towel', level: 5, w: .26, h: .2, round: true, key: '`', tip: 'Calms red skin and softens a beard before a shave.' },
];
export const TOOL = Object.fromEntries(TOOLS.map(t => [t.id, t])) as Record<ToolId, Tool>;
export const BLADES: { id: BladeId; name: string; level: number; tip: string }[] = [
  { id: 'taper', name: 'Taper blade', level: 1, tip: 'Curved back. Forgiving blends.' }, { id: 'fade', name: 'Fade blade', level: 3, tip: 'Flat. Cuts closer, but leaves harder lines.' }];
export const PRODUCTS: { id: ProductId; name: string }[] = [{ id: 'clay', name: 'Matte clay' }, { id: 'pomade', name: 'Pomade' }, { id: 'salt', name: 'Sea salt spray' }];

const S = (id: string, name: string, level: number, height: StyleSpec['height'], shape: StyleSpec['shape'], baseMm: number, sideMm: number, topMm: number, crownMm: number, fringeMm: number, more: Partial<StyleSpec> = {}): StyleSpec =>
  ({ id, name, level, height, shape, baseMm, sideMm, topMm, crownMm, fringeMm, ...more });
export const STYLES: StyleSpec[] = [
  S('buzz', 'Buzz cut', 1, 'none', 'straight', 6, 6, 6, 6, 6), S('crew', 'Crew cut', 1, 'low', 'straight', 3, 10, 19, 13, 25),
  S('lowtaper', 'Low taper', 1, 'low', 'taper', .5, 13, 45, 35, 45), S('low', 'Low fade', 2, 'low', 'straight', .5, 10, 35, 25, 40),
  S('midtaper', 'Mid taper', 3, 'mid', 'taper', .5, 13, 50, 40, 55), S('mid', 'Mid fade', 3, 'mid', 'straight', .5, 10, 40, 25, 45), S('crop', 'Textured crop', 4, 'mid', 'straight', .5, 6, 30, 25, 25),
  S('high', 'High fade', 5, 'high', 'straight', .5, 6, 35, 19, 40), S('edgar', 'Edgar', 6, 'high', 'straight', 0, 6, 25, 25, 25), S('skin', 'Skin fade', 7, 'mid', 'straight', 0, 6, 40, 25, 45),
  S('slick', 'Slick back', 8, 'low', 'straight', 1.5, 13, 70, 55, 70, { slick: true }), S('drop', 'Drop fade', 9, 'mid', 'drop', 0, 10, 40, 25, 45), S('hightaper', 'High taper', 10, 'high', 'taper', 0, 13, 55, 45, 55),
  S('pomp', 'Pompadour', 11, 'mid', 'straight', .5, 10, 70, 35, 90, { slick: true }), S('mullet', 'Mullet taper', 12, 'mid', 'burst', .5, 10, 45, 55, 40, { backMm: 60 }), S('burst', 'Burst fade', 14, 'mid', 'burst', 0, 13, 45, 40, 45, { backMm: 35 }),
  S('induction', 'Induction cut', 2, 'none', 'straight', 1.5, 1.5, 1.5, 1.5, 1.5), S('caesar', 'Caesar cut', 4, 'low', 'straight', 3, 6, 19, 13, 19), S('ivy', 'Ivy League', 5, 'low', 'taper', 3, 13, 35, 25, 45),
  S('fro', 'Shaped afro', 6, 'none', 'straight', 25, 25, 35, 30, 30), S('undercut', 'Undercut', 9, 'high', 'straight', 3, 3, 55, 45, 70, { slick: true }), S('hawk', 'Faux hawk', 10, 'mid', 'straight', .5, 6, 45, 35, 45, { hawk: true }),
  S('quiff', 'Quiff', 11, 'mid', 'taper', .5, 13, 55, 30, 70), S('frofade', 'Fro fade', 13, 'mid', 'drop', 0, 10, 45, 35, 35), S('burstlow', 'Low burst', 15, 'low', 'burst', 0, 10, 35, 30, 35, { backMm: 25 }), S('goldhawk', 'Burst hawk', 18, 'mid', 'burst', 0, 6, 55, 50, 50, { backMm: 45, hawk: true }),
];
export const DYES: { id: DyeId; name: string; rgb: [number, number, number] }[] = [{ id: 'platinum', name: 'Platinum', rgb: [232, 220, 188] }, { id: 'copper', name: 'Copper', rgb: [190, 88, 38] }, { id: 'crimson', name: 'Crimson', rgb: [176, 28, 40] }, { id: 'ocean', name: 'Ocean', rgb: [36, 96, 190] }, { id: 'violet', name: 'Violet', rgb: [124, 62, 186] }, { id: 'emerald', name: 'Emerald', rgb: [28, 140, 92] }, { id: 'rose', name: 'Rose', rgb: [232, 112, 160] }];
export const DYE = Object.fromEntries(DYES.map(d => [d.id, d])) as Record<DyeId, (typeof DYES)[number]>;
export const RANKS: [number, string][] = [[1, 'Apprentice'], [6, 'Shop Barber'], [16, 'Fade Specialist'], [26, 'Senior Stylist'], [36, 'Master Barber'], [46, 'Legend']];
export const rankOf = (l: number) => RANKS.filter(r => l >= r[0]).pop()![1];
export const xpFor = (l: number) => Math.round(80 + l * 45 + l * l * 3);

export interface Skill { id: string; branch: Branch; name: string; text: string; max: number }
export const SKILLS: Skill[] = [
  { id: 'steady', branch: 'precision', name: 'Steady hands', text: 'Trimmer and razor stay further off hair you want to keep.', max: 3 }, { id: 'scoop', branch: 'precision', name: 'C-scoop', text: 'Easier to trigger a clean flick, and it feathers more.', max: 3 }, { id: 'zero', branch: 'precision', name: 'Zero gap', text: 'Trimmer and razor cut faster, with fewer nicks.', max: 3 },
  { id: 'speed', branch: 'efficiency', name: 'Fast passes', text: 'Clippers and shears cut faster.', max: 3 }, { id: 'cool', branch: 'efficiency', name: 'Cool motor', text: 'Clippers heat up more slowly.', max: 3 }, { id: 'patience', branch: 'efficiency', name: 'Good company', text: 'Clients wait 12% longer per point.', max: 3 },
  { id: 'tips', branch: 'business', name: 'Tip magnet', text: 'Tips go up 15% per point.', max: 3 }, { id: 'vip', branch: 'business', name: 'Word of mouth', text: 'VIPs come in more often.', max: 3 }, { id: 'merch', branch: 'business', name: 'Retail shelf', text: 'Happy clients buy $6 of product per point.', max: 3 },
];
export const UPGRADES: Record<UpgradeId, { name: string; tiers: string[]; cost: number[]; text: string }> = {
  clippers: { name: 'Clippers', tiers: ['Corded', 'Cordless', 'Brushless', 'Gold titanium'], cost: [0, 180, 650, 2200], text: 'Cuts faster and runs cooler.' },
  chair: { name: 'Chair', tiers: ['Vinyl', 'Hydraulic classic', 'Heated leather', 'Bespoke throne'], cost: [0, 150, 550, 1900], text: 'Clients wait longer.' },
  lights: { name: 'Mirror and lights', tiers: ['Fluorescent', 'Warm vanity', 'Halo LED ring', 'Studio daylight'], cost: [0, 140, 500, 1700], text: 'More XP for every cut.' },
  decor: { name: 'Décor', tiers: ['Magazine rack', 'Espresso bar', 'Arcade cabinet', 'Vinyl lounge'], cost: [0, 160, 600, 2000], text: 'Bigger tips.' },
  staff: { name: 'Apprentices', tiers: ['Just you', 'One apprentice', 'Two apprentices', 'Three apprentices'], cost: [0, 400, 1200, 3200], text: 'They cut hair and earn cash while you work.' },
};
export const VIPS: Record<VipKind, { title: string; style: string; line: string; pay: number }> = {
  musician: { title: 'Touring musician', style: 'burst', line: 'Tour starts tonight. Burst fade, and razor a line into the side. Make it loud.', pay: 160 },
  athlete: { title: 'Pro athlete', style: 'hightaper', line: 'Team bus leaves soon. Skin taper, beard dead even on both sides. Clock’s running.', pay: 170 },
  groom: { title: 'Wedding groom', style: 'slick', line: 'I’m getting married today. Classic contour, then a hot-towel straight-razor shave, please.', pay: 180 },
  actor: { title: 'Film actor', style: 'pomp', line: 'Photo shoot in an hour. I want the pompadour, finished with product so it holds.', pay: 190 },
};
