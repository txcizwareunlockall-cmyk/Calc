import React, { useEffect, useRef, useState } from 'react';
import { Scene } from '../render/scene';
import { THEMES } from '../themes';
import { GUARDS, guardMm, PRODUCTS, SHEAR_MM, TOOL, TOOLS } from '../sim/data';
import { VIEWS } from '../sim/engine';
import { abandon, engine, finish, rescore, setBlade, setGuard, setLever, setProduct, setTool, setView, tick, turn, TUT } from '../store/game';
import { useEco, useShop, useSim, useUI, type Menu } from '../store/stores';
import { fullscreen, useWide } from './hooks';
import type { ToolId, ViewId } from '../types';
import { Portrait } from './Portrait';
import { ToolIcon } from './Icons';
import { sound } from '../audio';
const VN: [ViewId, string][] = [['front', 'Front'], ['left', 'Left'], ['back', 'Back'], ['right', 'Right'], ['top', 'Top']];
const STEP = 1 / 60;
export function Cut() {
  const cv = useRef<HTMLCanvasElement>(null), scene = useRef<Scene | null>(null), [zoomed, setZoomed] = useState(false), wide = useWide(), menu = useUI(s => s.menu), setMenu = (m: Menu) => useUI.setState({ menu: m });
  const u = useUI(), c = u.client!, view = useSim(s => s.view);
  useEffect(() => {
    const e = engine; if (!cv.current || !e) return; const canvas = cv.current, sc = scene.current = new Scene(canvas, e); let raf = 0, last = performance.now(), acc = 0, px = 0, py = 0, pid = -1, pan: { x: number; y: number } | null = null, rs = 0, swipe: { x: number; y: number } | null = null;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now; const U = useUI.getState(); acc += dt; let n = 0;
      while (acc >= STEP && n++ < 6) { acc -= STEP; if (!U.result && !U.confirm) { const [hx, hy] = sc.toHead(px, py - (sc.touch ? 58 : 0)); if (sc.show) e.pointer(hx, hy, STEP); e.step(STEP) } } if (n > 6) acc = 0;
      tick(dt); const s = useShop.getState().upgrades; sc.draw({ theme: THEMES[U.theme], tiers: { chair: s.chair, lights: s.lights, decor: s.decor, staff: s.staff, clippers: s.clippers }, guides: U.guides && !U.earOnly, heatmap: U.heatmap && !U.earOnly, quality: U.quality }, now); if (now - rs > 450) { rs = now; rescore() }
    };
    raf = requestAnimationFrame(loop); const at = (ev: PointerEvent) => { const r = canvas.getBoundingClientRect(); px = ev.clientX - r.left; py = ev.clientY - r.top };
    const dn = (ev: PointerEvent) => { if (useUI.getState().result) return; ev.preventDefault(); if (pid >= 0 && ev.pointerId !== pid) { if (e.down) e.release(); at(ev); pan = { x: px, y: py }; return } pid = ev.pointerId; canvas.setPointerCapture(pid); at(ev); if (ev.button === 1 || ev.button === 2) { pan = { x: px, y: py }; return } sc.touch = ev.pointerType === 'touch'; sc.show = true; const [hx, hy] = sc.toHead(px, py - (sc.touch ? 58 : 0)); e.x = hx; e.y = hy; sound.start(); if (sc.touch && e.tool !== 'duster' && !sc.onHead(px, py) && !sc.onHead(px, py - 58)) swipe = { x: px, y: py }; else e.press() };
    const mv = (ev: PointerEvent) => { if (pid === -2 || pid >= 0 && ev.pointerId !== pid && !pan) return; at(ev); if (swipe) { const dx = px - swipe.x, dy = py - swipe.y; if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy) * 1.3) { swipe = null; sc.show = false; pid = -2; turn(dx < 0 ? 1 : -1) } else if (Math.abs(dy) > 14 || sc.onHead(px, py - 58)) { swipe = null; e.press() } return } if (pan) { sc.panX += px - pan.x; sc.panY += py - pan.y; pan = { x: px, y: py }; e.dirtyHair = true; return } if (ev.pointerType !== 'touch') { sc.touch = false; sc.show = true } };
    const up = (ev: PointerEvent) => { swipe = null; if (pid === -2) { pid = -1; sc.show = false; return } if (pan) { pan = null; if (ev.pointerId === pid) pid = -1; return } if (ev.pointerId !== pid) return; pid = -1; if (e.down) e.release(); if (ev.pointerType === 'touch') sc.show = false };
    const wh = (ev: WheelEvent) => { ev.preventDefault(); if (e.tool === 'shears') setGuard(e.shear + (ev.deltaY < 0 ? 1 : -1)); else setLever(e.lever - Math.sign(ev.deltaY) * .05) }, no = (ev: Event) => ev.preventDefault(), out = () => { if (pid < 0) sc.show = false };
    const hidden = () => { if (document.hidden) { if (e.down) e.release(); pid = -1; sound.tool('', false, 0, 0) } last = performance.now() };
    canvas.addEventListener('pointerdown', dn); canvas.addEventListener('pointermove', mv); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', out); canvas.addEventListener('wheel', wh, { passive: false }); canvas.addEventListener('contextmenu', no); document.addEventListener('visibilitychange', hidden);
    const key = (ev: KeyboardEvent) => { const U = useUI.getState(); if (U.result || (ev.target as HTMLElement).closest('input,textarea')) return; const k = ev.key.toLowerCase(), t = TOOLS.find(x => x.key === ev.key); if (t) setTool(t.id); else if (k === 'q') setLever(e.lever - .05); else if (k === 'e') setLever(e.lever + .05); else if (k === '[') setGuard((e.tool === 'shears' ? e.shear : e.guard) - 1); else if (k === ']') setGuard((e.tool === 'shears' ? e.shear : e.guard) + 1); else if (k === 'tab') { ev.preventDefault(); useUI.setState({ guides: !U.guides }) } else if (k === 'a') turn(-1); else if (k === 'd') turn(1); else if (k === 'w') setView(e.view === 'top' ? 'front' : 'top'); else if (k === 'h') useUI.setState({ heatmap: !U.heatmap }); else if (k === 'r') { sc.zoom = 1; sc.panX = sc.panY = 0; setZoomed(false); setView('front') } else if (k === 'enter') { ev.preventDefault(); if (U.confirm) finish(); else useUI.setState({ confirm: true }) } else if (k === 'f') fullscreen(); else if (k === 'escape') useUI.setState(U.confirm ? { confirm: false } : { menu: null }) };
    addEventListener('keydown', key); return () => { cancelAnimationFrame(raf); removeEventListener('keydown', key); document.removeEventListener('visibilitychange', hidden); sound.tool('', false, 0, 0); canvas.removeEventListener('pointerdown', dn); canvas.removeEventListener('pointermove', mv); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('wheel', wh); canvas.removeEventListener('contextmenu', no) };
  }, []);
  useEffect(() => { if (wide) setMenu(null) }, [wide]);
  const zoom = () => { const s = scene.current; if (!s) return; const z = !zoomed; s.zoom = z ? 1.5 : 1; s.panX = 0; s.panY = z ? 30 : 0; setZoomed(z) };
  const blue = u.blueprint && !u.earOnly;
  const flip = (m: Menu) => setMenu(menu === m ? null : m), tool = useSim(s => s.tool), size = useSizeLabel(), recent = u.recent;
  const View = <div className="grid">{VN.map(([id, n]) => <button key={id} aria-pressed={view === id} onClick={() => { setView(id); setMenu(null) }}>{n}</button>)}<button aria-pressed={zoomed} onClick={() => { zoom(); setMenu(null) }}>Zoom in</button></div>;
  const sized = tool === 'clipper' || tool === 'shears', step = (d: number) => engine && setGuard((tool === 'shears' ? engine.shear : engine.guard) + d);
  return <div className={'cut' + (wide ? ' wide' : '')}>
    <Top open={menu === 'score'} onScore={wide ? undefined : () => flip('score')} />
    {u.tut >= 0 && <section className="tut" role="status"><p><b>Tip {u.tut + 1} of {TUT.length}.</b> {TUT[u.tut]}</p><button className="link" onClick={() => useUI.setState({ tut: -1 })}>Skip</button></section>}
    <div className="mainrow">
      {wide && <aside className="dock"><section className="paper"><Tools done={() => {}} /></section><section className="paper"><Size /></section></aside>}
      <div className="stage">
        <canvas ref={cv} className="view" aria-label="Barber chair" onPointerDown={() => setMenu(null)} />
        {blue && <div className="blue"><Portrait engine={engine} size={wide ? 120 : 78} yaw={VIEWS[view].yaw} pitch={VIEWS[view].pitch} target /><span>Goal</span></div>}
        <button className="turn l" aria-label="Turn left" onClick={() => turn(-1)}>‹</button><button className="turn r" aria-label="Turn right" onClick={() => turn(1)}>›</button>
        {u.heatmap && !u.earOnly && <div className="legend"><i style={{ background: '#e63c32' }} />Too long<i style={{ background: '#3278eb' }} />Too short</div>}
        {!wide && menu && <Sheet name={menu} close={() => setMenu(null)}>{menu === 'client' ? <Request /> : menu === 'view' ? <><h3>Turn the head</h3>{View}<p className="mute">You can also swipe beside the head.</p></> : menu === 'tool' ? <Tools done={() => setMenu(null)} /> : menu === 'size' ? <Size /> : menu === 'help' ? <Help /> : <Scores />}</Sheet>}
      </div>
      {wide && <aside className="dock"><section className="paper"><Scores /></section><section className="paper"><h3>View</h3>{View}</section><section className="paper"><Request /></section><section className="paper"><Help /></section></aside>}
    </div>
    {!wide && <><div className="quick"><div className="recent" role="group" aria-label="Recent tools">{recent.map(id => <button key={id} aria-pressed={id === tool} aria-label={TOOL[id].name} onClick={() => { setTool(id); setMenu(null) }}><ToolIcon id={id} /></button>)}</div>{sized && <div className="step" role="group" aria-label="Size"><button aria-label="Smaller" onClick={() => step(-1)}>−</button><b>{size}</b><button aria-label="Bigger" onClick={() => step(1)}>+</button></div>}</div>
      <nav className="bar5" aria-label="Menus">{([['client', 'Client', c.name], ['view', 'View', VN.find(v => v[0] === view)![1]], ['tool', 'Tool', TOOL[tool].short], ['size', 'Size', size], ['help', 'Help', u.heatmap && !u.earOnly ? 'Checking' : 'Guides']] as const).map(([id, label, value]) => <button key={id} aria-expanded={menu === id} onClick={() => flip(id)}><b>{value}</b><span>{label}</span></button>)}</nav></>}
    {u.confirm && <div className="ask" role="dialog" aria-modal="true"><div className="paper"><h2>Finish the cut?</h2><p>{u.sandbox ? 'See how it turned out.' : `${c.name} will check the mirror and pay.`}</p><div className="row"><button className="btn" onClick={() => useUI.setState({ confirm: false })}>Keep cutting</button><button className="btn main" autoFocus onClick={() => { useUI.setState({ confirm: false }); finish() }}>Finish</button></div><button className="link" onClick={abandon}>{u.battle ? 'Quit the battle' : 'Leave without finishing'}</button></div></div>}
  </div>;
}
/** A small menu that slides up from the bar. Tap outside, press back, or pull it down to close. */
function Sheet({ name, close, children }: { name: string; close: () => void; children: React.ReactNode }) { const y = useRef(-1), [d, setD] = useState(0);
  return <section className={'pop paper ' + name} aria-label="Menu" style={d ? { translate: `0 ${d}px` } : undefined}><button className="grab" aria-label="Close menu" onClick={close} onPointerDown={e => { y.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={e => { if (y.current >= 0) setD(Math.max(0, e.clientY - y.current)) }} onPointerUp={() => { if (d > 36) close(); y.current = -1; setD(0) }} onPointerCancel={() => { y.current = -1; setD(0) }}><i /></button>{children}</section> }
function Help() { const u = useUI(); return <><h3>Help while cutting</h3>{u.earOnly ? <p>Ear-only mode is on, so there are no guides for this cut.</p> : ([['guides', 'Guide lines', 'Shows where each guard goes.'], ['heatmap', 'Check my work', 'Red is too long, blue is too short.'], ['blueprint', 'Goal picture', 'A small picture of the finished cut.']] as const).map(([k, n, t]) => <label className="switch" key={k}><input type="checkbox" checked={u[k]} onChange={e => useUI.setState({ [k]: e.target.checked })} /><span><b>{n}</b><span>{t}</span></span></label>)}</> }
function useSizeLabel() { const s = useSim(); return s.tool === 'clipper' ? GUARDS[s.guard].label : s.tool === 'shears' ? `${SHEAR_MM[s.shear]} mm` : s.tool === 'product' ? { clay: 'Clay', pomade: 'Pomade', salt: 'Sea salt' }[s.product] : 'None' }
function Request() { const c = useUI(s => s.client)!, ear = useUI(s => s.earOnly), b = useUI(s => s.battle);
  return <><h3>{c.name}: {c.signature ?? c.style.name}</h3><p className="mute">{b ? `Battle, round ${b.round} of 3` : c.vip ? 'VIP, needs 85%' : c.personality}</p><p className="say">“{c.dialogue}”</p>{!ear && <ul>{c.specs.map(s => <li key={s}>{s}</li>)}</ul>}</> }
function Top({ open, onScore }: { open: boolean; onScore?: () => void }) {
  const { score, left, total, heat, redness } = useSim(), confirm = useUI(u => u.confirm), warn = heat > .75 ? 'Clippers are hot' : redness > .3 ? 'Skin is getting red' : '';
  return <header className="hud"><button className="pct" aria-expanded={onScore ? open : undefined} disabled={!onScore} onClick={onScore}><strong>{Math.round(score?.total ?? 0)}%</strong><span>Score</span></button><div className="mid">{total > 0 && <Meter n={`Time ${Math.floor(Math.max(0, left) / 60)}:${String(Math.floor(Math.max(0, left)) % 60).padStart(2, '0')}`} v={left / total} bad={left / total < .2} />}{warn && <b className="warn" role="status">{warn}</b>}</div><button className="btn main" onClick={() => useUI.setState({ confirm: true })} disabled={confirm}>Finish</button></header>;
}
function Scores() { const { score, heat, redness } = useSim();
  return <><h3>How it’s going</h3><div className="bars">{([['Length', score?.length], ['Blend', score?.blend], ['Sides match', score?.symmetry], ['Line-up', score?.lineup], ['Clean', score?.safety]] as const).map(([n, v]) => <div key={n} className="bar"><span>{n}</span><i><b style={{ width: `${(v ?? 0) * 100}%` }} /></i></div>)}</div>{score && <p>{score.note}</p>}<div className="two"><Meter n="Clipper heat" v={heat} bad={heat > .75} /><Meter n="Redness" v={redness} bad={redness > .3} /></div></> }
const Meter = ({ n, v, bad }: { n: string; v: number; bad: boolean }) => <div className={'meter' + (bad ? ' bad' : '')}><span>{n}</span><i><b style={{ width: `${Math.min(1, Math.max(0, v)) * 100}%` }} /></i></div>;
const KINDS: [string, ToolId[]][] = [['Cut', ['clipper', 'shears', 'thinning']], ['Edges and shave', ['trimmer', 'foil', 'foam', 'razor', 'towel']], ['Finish', ['comb', 'spray', 'dryer', 'product', 'duster']]];
function Tools({ done }: { done: () => void }) { const cur = useSim(s => s.tool), L = useEco(e => e.level), sand = useUI(u => u.sandbox);
  return <>{KINDS.map(([n, ids]) => <div key={n}><h3>{n}</h3><div className="belt">{ids.map(id => { const x = TOOL[id], lock = x.level > L && !sand; return <button key={id} aria-pressed={id === cur} className={lock ? 'lock' : ''} onClick={() => { setTool(id); if (!lock) done() }}><ToolIcon id={id} /><span>{lock ? `Level ${x.level}` : x.short}</span></button> })}</div></div>)}</> }
function Size() { const s = useSim(), g = GUARDS[s.guard];
  return <>{s.tool === 'clipper' ? <><h3>Guard</h3><div className="grid five">{GUARDS.map((x, i) => <button key={x.id} aria-pressed={i === s.guard} onClick={() => setGuard(i)}>{x.label}</button>)}</div><label className="lever"><span>Lever: cuts to <b>{guardMm(g, s.lever).toFixed(1)} mm</b></span><input type="range" min="0" max="1" step=".01" value={s.lever} disabled={g.closed === g.open} onChange={e => setLever(+e.target.value)} /></label><h3>Blade</h3><div className="grid two"><button aria-pressed={s.blade === 'taper'} onClick={() => setBlade('taper')}>Taper, softer</button><button aria-pressed={s.blade === 'fade'} onClick={() => setBlade('fade')}>Fade, closer</button></div></>
    : s.tool === 'shears' ? <><h3>Cut down to</h3><div className="grid four">{SHEAR_MM.map((x, i) => <button key={x} aria-pressed={i === s.shear} onClick={() => setGuard(i)}>{x} mm</button>)}</div></>
      : s.tool === 'product' ? <><h3>Product</h3><div className="grid">{PRODUCTS.map(p => <button key={p.id} aria-pressed={p.id === s.product} onClick={() => setProduct(p.id)}>{p.name}</button>)}</div></> : <h3>{TOOL[s.tool].name}</h3>}<p className="mute">{s.tool === 'clipper' || s.tool === 'shears' || s.tool === 'product' ? '' : 'This tool has no sizes. '}{TOOL[s.tool].tip}</p></> }
