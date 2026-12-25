import { useEffect, useRef, useState } from 'react';
import { awardCtx, buyLook, freeCut, startBattle, startBlitz, startDaily, startLesson, toast } from '../store/game';
import { useEco, useMeta, useUI, type Result } from '../store/stores';
import { STYLES, TOOLS } from '../sim/data';
import { AWARDS, CAPES, goalsFor, LESSONS, NEWS, NEWS_TEXT, rivalFor, SKINS, today } from '../sim/extras';
import { makeClient } from '../sim/clients';
import type { Engine } from '../sim/engine';
import { portrait } from '../render/scene';
import { THEMES } from '../themes';
import { Portrait } from './Portrait';
import { Fold } from './Fold';
const money = (n: number) => '$' + Math.round(n).toLocaleString();
export const Marks = ({ n, of = 3 }: { n: number; of?: number }) => <span className="marks" role="img" aria-label={`${n} of ${of} stars`}>{Array.from({ length: of }, (_, i) => <i key={i} className={i < n ? 'on' : ''}>★</i>)}</span>;
const Progress = ({ v }: { v: number }) => <i className="prog"><b style={{ width: `${Math.min(1, Math.max(0, v)) * 100}%` }} /></i>;

export function Modes() {
  const u = useUI(), e = useEco(), m = useMeta(), played = m.daily.day === today(), R = rivalFor(e.trophies), stars = LESSONS.reduce((a, l) => a + (m.school[l.id] ?? 0), 0);
  return <><div className="item"><div><b>Daily challenge</b><span>{played ? `Today: ${Math.round(m.daily.score)}%. ${m.daily.streak ? `${m.daily.streak}-day streak. ` : ''}New one tomorrow.` : `One client, one try, every tool.${m.daily.streak ? ` ${m.daily.streak}-day streak.` : ''}`}</span></div><button className="btn main" disabled={played} onClick={startDaily}>{played ? 'Done' : 'Play'}</button></div>
    <div className="item"><div><b>Buzz Blitz</b><span>Race through buzz cuts. Each round is shorter.{m.blitz ? ` Best: ${m.blitz} rounds.` : ''}</span></div><button className="btn main" onClick={startBlitz}>Play</button></div>
    <div className="item"><div><b>Barber battle</b><span>{e.level < 5 ? 'Unlocks at level 5.' : `Best of three against ${R.name}. “${R.line}” ${e.trophies} won.`}</span></div><button className="btn main" disabled={e.level < 5} onClick={startBattle}>Play</button></div>
    <div className="item"><div><b>Free cut</b><span>No timer, every tool, and mirror cutting.</span></div><button className="btn main" onClick={() => freeCut()}>Play</button></div>
    <Fold title="Barber school" note={`${stars} of 18 stars`}>{LESSONS.map(l => <div className="item" key={l.id}><div><b>{l.name}</b><span>{l.text}</span><Marks n={m.school[l.id] ?? 0} /></div><button className="btn main" onClick={() => startLesson(l.id)}>Start</button></div>)}</Fold>
    <Fold title="Difficulty" note={{ relaxed: 'Relaxed', normal: 'Normal', pro: 'Pro' }[u.difficulty]}><div className="grid">{([['relaxed', 'Relaxed'], ['normal', 'Normal'], ['pro', 'Pro']] as const).map(([id, n]) => <button key={id} aria-pressed={u.difficulty === id} onClick={() => useUI.setState({ difficulty: id })}>{n}</button>)}</div><p className="mute">{{ relaxed: 'Lots more time and easier to please. Pays 15% less.', normal: 'The usual.', pro: 'Less time and pickier clients. Pays 35% more.' }[u.difficulty]}</p>
      <label className="switch"><input type="checkbox" checked={u.earOnly} onChange={ev => useUI.setState({ earOnly: ev.target.checked })} /><span><b>Ear-only mode</b><span>No goal picture, size tips or guides. Tips are 1.5×.</span></span></label></Fold></>;
}

export function Goals() {
  const m = useMeta(), e = useEco(), day = today(), level = m.goals.day === day ? m.goals.level : e.level, n = m.goals.day === day ? m.goals.n : {}, ctx = awardCtx(), list = [...AWARDS].sort((a, b) => +m.awards.includes(b.id) - +m.awards.includes(a.id));
  return <><Fold title="Today’s goals" note={`${goalsFor(day, level).filter(g => (n[g.id] ?? 0) >= g.n).length} of 3 done`} open>{goalsFor(day, level).map(g => { const v = n[g.id] ?? 0; return <div className="goal" key={g.id}><b>{g.text(g.n)}</b><span>{v >= g.n ? 'Done' : `${Math.floor(v)}/${g.n} · ${money(g.cash)}`}</span><Progress v={v / g.n} /></div> })}</Fold>
    <Fold title="Regulars" note={`${m.regulars.length} of 8`}>{m.regulars.length ? m.regulars.map(r => <div className="goal" key={r.seed}><b>{r.name}</b><span>{r.visits} visit{r.visits > 1 ? 's' : ''}, best {Math.round(r.best)}%</span></div>) : <p className="mute">Score 80% or more and some clients will start coming back. Regulars pay more every visit.</p>}</Fold>
    <Fold title="Awards" note={`${m.awards.length} of ${AWARDS.length}`}><div className="awards">{list.map(a => { const got = m.awards.includes(a.id), v = a.at(ctx); return <div key={a.id} className={got ? 'got' : ''}><b>{a.name}</b><span>{a.text}</span>{got ? <em>Got it</em> : <Progress v={v / a.n} />}</div> })}</div></Fold>
    <Fold title="Your record" note={`${e.cuts} cuts`}><dl><dt>Best score</dt><dd>{Math.round(e.best)}%</dd><dt>Great cuts in a row</dt><dd>{e.combo}</dd><dt>Earned from clients</dt><dd>{money(m.stats.earned ?? 0)}</dd><dt>Clean flicks</dt><dd>{(m.stats.flicks ?? 0).toLocaleString()}</dd><dt>Battles won</dt><dd>{e.trophies}</dd></dl>{m.history.length > 0 && <><h3>Last cuts</h3><dl>{m.history.slice(0, 10).map((h, i) => <div key={i} style={{ display: 'contents' }}><dt>{h.name}, {h.style.toLowerCase()}</dt><dd>{Math.round(h.score)}%</dd></div>)}</dl></>}</Fold></>;
}

/** Each picture waits its turn, so opening the book never freezes the page. */
function StyleCard({ id, i }: { id: string; i: number }) {
  const s = STYLES.find(x => x.id === id)!, L = useEco(e => e.level), best = useMeta(m => m.best[id] ?? 0), [on, setOn] = useState(false), lock = s.level > L, c = useRef(makeClient(-1000 - i, 20, { seed: 4000 + i * 7, styleId: id })).current;
  useEffect(() => { const t = setTimeout(() => setOn(true), 60 + i * 45); return () => clearTimeout(t) }, [i]);
  return <button className={'style' + (lock ? ' lock' : '')} onClick={() => { if (lock) toast(`${s.name} unlocks at level ${s.level}`); else { useUI.setState({ panel: null }); freeCut(undefined, id) } }}><span className="ph">{on && <Portrait client={{ ...c, dye: null, beard: 'none', startBeard: false }} size={92} yaw={-52} target />}</span><b>{s.name}</b>{lock ? <span>Level {s.level}</span> : <Marks n={best >= 92 ? 3 : best >= 80 ? 2 : best >= 60 ? 1 : 0} />}</button>;
}
export function StyleBook() { const [open, setOpen] = useState(false), n = useMeta(m => Object.values(m.best).filter(v => v >= 80).length); return <><p className="mute">Tap a style to practise it. You’ve scored 80% or more in {n} of {STYLES.length}.</p>{open ? <div className="book">{[...STYLES].sort((a, b) => a.level - b.level).map((s, i) => <StyleCard key={s.id} id={s.id} i={i} />)}</div> : <button className="btn main" onClick={() => setOpen(true)}>Open the style book</button>}</> }

export function Looks() {
  const m = useMeta(), cash = useEco(e => e.cash), theme = useUI(u => THEMES[u.theme]);
  const row = (kind: 'cape' | 'skin', id: string, name: string, cost: number, bg: string) => { const have = (kind === 'cape' ? m.capes : m.skins).includes(id), on = (kind === 'cape' ? m.cape : m.skin) === id; return <button key={id} aria-pressed={on} disabled={!have && cash < cost} onClick={() => buyLook(kind, id)}><i style={{ background: bg }} /><b>{name}</b><span>{on ? 'Using' : have ? 'Use' : money(cost)}</span></button> };
  return <><Fold title="Capes" note={CAPES.find(c => c.id === m.cape)!.name}><div className="themes">{CAPES.map(c => { const col = c.color ?? theme.accent2; return row('cape', c.id, c.name, c.cost, c.stripes ? `repeating-linear-gradient(90deg,${col} 0 12px,color-mix(in srgb,${col} 75%,#fff) 12px 17px)` : col) })}</div></Fold>
    <Fold title="Clipper colours" note={SKINS.find(c => c.id === m.skin)!.name}><div className="themes">{SKINS.map(c => row('skin', c.id, c.name, c.cost, c.colors ? `linear-gradient(90deg,${c.colors[1]},${c.colors[0]} 40%,${c.colors[1]})` : 'linear-gradient(90deg,#1d2023,#7b838b 40%,#1d2023)'))}</div></Fold></>;
}

export function Handbook() {
  return <><p><b>How a fade works.</b> Set the bald line first with #0. Then go up a guard at a time: #½, #1, #1½ and #2. Each one meets the last, and a flick at the end of the stroke hides the join.</p><p><b>The lever</b> gives you the sizes in between. Open cuts longer, closed cuts shorter.</p><p><b>Going against the grain</b> (upwards) cuts faster than going down.</p>
    <h3>Tools</h3><dl className="tips">{TOOLS.map(t => <div key={t.id}><dt>{t.name}</dt><dd>{t.tip}</dd></div>)}</dl>
    <h3>Touch</h3><p>Swipe beside the head to turn it. Pinch to zoom, and drag with two fingers to move the picture.</p>
    <h3>Keyboard</h3><dl className="keys">{[['1 to 0, −, =, `, \\', 'Tools'], ['[ and ]', 'Size down or up'], ['Q and E, or wheel', 'Lever'], ['Ctrl + wheel', 'Zoom'], ['A and D', 'Turn the head'], ['W', 'Top view'], ['Z', 'Undo'], ['X', 'Use the size tip'], ['Tab', 'Guide lines'], ['H', 'Check my work'], ['F', 'Full screen'], ['Enter', 'Finish']].map(([k, t]) => <div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd>{t}</dd></div>)}</dl></>;
}

/** Shown when the shop opens: what's new after an update, and what the apprentices earned. */
export function Welcome() {
  const away = useUI(u => u.away), news = useMeta(m => m.news), screen = useUI(u => u.screen); if (screen !== 'shop' || !away && news >= NEWS) return null; const isNew = news < NEWS;
  return <div className="ask"><div className="paper" role="dialog" aria-modal="true" aria-label="Welcome back"><h2>{isNew ? 'The shop’s had a refit' : 'Welcome back'}</h2>{away > 0 && <p>Your apprentices made <b>{money(away)}</b> while you were out.</p>}{isNew && <dl className="tips">{NEWS_TEXT.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}<button className="btn main big" autoFocus onClick={() => { useUI.setState({ away: 0 }); useMeta.setState({ news: NEWS }) }}>Open up</button></div></div>;
}

/** Paper scraps for a flawless cut. */
export const Confetti = () => <div className="confetti" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * .12}s`, background: ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7'][i % 5] }} />)}</div>;

/** Draws a before-and-after card and shares it, or saves it where sharing isn't available. */
export async function savePhoto(engine: Engine, r: Result, yaw: number) {
  const W = 1080, H = 1080, cv = document.createElement('canvas'), c = cv.getContext('2d')!, t = THEMES[useUI.getState().theme]; cv.width = W; cv.height = H; c.fillStyle = t.wall; c.fillRect(0, 0, W, H); c.fillStyle = t.wall2; for (let x = 0; x < W; x += 120) c.fillRect(x, 0, 60, H); c.fillStyle = t.dock; c.fillRect(0, 0, W, 150); c.fillStyle = t.metal; c.fillRect(0, 150, W, 8);
  c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.font = '800 84px "Big Shoulders Display",sans-serif'; c.fillText('Fade Craft', 48, 80); c.textAlign = 'right'; c.fillText(r.sandbox ? 'Free cut' : `${Math.round(r.score.total)}%`, W - 48, 80);
  for (const [i, start] of [[0, true], [1, false]] as const) { const x = 40 + i * 510, p = document.createElement('canvas'); c.fillStyle = t.card; c.beginPath(); c.roundRect(x, 210, 490, 640, 28); c.fill(); portrait(p, engine, { yaw, start, size: 480 }); c.drawImage(p, x + 5, 250, 480, 480); c.fillStyle = t.text; c.textAlign = 'center'; c.font = '600 40px "Instrument Sans",sans-serif'; c.fillText(start ? 'Before' : 'After', x + 245, 790) }
  c.fillStyle = t.onWall; c.font = '600 46px "Instrument Sans",sans-serif'; c.fillText(`${r.client.name}, ${(r.client.signature ?? r.client.style.name).toLowerCase()}`, W / 2, 950);
  const blob = await new Promise<Blob | null>(ok => cv.toBlob(ok, 'image/png')); if (!blob) { toast('That didn’t work. Try again.'); return } const file = new File([blob], 'fade-craft.png', { type: 'image/png' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return } catch (e) { if ((e as Error).name === 'AbortError') return } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'fade-craft.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Picture saved.');
}
