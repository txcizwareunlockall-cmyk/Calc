import type { BeardGoal, StyleSpec } from '../types';
import { N, U, V, rowYs, thetaOf, type Masks } from './head';
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
const BULK = { none: 0, low: .2, mid: .4, high: .58 };
/** 0 at the bald line, 1 where the bulk starts. */
export function fadeT(s: StyleSpec, th: number, y: number) {
  const a = Math.abs(th); if (s.height === 'none') return 1;
  const bulk = BULK[s.height];
  if (s.shape === 'burst') { const d = Math.hypot((a - 95) / 85, (y - .02) * .95); return a > 140 ? 1 : Math.min(1, Math.max(0, (d - (.13 + bulk * .25)) / .33)) }
  if (s.shape === 'taper') {
    const reach = { low: .3, mid: .42, high: .55, none: 1 }[s.height];
    if (a < 92) return Math.min(1, Math.max(0, (y + .3) / reach)); if (a > 112) return Math.min(1, Math.max(0, (y + .62) / reach));
    return Math.min(1, Math.max(0, (y - .1) / .2));
  }
  const dip = s.shape === 'drop' ? .34 * ss(95, 150, a) : 0;
  return Math.min(1, Math.max(0, (y + dip - (bulk - .42)) / .42));
}
/** The finished haircut as a length for every cell. */
export function buildTarget(s: StyleSpec, beard: BeardGoal, m: Masks): Float32Array {
  const T = new Float32Array(N);
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
    const k = i + j * U, h = m.hair[k]; if (!h) continue;
    const th = thetaOf(i), a = Math.abs(th), y = rowYs[j];
    if (h === 2) { const wasLow = beard === 'shave' || beard === 'none' ? 0 : beard === 'stubble' ? 3 : 8; T[k] = wasLow; continue }
    const t = fadeT(s, th, y); let v = s.baseMm + (s.sideMm - s.baseMm) * Math.pow(t, 1.25);
    if (s.backMm) v += (s.backMm - v) * ss(122, 150, a) * (1 - ss(.5, .8, y));
    const top = a > 105 ? s.crownMm + (s.topMm - s.crownMm) * ss(.8, .97, y) : s.topMm + (s.fringeMm - s.topMm) * ss(60, 35, a) * (1 - ss(.72, .9, y));
    v += (top - v) * ss(.5, .78, y + (a < 50 ? .3 : 0));
    // A hawk keeps its length along the middle and drops away over the sides of the top.
    if (s.hawk && y > .5) v += (Math.min(v, s.sideMm + 6) - v) * ss(26, 58, Math.min(a, 180 - a)) * (1 - ss(.9, .985, y));
    if (s.design && th > 58 && th < 116) { const q = .3 + (th - 58) * .0028, on = (at: number) => Math.abs(y - at) < .026; if (s.design === 'line' ? on(q) : s.design === 'double' ? on(q - .07) || on(q + .1) : on(q - .06 + .13 * Math.abs(((th - 58) / 14.5) % 2 - 1))) v = 0 }
    T[k] = v;
  }
  return T;
}
const Q = 2;
/** Signature looks are saved at half resolution, so their share codes stay short. */
export function packTarget(L: Float32Array) { let s = ''; for (let j = 0; j < V; j += Q) for (let i = 0; i < U; i += Q) s += String.fromCharCode(Math.min(255, Math.round(Math.sqrt(Math.max(0, L[i + j * U])) * 22))); return btoa(s) }
export function unpackTarget(code: string, m: Masks) {
  const s = atob(code), W = U / Q, H = V / Q; if (s.length !== W * H) throw new Error('That code isn’t a Fade Craft style.');
  const T = new Float32Array(N), at = (i: number, j: number) => (s.charCodeAt((i + W) % W + Math.min(H - 1, Math.max(0, j)) * W) / 22) ** 2;
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const k = i + j * U; if (!m.hair[k]) continue; const x = i / Q, y = j / Q, i0 = Math.floor(x), j0 = Math.floor(y), a = x - i0, b = y - j0; T[k] = (at(i0, j0) * (1 - a) + at(i0 + 1, j0) * a) * (1 - b) + (at(i0, j0 + 1) * (1 - a) + at(i0 + 1, j0 + 1) * a) * b }
  return T;
}
