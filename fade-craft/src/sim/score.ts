import type { Score } from '../types';
import { N, U, V, Z, ZONE_NAMES, type Masks } from './head';
const cl = (x: number) => Math.min(1, Math.max(0, x));
export const tolerance = (t: number) => 1.6 + .36 * t;
/** 1 inside a small dead zone, falling to 0 at the tolerance. */
export const lenScore = (l: number, t: number) => { const tol = tolerance(t), e = Math.abs(l - t); return cl(1 - (e - tol * .3) / (tol * .9)) };
export interface ScoreIn { len: Float32Array; density: Float32Array; target: Float32Array; masks: Masks; red: Float32Array; nicks: number; loose: number; productNeeded: boolean; hold: number; /** Share of the asked-for colour that is on, 0 to 1. Undefined when nobody asked. */ dye?: number }
export function scoreCut(s: ScoreIn): Score {
  const { len, target, masks: { hair, stray, zone } } = s, zs = new Float32Array(11), zn = new Float32Array(11);
  let bs = 0, bn = 0, ys = 0, yn = 0, es = 0, en = 0, rs = 0, rn = 0;
  for (let k = 0; k < N; k++) {
    if (hair[k]) {
      const q = lenScore(len[k], target[k]); zs[zone[k]] += q; zn[zone[k]]++;
      if (k + U < N && hair[k + U] === 1 && zone[k] <= Z.Back && zone[k]) {
        const want = target[k + U] - target[k], got = len[k + U] - len[k], off = Math.max(0, Math.abs(got - want) - 1.2);
        if (Math.abs(want) > .02 || target[k] < 3) { bs += cl(1 - off / (2.2 + Math.abs(want))) * (.25 + .75 * q); bn++ }
      }
      const i = k % U; if (i < U / 2) { const m = U - 1 - i + (k - i); if (hair[m]) { const d = Math.abs((len[k] - target[k]) - (len[m] - target[m])), a = Math.max(target[k], target[m]); ys += cl(1 - Math.max(0, d - .8) / (tolerance(a) * 1.3)) * (.3 + .7 * Math.min(q, lenScore(len[m], target[m]))); yn++ } }
    }
    if (stray[k]) { es += len[k] < .35 ? 1 : cl(1 - len[k] / 3); en++ }
    if (s.red[k] > .02) { rs += s.red[k]; rn++ }
  }
  let ls = 0, ln = 0, worst = 0, wv = 2; for (let z = 1; z < 11; z++) if (zn[z] > 4) { const q = zs[z] / zn[z], w = Math.sqrt(zn[z]); ls += q * w; ln += w; if (q < wv) { wv = q; worst = z } }
  const length = ls / (ln || 1), blend = bn ? bs / bn : length, symmetry = yn ? ys / yn : length, lineup = en ? es / en : 1, redness = cl((rn ? rs / rn : 0) * Math.min(1, rn / 160));
  const safety = cl(1 - s.nicks * .16 - redness * .8 - Math.min(.45, s.loose / 160 * .45));
  let total = 100 * (length * .3 + blend * .25 + symmetry * .15 + lineup * .15 + safety * .15);
  if (s.productNeeded) total += s.hold > .35 ? 2 : -7; else if (s.hold > .35) total += 2;
  if (s.dye !== undefined) total += s.dye > .8 ? 2 : -10 * (1 - s.dye);
  const parts: [number, string][] = [[length, `Length is off, mostly around the ${ZONE_NAMES[worst].toLowerCase()}.`], [blend, 'There’s a hard line in the blend.'], [symmetry, 'The two sides don’t match yet.'], [lineup, 'The hairline edges need a clean-up.'], [safety, s.nicks ? 'Nicks on the skin.' : redness > .25 ? 'The skin is red.' : 'Brush off the loose hair.']];
  const low = parts.sort((a, b) => a[0] - b[0])[0];
  return { total: Math.min(100, Math.max(0, total)), length, blend, symmetry, lineup, safety, redness, nicks: s.nicks, loose: s.loose, note: low[0] > .93 ? 'Clean all round.' : s.productNeeded && s.hold <= .35 && low[0] > .85 ? 'They asked for styling product.' : s.dye !== undefined && s.dye <= .8 && low[0] > .8 ? 'They asked for colour on top.' : low[1] };
}
