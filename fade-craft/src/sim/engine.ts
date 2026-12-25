import type { BladeId, Client, DyeId, HairCell, ProductId, Score, ToolId, ViewId } from '../types';
import { buildGeo, buildMasks, N, thetaOf, U, V, rowYs, type Geo, type Masks } from './head';
import { DYE, GUARDS, guardMm, SHEAR_MM, TOOL } from './data';
import { rng } from './clients';
import { buildTarget } from './target';
import { scoreCut, tolerance } from './score';

export const VIEWS: Record<ViewId, { yaw: number; pitch: number }> = { front: { yaw: 0, pitch: 7 }, left: { yaw: 90, pitch: 6 }, right: { yaw: -90, pitch: 6 }, back: { yaw: 180, pitch: 6 }, top: { yaw: 0, pitch: 58 } };
export interface Particle { x: number; y: number; vx: number; vy: number; a: number; va: number; len: number; life: number; mist?: boolean }
export interface Popup { text: string; good: boolean; t: number; x: number; y: number }
export interface Perks { speed: number; cool: number; steady: number; scoop: number; zero: number; clipperTier: number }
export const NO_PERKS: Perks = { speed: 0, cool: 0, steady: 0, scoop: 0, zero: 0, clipperTier: 0 };

interface Snap { len: Float32Array; density: Float32Array; angle: Float32Array; wet: Float32Array; hold: Float32Array; foam: Float32Array; lift: Float32Array; tint: Float32Array; specks: Engine['specks']; version: number }
const KEEP = ['len', 'density', 'angle', 'wet', 'hold', 'foam', 'lift', 'tint'] as const;
/** The whole simulation for one client. No DOM in here, so it can be tested on its own. */
export class Engine {
  geo: Geo; masks: Masks; target: Float32Array;
  len = new Float32Array(N); start: Float32Array; density = new Float32Array(N); angle = new Float32Array(N); wet = new Float32Array(N); hold = new Float32Array(N); red = new Float32Array(N); foam = new Float32Array(N); tint = new Float32Array(N); dye: DyeId = 'platinum'; dyed = false; lift = new Float32Array(N);
  sx = new Float32Array(N); sy = new Float32Array(N); face = new Float32Array(N);
  view: ViewId = 'front'; yaw = 0; pitch = 7; moving = true;
  tool: ToolId = 'clipper'; blade: BladeId = 'taper'; guard = 4; lever = 0; shear = 4; product: ProductId = 'clay'; assist = true; perks = NO_PERKS;
  x = 0; y = -.2; vx = 0; vy = 0; down = false; inside = false; load = 0; heat = 0; private dwell = 0; private flick = 0; private snip = 0; private lastUp = 0; snipT = 1;
  nicks: { x: number; k: number }[] = []; specks: { x: number; y: number; a: number; l: number }[] = []; parts: Particle[] = []; pops: Popup[] = [];
  /** Patch of the head touched since the last repaint: left, right, bottom, top. Null means repaint it all. */ box: [number, number, number, number] | null = null; all = true; flicks = 0; time = 0; dirty = true; dirtyHair = true; version = 0; events: string[] = []; private rnd: () => number;

  /** Undo steps, newest last, and the moments shown when the cut is played back. */
  history: Snap[] = []; frames: { len: Float32Array; tint: Float32Array }[] = []; private seen = 0; mirror = false;
  /** Real clients move about. Lessons and tests keep them still. */
  still = true; mood = .35; private wob = 0; private nod = 0; private wobAt = 5;
  constructor(public client: Client, target?: Float32Array) {
    this.geo = buildGeo(client.shape); this.masks = buildMasks(client.recession); this.target = target ?? buildTarget(client.style, client.beard, this.masks); this.rnd = rng(client.seed + 7);
    this.product = client.product ?? 'clay'; this.dye = client.dye ?? 'platinum';
    const { hair, stray } = this.masks, r = this.rnd, grow = 1.25 + r() * .3;
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
      const k = i + j * U, y = rowYs[j], jit = .88 + r() * .24; this.angle[k] = Math.PI;
      if (hair[k] === 1) { const base = 17 + 9 * Math.min(1, Math.max(0, (y + .3) / .8)); this.len[k] = Math.max(base, this.target[k] * grow + 5) * jit; this.density[k] = client.density }
      else if (hair[k] === 2) { this.len[k] = client.startBeard ? Math.max(15, this.target[k] + 7) * jit : .15; this.density[k] = client.startBeard ? .82 : .3 }
      else if (stray[k] && (stray[k] === 1 || client.startBeard) && r() < .85) { this.len[k] = (stray[k] === 1 ? 6 : 9) * (.4 + r()); this.density[k] = .5 }
      if (stray[k] === 2 && !client.startBeard) this.len[k] = 0;
    }
    if (client.style.slick) this.comb0();
    this.start = this.len.slice(); this.project();
  }
  private comb0() { for (let k = 0; k < N; k++) { const y = rowYs[(k / U) | 0], a = Math.abs(thetaOf(k % U)); if (y > .55 && a < 95) this.angle[k] = 0 } }
  cell(k: number): HairCell { const c = (v: number[]) => `rgb(${v.map(Math.round).join(',')})`; return { lengthMm: this.len[k], density: this.density[k], growthAngle: this.angle[k], baseColor: c(this.client.hair), highlightColor: c(this.client.highlight), isWet: this.wet[k] > .4, productHold: this.hold[k] } }
  setView(v: ViewId) { this.view = v; this.moving = true }
  turn(dir: 1 | -1) { const order: ViewId[] = ['front', 'left', 'back', 'right']; const i = Math.max(0, order.indexOf(this.view)); this.setView(order[(i + dir + 4) % 4]) }
  /** Where each cell sits on screen, in head units (y up), and how much it faces the player. */
  project() {
    const a = this.yaw * Math.PI / 180, p = this.pitch * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), cp = Math.cos(p), sp = Math.sin(p), G = this.geo;
    for (let k = 0; k < N; k++) { const z0 = G.x[k] * s + G.z[k] * c; this.sx[k] = G.x[k] * c - G.z[k] * s; this.sy[k] = G.y[k] * cp - z0 * sp; const n0 = G.nx[k] * s + G.nz[k] * c; this.face[k] = n0 * cp + G.ny[k] * sp }
  }
  cutMm() { return this.tool === 'clipper' ? guardMm(GUARDS[this.guard], this.lever) - (this.blade === 'fade' && this.guard < 2 ? .1 : 0) : this.tool === 'trimmer' ? .1 : this.tool === 'shears' ? SHEAR_MM[this.shear] : 0 }
  pointer(x: number, y: number, dt: number) {
    if (dt > 0) { const q = Math.min(1, dt * 18); this.vx += ((x - this.x) / dt - this.vx) * q; this.vy += ((y - this.y) / dt - this.vy) * q }
    const d = Math.hypot(x - this.x, y - this.y), n = this.down ? Math.min(80, Math.max(1, Math.ceil(d / Math.min(.035, TOOL[this.tool].h * .8)))) : 1, x0 = this.x, y0 = this.y;
    for (let i = 1; i <= n; i++) { this.x = x0 + (x - x0) * i / n; this.y = y0 + (y - y0) * i / n; if (this.down) this.apply(dt / n, d / n) }
  }
  private snapshot() { const s = { specks: this.specks.slice(), version: this.version } as Snap; for (const f of KEEP) s[f] = this[f].slice(); this.history.push(s); if (this.history.length > 12) this.history.shift() }
  /** Takes back the last stroke that did something. Nicks and red skin stay: those really happened. */
  undo() { if (this.down) this.release(); const s = this.history.pop(); if (!s) return false; this.frames.pop(); for (const f of KEEP) this[f].set(s[f]); this.specks = s.specks; this.dyed = this.tint.some(v => v > .02); this.version++; this.seen = this.version; this.dirty = this.dirtyHair = this.all = true; return true }
  /** Makes the state now the starting point, for lessons that begin part-way through a cut. */
  begin() { this.start = this.len.slice(); this.history = []; this.frames = []; this.specks = []; this.dirty = this.dirtyHair = this.all = true }
  /** The length wanted under the tool, or -1 when that patch is already done. */
  suggest() { let m = -1, over = 0, n = 0; for (let k = 0; k < N; k++) if (this.face[k] > .25 && this.masks.hair[k] && Math.abs(this.sx[k] - this.x) < .12 && Math.abs(this.sy[k] - this.y) < .045) { n++; m = Math.max(m, this.target[k]); over = Math.max(over, this.len[k] - this.target[k]) } return n > 3 && over > 1.5 + m * .12 ? m : -1 }
  tooShort() { let n = 0; for (let k = 0; k < N; k++) if (this.masks.hair[k] === 1 && this.len[k] < this.target[k] - tolerance(this.target[k]) * .7) n++; return n }
  /** How much of the top has colour on it, less any painted over the sides. */
  dyeDone() { let s = 0, n = 0, off = 0, m = 0; for (let k = 0; k < N; k++) { const z = this.masks.zone[k]; if (z === 6 || z === 7) { s += Math.min(1, this.tint[k] * 1.25); n++ } else if (this.masks.hair[k] === 1) { off += this.tint[k]; m++ } } return Math.max(0, s / (n || 1) - Math.max(0, off / (m || 1) - .35) * .6) }
  press() { this.snapshot(); this.down = true; this.dwell = 0; this.flick = 0; this.snip = 0; this.lastUp = 0; this.vx = this.vy = 0 }
  release() {
    if (this.down && this.tool === 'clipper' && this.lastUp > 0) {
      const need = .55 - this.perks.scoop * .1;
      if (this.vy > need) { this.flicks++; this.pop('Clean flick', true); this.events.push('flick') } else if (this.vy < .08 && this.dwell > .25 && this.lastUp > .02) this.pop('Hard stop: watch for a line', false);
    }
    if (this.down) { if (this.version === this.seen) this.history.pop(); else { this.seen = this.version; this.frames.push({ len: this.len.slice(), tint: this.tint.slice() }); if (this.frames.length > 48) this.frames = this.frames.filter((_, i) => i % 2 || i > 40) } }
    this.down = false; this.load = 0;
  }
  pop(text: string, good: boolean) { const l = this.pops[this.pops.length - 1]; if (l && l.text === text && l.t < .8) return; this.pops.push({ text, good, t: 0, x: this.x, y: this.y + .15 }); if (this.pops.length > 3) this.pops.shift() }
  private touch(k: number) { this.dirty = true; this.version++; if (this.len[k] > 3) this.dirtyHair = true }
  private cut(k: number, to: number) {
    const was = this.len[k]; if (to >= was) return 0; const d = was - to; this.len[k] = to; this.dirty = true; if (this.mirror) { const m = U - 1 - k % U + k - k % U; if (this.len[m] > to) { this.len[m] = to; this.all = true } } if (was > 3) this.dirtyHair = true;
    if (d > .6 && this.parts.length < 260 && this.rnd() < Math.min(.5, .06 + d * .02)) this.parts.push({ x: this.sx[k], y: this.sy[k], vx: (this.rnd() - .5) * .7 + this.vx * .1, vy: .15 + this.rnd() * .5, a: this.rnd() * 6, va: (this.rnd() - .5) * 14, len: Math.min(18, d), life: 0 });
    return d;
  }
  /** One small slice of tool contact. Every tool changes the cells under it in its own way. */
  private apply(dt: number, ds = 0) {
    const t = TOOL[this.tool], P = this.perks, sp = Math.hypot(this.vx, this.vy), soft0 = this.blade === 'taper' ? 2.6 : 1; const pass = ds / (t.h * 2), work = dt + ds * .6; let cut = 0, hit = 0, shaved = false, nick = false;
    if (sp < .12) this.dwell += dt; else this.dwell = Math.max(0, this.dwell - dt * 3);
    if (this.vy > .5) this.flick = Math.min(1, this.flick + dt * 5); else this.flick = Math.max(0, this.flick - dt * 6);
    const snipping = this.tool === 'shears' || this.tool === 'thinning';
    if (snipping) { this.snip -= dt + ds / (t.w * (this.tool === 'thinning' ? 1.8 : .7)) * .15; if (this.snip > 0) return; this.snip = .15 / (1 + P.speed * .15); this.snipT = 0; this.events.push('snip') }
    const B = this.box, bw = t.w + .07, bh = t.h + .07; this.box = B ? [Math.min(B[0], this.x - bw), Math.max(B[1], this.x + bw), Math.min(B[2], this.y - bh), Math.max(B[3], this.y + bh)] : [this.x - bw, this.x + bw, this.y - bh, this.y + bh];
    const hot = Math.max(0, this.heat - .75) * 4, mm = this.cutMm();
    for (let k = 0; k < N; k++) {
      if (this.face[k] < .08) continue; const dx = (this.sx[k] - this.x) / t.w, dy = (this.sy[k] - this.y) / t.h;
      if (t.round ? dx * dx + dy * dy > 1 : dx > 1 || dx < -1 || dy > 1 || dy < -1) continue;
      hit++; const l = this.len[k], want = this.target[k], hair = this.masks.hair[k], edge = Math.max(Math.abs(dx), Math.abs(dy));
      // Cutting depends on how much blade has passed over a hair (pass), not only on time, so a fast stroke clears its whole path.
      // Edge tools are held away from hair that should stay, more firmly with Steady hands.
      const spare = this.assist && hair && want > 1.5 && l > want * .7 && (this.tool === 'trimmer' || this.tool === 'razor' || this.tool === 'foil') && edge > .62 - P.steady * .16;
      switch (this.tool) {
        case 'clipper': {
          const lead = Math.max(0, dy), feather = soft0 * lead * lead * Math.exp(-this.dwell * 4) + this.flick * (1.4 + P.scoop * .5) * lead, to = mm + feather;
          if (l > to) { const grain = this.vy > -.05 ? 1 : .5, rate = 15 * (1 + P.speed * .2 + P.clipperTier * .22) * grain * (this.wet[k] > .4 ? .55 : 1) * (1 - hot * .6), n = to + (l - to) * Math.exp(-rate * dt * 2.2 - pass * 9 * (grain < 1 ? .85 : 1) * (this.wet[k] > .4 ? .7 : 1) * (1 - hot * .4)); cut += this.cut(k, n < to + .06 ? to : n) }
          if (hot > .2 && l < 2) { this.red[k] = Math.min(1, this.red[k] + dt * .5); this.dirty = true } break;
        }
        case 'trimmer': if (!spare && l > .1) { const n = l * Math.exp(-dt * 26 * (1 + P.zero * .3) - pass * 7); cut += this.cut(k, n < .16 ? .1 : n) } break;
        case 'foil': if (l <= 1.1 && !spare) { if (l > 0) cut += this.cut(k, Math.max(0, l - dt * 4 - pass * 1.6)); this.red[k] = Math.min(1, this.red[k] + dt * (sp < .15 ? .55 : .05)); this.dirty = true } break;
        case 'razor': {
          if (spare) break; const wetShave = this.foam[k] > .15; if (l > 3.5 && !wetShave) break; if (l > 0) { cut += this.cut(k, l < .3 ? 0 : l * Math.exp(-dt * 30 * (1 + P.zero * .3) - pass * 7)); shaved = true }
          if (wetShave) this.foam[k] = Math.max(0, this.foam[k] - dt * 1.5); else this.red[k] = Math.min(1, this.red[k] + dt * .9);
          if (!nick && l < 4 && this.rnd() < dt * (wetShave ? Math.max(0, sp - 1.8) * .02 : .035 + sp * .03) * (1 - P.zero * .22) * 1.4) { nick = true; this.nicks.push({ x: 0, k }) } this.dirty = true; break;
        }
        case 'shears': if (l > mm) cut += this.cut(k, Math.max(mm, l - Math.max(this.wet[k] > .4 ? 15 : 11, (l - mm) * .7) * (1 - .3 * edge))); break;
        case 'thinning': if (l > 4) { this.density[k] = Math.max(.35, this.density[k] * .85); cut += .4; this.touch(k); this.dirtyHair = true } break;
        case 'comb': if (l > 3 && sp > .1) { const want2 = this.combAngle(k), d = Math.atan2(Math.sin(want2 - this.angle[k]), Math.cos(want2 - this.angle[k])); this.angle[k] += d * Math.min(1, work * 9); this.dirtyHair = true; this.version++ } break;
        case 'spray': this.wet[k] = Math.min(1, this.wet[k] + work * 1.6); this.lift[k] = Math.max(0, this.lift[k] - dt); this.touch(k); break;
        case 'dryer': this.wet[k] = Math.max(0, this.wet[k] - work * 1.3); if (this.wet[k] < .2) this.lift[k] = Math.min(1, this.lift[k] + dt * .8); this.touch(k); break;
        case 'product': if (l > 5) { this.hold[k] = Math.min(1, this.hold[k] + work * 1.8); this.touch(k) } break;
        case 'foam': this.foam[k] = Math.min(1, this.foam[k] + work * 5); this.dirty = true; break;
        case 'dye': if (hair && l > 1 && this.tint[k] < 1) { this.tint[k] = Math.min(1, this.tint[k] + work * 4.5); this.dyed = true; this.touch(k); this.version++ } break;
        case 'towel': this.red[k] = Math.max(0, this.red[k] - work * .55); this.foam[k] = Math.max(0, this.foam[k] - dt * 3); this.dirty = true; break;
      }
    }
    if (this.tool === 'duster') { const n = this.specks.length; this.specks = this.specks.filter(s => ((s.x - this.x) / t.w) ** 2 + ((s.y - this.y) / t.h) ** 2 > 1); if (n && !this.specks.length) this.pop('Cape’s clean', true) }
    if (this.tool === 'spray' && this.rnd() < .5) this.parts.push({ x: this.x + .3, y: this.y - .1, vx: -1.2 - this.rnd(), vy: .3 + this.rnd() * .6, a: 0, va: 0, len: 1, life: 0, mist: true });
    if (nick) { this.pop('Nick!', false); this.events.push('nick') } if (shaved) this.events.push('scrape');
    if (cut) this.version++; if (hit && this.vy > .05) this.lastUp += dt;
    const power = this.tool === 'clipper' || this.tool === 'trimmer' || this.tool === 'foil';
    this.load += (Math.min(1, cut / 60 + (hit ? .12 : 0)) - this.load) * Math.min(1, dt * 14);
    if (power) this.heat = Math.min(1, this.heat + dt * (.028 + this.load * .035) * (1 - P.cool * .2 - P.clipperTier * .13));
  }
  /** Turns the drag direction on screen into a direction along the scalp: 0 is towards the crown, pi is away from it. */
  private combAngle(k: number) { const up = k + U < N ? k + U : k, dn = k + U < N ? k : k - U, r = ((k % U) + 1) % U + ((k / U) | 0) * U; return Math.atan2(this.vx * (this.sx[r] - this.sx[k]) + this.vy * (this.sy[r] - this.sy[k]), this.vx * (this.sx[up] - this.sx[dn]) + this.vy * (this.sy[up] - this.sy[dn])) }
  /** Fixed 1/60 s step. */
  step(dt: number) {
    this.time += dt; this.snipT += dt; const v = VIEWS[this.view];
    if (!this.still) this.fidget(dt);
    if (this.moving) { const Y = v.yaw + this.wob, T = v.pitch + this.nod, dy = ((Y - this.yaw) % 360 + 540) % 360 - 180, dp = T - this.pitch, q = 1 - Math.exp(-dt * 11); this.yaw += dy * q; this.pitch += dp * q; if (Math.abs(dy) < .3 && Math.abs(dp) < .3) { this.yaw = Y; this.pitch = T; this.moving = false } this.project(); this.dirty = this.dirtyHair = this.all = true }
    if (!this.down) { this.heat = Math.max(0, this.heat - dt * .045); this.load = 0 }
    for (const p of this.parts) { p.life += dt; p.vy -= dt * (p.mist ? 1 : 3.4); p.vx *= 1 - dt * 1.5; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt }
    this.parts = this.parts.filter(p => { if (p.mist) return p.life < .35; if (p.y > -1.12 - Math.abs(p.x) * .16 && p.life < 3) return true; if (Math.abs(p.x) < 1 && this.specks.length < 260 && this.rnd() < .5) this.specks.push({ x: p.x, y: p.y - this.rnd() * .16, a: p.a, l: p.len }); return false });
    for (const p of this.pops) p.t += dt; this.pops = this.pops.filter(p => p.t < 1.4);
  }
  private fidget(dt: number) {
    const p = this.client.personality; if (p !== 'Fidgety' && p !== 'Sleepy' || (this.wobAt -= dt) > 0) return;
    if (this.wob || this.nod) { this.wob = this.nod = 0; this.wobAt = 5 + this.rnd() * 7 } else if (p === 'Fidgety') { this.wob = (this.rnd() < .5 ? -1 : 1) * (7 + this.rnd() * 6); this.wobAt = .5 + this.rnd() * .5 } else { this.nod = 9; this.wobAt = 1.6; this.pop('Zzz…', true) }
    this.moving = true;
  }
  dyeRgb() { return DYE[this.dye].rgb }
  topHold() { let s = 0, n = 0; for (let k = 0; k < N; k++) if (this.masks.zone[k] === 7) { s += this.hold[k]; n++ } return s / (n || 1) }
  score(): Score { return scoreCut({ len: this.len, density: this.density, target: this.target, masks: this.masks, red: this.red, nicks: this.nicks.length, loose: this.specks.length, productNeeded: !!this.client.product, hold: this.topHold(), dye: this.client.dye ? (this.dye === this.client.dye ? this.dyeDone() : 0) : undefined }) }
  changed() { let s = 0; for (let k = 0; k < N; k++) s += Math.abs(this.len[k] - this.start[k]); return s / N }
}
