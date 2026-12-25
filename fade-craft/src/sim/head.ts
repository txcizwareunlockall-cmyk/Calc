import type { HeadShape } from '../types';
/** The head is a lathe-like mesh: U columns around, V rows from the neck (0) to the crown (V-1). One vertex = one hair cell. */
export const U = 96, V = 72, N = U * V;
export const MM = 0.0075; // head units per millimetre
export const Z = { None: 0, SideburnL: 1, SideburnR: 2, TempleL: 3, TempleR: 4, Back: 5, Crown: 6, Top: 7, Beard: 8, Mustache: 9, Jaw: 10 } as const;
export const ZONE_NAMES = ['', 'Left sideburn', 'Right sideburn', 'Left fade', 'Right fade', 'Back', 'Crown', 'Top', 'Beard', 'Mustache', 'Jawline'];

// y, half width, front depth, back depth
const CTRL = [
  [-1.42, .44, .36, .50], [-1.2, .36, .30, .44], [-.98, .335, .31, .42], [-.83, .35, .40, .42], [-.73, .43, .63, .43], [-.6, .53, .71, .47], [-.4, .63, .735, .60],
  [-.2, .68, .745, .75], [0, .71, .75, .85], [.25, .715, .765, .90], [.48, .675, .74, .865], [.68, .58, .645, .75], [.84, .44, .49, .57], [.945, .27, .30, .34], [.99, .12, .13, .15], [1, .012, .012, .012],
];
const cat = (a: number, b: number, c: number, d: number, t: number) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const ROWS = (() => {
  const fine: number[][] = [];
  for (let k = 0; k < CTRL.length - 1; k++) for (let s = 0; s < 40; s++) {
    const p = [CTRL[Math.max(0, k - 1)], CTRL[k], CTRL[k + 1], CTRL[Math.min(CTRL.length - 1, k + 2)]];
    fine.push([0, 1, 2, 3].map(c => c ? Math.max(.01, cat(p[0][c], p[1][c], p[2][c], p[3][c], s / 40)) : p[1][0] + (p[2][0] - p[1][0]) * s / 40));
  }
  fine.push(CTRL[CTRL.length - 1]);
  const arc = [0];
  for (let i = 1; i < fine.length; i++) arc.push(arc[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const rows: number[][] = []; let k = 0;
  for (let j = 0; j < V; j++) {
    const want = arc[arc.length - 1] * j / (V - 1);
    while (k < arc.length - 2 && arc[k + 1] < want) k++;
    const t = (want - arc[k]) / (arc[k + 1] - arc[k] || 1);
    rows.push(fine[k].map((v, c) => v + (fine[k + 1][c] - v) * t));
  }
  return rows;
})();
export const rowYs = Float32Array.from(ROWS, r => r[0]);
export const thetaOf = (i: number) => (i + .5) / U * 360 - 180;
/** Fractional row for a height; heights rise with rows. */
export function rowOf(y: number) { let j = 0; while (j < V - 2 && rowYs[j + 1] < y) j++; return j + Math.min(1, Math.max(0, (y - rowYs[j]) / (rowYs[j + 1] - rowYs[j]))) }
const g = (x: number, s: number) => { const q = x / s; return Math.exp(-q * q) };

export interface Geo { x: Float32Array; y: Float32Array; z: Float32Array; nx: Float32Array; ny: Float32Array; nz: Float32Array; shape: HeadShape }
export function buildGeo(shape: HeadShape): Geo {
  const G = { x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), nx: new Float32Array(N), ny: new Float32Array(N), nz: new Float32Array(N), shape };
  for (let j = 0; j < V; j++) {
    const [y, w, f, b] = ROWS[j], jaw = y < -.3 && y > -.85 ? 1 + (shape.jaw - 1) * Math.min(1, (-.3 - y) / .3) : 1;
    for (let i = 0; i < U; i++) {
      const th = thetaOf(i), r = th * Math.PI / 180, a = Math.abs(th), c = Math.cos(r), s = Math.sin(r);
      const sq = 1 / Math.pow(Math.abs(c) ** 2.25 + Math.abs(s) ** 2.25, 1 / 2.25);
      const k = i + j * U; let d = 0;
      if (a < 60) {
        const nose = y > -.32 && y < .1 ? (y > -.2 ? .06 + .17 * Math.pow((.1 - y) / .3, 1.4) : .23 * Math.max(0, 1 - (-.2 - y) / .1)) * shape.nose : 0;
        d += nose * g(th, 7.5) + .05 * g(th, 12) * g(y + .21, .06);
        d -= .055 * g(a - 22, 9) * g(y - .0, .085);
        d += .03 * g(a - 20, 16) * g(y - .14, .06) + .035 * g(th, 11) * g(y + .41, .055) - .02 * g(th, 14) * g(y + .5, .04) + .05 * g(th, 14) * g(y + .64, .07) + .02 * g(a - 42, 12) * g(y + .12, .1);
      }
      G.x[k] = w * shape.width * jaw * s * sq; G.y[k] = y; G.z[k] = (c > 0 ? f : b) * c * sq + d + (y > -.8 ? .02 : -.03);
    }
  }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
    const k = i + j * U, l = (i + U - 1) % U + j * U, r = (i + 1) % U + j * U, dn = i + Math.max(0, j - 1) * U, up = i + Math.min(V - 1, j + 1) * U;
    const ax = G.x[r] - G.x[l], ay = G.y[r] - G.y[l], az = G.z[r] - G.z[l], bx = G.x[up] - G.x[dn], by = G.y[up] - G.y[dn], bz = G.z[up] - G.z[dn];
    let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; nx = -nx; ny = -ny; nz = -nz;
    if (j > V - 3) { nx = 0; ny = 1; nz = 0 }
    const m = Math.hypot(nx, ny, nz) || 1, flip = nx * G.x[k] + nz * G.z[k] + (j > V - 14 ? ny : 0) < 0 ? -1 : 1;
    G.nx[k] = nx / m * flip; G.ny[k] = ny / m * flip; G.nz[k] = nz / m * flip;
  }
  return G;
}

/** Points on the surface by angle and height, for painting eyes, brows and guide lines. */
export function surface(G: Geo, th: number, y: number, lift = 0): [number, number, number, number, number, number] {
  const fi = (th + 180) / 360 * U - .5, i0 = Math.floor(fi), t = fi - i0, a = ((i0 % U) + U) % U, b = (a + 1) % U, fj = rowOf(y), j0 = Math.min(V - 2, Math.floor(fj)), s = fj - j0;
  const q = (A: Float32Array) => (A[a + j0 * U] * (1 - t) + A[b + j0 * U] * t) * (1 - s) + (A[a + (j0 + 1) * U] * (1 - t) + A[b + (j0 + 1) * U] * t) * s;
  const nx = q(G.nx), ny = q(G.ny), nz = q(G.nz);
  return [q(G.x) + nx * lift, q(G.y) + ny * lift, q(G.z) + nz * lift, nx, ny, nz];
}

const HL: [number, number][] = [[0, .585], [20, .6], [38, .6], [50, .47], [62, .3], [67, .08], [70, -.27], [81, -.29], [85, .06], [90, .2], [102, .21], [110, .08], [118, -.34], [130, -.57], [180, -.61]];
const lerpT = (T: [number, number][], a: number) => { for (let k = 1; k < T.length; k++) if (a <= T[k][0]) { const [x0, y0] = T[k - 1], [x1, y1] = T[k]; return y0 + (y1 - y0) * (a - x0) / (x1 - x0) } return T[T.length - 1][1] };
export const hairline = (a: number, rec: number) => lerpT(HL, a) + rec * g(a - 33, 13) * .22;
const beardTop = (a: number) => a < 13 ? -.47 : a < 17 ? -.36 : lerpT([[17, -.33], [30, -.33], [50, -.27], [80, -.15]], a);
const beardLow = (a: number) => lerpT([[0, -.79], [30, -.77], [55, -.66], [80, -.46]], a);
export interface Masks { hair: Uint8Array; stray: Uint8Array; zone: Uint8Array }
/** hair: 1 scalp, 2 facial. stray: 1/2 = fuzz just outside the scalp or beard line that a line-up should remove. */
export function buildMasks(rec: number): Masks {
  const hair = new Uint8Array(N), stray = new Uint8Array(N), zone = new Uint8Array(N);
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
    const th = thetaOf(i), a = Math.abs(th), y = rowYs[j], k = i + j * U, left = th > 0;
    const beard = (a < 82 && y < beardTop(a) && y > beardLow(a)) || (a < 17 && y < -.285 && y > -.36);
    if (y > hairline(a, rec)) {
      hair[k] = 1;
      zone[k] = y > .66 ? (a > 105 ? Z.Crown : Z.Top) : a < 86 && y < .08 ? (left ? Z.SideburnL : Z.SideburnR) : a > 125 ? Z.Back : (left ? Z.TempleL : Z.TempleR);
    } else if (beard) { hair[k] = 2; zone[k] = a < 17 && y > -.37 ? Z.Mustache : y < beardLow(a) + .14 ? Z.Jaw : Z.Beard }
  }
  for (let j = 1; j < V - 1; j++) for (let i = 0; i < U; i++) {
    const k = i + j * U; if (hair[k]) continue;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2]]) {
      const jj = j + dj; if (jj < 0 || jj >= V) continue;
      const h = hair[(i + di + U) % U + jj * U]; if (h) { stray[k] = h; break }
    }
  }
  return { hair, stray, zone };
}
