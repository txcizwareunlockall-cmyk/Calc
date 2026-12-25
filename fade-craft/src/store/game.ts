import type { Client, Signature, StyleSpec, ToolId, UpgradeId, ViewId, VipKind } from '../types';
import { Engine } from '../sim/engine';
import { makeClient } from '../sim/clients';
import { GUARDS, SHEAR_MM, SKILLS, snapLever, STYLES, TOOL, UPGRADES, VIPS, xpFor, BLADES } from '../sim/data';
import { packTarget, unpackTarget } from '../sim/target';
import { buildMasks } from '../sim/head';
import { sound } from '../audio';
import { useEco, useShop, useSim, useUI, type Result } from './stores';

export let engine: Engine | null = null;
const lvl = (id: string) => useEco.getState().skills[id] ?? 0, tier = (id: UpgradeId) => useShop.getState().upgrades[id];
const ui = useUI.setState, sim = useSim.setState;
let uid = 1, started = 0, toastT = 0;
export function toast(t: string) { ui({ toast: t }); clearTimeout(toastT); toastT = window.setTimeout(() => ui({ toast: '' }), 3200) }

export function fillQueue() {
  const q = [...useUI.getState().next], L = useEco.getState().level;
  while (q.length < 3) { const kinds = Object.keys(VIPS) as VipKind[], due = useUI.getState().vipDue, vip = due ?? (L >= 4 && Math.random() < .06 + lvl('vip') * .035 + useEco.getState().rep * .008 && !q.some(c => c.vip) ? kinds[Math.floor(Math.random() * 4)] : null); if (due) ui({ vipDue: null }); q.push(makeClient(uid++, L, { vip: vip && STYLES.find(s => s.id === VIPS[vip].style)!.level <= L + 8 ? vip : null, styleId: L === 1 && !useEco.getState().cuts && !q.length ? 'buzz' : undefined })) }
  ui({ next: q });
}
export const skipClient = (id: number) => { ui({ next: useUI.getState().next.filter(c => c.id !== id) }); fillQueue() };

export function startCut(c: Client, o: { sandbox?: boolean; signature?: Signature; seconds?: number } = {}) {
  sound.start(); sound.bell(); let target; if (o.signature) { try { target = unpackTarget(o.signature.data, buildMasks(c.recession)); c = { ...c, signature: o.signature.name, beard: 'none', startBeard: false, specs: [`House signature: ${o.signature.name}`, 'Match the blueprint'], dialogue: `Give me the ${o.signature.name}. I’ve seen it around.` } } catch { toast('That signature is damaged.'); return } }
  const e = engine = new Engine(c, target), shop = useShop.getState().upgrades, s = useUI.getState();
  e.assist = s.assist; e.perks = { speed: lvl('speed'), cool: lvl('cool'), steady: lvl('steady'), scoop: lvl('scoop'), zero: lvl('zero'), clipperTier: shop.clippers };
  const total = o.sandbox ? 0 : o.seconds ?? Math.round(c.patience * (1 + lvl('patience') * .12 + shop.chair * .1) * (s.event === 'rush' ? .72 : 1)); started = 0;
  const tut = !useEco.getState().tutorial && !o.sandbox && !o.seconds; e.guard = 4; e.lever = 0; sim({ tool: 'clipper', guard: 4, lever: 0, shear: 4, blade: 'taper', product: e.product, view: 'front', score: null, heat: 0, left: total, total, redness: 0 });
  ui({ screen: 'cut', client: c, result: null, sandbox: !!o.sandbox, tut: tut ? 0 : -1, next: s.next.filter(n => n.id !== c.id), panel: null, menu: null, heatmap: false, confirm: false, recent: ['clipper', 'trimmer', 'shears'] }); (window as unknown as { __engine: Engine }).__engine = e;
}
/** Runs once per animation frame, on top of the fixed-step engine. */
export function tick(dt: number) {
  const e = engine, u = useUI.getState(); if (!e || u.screen !== 'cut' || u.result || u.confirm) { sound.tool('', false, 0, 0); return }
  started += dt; const s = useSim.getState(); sound.tool(e.tool, e.down, e.load, e.guard);
  for (const v of e.events.splice(0)) { if (v === 'snip') sound.snip(); else if (v === 'nick') { sound.nick(); navigator.vibrate?.(60) } else if (v === 'flick') sound.flick(); else if (v === 'scrape' && Math.random() < .12) sound.scrape() }
  if (s.total) { const left = s.total - started; if (left <= 0) { finish(true); return } if (Math.ceil(left) !== Math.ceil(s.left)) sim({ left }) }
  if (Math.abs(e.heat - s.heat) > .02) sim({ heat: e.heat });
}
export function rescore() { const e = engine; if (!e || useUI.getState().screen !== 'cut' || useUI.getState().result) return; const sc = e.score(); sim({ score: sc, redness: sc.redness }); const t = useUI.getState().tut; if (t >= 0) tutorial(t, e) }

export const TUT = ['Welcome! He wants a #2 buzz cut. The #2 guard is already on. Hold and stroke the clippers up over his hair.', 'Nice. Flick upwards as you let go to feather the edge. Now turn the head with the side arrows and do the sides and back.', 'Open View and pick Top. Keep going until Length is over 80%. Tap your score to see it.', 'Open Tool, pick Trimmer, and run it along the white dotted hairline to clean up the fuzz.', 'Last step: open Tool, pick Duster, and brush the loose hair off the cape, then tap Finish.'];
function tutorial(t: number, e: Engine) { const s = useSim.getState().score; if (!s) return; if (t === 0 && e.changed() > 1.2) ui({ tut: 1 }); else if (t === 1 && e.changed() > 6) ui({ tut: 2 }); else if (t === 2 && s.length > .8) ui({ tut: 3 }); else if (t === 3 && s.lineup > .8) ui({ tut: 4 }) }

export function setTool(t: ToolId) { if (!engine) return; const L = useEco.getState().level; if (TOOL[t].level > L && !useUI.getState().sandbox) { toast(`${TOOL[t].name} unlocks at level ${TOOL[t].level}`); return } if (engine.down) engine.release(); engine.tool = t; sound.click(); sim({ tool: t }); const r = useUI.getState().recent; if (!r.includes(t)) ui({ recent: [...r.slice(1), t] }) }
export function setGuard(i: number) { if (!engine) return; if (engine.tool === 'shears') { i = Math.min(SHEAR_MM.length - 1, Math.max(0, i)); engine.shear = i; sim({ shear: i }) } else { i = Math.min(GUARDS.length - 1, Math.max(0, i)); engine.guard = i; sim({ guard: i }) } sound.click(); navigator.vibrate?.(8) }
export function setLever(v: number) { if (!engine) return; const was = engine.lever, n = snapLever(v); engine.lever = n; if (n !== was && n % .25 === 0) { sound.click(); navigator.vibrate?.(6) } sim({ lever: n }) }
export function setBlade(b: 'taper' | 'fade') { if (!engine) return; const B = BLADES.find(x => x.id === b)!; if (B.level > useEco.getState().level && !useUI.getState().sandbox) { toast(`${B.name} unlocks at level ${B.level}`); return } engine.blade = b; sound.click(); sim({ blade: b }) }
export function setProduct(p: 'clay' | 'pomade' | 'salt') { if (engine) { engine.product = p; sim({ product: p }) } }
export function setView(v: ViewId) { if (engine) { if (engine.down) engine.release(); engine.setView(v); sim({ view: v }) } }
export function turn(d: 1 | -1) { if (engine) { engine.turn(d); sim({ view: engine.view }) } }

const LINES = { great: ['That’s the cleanest I’ve ever looked.', 'Bro. The blend. Unreal.', 'I’m sending everyone I know here.'], good: ['Looks good, thanks.', 'Yeah, that’s what I asked for.', 'Nice one. See you in two weeks.'], ok: ['It’ll do.', 'It’s… fine. Bit uneven.', 'I’ll wear a hat this week.'], bad: ['What happened back there?', 'I’m not paying full price for this.', 'My mum could do better.'] };
const any = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
export function gainXp(xp: number) { const e = useEco.getState(); let { level, points } = e, x = e.xp + xp, up = 0; while (level < 50 && x >= xpFor(level)) { x -= xpFor(level); level++; points++; up++ } useEco.setState({ xp: level >= 50 ? 0 : x, level, points }); return up }
export function finish(timeout = false) {
  const e = engine, u = useUI.getState(), c = u.client; if (!e || !c || u.result) return; if (e.down) e.release(); sound.tool('', false, 0, 0); const score = e.score(), eco = useEco.getState(), T = score.total;
  if (u.sandbox) { ui({ result: { score, client: c, pay: 0, tip: 0, extra: [], xp: 0, leveled: 0, line: 'Free cut. Save it as a house signature if you like it.', ok: true, timeout: false, sandbox: true }, tut: -1 }); return }
  const S = useSim.getState(), extra: Result['extra'] = [];
  if (u.battle) {
    const rival = Math.min(97, 66 + eco.level * .5 + u.battle.round * 4 + Math.random() * 14), w: [number, number] = [u.battle.wins[0] + (T >= rival ? 1 : 0), u.battle.wins[1] + (T < rival ? 1 : 0)], done = w[0] === 2 || w[1] === 2 || u.battle.round === 3, won = done && w[0] > w[1], xp = Math.round(T * .8 + (won ? 150 : 0)); if (won) { extra.push({ label: 'Tournament prize', amount: 300 + eco.level * 15 }); useEco.setState({ trophies: eco.trophies + 1, cash: eco.cash + 300 + eco.level * 15 }); sound.cash() }
    const leveled = gainXp(xp); ui({ result: { score, client: c, pay: 0, tip: 0, extra, xp, leveled, line: done ? (won ? 'You win the battle. The trophy’s yours.' : 'They took it this time.') : T >= rival ? 'You take the round.' : 'They take the round.', ok: T >= rival, timeout, sandbox: false, battle: { round: u.battle.round, you: T, rival, wins: w, done } }, battle: done ? null : { round: u.battle.round + 1, wins: w } }); return
  }
  const need = c.vip ? 85 : { Patient: 55, Chatty: 58, Rushed: 58, Picky: 66, Perfectionist: 70 }[c.personality], ok = T >= need && !timeout, combo = T >= 90 && !timeout ? eco.combo + 1 : 0;
  const pay = Math.round(c.pay * (1 + eco.level * .02) * (ok ? 1 : T > 40 ? .5 : 0)); let tip = ok ? c.pay * .75 * Math.max(0, (T - need + 8) / (108 - need)) * (1 + lvl('tips') * .15 + tier('decor') * .12) * (u.earOnly ? 1.5 : 1) * (u.event === 'rush' ? 1.5 : 1) * (1 + Math.min(.5, combo * .1)) : 0; tip = Math.round(tip);
  if (ok && lvl('merch') && T > 80) extra.push({ label: 'Product sale', amount: lvl('merch') * 6 }); if (tier('staff')) extra.push({ label: 'Apprentices', amount: Math.round(tier('staff') * (6 + Math.min(300, started) * .07) * (1 + eco.level * .03)) });
  if (u.event === 'inspector') { const clean = score.loose < 12 && !score.nicks; extra.push({ label: clean ? 'Inspector: spotless' : 'Inspector: fined', amount: clean ? 50 + eco.level * 3 : -20 }); ui({ event: 'none' }) }
  const speed = S.total ? Math.max(0, S.left / S.total - .25) : 0, xp = Math.round((T * .55 + (c.vip ? 60 : 0) + combo * 8 + (ok ? speed * 45 : 0)) * (1 + tier('lights') * .12)), sum = pay + tip + extra.reduce((a, x) => a + x.amount, 0), stars = T / 20;
  useEco.setState({ cash: Math.max(0, eco.cash + sum), rep: Math.min(5, Math.max(0, eco.rep + (stars - eco.rep) * (c.vip ? .3 : .12))), combo, best: Math.max(eco.best, T), cuts: eco.cuts + 1, tutorial: true }); const leveled = gainXp(xp); if (sum > 0) sound.cash(); if (leveled) setTimeout(() => sound.level(), 500);
  ui({ tut: -1, result: { score, client: c, pay, tip, extra, xp, leveled, ok, timeout, sandbox: false, line: timeout ? 'Sorry, I’ve run out of time. I have to go.' : any(LINES[T >= 90 ? 'great' : ok ? 'good' : T > 50 ? 'ok' : 'bad']) } });
}
export function leaveResult() {
  const u = useUI.getState(), L = useEco.getState().level; if (u.battle && u.result?.battle && !u.result.battle.done) { battleRound(); return }
  let { event, eventLeft } = u; if (event === 'rush' && !u.result?.sandbox && --eventLeft <= 0) { event = 'none'; toast('Rush hour’s over.') } else if (event === 'none' && !u.sandbox && L >= 3 && Math.random() < .2) { if (Math.random() < .55) { event = 'rush'; eventLeft = 3; toast('Saturday rush: next 3 clients tip 1.5×, but won’t wait as long.') } else { event = 'inspector'; toast('An inspector’s watching. Finish the next cut clean, with no nicks.') } }
  engine = null; ui({ screen: 'shop', client: null, result: null, sandbox: false, event, eventLeft, battle: null }); fillQueue();
}
/** Walk away from a cut: no pay, no penalty beyond the lost combo. */
export function abandon() { const u = useUI.getState(); sound.tool('', false, 0, 0); if (!u.sandbox) useEco.setState({ combo: 0 }); engine = null; ui({ screen: 'shop', client: null, result: null, sandbox: false, battle: null, confirm: false, menu: null, tut: -1 }); fillQueue() }
/** Back button: closes the top-most thing. Returns false when there is nothing left to close. */
export function goBack() { const u = useUI.getState(); if (u.result) leaveResult(); else if (u.confirm) ui({ confirm: false }); else if (u.menu) ui({ menu: null }); else if (u.screen === 'cut') ui({ confirm: true }); else if (u.panel) ui({ panel: null }); else return false; return true }
export function startBattle() { ui({ battle: { round: 1, wins: [0, 0] } }); battleRound() }
function battleRound() { const L = useEco.getState().level; startCut(makeClient(uid++, L), { seconds: 210 }) }
export function freeCut(sig?: Signature) { const c = makeClient(uid++, 20, { styleId: any(STYLES).id }), style: StyleSpec = c.style; startCut({ ...c, dialogue: 'Do whatever you like. I trust you.', specs: sig ? c.specs : [`Guide shown: ${style.name}`, 'No timer, every tool unlocked'] }, { sandbox: true, signature: sig }) }
export function saveSignature(name: string) { const e = engine, s = useShop.getState(); if (!e) return; if (s.signatures.length >= 12) { toast('You already have 12. Delete one first.'); return } useShop.setState({ signatures: [...s.signatures, { id: Date.now().toString(36), name: name.trim().slice(0, 24) || 'Signature', data: packTarget(e.len) }] }); toast('Saved to house signatures.') }
export function addSignature(code: string) { const o = JSON.parse(code) as Signature; if (typeof o.name !== 'string' || typeof o.data !== 'string') throw new Error('That isn’t a style code.'); unpackTarget(o.data, buildMasks(0)); const s = useShop.getState(); if (s.signatures.length >= 12) throw new Error('You already have 12. Delete one first.'); useShop.setState({ signatures: [...s.signatures, { id: Date.now().toString(36), name: o.name.slice(0, 24), data: o.data }] }) }
export function buyUpgrade(id: UpgradeId) { const t = tier(id), cost = UPGRADES[id].cost[t + 1], e = useEco.getState(); if (cost === undefined || e.cash < cost) return; useEco.setState({ cash: e.cash - cost }); useShop.setState({ upgrades: { ...useShop.getState().upgrades, [id]: t + 1 } }); sound.cash() }
export function buySkill(id: string) { const e = useEco.getState(), S = SKILLS.find(s => s.id === id)!, n = e.skills[id] ?? 0; if (e.points < 1 || n >= S.max) return; useEco.setState({ points: e.points - 1, skills: { ...e.skills, [id]: n + 1 } }); sound.level() }
