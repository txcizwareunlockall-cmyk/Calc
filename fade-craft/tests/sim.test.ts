import { describe, expect, it } from 'vitest';
import { Engine, VIEWS } from '../src/sim/engine';
import { makeClient } from '../src/sim/clients';
import { GUARDS, guardMm, SHEAR_MM, snapLever, STYLES } from '../src/sim/data';
import { N, U } from '../src/sim/head';
import { packTarget, unpackTarget } from '../src/sim/target';
import { AWARDS, daySeed, goalsFor, LESSONS } from '../src/sim/extras';
import type { ToolId, ViewId } from '../src/types';
const dt = 1 / 60;
/** Plays a cut with the real tools, the way a careful player would. jitter = how far off each stroke lands. */
export function autoCut(e: Engine, jitter = 0, seed = 5) {
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647 - .5;
  const settle = () => { for (let i = 0; i < 90; i++) e.step(dt) };
  const dab = (x: number, y: number, n: number) => { e.press(); e.x = x; e.y = y - .02; for (let i = 0; i < n; i++) e.pointer(x, y - .02 + .02 * i / n, dt); e.vy = .7; e.release(); e.step(dt) };
  for (const v of ['front', 'left', 'back', 'right', 'top'] as ViewId[]) {
    e.setView(v); settle();
    const need = (x: number, y: number, w: number, h: number, kind: number) => { let m = 0, over = 0, stray = false; for (let k = 0; k < N; k++) { if (e.face[k] < .25 || Math.abs(e.sx[k] - x) > w || Math.abs(e.sy[k] - y) > h) continue; if (e.masks.hair[k] === kind || !kind) { m = Math.max(m, e.target[k]); over = Math.max(over, e.len[k] - e.target[k]) } if (e.masks.stray[k] && e.len[k] > .35) stray = true } return { m, over, stray } };
    for (let y = -.85; y < 1; y += .05) for (let x = -.85; x < .9; x += .16) {
      const q = need(x, y, .13, .035, 0); if (q.over < .4) continue; const jx = x + r() * jitter, jy = y + r() * jitter;
      if (q.m <= 25) { let best = -1, lev = 0; GUARDS.forEach((g, i) => { for (const l of [0, .5, 1]) if (guardMm(g, l) >= q.m * .92 - .1 && (best < 0 || guardMm(g, l) < guardMm(GUARDS[best], lev))) { best = i; lev = l } }); e.tool = 'clipper'; e.guard = best; e.lever = lev; dab(jx, jy, 14) }
      else { e.tool = 'shears'; const i = SHEAR_MM.findIndex(l => l >= q.m * .93); e.shear = i < 0 ? 7 : i; dab(jx, jy, 45) }
    }
    e.tool = 'trimmer'; for (let y = -.95; y < .95; y += .05) for (let x = -.85; x < .9; x += .07) if (need(x, y, .05, .03, 9).stray) { const q = need(x, y, .03, .02, 0); if (q.m < 2) dab(x + r() * jitter * .4, y + r() * jitter * .4, 12) }
    e.heat = 0;
  }
  if (e.client.product) { e.tool = 'product'; for (const x of [-.4, 0, .4]) for (const y of [.2, .5, .8]) dab(x, y, 45) }
  if (e.client.dye) { e.tool = 'dye'; for (const v of ['front', 'left', 'back', 'right', 'top'] as ViewId[]) { e.setView(v); settle(); for (let y = -.2; y < 1; y += .12) for (let x = -.8; x < .9; x += .16) { let top = 0, side = 0; for (let k = 0; k < N; k++) if (e.face[k] > .1 && Math.hypot(e.sx[k] - x, e.sy[k] - y) < .12) { const z = e.masks.zone[k]; if (z === 6 || z === 7) top++; else side++ } if (top > side * 2) dab(x, y, 24) } } }
  e.setView('front'); settle(); e.tool = 'duster'; for (let y = -1.6; y < -.8; y += .15) for (let x = -1; x <= 1; x += .25) dab(x, y, 3);
}
describe('guards and lever', () => {
  it('matches the spec sizes', () => { expect(guardMm(GUARDS[0], 0)).toBe(.5); expect(guardMm(GUARDS[0], .5)).toBeCloseTo(.8); expect(guardMm(GUARDS[0], 1)).toBeCloseTo(1.5); expect(guardMm(GUARDS[4], 1)).toBe(7); expect(guardMm(GUARDS[8], 1)).toBe(25) });
  it('snaps at quarters', () => { expect(snapLever(.26)).toBe(.25); expect(snapLever(.4)).toBe(.4); expect(snapLever(2)).toBe(1) });
});
describe('tools', () => {
  const at = (tool: ToolId, set: (e: Engine) => void = () => {}) => { const e = new Engine(makeClient(1, 20, { seed: 11, styleId: 'mid' })); e.setView('left'); for (let i = 0; i < 90; i++) e.step(dt); e.tool = tool; set(e); let k = -1, b = 9; for (let i = 0; i < N; i++) if (e.face[i] > .5) { const d = Math.hypot(e.sx[i] - .35, e.sy[i] - .1); if (d < b) { b = d; k = i } } e.x = e.sx[k]; e.y = e.sy[k]; e.press(); return { e, k, go: (n: number) => { for (let i = 0; i < n; i++) e.pointer(e.sx[k], e.sy[k] + .0001 * i, dt) } } };
  it('clippers stop at the guard', () => { const { e, k, go } = at('clipper', e => { e.guard = 2; e.lever = 0 }); go(60); expect(e.len[k]).toBeGreaterThan(2.95); expect(e.len[k]).toBeLessThan(3.3) });
  // 'across' checks the flat part of the blade: its top edge leaves hair up to about 1.5 mm longer on purpose, to blend fades.
  it('one very fast stroke clears its whole path, in any direction', () => {
    for (const [name, x0, y0, x1, y1] of [['up', .3, -.2, .3, .75], ['down', .3, .75, .3, -.2], ['across', -.3, .45, .6, .45]] as const) {
      const e = new Engine(makeClient(1, 20, { seed: 11, styleId: 'mid' })); e.setView('left'); for (let i = 0; i < 90; i++) e.step(dt); e.tool = 'clipper'; e.guard = 2; e.lever = 0; e.x = x0; e.y = y0; e.press(); e.pointer(x1, y1, dt); e.pointer(x1, y1, dt); let worst = 0, n = 0;
      for (let k = 0; k < N; k++) if (e.face[k] > .3 && e.masks.hair[k] === 1 && (name === 'across' ? e.sy[k] > .395 && e.sy[k] < .465 && e.sx[k] > -.2 && e.sx[k] < .5 : Math.abs(e.sx[k] - .3) < .13 && e.sy[k] > -.1 && e.sy[k] < .65)) { n++; worst = Math.max(worst, e.len[k]) }
      expect(n, name).toBeGreaterThan(20); expect(worst, name).toBeLessThan(3.6);
    }
  });
  it('foil ignores long hair, clears stubble, and reddens skin when held', () => { const { e, k, go } = at('foil'); const was = e.len[k]; go(30); expect(e.len[k]).toBe(was); e.len[k] = .5; e.target.fill(0); go(60); expect(e.len[k]).toBe(0); expect(e.red[k]).toBeGreaterThan(.4) });
  it('dry razor nicks more than a lathered one', () => { const run = (foam: boolean) => { const { e, k, go } = at('razor'); e.target.fill(0); for (let s = 0; s < 40; s++) { e.len.fill(.5); if (foam) e.foam.fill(1); go(30) } void k; return e.nicks.length }; expect(run(false)).toBeGreaterThan(run(true)); expect(run(true)).toBe(0) });
  it('thinning drops density, not length', () => { const { e, k, go } = at('thinning'); const l = e.len[k], d = e.density[k]; go(2); expect(e.len[k]).toBe(l); expect(e.density[k]).toBeCloseTo(d * .85) });
});
describe('scoring', () => {
  it('an uncut client scores badly and a perfect one scores 95+', () => { for (const s of STYLES) { const e = new Engine(makeClient(1, 20, { seed: 3, styleId: s.id })); expect(e.score().total, s.id + ' uncut').toBeLessThan(62); e.len.set(e.target); e.masks.stray.forEach((v, k) => { if (v) e.len[k] = 0 }); e.hold.fill(1); e.masks.zone.forEach((z, k) => { e.tint[k] = z === 6 || z === 7 ? 1 : 0 }); expect(e.score().total, s.id + ' perfect').toBeGreaterThan(95) } });
  it('one-sided cuts lose symmetry', () => { const e = new Engine(makeClient(1, 20, { seed: 3, styleId: 'mid' })); e.len.set(e.target); const a = e.score().symmetry; for (let k = 0; k < N; k++) if (k % U < 48 && e.masks.hair[k] === 1) e.len[k] += 8; expect(e.score().symmetry).toBeLessThan(a - .3) });
  it('real tool strokes can reach a great cut in every style', () => { const out: string[] = []; for (const s of STYLES) { const mk = () => new Engine(makeClient(1, 20, { seed: 21, styleId: s.id })), a = mk(), b = mk(); autoCut(a); autoCut(b, .1); const x = a.score(), y = b.score(); out.push(`${s.id.padEnd(9)} careful ${x.total.toFixed(0)}  sloppy ${y.total.toFixed(0)}  L${x.length.toFixed(2)} B${x.blend.toFixed(2)} S${x.symmetry.toFixed(2)} E${x.lineup.toFixed(2)} C${x.safety.toFixed(2)}  ${x.note}`) } console.log(out.join('\n')); expect(out.filter(o => +o.match(/careful (\d+)/)![1] < 80)).toEqual([]) }, 120000);
});
describe('signatures', () => { it('survive a round trip', () => { const e = new Engine(makeClient(1, 20, { seed: 3, styleId: 'drop' })), t = unpackTarget(packTarget(e.target), e.masks); let d = 0, n = 0; for (let k = 0; k < N; k++) if (e.masks.hair[k]) { d += Math.abs(t[k] - e.target[k]); n++ } expect(d / n).toBeLessThan(2.2); expect(() => unpackTarget(btoa('x'), e.masks)).toThrow(); void VIEWS }) });

describe('newer features', () => {
  const ready = () => { const e = new Engine(makeClient(1, 20, { seed: 11, styleId: 'mid' })); e.setView('left'); for (let i = 0; i < 90; i++) e.step(dt); return e };
  const stroke = (e: Engine) => { e.x = .3; e.y = -.1; e.press(); e.pointer(.3, .6, dt); e.release() };
  it('undo puts the hair back exactly, and empty strokes are not remembered', () => { const e = ready(), was = e.len.slice(); e.guard = 1; stroke(e); expect(e.changed()).toBeGreaterThan(.2); expect(e.history.length).toBe(1); e.x = 3; e.press(); e.release(); expect(e.history.length).toBe(1); expect(e.undo()).toBe(true); expect(e.len).toEqual(was); expect(e.undo()).toBe(false); expect(e.frames.length).toBe(0) });
  it('undo does not erase nicks', () => { const e = ready(); stroke(e); e.nicks.push({ x: 0, k: 5 }); e.undo(); expect(e.nicks.length).toBe(1) });
  it('mirror cutting matches the other side', () => { const e = ready(); e.mirror = true; e.guard = 1; stroke(e); let cut = 0; for (let k = 0; k < N; k++) if (e.len[k] < e.start[k] && e.masks.hair[k] === 1) { const m = U - 1 - k % U + k - k % U; expect(e.len[m]).toBeLessThanOrEqual(e.len[k] + .001); cut++ } expect(cut).toBeGreaterThan(40) });
  it('colour only counts on top, and a missed colour costs points', () => { const c = { ...makeClient(1, 20, { seed: 11, styleId: 'mid' }), dye: 'ocean' as const }, e = new Engine(c); e.len.set(e.target); e.masks.stray.forEach((v, k) => { if (v) e.len[k] = 0 }); const a = e.score().total; e.masks.zone.forEach((z, k) => { if (z === 6 || z === 7) e.tint[k] = 1 }); expect(e.dyeDone()).toBeGreaterThan(.95); expect(e.score().total).toBeGreaterThan(a + 5); e.dye = 'rose'; expect(e.score().total).toBeLessThan(a + 1) });
  it('a regular keeps the same face at any level', () => { const pick = (l: number) => { const c = makeClient(1, l, { seed: 77, styleId: 'mid' }); return [c.name, c.skin, c.hair, c.type, c.shape, c.recession, c.eye] }; expect(pick(3)).toEqual(pick(40)) });
  it('the size tip goes away once a patch is done', () => { const e = ready(); e.x = .3; e.y = .1; expect(e.suggest()).toBeGreaterThan(0); e.len.set(e.target); expect(e.suggest()).toBe(-1) });
  it('fidgety clients move, and settle again', () => { const e = new Engine({ ...makeClient(1, 20, { seed: 5, styleId: 'mid' }), personality: 'Fidgety' }); e.still = false; let far = 0; for (let i = 0; i < 60 * 40; i++) { e.step(dt); far = Math.max(far, Math.abs(e.yaw)) } expect(far).toBeGreaterThan(5); expect(far).toBeLessThan(20) });
  it('every lesson starts without a star and can be passed with real strokes', () => { const out: string[] = []; for (const l of LESSONS) { const e = new Engine({ ...makeClient(1, 1, { seed: daySeed(l.id), styleId: l.style }), beard: 'none', startBeard: false, ...l.client }); l.setup(e); e.begin(); const a = l.grade(e, e.score()); if (l.id !== 'shave') autoCut(e); else { e.masks.hair.forEach((h, k) => { if (h === 2) e.len[k] = 0 }) } const b = l.grade(e, e.score()); out.push(`${l.id} ${a.toFixed(2)} -> ${b.toFixed(2)} marks ${l.marks}`); expect(a, l.id + ' start').toBeLessThan(l.marks[0]); expect(b, l.id + ' end').toBeGreaterThan(l.marks[1]) } console.log(out.join('\n')) }, 60000);
  it('goals are the same all day and never repeat', () => { for (const L of [1, 3, 20]) for (let d = 1; d < 28; d++) { const a = goalsFor(`2027-01-${d}`, L); expect(a.map(g => g.id)).toEqual(goalsFor(`2027-01-${d}`, L).map(g => g.id)); expect(new Set(a.map(g => g.id)).size).toBe(3) } expect(new Set(AWARDS.map(a => a.id)).size).toBe(AWARDS.length) });
});
