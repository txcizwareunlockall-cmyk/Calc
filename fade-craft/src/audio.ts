/** All sound is made on the fly with Web Audio. Nothing is downloaded. */
class Sound {
  private c?: AudioContext; private master?: GainNode; private buzz?: { o: OscillatorNode; o2: OscillatorNode; f: BiquadFilterNode; g: GainNode }; private air?: { f: BiquadFilterNode; g: GainNode }; private amb?: GainNode; private timer = 0; private chord = 0;
  volume = .7; music = true; station = 'lofi'; private beat = 0;
  start() {
    if (this.c) { void this.c.resume(); return } const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!AC) return;
    const c = this.c = new AC(), m = this.master = c.createGain(); m.gain.value = this.volume; m.connect(c.destination);
    const g = c.createGain(), f = c.createBiquadFilter(), o = c.createOscillator(), o2 = c.createOscillator(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 1400; o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 118; o2.frequency.value = 236; const h = c.createGain(); h.gain.value = .3; o.connect(f); o2.connect(h).connect(f); f.connect(g).connect(m); o.start(); o2.start(); this.buzz = { o, o2, f, g };
    const n = c.createBufferSource(); n.buffer = this.noise(2, 1); n.loop = true; const af = c.createBiquadFilter(), ag = c.createGain(); af.type = 'bandpass'; af.frequency.value = 3000; ag.gain.value = 0; n.connect(af).connect(ag).connect(m); n.start(); this.air = { f: af, g: ag };
    const amb = this.amb = c.createGain(); amb.gain.value = this.music ? .5 : 0; amb.connect(m); const cr = c.createBufferSource(); cr.buffer = this.noise(6, .0009); cr.loop = true; const cg = c.createGain(); cg.gain.value = .16; cr.connect(cg).connect(amb); cr.start();
    this.timer = window.setInterval(() => this.play(), 3400); this.play();
  }
  private noise(sec: number, density: number) { const c = this.c!, b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = density === 1 || Math.random() < density ? Math.random() * 2 - 1 : 0; return b }
  setStation(s: string) { this.station = s }
  private play() {
    const c = this.c, out = this.amb; if (!c || !out || !this.music || document.hidden) return; if (this.station === 'lofi') { this.lofi(); return } const b = this.beat++, E = 3.4 / 8;
    if (this.station === 'bounce') { const R = [110, 98, 87.3, 98][b % 4]; for (const i of [0, 3, 4, 6]) { this.tone(R / 2 * (i === 6 ? 1.5 : 1), i * E, .3, .13, 'sine', out); if (i !== 6) this.tone(52, i * E, .16, .2, 'sine', out) } for (const i of [2, 6]) this.hiss(1900, .12, .06, i * E, out); for (let i = 0; i < 16; i++) this.hiss(8200, .03, i % 2 ? .012 : .024, i * E / 2, out); [0, 3, 7, 10].forEach((n, i) => this.tone(R * 4 * 2 ** (n / 12), (i * 2 + 1) * E, .22, .022, 'triangle', out)) }
    else if (this.station === 'jazz') { const [R, ch] = ([[73.4, [0, 3, 7, 10, 14]], [98, [0, 4, 10, 14]], [65.4, [0, 4, 7, 11, 14]], [55, [0, 4, 10, 13]]] as [number, number[]][])[b % 4]; [0, 7, 4, 7].forEach((n, i) => this.tone(R * 2 ** (n / 12), i * E * 2, .5, .13, 'triangle', out)); for (const at of [E * 1.3, E * 5]) ch.forEach(n => this.tone(R * 4 * 2 ** (n / 12), at, .55, .022, 'sine', out)); for (const i of [0, 2, 3.33, 4, 6, 7.33]) this.hiss(7000, .07, .014, i * E, out) }
    else { const P = [261.6, 293.7, 329.6, 392, 440]; for (let i = 0; i < 3; i++) this.tone(P[(b * 3 + i * 2) % 5] * (i === 2 ? 2 : 1), i * 1.05, 3, .035, 'sine', out); this.tone(130.8, 0, 3.6, .05, 'sine', out) }
  }
  private lofi() { const c = this.c; if (!c || !this.amb || !this.music || document.hidden) return; const C = [[220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [146.8, 220, 261.6, 349.2], [164.8, 207.7, 246.9, 293.7]][this.chord++ % 4]; C.forEach((q, i) => this.tone(q, .05 * i, 2.9, .045, 'triangle', this.amb!)); this.tone(C[0] / 2, 0, 1.4, .09, 'sine', this.amb); this.tone(C[0] / 2, 1.7, 1.2, .07, 'sine', this.amb) }
  private tone(f: number, at: number, dur: number, vol: number, type: OscillatorType = 'sine', out: AudioNode | undefined = this.master) { const c = this.c; if (!c || !out) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0004, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .05) }
  private hiss(freq: number, dur: number, vol: number, at = 0, out: AudioNode | undefined = this.master) { const c = this.c; if (!c || !out) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + at; s.buffer = this.noise(dur, 1); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.5; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(f).connect(g).connect(out); s.start(t) }
  /** Called every frame. Load drags the motor pitch down; bigger guards sound duller. */
  tool(id: string, on: boolean, load: number, guard: number) {
    if (!this.c || !this.buzz || !this.air) return; const t = this.c.currentTime, B = this.buzz, A = this.air, motor = id === 'clipper' || id === 'trimmer' || id === 'foil', base = { clipper: 122, trimmer: 176, foil: 96 }[id] ?? 120, f = base * (1 - load * .2) * (1 - (id === 'clipper' ? guard * .008 : 0));
    B.o.frequency.setTargetAtTime(f, t, .03); B.o2.frequency.setTargetAtTime(f * 2.01, t, .03); B.f.frequency.setTargetAtTime((id === 'trimmer' ? 2600 : id === 'foil' ? 800 : 1500 - guard * 80) + load * 900, t, .04); B.g.gain.setTargetAtTime(on && motor ? .05 + load * .035 : 0, t, .03);
    const air = on ? ({ spray: [5200, .09], dryer: [900, .13], razor: [4200, .035], comb: [2600, .015], duster: [1800, .025], foam: [1300, .02], foil: [2200, .02] } as Record<string, number[]>)[id] : undefined; if (air) A.f.frequency.setTargetAtTime(air[0], t, .02); A.g.gain.setTargetAtTime(air ? air[1] : 0, t, .03);
  }
  setVolume(v: number) { this.volume = v; if (this.master && this.c) this.master.gain.setTargetAtTime(v, this.c.currentTime, .02) }
  setMusic(on: boolean) { this.music = on; if (this.amb && this.c) this.amb.gain.setTargetAtTime(on ? .5 : 0, this.c.currentTime, .1) }
  snip() { this.hiss(5200, .05, .22); this.hiss(3600, .05, .18, .055) } click() { this.hiss(2400, .025, .13) } scrape() { this.hiss(4600, .06, .03) } nick() { this.tone(190, 0, .25, .12, 'sawtooth') }
  flick() { this.tone(880, 0, .14, .05); this.tone(1318, .05, .16, .04) } bell() { this.tone(1046, 0, .9, .1); this.tone(1568, .13, 1, .08) } cash() { this.hiss(6000, .09, .12); this.tone(1760, .07, .5, .07); this.tone(2349, .13, .6, .06) } level() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, i * .1, .5, .07, 'triangle')) }
}
export const sound = new Sound();
