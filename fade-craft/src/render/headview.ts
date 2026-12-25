import type { Client } from '../types';
import { MM, N, U, V, surface, type Geo, type Masks } from '../sim/head';
import { lenScore } from '../sim/score';
export interface HairState { len: Float32Array; density: Float32Array; angle?: Float32Array; wet?: Float32Array; hold?: Float32Array; red?: Float32Array; foam?: Float32Array; lift?: Float32Array; tint?: Float32Array; /** Colour of the dye, when there is any on. */ dyeRgb?: [number, number, number] }
const HW = 1.02, UP = 1.32, DN = 1.46;
const hash = (a: number, b: number) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 };
const HK = (() => { const a = new Float32Array(N * 4); for (let i = 0; i < a.length; i++) a[i] = hash(i, 91); return a })();

/** A small software renderer: turns the head mesh into per-pixel scalp coordinates, then shades skin and stubble from the live hair data. */
export class HeadView {
  canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; img: ImageData; W: number; H: number; cx: number; cy: number;
  cu: Float32Array; cv: Float32Array; li: Float32Array; zb: Float32Array; ty: Uint8Array; cov = new Float32Array(N); long = new Float32Array(N);
  private c = 1; private s = 0; private cp = 1; private sp = 0; vx = new Float32Array(N); vy = new Float32Array(N); vz = new Float32Array(N); vl = new Float32Array(N); vf = new Float32Array(N);
  constructor(public geo: Geo, public S: number) {
    this.W = Math.ceil(HW * 2 * S); this.H = Math.ceil((UP + DN) * S); this.cx = this.W / 2; this.cy = UP * S;
    this.canvas = document.createElement('canvas'); this.canvas.width = this.W; this.canvas.height = this.H; this.ctx = this.canvas.getContext('2d')!; this.img = this.ctx.createImageData(this.W, this.H);
    const n = this.W * this.H; this.cu = new Float32Array(n); this.cv = new Float32Array(n); this.li = new Float32Array(n); this.zb = new Float32Array(n); this.ty = new Uint8Array(n);
  }
  pt(x: number, y: number, z: number): [number, number, number] { const z0 = x * this.s + z * this.c; return [x * this.c - z * this.s, y * this.cp - z0 * this.sp, z0 * this.cp + y * this.sp] }
  pose(yaw: number, pitch: number) {
    const a = yaw * Math.PI / 180, p = pitch * Math.PI / 180; this.c = Math.cos(a); this.s = Math.sin(a); this.cp = Math.cos(p); this.sp = Math.sin(p);
    const G = this.geo, S = this.S; this.zb.fill(-9); this.ty.fill(0);
    const light = (x: number, y: number, z: number) => Math.min(1.12, .4 + .66 * Math.max(0, x * -.36 + y * .5 + z * .79) + .1 * Math.max(0, x * .8 + z * .1));
    for (let k = 0; k < N; k++) { const [x, y, z] = this.pt(G.x[k], G.y[k], G.z[k]), [nx, ny, nz] = this.pt(G.nx[k], G.ny[k], G.nz[k]); this.vx[k] = this.cx + x * S; this.vy[k] = this.cy - y * S; this.vz[k] = z; this.vf[k] = nz; this.vl[k] = light(nx, ny, nz) * (G.y[k] < -.78 ? .8 : 1) }
    const X = this.vx, Y = this.vy, Zz = this.vz, L = this.vl;
    for (let j = 0; j < V - 1; j++) for (let i = 0; i < U; i++) {
      const i2 = (i + 1) % U, a0 = i + j * U, b0 = i2 + j * U, c0 = i + (j + 1) * U, d0 = i2 + (j + 1) * U; if (Math.max(this.vf[a0], this.vf[b0], this.vf[c0], this.vf[d0]) < -.15) continue;
      this.tri(X[a0], Y[a0], Zz[a0], i, j, L[a0], X[b0], Y[b0], Zz[b0], i + 1, j, L[b0], X[c0], Y[c0], Zz[c0], i, j + 1, L[c0], 1); this.tri(X[b0], Y[b0], Zz[b0], i + 1, j, L[b0], X[d0], Y[d0], Zz[d0], i + 1, j + 1, L[d0], X[c0], Y[c0], Zz[c0], i, j + 1, L[c0], 1);
    }
    for (const side of [-1, 1]) this.ear(side, light);
  }
  private ear(side: number, light: (x: number, y: number, z: number) => number) {
    const S = this.S, e = this.geo.shape.ear, A = 18, B = 9, P: number[][] = [], ox = side * .69 * this.geo.shape.width;
    for (let b = 0; b <= B; b++) for (let a = 0; a <= A; a++) {
      const t = a / A * Math.PI * 2, r = b / B, st = Math.sin(t), ct = Math.cos(t), taper = 1 - .32 * Math.max(0, -st), hh = .175 * e, dd = .1 * e;
      const ly = st * r * hh, lz = -ct * r * dd * taper, bulge = Math.sqrt(Math.max(0, 1 - r * r)) * .035 + .05 + (-lz) * .45, conch = Math.exp(-(((r - .42) / .26) ** 2)) * (ct > -.9 ? 1 : .4);
      const x = ox + side * bulge, y = -.03 + ly, z = -.05 + lz, n = [side * .8, st * r * .6, -ct * r * .7], m = Math.hypot(...n), q = this.pt(n[0] / m, n[1] / m, n[2] / m), p = this.pt(x, y, z);
      P.push([this.cx + p[0] * S, this.cy - p[1] * S, p[2], (light(q[0], q[1], q[2]) * (1 - conch * .3)) * (r > .85 ? 1.04 : 1), q[2]]);
    }
    for (let b = 0; b < B; b++) for (let a = 0; a < A; a++) { const k = a + b * (A + 1), q = [P[k], P[k + 1], P[k + A + 1], P[k + A + 2]]; for (const [m, n, o] of [[0, 1, 2], [1, 3, 2]]) this.tri(q[m][0], q[m][1], q[m][2], 0, 0, q[m][3], q[n][0], q[n][1], q[n][2], 0, 0, q[n][3], q[o][0], q[o][1], q[o][2], 0, 0, q[o][3], 2) }
  }
  private tri(x0: number, y0: number, z0: number, u0: number, v0: number, l0: number, x1: number, y1: number, z1: number, u1: number, v1: number, l1: number, x2: number, y2: number, z2: number, u2: number, v2: number, l2: number, type: number) {
    const ar = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(ar) < 1e-6) return;
    const xa = Math.max(0, Math.floor(Math.min(x0, x1, x2))), xb = Math.min(this.W - 1, Math.ceil(Math.max(x0, x1, x2))), ya = Math.max(0, Math.floor(Math.min(y0, y1, y2))), yb = Math.min(this.H - 1, Math.ceil(Math.max(y0, y1, y2))), q = 1 / ar, e = -.002;
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      const b = ((x - x0) * (y2 - y0) - (x2 - x0) * (y - y0)) * q, c = ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0)) * q, a = 1 - b - c; if (a < e || b < e || c < e) continue;
      const p = x + y * this.W, z = a * z0 + b * z1 + c * z2; if (z <= this.zb[p]) continue; this.zb[p] = z; this.cu[p] = a * u0 + b * u1 + c * u2; this.cv[p] = a * v0 + b * v1 + c * v2; this.li[p] = a * l0 + b * l1 + c * l2; this.ty[p] = type;
    }
  }
  /** Skin, stubble, foam and redness, straight from the hair arrays. heat paints too-long red and too-short blue. */
  shade(h: HairState, cl: Pick<Client, 'skin' | 'hair' | 'highlight' | 'type'>, heat?: { target: Float32Array; masks: Masks }, box?: [number, number, number, number] | null) {
    const xa = box ? Math.max(0, Math.floor(this.cx + box[0] * this.S)) : 0, xb = box ? Math.min(this.W, Math.ceil(this.cx + box[1] * this.S)) : this.W, ya = box ? Math.max(0, Math.floor(this.cy - box[3] * this.S)) : 0, yb = box ? Math.min(this.H, Math.ceil(this.cy - box[2] * this.S)) : this.H; if (xb <= xa || yb <= ya) return;
    const { cov, long } = this, [sr, sg, sb] = cl.skin, [ha, hb0, hc] = cl.hair, tint = h.dyeRgb ? h.tint : undefined, dy = h.dyeRgb ?? cl.hair, [er, eg, eb] = cl.highlight, D = this.img.data, dark = sr < 150 ? .72 : 1;
    for (let k = 0; k < N; k++) { const l = h.len[k]; cov[k] = l < .05 ? 0 : h.density[k] * (1 - Math.exp(-(l + .15) / 1.9)); long[k] = Math.min(1, l / 22) }
    const err = heat ? new Float32Array(N) : null; if (heat && err) for (let k = 0; k < N; k++) err[k] = heat.masks.hair[k] ? (1 - lenScore(h.len[k], heat.target[k])) * (h.len[k] > heat.target[k] ? 1 : -1) : heat.masks.stray[k] && h.len[k] > .35 ? .7 : 0;
    const red = h.red, foam = h.foam, wet = h.wet, coil = cl.type > 2 ? 4 : 7;
    for (let yy = ya; yy < yb; yy++) for (let p = xa + yy * this.W, end = xb + yy * this.W, o = p * 4; p < end; p++, o += 4) {
      const t = this.ty[p]; if (!t) { D[o + 3] = 0; continue } const l = this.li[p]; let r = sr * l, g = sg * l * (.94 + .06 * l), b = sb * l * (.9 + .1 * l);
      if (t === 1) {
        const fu = this.cu[p], fv = this.cv[p], i0 = fu | 0, j0 = Math.min(V - 2, fv | 0), a = fu - i0, c = fv - j0, i1 = (i0 + 1) % U, i = i0 % U, k0 = i + j0 * U, k1 = i1 + j0 * U, k2 = k0 + U, k3 = k1 + U, w0 = (1 - a) * (1 - c), w1 = a * (1 - c), w2 = (1 - a) * c, w3 = a * c;
        const q = cov[k0] * w0 + cov[k1] * w1 + cov[k2] * w2 + cov[k3] * w3;
        if (red) { const e = red[k0] * w0 + red[k1] * w1 + red[k2] * w2 + red[k3] * w3; if (e > .01) { r += (Math.min(255, r * 1.12 + 26) - r) * e; g *= 1 - .36 * e * dark; b *= 1 - .32 * e * dark } }
        if (q > .004) {
          let hr = ha, hg = hb0, hb = hc; if (tint) { const w = tint[k0] * w0 + tint[k1] * w1 + tint[k2] * w2 + tint[k3] * w3; if (w > .01) { hr += (dy[0] - hr) * w; hg += (dy[1] - hg) * w; hb += (dy[2] - hb) * w } }
          const n = hash((fu * coil) | 0, (fv * 9) | 0), n2 = hash((fu * coil * 1.7) | 0, (fv * 3) | 0), lg = long[k0] * w0 + long[k1] * w1 + long[k2] * w2 + long[k3] * w3, m = Math.min(1, Math.max(0, q + (n - .5) * 1.5 * q * (1 - q))), sh = l * (.62 + .5 * n2) * (1 - .42 * lg), hi = Math.max(0, l - .78) * (1 - lg) * (wet && wet[k0] > .4 ? 1.6 : .8) * n2;
          r += (hr * sh + er * hi - r) * m; g += (hg * sh + eg * hi - g) * m; b += (hb * sh + eb * hi - b) * m;
        }
        if (foam) { const f = foam[k0] * w0 + foam[k1] * w1 + foam[k2] * w2 + foam[k3] * w3; if (f > .02) { const n = .9 + .1 * hash((fu * 3) | 0, (fv * 3) | 0), m = Math.min(1, f * 1.5); r += (250 * n * (.6 + .4 * l) - r) * m; g += (250 * n * (.6 + .4 * l) - g) * m; b += (248 * n * (.62 + .4 * l) - b) * m } }
        if (err) { const e = err[k0] * w0 + err[k1] * w1 + err[k2] * w2 + err[k3] * w3, m = Math.min(.75, Math.abs(e)); if (m > .05) { r += ((e > 0 ? 230 : 50) - r) * m; g += ((e > 0 ? 60 : 120) - g) * m; b += ((e > 0 ? 50 : 235) - b) * m } }
      }
      D[o] = r; D[o + 1] = g; D[o + 2] = b; D[o + 3] = 255;
    }
    this.ctx.putImageData(this.img, 0, 0, xa, ya, xb - xa, yb - ya);
  }
  /** Longer hair as clustered strokes from the scalp. back = the part behind the head, drawn first. */
  strands(ctx: CanvasRenderingContext2D, ox: number, oy: number, k: number, h: HairState, cl: Pick<Client, 'hair' | 'highlight' | 'type'>, back: boolean, quality = 1) {
    const G = this.geo, SH = 5, DB = 7, paths: (Path2D | undefined)[] = [], type = cl.type, per = quality > .8 ? 2 : 1;
    for (let c = back ? U * 18 : 0; c < N; c++) {
      const len = h.len[c]; if (len < 3.5 || h.density[c] < .1) continue; const f = this.vf[c]; if (back ? f > -.1 || f < -.8 || len < 12 : f < -.1) continue;
      const rad = Math.hypot(G.x[c], G.z[c]); 
      for (let s = 0; s < per; s++) {
        const h0 = HK[c * 4 + s], h1 = HK[c * 4 + 2 + s]; if (h0 > Math.min(1, rad / .42 + .12) * h.density[c] * (quality < .5 ? .6 : 1)) continue;
        const i = c % U, j = (c / U) | 0, r = (i + 1) % U + j * U, u = Math.min(V - 1, j + 1) * U + i, d = Math.max(0, j - 1) * U + i;
        let ux = G.x[u] - G.x[d], uy = G.y[u] - G.y[d], uz = G.z[u] - G.z[d], tx = G.x[r] - G.x[c], ty = G.y[r] - G.y[c], tz = G.z[r] - G.z[c]; const um = Math.hypot(ux, uy, uz) || 1, tm = Math.hypot(tx, ty, tz) || 1;
        const an = (h.angle ? h.angle[c] : Math.PI) + (h1 - .5) * .7, ca = Math.cos(an), sa = Math.sin(an), dx = ux / um * ca + tx / tm * sa, dy = uy / um * ca + ty / tm * sa, dz = uz / um * ca + tz / tm * sa;
        const wet = h.wet ? h.wet[c] : 0, L = len * MM * (.85 + h1 * .3) * (type === 4 ? .62 : type === 3 ? .8 : 1), up = Math.min(1, (len < 9 ? .75 : type === 4 ? .95 : type === 3 ? .72 : type === 2 ? .42 : .32) + (h.lift ? h.lift[c] * .3 : 0) + (ca > .5 ? .22 : 0)) * (1 - wet * .55), la = 1 - up * .75;
        const nx = G.nx[c], ny = G.ny[c], nz = G.nz[c], X = G.x[c] + (tx * (h0 - .5)), Y = G.y[c] + uy * (h1 - .5) * .5, Q = G.z[c] + (tz * (h0 - .5)), sag = L * L * .55 * (1 - up);
        const p0 = this.pt(X, Y, Q), p1 = this.pt(X + nx * L * up * .55 + dx * L * la * .45, Y + ny * L * up * .55 + dy * L * la * .45, Q + nz * L * up * .55 + dz * L * la * .45), p2 = this.pt(X + nx * L * up * .75 + dx * L * la, Y + ny * L * up * .75 + dy * L * la - sag, Q + nz * L * up * .75 + dz * L * la);
        const li = this.vl[c], shade = Math.min(SH - 1, Math.max(0, Math.floor((li - .42) * 5 + (h1 - .5) * 2.6 + (h.hold ? h.hold[c] : 0) * h0 * 2 + (wet > .4 ? (h0 > .7 ? 2 : -1.2) : 0)))), db = Math.min(DB - 1, Math.max(0, Math.floor((p2[2] * .5 + p0[2] * .5 + .95) / 1.9 * DB))), key = (db * 2 + (h.dyeRgb && h.tint && h.tint[c] > .12 + h0 * .55 ? 1 : 0)) * SH + shade, P = paths[key] ??= new Path2D();
        const x0 = ox + p0[0] * k, y0 = oy - p0[1] * k, x1 = ox + p1[0] * k, y1 = oy - p1[1] * k, x2 = ox + p2[0] * k, y2 = oy - p2[1] * k;
        if (type === 1 || len < 8) { P.moveTo(x0, y0); P.quadraticCurveTo(x1, y1, x2, y2) }
        else if (type === 4) { const n = Math.max(1, Math.min(4, Math.round(len / 9))), R = k * (.015 + h0 * .008); for (let q = 1; q <= n; q++) { const t = q / n, x = x0 + (x2 - x0) * t + (HK[(c * 4 + q) % HK.length] - .5) * R * 3, y = y0 + (y2 - y0) * t + (HK[(c * 4 + q + 9) % HK.length] - .5) * R * 3; P.moveTo(x + R, y); P.arc(x, y, R, 0, 5) } }
        else { const n = type === 3 ? 9 : 6, amp = k * (type === 3 ? .026 : .013) * (1 - wet * .6), m = Math.hypot(x2 - x0, y2 - y0) || 1, px = -(y2 - y0) / m, py = (x2 - x0) / m, fr = type === 3 ? len / 5 : len / 13; P.moveTo(x0, y0); for (let q = 1; q <= n; q++) { const t = q / n, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), e = t * t, w = Math.sin(t * fr + h0 * 6) * amp * Math.min(1, t * 3); P.lineTo(a * x0 + b * x1 + e * x2 + px * w, a * y0 + b * y1 + e * y2 + py * w) } }
      }
    }
    ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = Math.max(.7, k * (type === 4 ? .011 : type === 3 ? .014 : .0125) * (per === 1 ? 1.7 : 1));
    const own = [cl.hair, cl.highlight], dr = h.dyeRgb ?? cl.hair, dyed = [dr, dr.map(v => Math.min(255, v * 1.3 + 30))]; for (let q = 0; q < SH * DB * 2; q++) { const P = paths[q]; if (!P) continue; const s = q % SH, t = s / (SH - 1), m = back ? .5 : 1, [H, I] = Math.floor(q / SH) % 2 ? dyed : own; ctx.strokeStyle = `rgb(${[0, 1, 2].map(i => Math.round((H[i] * (.55 + t * .6) + (I[i] - H[i]) * t * t * .75) * m)).join(',')})`; ctx.stroke(P) }
    ctx.restore();
  }
  /** Eyes, brows and mouth painted on the surface so they turn with the head. */
  features(ctx: CanvasRenderingContext2D, ox: number, oy: number, k: number, cl: Pick<Client, 'skin' | 'hair' | 'eye'>, mood: number, blink: number) {
    const G = this.geo, on = (th: number, y: number, lift = .004) => { const s = surface(G, th, y, lift), p = this.pt(s[0], s[1], s[2]), n = this.pt(s[3], s[4], s[5]); return [ox + p[0] * k, oy - p[1] * k, n[2]] }, poly = (pts: number[][], close = true) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); if (close) ctx.closePath() };
    const sk = (m: number, a = 1) => `rgba(${cl.skin.map((c, i) => Math.round(c * m * (i ? .93 : 1))).join(',')},${a})`, darkSkin = cl.skin[0] < 150;
    for (const s of [-1, 1]) {
      const c = on(s * 22, 0); if (c[2] < .12) continue; const open = .036 * (1 - blink), E: number[][] = [], T: number[][] = [];
      for (let q = 0; q <= 16; q++) { const t = q / 16 * Math.PI * 2; E.push(on(s * 22 + Math.cos(t) * 8.4, .002 + Math.sin(t) * (Math.sin(t) > 0 ? open : open * .72))) } for (let q = 0; q <= 8; q++) { const t = Math.PI * q / 8; T.push(on(s * 22 + Math.cos(t) * 8.9, .002 + Math.sin(t) * open * 1.08 + .003)) }
      ctx.save(); poly(E); ctx.fillStyle = '#f3efe9'; ctx.fill(); ctx.clip(); const i = on(s * 21.5, .002), R = k * .034; ctx.fillStyle = cl.eye; ctx.beginPath(); ctx.ellipse(i[0], i[1], R * Math.max(.35, c[2]), R, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#120d0b'; ctx.beginPath(); ctx.ellipse(i[0], i[1], R * .5 * Math.max(.35, c[2]), R * .5, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(i[0] - R * .35, i[1] - R * .4, R * .22, 0, 7); ctx.fill(); ctx.restore();
      poly(T, false); ctx.strokeStyle = '#1d1411'; ctx.lineWidth = k * .013; ctx.lineCap = 'round'; ctx.stroke(); poly([[13, .058], [18, .068], [24, .068], [30, .052]].map(([a, y]) => on(s * a, y)), false); ctx.strokeStyle = sk(.62, .5); ctx.lineWidth = k * .008; ctx.stroke();
      const up = [[10, .118 - mood * .012], [17, .142], [25, .15], [34, .118]], dn = [[34, .112], [25, .124], [17, .115], [10, .092 - mood * .012]]; poly([...up, ...dn].map(([a, y]) => on(s * a, y, .008))); ctx.fillStyle = `rgba(${cl.hair.map(c => Math.round(c * .8)).join(',')},.92)`; ctx.fill();
    }
    const n = on(0, -.25); if (n[2] > -.2) for (const s of [-1, 1]) { const q = on(s * 5.5, -.245); if (q[2] < .02 && n[2] < .5) continue; ctx.fillStyle = sk(.38, .75); ctx.beginPath(); ctx.ellipse(q[0], q[1], k * .021 * Math.max(.4, Math.abs(q[2])), k * .011, 0, 0, 7); ctx.fill() }
    const line = (y: (t: number) => number, w: number) => { const o: number[][] = []; for (let q = 0; q <= 12; q++) { const t = q / 6 - 1, p = on(t * w, y(t)); if (p[2] > .05) o.push(p) } return o };
    const up = line(t => -.376 + .008 * Math.cos(t * 9) * (1 - Math.abs(t)) - .034 * t * t * (1 - mood * .5), 12.5), mid = line(t => -.408 + mood * .03 * t * t, 13), low = line(t => -.452 + .05 * t * t, 11);
    if (mid.length > 2) { const lip = darkSkin ? sk(.72, .9) : `rgba(${Math.round(cl.skin[0] * .8)},${Math.round(cl.skin[1] * .58)},${Math.round(cl.skin[2] * .58)},.85)`; if (up.length > 2) { poly([...up, ...mid.slice().reverse()]); ctx.fillStyle = lip; ctx.fill() } if (low.length > 2) { poly([...mid, ...low.slice().reverse()]); ctx.fillStyle = lip; ctx.globalAlpha = .82; ctx.fill(); ctx.globalAlpha = 1 } poly(mid, false); ctx.strokeStyle = sk(.34, .9); ctx.lineWidth = k * .009; ctx.lineCap = 'round'; ctx.stroke() }
  }
}
