import { useEffect, useRef, useState } from 'react';
import { Scene } from '../render/scene';
import { THEMES } from '../themes';
import { GUARDS, guardMm, PRODUCTS, SHEAR_MM, TOOL, TOOLS } from '../sim/data';
import { VIEWS } from '../sim/engine';
import { engine, finish, rescore, setBlade, setGuard, setLever, setProduct, setTool, setView, tick, turn, TUT } from '../store/game';
import { useEco, useShop, useSim, useUI } from '../store/stores';
import type { ViewId } from '../types';
import { Portrait } from './Portrait';
import { ToolIcon } from './Icons';
import { sound } from '../audio';
const VN: [ViewId, string][] = [['front', 'Front'], ['left', 'Left'], ['back', 'Back'], ['right', 'Right'], ['top', 'Top']];
const STEP = 1 / 60;
export function Cut() {
  const cv = useRef<HTMLCanvasElement>(null), scene = useRef<Scene | null>(null), [zoomed, setZoomed] = useState(false);
  const u = useUI(), c = u.client!, view = useSim(s => s.view);
  useEffect(() => {
    const e = engine; if (!cv.current || !e) return; const canvas = cv.current, sc = scene.current = new Scene(canvas, e); let raf = 0, last = performance.now(), acc = 0, px = 0, py = 0, pid = -1, pan: { x: number; y: number } | null = null, rs = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now; const U = useUI.getState(); acc += dt; let n = 0;
      while (acc >= STEP && n++ < 6) { acc -= STEP; if (!U.result && !U.confirm) { const [hx, hy] = sc.toHead(px, py - (sc.touch ? 58 : 0)); if (sc.show) e.pointer(hx, hy, STEP); e.step(STEP) } } if (n > 6) acc = 0;
      tick(dt); const s = useShop.getState().upgrades; sc.draw({ theme: THEMES[U.theme], tiers: { chair: s.chair, lights: s.lights, decor: s.decor, staff: s.staff, clippers: s.clippers }, guides: U.guides && !U.earOnly, heatmap: U.heatmap && !U.earOnly, quality: U.quality }, now); if (now - rs > 450) { rs = now; rescore() }
    };
    raf = requestAnimationFrame(loop); const at = (ev: PointerEvent) => { const r = canvas.getBoundingClientRect(); px = ev.clientX - r.left; py = ev.clientY - r.top };
    const dn = (ev: PointerEvent) => { if (useUI.getState().result) return; ev.preventDefault(); if (pid >= 0 && ev.pointerId !== pid) { if (e.down) e.release(); at(ev); pan = { x: px, y: py }; return } pid = ev.pointerId; canvas.setPointerCapture(pid); at(ev); if (ev.button === 1 || ev.button === 2) { pan = { x: px, y: py }; return } sc.touch = ev.pointerType === 'touch'; sc.show = true; const [hx, hy] = sc.toHead(px, py - (sc.touch ? 58 : 0)); e.x = hx; e.y = hy; e.press(); sound.start() };
    const mv = (ev: PointerEvent) => { if (pid >= 0 && ev.pointerId !== pid && !pan) return; at(ev); if (pan) { sc.panX += px - pan.x; sc.panY += py - pan.y; pan = { x: px, y: py }; e.dirtyHair = true; return } if (ev.pointerType !== 'touch') { sc.touch = false; sc.show = true } };
    const up = (ev: PointerEvent) => { if (pan) { pan = null; if (ev.pointerId === pid) pid = -1; return } if (ev.pointerId !== pid) return; pid = -1; if (e.down) e.release(); if (ev.pointerType === 'touch') sc.show = false };
    const wh = (ev: WheelEvent) => { ev.preventDefault(); if (e.tool === 'shears') setGuard(e.shear + (ev.deltaY < 0 ? 1 : -1)); else setLever(e.lever - Math.sign(ev.deltaY) * .05) }, no = (ev: Event) => ev.preventDefault(), out = () => { if (pid < 0) sc.show = false };
    const hidden = () => { if (document.hidden) { if (e.down) e.release(); pid = -1; sound.tool('', false, 0, 0) } last = performance.now() };
    canvas.addEventListener('pointerdown', dn); canvas.addEventListener('pointermove', mv); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', out); canvas.addEventListener('wheel', wh, { passive: false }); canvas.addEventListener('contextmenu', no); document.addEventListener('visibilitychange', hidden);
    const key = (ev: KeyboardEvent) => { const U = useUI.getState(); if (U.result || (ev.target as HTMLElement).closest('input,textarea')) return; const k = ev.key.toLowerCase(), t = TOOLS.find(x => x.key === ev.key); if (t) setTool(t.id); else if (k === 'q') setLever(e.lever - .05); else if (k === 'e') setLever(e.lever + .05); else if (k === '[') setGuard((e.tool === 'shears' ? e.shear : e.guard) - 1); else if (k === ']') setGuard((e.tool === 'shears' ? e.shear : e.guard) + 1); else if (k === 'tab') { ev.preventDefault(); useUI.setState({ guides: !U.guides }) } else if (k === 'a') turn(-1); else if (k === 'd') turn(1); else if (k === 'w') setView(e.view === 'top' ? 'front' : 'top'); else if (k === 'h') useUI.setState({ heatmap: !U.heatmap }); else if (k === 'r') { sc.zoom = 1; sc.panX = sc.panY = 0; setZoomed(false); setView('front') } else if (k === 'enter') { ev.preventDefault(); if (U.confirm) finish(); else useUI.setState({ confirm: true }) } else if (k === 'escape' && U.confirm) useUI.setState({ confirm: false }) };
    addEventListener('keydown', key); return () => { cancelAnimationFrame(raf); removeEventListener('keydown', key); document.removeEventListener('visibilitychange', hidden); sound.tool('', false, 0, 0); canvas.removeEventListener('pointerdown', dn); canvas.removeEventListener('pointermove', mv); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('wheel', wh); canvas.removeEventListener('contextmenu', no) };
  }, []);
  const zoom = () => { const s = scene.current; if (!s) return; const z = !zoomed; s.zoom = z ? 1.5 : 1; s.panX = 0; s.panY = z ? 30 : 0; setZoomed(z) };
  const blue = u.blueprint && !u.earOnly;
  return <div className="cut">
    {u.tut >= 0 ? <section className="request paper tut" role="status"><b>First cut, tip {u.tut + 1} of {TUT.length}</b><p>{TUT[u.tut]}</p><button className="link" onClick={() => useUI.setState({ tut: -1 })}>Skip tips</button></section> : <Request />}
    <div className="stage">
      <canvas ref={cv} className="view" aria-label="Barber chair" />
      {blue && <div className="blue"><Portrait engine={engine} size={92} yaw={VIEWS[view].yaw} pitch={VIEWS[view].pitch} target /><span>Goal</span></div>}
      <div className="side">
        {!u.earOnly && <><button aria-pressed={u.guides} onClick={() => useUI.setState({ guides: !u.guides })}>Guide</button><button aria-pressed={u.heatmap} onClick={() => useUI.setState({ heatmap: !u.heatmap })}>Check</button><button aria-pressed={u.blueprint} onClick={() => useUI.setState({ blueprint: !u.blueprint })}>Goal</button></>}
        <button aria-pressed={zoomed} onClick={zoom}>Zoom</button>
      </div>
      {u.heatmap && !u.earOnly && <div className="legend"><i style={{ background: '#e63c32' }} />Too long<i style={{ background: '#3278eb' }} />Too short</div>}
      <div className="views"><button aria-label="Turn left" onClick={() => turn(-1)}>‹</button>{VN.map(([id, n]) => <button key={id} aria-pressed={view === id} onClick={() => setView(id)}>{n}</button>)}<button aria-label="Turn right" onClick={() => turn(1)}>›</button></div>
      {u.confirm && <div className="ask" role="dialog" aria-modal="true"><div className="paper"><h2>Finish the cut?</h2><p>{c.name} will check the mirror and pay.</p><div className="row"><button className="btn" onClick={() => useUI.setState({ confirm: false })}>Keep cutting</button><button className="btn main" autoFocus onClick={() => { useUI.setState({ confirm: false }); finish() }}>Finish</button></div></div></div>}
    </div>
    <Dock /><Stats />
  </div>;
}
function Request() { const c = useUI(s => s.client)!, ear = useUI(s => s.earOnly), b = useUI(s => s.battle), [open, setOpen] = useState(() => innerWidth >= 900 && innerHeight > 520);
  return <section className="request paper"><button className="rq" onClick={() => setOpen(!open)} aria-expanded={open}><b>{c.name}</b><span>{b ? `Battle, round ${b.round} of 3` : c.vip ? 'VIP' : c.personality}</span><span className="style">{c.signature ?? c.style.name}</span><span className="more">{open ? 'Hide' : 'Details'}</span></button>{open && <><p className="say">“{c.dialogue}”</p>{!ear && <ul>{c.specs.map(s => <li key={s}>{s}</li>)}</ul>}</>}</section> }
function Stats() {
  const { score, left, total, heat, redness } = useSim(), e = useEco(), ui = useUI(), t = score?.total ?? 0, pct = total ? left / total : 1;
  return <aside className="stats"><div className="score"><strong>{Math.round(t)}<small>%</small></strong><div className="bars">{([['Length', score?.length], ['Blend', score?.blend], ['Sides match', score?.symmetry], ['Line-up', score?.lineup], ['Clean', score?.safety]] as const).map(([n, v]) => <div key={n} className="bar"><span>{n}</span><i><b style={{ width: `${(v ?? 0) * 100}%` }} /></i></div>)}</div></div>
    {score && <p className="note">{score.note}</p>}
    <div className="meters">{total > 0 && <Meter n={`Time ${Math.floor(Math.max(0, left) / 60)}:${String(Math.floor(Math.max(0, left)) % 60).padStart(2, '0')}`} v={pct} bad={pct < .2} />}<Meter n="Heat" v={heat} bad={heat > .75} /><Meter n="Redness" v={redness} bad={redness > .3} /></div>
    <div className="purse"><span>${e.cash}</span><span>Level {e.level}</span></div><button className="btn main" onClick={() => useUI.setState({ confirm: true })} disabled={ui.confirm}>Finish</button></aside>;
}
const Meter = ({ n, v, bad }: { n: string; v: number; bad: boolean }) => <div className={'meter' + (bad ? ' bad' : '')}><span>{n}</span><i><b style={{ width: `${Math.min(1, Math.max(0, v)) * 100}%` }} /></i></div>;
function Dock() {
  const s = useSim(), L = useEco(e => e.level), sand = useUI(u => u.sandbox), t = TOOL[s.tool], g = GUARDS[s.guard];
  return <div className="dock"><div className="opts">
    {s.tool === 'clipper' ? <><div className="chips" role="group" aria-label="Guard">{GUARDS.map((x, i) => <button key={x.id} aria-pressed={i === s.guard} onClick={() => setGuard(i)}>{x.label}</button>)}</div>
      <label className="lever"><span>Lever <b>{guardMm(g, s.lever).toFixed(1)} mm</b></span><input type="range" min="0" max="1" step=".01" value={s.lever} disabled={g.closed === g.open} onChange={e => setLever(+e.target.value)} /></label>
      <div className="chips blade" role="group" aria-label="Blade"><button aria-pressed={s.blade === 'taper'} onClick={() => setBlade('taper')}>Taper blade</button><button aria-pressed={s.blade === 'fade'} onClick={() => setBlade('fade')}>Fade blade</button></div></>
      : s.tool === 'shears' ? <div className="chips" role="group" aria-label="Cut down to">{SHEAR_MM.map((x, i) => <button key={x} aria-pressed={i === s.shear} onClick={() => setGuard(i)}>{x} mm</button>)}</div>
        : s.tool === 'product' ? <div className="chips" role="group" aria-label="Product">{PRODUCTS.map(p => <button key={p.id} aria-pressed={p.id === s.product} onClick={() => setProduct(p.id)}>{p.name}</button>)}</div> : null}
    <p className="tip">{t.tip}</p></div>
    <div className="belt" role="group" aria-label="Tools">{TOOLS.map(x => { const lock = x.level > L && !sand; return <button key={x.id} aria-pressed={x.id === s.tool} className={lock ? 'lock' : ''} onClick={() => setTool(x.id)}><ToolIcon id={x.id} /><span>{lock ? `Level ${x.level}` : x.short}</span></button> })}</div></div>;
}
