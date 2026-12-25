import type { Client, Personality } from '../types';
import { Engine } from './engine';
import { N, U, Z } from './head';
import type { Score } from '../types';

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dayBefore = (d = new Date()) => today(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
export const daySeed = (day: string) => { let h = 2166136261; for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) % 1e9 };

/* ---- things to buy that only change how the shop looks ---- */
export const CAPES: { id: string; name: string; color: string | null; stripes?: boolean; cost: number }[] = [
  { id: 'house', name: 'House cape', color: null, cost: 0 }, { id: 'pin', name: 'Pinstripe', color: '#2b3442', stripes: true, cost: 90 }, { id: 'cherry', name: 'Cherry', color: '#b3202c', cost: 140 }, { id: 'mint', name: 'Mint', color: '#3c9c82', cost: 140 },
  { id: 'candy', name: 'Candy stripe', color: '#c63d55', stripes: true, cost: 320 }, { id: 'royal', name: 'Royal purple', color: '#5b34a0', cost: 480 }, { id: 'gold', name: 'Gold satin', color: '#b98a22', stripes: true, cost: 1500 },
];
export const SKINS: { id: string; name: string; colors: [string, string] | null; cost: number }[] = [
  { id: 'stock', name: 'Standard', colors: null, cost: 0 }, { id: 'red', name: 'Hot rod red', colors: ['#d7263d', '#7c0f1d'], cost: 120 }, { id: 'ice', name: 'Ice blue', colors: ['#a8e3f5', '#4593b8'], cost: 220 }, { id: 'jade', name: 'Jade', colors: ['#3fc08b', '#14694a'], cost: 420 }, { id: 'rose', name: 'Rose gold', colors: ['#f3c0ae', '#b8715f'], cost: 1200 },
];

/* ---- today's goals ---- */
export interface GoalDef { id: string; text: (n: number) => string; n: number; cash: number; level: number }
export const GOALS: GoalDef[] = [
  { id: 'cuts', text: n => `Finish ${n} cuts`, n: 4, cash: 60, level: 1 }, { id: 'good', text: n => `Score 80% or more on ${n} cuts`, n: 3, cash: 80, level: 1 }, { id: 'great', text: () => 'Score 90% or more on a cut', n: 1, cash: 90, level: 3 },
  { id: 'flicks', text: n => `Land ${n} clean flicks`, n: 15, cash: 50, level: 1 }, { id: 'earned', text: n => `Earn $${n} from clients`, n: 150, cash: 60, level: 1 }, { id: 'clean', text: n => `Finish ${n} cuts with no nicks and a clean cape`, n: 2, cash: 70, level: 1 },
  { id: 'fast', text: () => 'Score 75% with half the time left', n: 1, cash: 80, level: 2 }, { id: 'beards', text: () => 'Finish a client with a beard', n: 1, cash: 60, level: 5 }, { id: 'tips', text: n => `Make $${n} in tips`, n: 60, cash: 70, level: 3 },
];
export function goalsFor(day: string, level: number) { const pool = GOALS.filter(g => g.level <= level); let s = daySeed(day + 'goals'); const out: GoalDef[] = []; while (out.length < 3 && pool.length) { s = (Math.imul(s, 48271) >>> 0) % 2147483647; out.push(pool.splice(s % pool.length, 1)[0]) } return out }

/* ---- awards ---- */
export interface AwardCtx { stats: Record<string, number>; best: Record<string, number>; level: number; trophies: number; rep: number; top: number; streak: number; stars: number; blitz: number; regulars: number; upgrades: number[]; styles: number }
export interface Award { id: string; name: string; text: string; cash: number; at: (c: AwardCtx) => number; n: number }
const st = (k: string) => (c: AwardCtx) => c.stats[k] ?? 0;
export const AWARDS: Award[] = [
  { id: 'first', name: 'First chop', text: 'Finish a cut', cash: 20, at: st('cuts'), n: 1 }, { id: 'cuts25', name: 'Busy chair', text: 'Finish 25 cuts', cash: 100, at: st('cuts'), n: 25 }, { id: 'cuts100', name: 'Institution', text: 'Finish 100 cuts', cash: 500, at: st('cuts'), n: 100 },
  { id: 'great1', name: 'Sharp', text: 'Score 90% or more', cash: 40, at: c => c.top, n: 90 }, { id: 'perfect', name: 'Surgical', text: 'Score 97% or more', cash: 200, at: c => c.top, n: 97 }, { id: 'great20', name: 'Consistent', text: 'Score 90% or more 20 times', cash: 300, at: st('great'), n: 20 },
  { id: 'flick100', name: 'Wrist action', text: 'Land 100 clean flicks', cash: 80, at: st('flicks'), n: 100 }, { id: 'flick1000', name: 'All in the wrist', text: 'Land 1,000 clean flicks', cash: 400, at: st('flicks'), n: 1000 }, { id: 'clean10', name: 'Spotless', text: 'Finish 10 clean cuts', cash: 90, at: st('clean'), n: 10 },
  { id: 'shave10', name: 'Close shave', text: 'Finish 10 clients with beards', cash: 120, at: st('beards'), n: 10 }, { id: 'dye5', name: 'Colourist', text: 'Finish 5 colour jobs', cash: 150, at: st('dyes'), n: 5 }, { id: 'vip5', name: 'Name dropper', text: 'Please 5 VIPs', cash: 250, at: st('vips'), n: 5 },
  { id: 'reg3', name: 'The usual?', text: 'Have 3 regulars', cash: 100, at: c => c.regulars, n: 3 }, { id: 'reg8', name: 'Full book', text: 'Have 8 regulars', cash: 300, at: c => c.regulars, n: 8 }, { id: 'earn1k', name: 'Paying the rent', text: 'Earn $1,000', cash: 100, at: st('earned'), n: 1000 }, { id: 'earn10k', name: 'Empire', text: 'Earn $10,000', cash: 750, at: st('earned'), n: 10000 },
  { id: 'daily3', name: 'Early riser', text: 'Daily challenge 3 days in a row', cash: 120, at: c => c.streak, n: 3 }, { id: 'daily7', name: 'Whole week', text: 'Daily challenge 7 days in a row', cash: 400, at: c => c.streak, n: 7 }, { id: 'school', name: 'Graduate', text: 'Earn 9 barber school stars', cash: 200, at: c => c.stars, n: 9 }, { id: 'valed', name: 'Top of the class', text: 'Earn all 18 barber school stars', cash: 600, at: c => c.stars, n: 18 },
  { id: 'blitz5', name: 'Production line', text: 'Clear 5 rounds of Buzz Blitz', cash: 150, at: c => c.blitz, n: 5 }, { id: 'blitz10', name: 'Sheep shearer', text: 'Clear 10 rounds of Buzz Blitz', cash: 500, at: c => c.blitz, n: 10 }, { id: 'troph1', name: 'Champion', text: 'Win a barber battle', cash: 100, at: c => c.trophies, n: 1 }, { id: 'troph5', name: 'Undisputed', text: 'Win 5 barber battles', cash: 500, at: c => c.trophies, n: 5 },
  { id: 'styles10', name: 'Range', text: 'Score 80% in 10 different styles', cash: 250, at: c => c.styles, n: 10 }, { id: 'styles20', name: 'Encyclopedia', text: 'Score 80% in 20 different styles', cash: 800, at: c => c.styles, n: 20 }, { id: 'dark', name: 'By feel', text: 'Score 80% in a power cut', cash: 150, at: st('dark'), n: 1 }, { id: 'legend', name: 'Legend', text: 'Reach level 46', cash: 1000, at: c => c.level, n: 46 },
];

/* ---- barber school ---- */
export interface Lesson { id: string; name: string; text: string; tip: string; style: string; secs: number; tool: Engine['tool']; view: Engine['view']; client?: Partial<Client>; setup: (e: Engine) => void; grade: (e: Engine, s: Score) => number; marks: [number, number, number] }
const done = (e: Engine) => { e.len.set(e.target); e.masks.stray.forEach((v, k) => { if (v) e.len[k] = 0 }) };
export const LESSONS: Lesson[] = [
  { id: 'even', name: 'Even strokes', text: 'Take the whole head to #2.', tip: 'Cover every side and the top with the #2 guard. Overlap your strokes.', style: 'buzz', secs: 120, tool: 'clipper', view: 'front', setup: () => {}, grade: (_, s) => s.length, marks: [.7, .85, .95] },
  { id: 'edge', name: 'The line-up', text: 'Clean the fuzz off the hairline.', tip: 'Run the trimmer along the outside of the white dotted line, all the way round.', style: 'mid', secs: 100, tool: 'trimmer', view: 'front', setup: e => { const l = e.len.slice(); done(e); e.masks.stray.forEach((v, k) => { if (v === 1) e.len[k] = Math.max(2, l[k]) }) }, grade: (_, s) => s.lineup, marks: [.7, .85, .95] },
  { id: 'blend', name: 'Lose the line', text: 'Someone left a hard step. Blend it out.', tip: 'Drop one guard at a time towards the bald line, and flick out as you go up.', style: 'mid', secs: 150, tool: 'clipper', view: 'left', setup: e => { done(e); for (let k = 0; k < N; k++) if (e.masks.hair[k] === 1 && e.target[k] < e.client.style.sideMm * .96) e.len[k] = Math.max(e.target[k], e.target[k] < .7 ? .5 : e.client.style.sideMm + 3) }, grade: (_, s) => Math.min(s.blend, s.length + .03), marks: [.78, .86, .93] },
  { id: 'match', name: 'Both sides', text: 'One side is finished. Copy it onto the other.', tip: 'Use Check my work in Help to compare. Red is still too long.', style: 'low', secs: 150, tool: 'clipper', view: 'right', setup: e => { const l = e.len.slice(); done(e); for (let k = 0; k < N; k++) if (k % U < U / 2 && e.masks.hair[k] === 1 && e.masks.zone[k] !== Z.Top && e.masks.zone[k] !== Z.Crown) e.len[k] = l[k] }, grade: (_, s) => s.symmetry, marks: [.72, .85, .93] },
  { id: 'shave', name: 'Hot towel shave', text: 'Lather up and take the beard to skin.', tip: 'Trim it down first, brush on lather, then use the razor slowly.', style: 'low', secs: 170, tool: 'trimmer', view: 'front', client: { startBeard: true, beard: 'shave' }, setup: e => { const l = e.len.slice(); done(e); for (let k = 0; k < N; k++) if (e.masks.hair[k] === 2 || e.masks.stray[k] === 2) e.len[k] = l[k] }, grade: (e, s) => { let q = 0, n = 0; for (let k = 0; k < N; k++) if (e.masks.hair[k] === 2) { q += e.len[k] < .06 ? 1 : e.len[k] < .5 ? .6 : 0; n++ } return q / (n || 1) * (1 - s.nicks * .12 - s.redness * .3) }, marks: [.65, .82, .93] },
  { id: 'colour', name: 'Colour class', text: 'Brush colour over the top and crown.', tip: 'Do the front, sides and back of the top, then finish in Top view. Keep it off the sides.', style: 'crop', secs: 90, tool: 'dye', view: 'top', client: { dye: 'crimson' }, setup: done, grade: e => e.dyeDone(), marks: [.7, .85, .95] },
];

/* ---- rivals: one for each trophy, getting harder ---- */
export const RIVALS: { name: string; line: string; base: number; swing: number }[] = [
  { name: 'Quick Vic', line: 'I’ll be done before you find your comb.', base: 60, swing: 14 }, { name: 'Nadia Edge', line: 'Lines like laser beams. Watch.', base: 67, swing: 13 }, { name: 'Big Tony B', line: 'Thirty years in the chair, kid.', base: 73, swing: 12 }, { name: 'The Twins', line: 'Two heads, four hands.', base: 78, swing: 11 }, { name: 'Silent Ro', line: '…', base: 83, swing: 10 }, { name: 'Madame Fade', line: 'I taught your teacher.', base: 87, swing: 9 },
];
export const rivalFor = (trophies: number) => RIVALS[Math.min(RIVALS.length - 1, trophies)];

/* ---- what clients say in the chair ---- */
const CHAT: Record<Personality, string[]> = {
  Patient: ['This chair’s comfy.', 'Take all the time you need.', 'Nice tune, this.'], Picky: ['You’re using the right guard, yeah?', 'Careful round the ears.', 'My last barber did it differently.'],
  Chatty: ['So then my cousin buys a boat. A boat!', 'Did you see the game?', 'My dog’s called Clipper. True story.', 'You ever cut your own hair?'], Rushed: ['How long have we got left?', 'Nearly done?', 'My bus goes in ten.'],
  Perfectionist: ['Is that side the same as the other?', 'Can you check that again?', 'Hmm. Keep going.'], Fidgety: ['Sorry, sorry. I’ll sit still.', 'Is that a fly?', 'My leg’s gone to sleep.'], Sleepy: ['Mm? I’m awake.', 'So… relaxing…', 'Five more minutes.'],
};
export const chatter = (p: Personality) => CHAT[p][Math.floor(Math.random() * CHAT[p].length)];
export const OUCH = { short: ['Easy! That’s a bit short.', 'Whoa, not that much off.'], nick: ['Ow!', 'Ah! Careful.'], red: ['That’s starting to sting.'], good: ['Oh, that’s looking good.', 'Now we’re talking.', 'That’s fresh already.'], late: ['I’ve got to go soon.'] };

/** Lights along the mirror for the time of year. */
export function season(d = new Date()): string[] | null { const m = d.getMonth(); return m === 11 ? ['#ff4d4d', '#5dff8a', '#ffd54d', '#6db8ff'] : m === 9 ? ['#ff8c1a', '#a85dff'] : m === 1 && d.getDate() < 16 ? ['#ff6d9e', '#ffd0de'] : null }

export const NEWS = 2;
export const NEWS_TEXT: [string, string][] = [
  ['Undo and zoom', 'Tap ↩ to take back a stroke. Pinch with two fingers to zoom.'], ['Size tips', 'A “Try” button shows the right guard for the spot you’re on.'], ['Colour', 'Brush on seven hair colours from level 7.'], ['Regulars', 'Great cuts bring people back, and they pay more each time.'],
  ['New modes', 'Daily challenge, barber school and Buzz Blitz are in Modes.'], ['Goals and awards', 'Three goals a day and 28 awards, all paying cash.'], ['Style book', '26 styles to master, plus shaved designs.'], ['Make it yours', 'Capes, clipper colours, themes, music, difficulty and left-handed mode.'],
];
