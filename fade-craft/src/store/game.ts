import type { Client, DyeId, Mode, Score, Signature, StyleSpec, ToolId, UpgradeId, ViewId, VipKind } from '../types';
import { Engine } from '../sim/engine';
import { makeClient } from '../sim/clients';
import { AWARDS, CAPES, chatter, dayBefore, daySeed, goalsFor, LESSONS, NEWS, OUCH, rivalFor, SKINS, today, type AwardCtx } from '../sim/extras';
import { GUARDS, guardMm, SHEAR_MM, SKILLS, snapLever, STYLES, TOOL, TOOLS, UPGRADES, VIPS, xpFor, BLADES } from '../sim/data';
import { packTarget, unpackTarget } from '../sim/target';
import { buildMasks } from '../sim/head';
import { sound } from '../audio';
import { useEco, useMeta, useShop, useSim, useUI, type Hint, type Result } from './stores';

export let engine: Engine | null = null;
const lvl = (id: string) => useEco.getState().skills[id] ?? 0, tier = (id: UpgradeId) => useShop.getState().upgrades[id];
const ui = useUI.setState, sim = useSim.setState;
let uid = 1, started = 0, toastT = 0;
export function toast(t: string) { ui({ toast: t }); clearTimeout(toastT); toastT = window.setTimeout(() => ui({ toast: '' }), 3200) }

export function fillQueue() {
  const q = [...useUI.getState().next], L = useEco.getState().level;
  while (q.length < 3) { const kinds = Object.keys(VIPS) as VipKind[], due = useUI.getState().vipDue, vip = due ?? (L >= 4 && Math.random() < .06 + lvl('vip') * .035 + useEco.getState().rep * .008 && !q.some(c => c.vip) ? kinds[Math.floor(Math.random() * 4)] : null); if (due) ui({ vipDue: null });
    const back = !vip && useEco.getState().cuts > 1 && Math.random() < .22 ? any(useMeta.getState().regulars.filter(r => !q.some(c => c.seed === r.seed || c.name === r.name))) : undefined;
    if (back) { const c = makeClient(uid++, L, { seed: back.seed, styleId: back.styleId }); q.push({ ...c, visits: back.visits, dialogue: any(['Same again, please.', 'The usual, boss.', 'You know what I like.']) }); continue }
    const fresh = () => makeClient(uid++, L, { vip: vip && STYLES.find(s => s.id === VIPS[vip].style)!.level <= L + 8 ? vip : null, styleId: L === 1 && !useEco.getState().cuts && !q.length ? 'buzz' : undefined }); let c = fresh(); for (let i = 0; i < 6 && q.some(x => x.name === c.name); i++) c = fresh(); q.push(c) }
  ui({ next: q });
}
export const skipClient = (id: number) => { ui({ next: useUI.getState().next.filter(c => c.id !== id) }); fillQueue() };

export function startCut(c: Client, o: { sandbox?: boolean; signature?: Signature; seconds?: number; mode?: Mode } = {}) {
  sound.start(); sound.bell(); let target; if (o.signature) { try { target = unpackTarget(o.signature.data, buildMasks(c.recession)); c = { ...c, signature: o.signature.name, beard: 'none', startBeard: false, specs: [`House signature: ${o.signature.name}`, 'Match the blueprint'], dialogue: `Give me the ${o.signature.name}. I’ve seen it around.` } } catch { toast('That signature is damaged.'); return } }
  const e = engine = new Engine(c, target), shop = useShop.getState().upgrades, s = useUI.getState();
  e.assist = s.assist; e.perks = { speed: lvl('speed'), cool: lvl('cool'), steady: lvl('steady'), scoop: lvl('scoop'), zero: lvl('zero'), clipperTier: shop.clippers };
  const mode = o.mode ?? 'normal'; e.still = mode !== 'normal' && mode !== 'battle' || !useEco.getState().tutorial; short0 = 0; best0 = -1; sayAt = 0; chatAt = 12 + Math.random() * 14; nicks0 = 0; const total = o.sandbox ? 0 : o.seconds ?? Math.round(c.patience * (1 + lvl('patience') * .12 + shop.chair * .1) * (s.event === 'rush' ? .72 : 1) * { relaxed: 1.6, normal: 1, pro: .8 }[s.difficulty]); started = 0;
  const tut = !useEco.getState().tutorial && !o.sandbox && !o.seconds; e.guard = 4; e.lever = 0; sim({ tool: 'clipper', guard: 4, lever: 0, shear: 4, blade: 'taper', product: e.product, view: 'front', score: null, heat: 0, left: total, total, redness: 0, dye: e.dye, undo: 0, hint: null });
  ui({ mode, mirror: false, say: '', awards: [], screen: 'cut', client: c, result: null, sandbox: !!o.sandbox, tut: tut ? 0 : -1, next: s.next.filter(n => n.id !== c.id), panel: null, menu: null, heatmap: false, confirm: false, recent: ['clipper', 'trimmer', 'shears'] }); (window as unknown as { __engine: Engine }).__engine = e;
}
let short0 = 0, best0 = -1, sayAt = 0, chatAt = 20, nicks0 = 0, purr = 0;
export const buzz = (ms: number) => { if (useUI.getState().haptic) navigator.vibrate?.(ms) };
const speak = (t: string, mood: number) => { sayAt = started; ui({ say: t }); if (engine) engine.mood = mood };
/** Clients notice what you do: they wince, cheer up, worry about the time, or just chat. */
function react(e: Engine, sc: Score) {
  const u = useUI.getState(), S = useSim.getState(), since = started - sayAt; if (u.say && since > 4) { ui({ say: '' }); e.mood = .35 } if (u.mode === 'lesson' || u.sandbox || u.tut >= 0) return;
  const short = e.tooShort(), n = e.nicks.length; if (best0 < 0) { best0 = sc.total; short0 = short; return }
  if (n > nicks0) speak(any(OUCH.nick), -.6); else if (short > short0 + 28) { speak(any(OUCH.short), -.5); short0 = short } else if (since > 6) { if (sc.redness > .35 && e.mood > 0) speak(any(OUCH.red), -.3); else if (sc.total > best0 + 14) { speak(any(OUCH.good), .9); best0 = sc.total } else if (S.total && S.left / S.total < .2 && S.left / S.total > .17) speak(any(OUCH.late), 0); else if (started > chatAt) { chatAt = started + 26 + Math.random() * 20; speak(chatter(e.client.personality), .5) } }
  nicks0 = n; short0 = Math.min(short0, short);
}
/** The guard or shears setting that suits the patch under the tool. */
function suggest(e: Engine): Hint | null {
  if (useUI.getState().earOnly || !useUI.getState().guides || !['clipper', 'shears', 'trimmer'].includes(e.tool)) return null; const m = e.suggest(); if (m < 0) return null;
  if (m > 25) { const i = SHEAR_MM.findIndex(l => l >= m * .93), k = i < 0 ? SHEAR_MM.length - 1 : i; return e.tool === 'shears' && e.shear === k ? null : { label: `Shears, ${SHEAR_MM[k]} mm`, tool: 'shears', size: k, lever: 0 } }
  let b = 0, L = 0, mm = Infinity; GUARDS.forEach((g, i) => { for (const l of [0, .5, 1]) { const v = guardMm(g, l); if (v >= m * .92 - .1 && v < mm) { mm = v; b = i; L = l } } }); return e.tool === 'clipper' && e.guard === b && Math.abs(e.lever - L) < .2 || e.tool === 'trimmer' && m < 1 ? null : { label: GUARDS[b].label + (L === 1 ? ' open' : L ? ' half open' : ''), tool: 'clipper', size: b, lever: L };
}
export function takeHint() { const h = useSim.getState().hint; if (!h || !engine) return; setTool(h.tool); setGuard(h.size); if (h.tool === 'clipper') setLever(h.lever); sim({ hint: null }) }
export function undo() { if (!engine) return; if (engine.undo()) { sound.click(); buzz(12); best0 = Math.min(best0, 100); sim({ undo: engine.history.length }); rescore() } else toast('Nothing to undo.') }
/** Runs once per animation frame, on top of the fixed-step engine. */
export function tick(dt: number) {
  const e = engine, u = useUI.getState(); if (!e || u.screen !== 'cut' || u.result || u.confirm) { sound.tool('', false, 0, 0); return }
  started += dt; const s = useSim.getState(); sound.tool(e.tool, e.down, e.load, e.guard); e.mirror = u.mirror && u.sandbox;
  if (e.down && e.load > .3 && started > purr) { purr = started + .11; buzz(7) }
  if (e.history.length !== s.undo && !e.down) sim({ undo: e.history.length });
  for (const v of e.events.splice(0)) { if (v === 'snip') sound.snip(); else if (v === 'nick') { sound.nick(); buzz(60) } else if (v === 'flick') sound.flick(); else if (v === 'scrape' && Math.random() < .12) sound.scrape() }
  if (s.total) { const left = s.total - started; if (left <= 0) { finish(true); return } if (Math.ceil(left) !== Math.ceil(s.left)) sim({ left }) }
  if (Math.abs(e.heat - s.heat) > .02) sim({ heat: e.heat });
}
export function rescore() { const e = engine; if (!e || useUI.getState().screen !== 'cut' || useUI.getState().result) return; const sc = e.score(); sim({ score: sc, redness: sc.redness }); react(e, sc); const h = suggest(e), was = useSim.getState().hint; if (h?.label !== was?.label) sim({ hint: h }); const t = useUI.getState().tut; if (t >= 0) tutorial(t, e) }

export const TUT = ['Welcome! He wants a #2 buzz cut. The #2 guard is already on. Hold and stroke the clippers up over his hair.', 'Nice. Flick upwards as you let go to feather the edge. Now turn the head with the side arrows and do the sides and back.', 'Open View and pick Top. Keep going until Length is over 80%. Tap your score to see it.', 'Open Tool, pick Trimmer, and run it along the white dotted hairline to clean up the fuzz.', 'Last step: open Tool, pick Duster, and brush the loose hair off the cape, then tap Finish.'];
function tutorial(t: number, e: Engine) { const s = useSim.getState().score; if (!s) return; if (t === 0 && e.changed() > 1.2) ui({ tut: 1 }); else if (t === 1 && e.changed() > 6) ui({ tut: 2 }); else if (t === 2 && s.length > .8) ui({ tut: 3 }); else if (t === 3 && s.lineup > .8) ui({ tut: 4 }) }

export const allTools = () => { const u = useUI.getState(); return u.sandbox || u.mode === 'daily' || u.mode === 'lesson' };
export function setTool(t: ToolId) { if (!engine) return; const L = useEco.getState().level; if (TOOL[t].level > L && !allTools()) { toast(`${TOOL[t].name} unlocks at level ${TOOL[t].level}`); return } if (engine.down) engine.release(); engine.tool = t; sound.click(); sim({ tool: t }); const r = useUI.getState().recent; if (!r.includes(t)) ui({ recent: [...r.slice(1), t] }) }
export function setGuard(i: number) { if (!engine) return; if (engine.tool === 'shears') { i = Math.min(SHEAR_MM.length - 1, Math.max(0, i)); engine.shear = i; sim({ shear: i }) } else { i = Math.min(GUARDS.length - 1, Math.max(0, i)); engine.guard = i; sim({ guard: i }) } sound.click(); buzz(8) }
export function setLever(v: number) { if (!engine) return; const was = engine.lever, n = snapLever(v); engine.lever = n; if (n !== was && n % .25 === 0) { sound.click(); buzz(6) } sim({ lever: n }) }
export function setBlade(b: 'taper' | 'fade') { if (!engine) return; const B = BLADES.find(x => x.id === b)!; if (B.level > useEco.getState().level && !allTools()) { toast(`${B.name} unlocks at level ${B.level}`); return } engine.blade = b; sound.click(); sim({ blade: b }) }
export function setProduct(p: 'clay' | 'pomade' | 'salt') { if (engine) { engine.product = p; sim({ product: p }) } }
export function setDye(d: DyeId) { if (engine) { engine.dye = d; engine.dirty = engine.dirtyHair = engine.all = true; sim({ dye: d }) } }
export function setView(v: ViewId) { if (engine) { if (engine.down) engine.release(); engine.setView(v); sim({ view: v }) } }
export function turn(d: 1 | -1) { if (engine) { engine.turn(d); sim({ view: engine.view }) } }

const LINES = { great: ['That’s the cleanest I’ve ever looked.', 'Bro. The blend. Unreal.', 'I’m sending everyone I know here.'], good: ['Looks good, thanks.', 'Yeah, that’s what I asked for.', 'Nice one. See you in two weeks.'], ok: ['It’ll do.', 'It’s… fine. Bit uneven.', 'I’ll wear a hat this week.'], bad: ['What happened back there?', 'I’m not paying full price for this.', 'My mum could do better.'] };
const any = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const pay$ = (n: number) => useEco.setState(e => ({ cash: Math.max(0, e.cash + n) }));
export function gainXp(xp: number) { const e = useEco.getState(); let { level, points } = e, x = e.xp + xp, up = 0; while (level < 50 && x >= xpFor(level)) { x -= xpFor(level); level++; points++; up++ } useEco.setState({ xp: level >= 50 ? 0 : x, level, points }); if (up) setTimeout(() => sound.level(), 500); return up }
/** What the last few levels opened up, in words. */
function unlocked(up: number) { const L = useEco.getState().level, news = [...TOOLS.filter(t => t.level > L - up && t.level <= L).map(t => t.name), ...STYLES.filter(s => s.level > L - up && s.level <= L).map(s => s.name)]; return up && news.length ? `New: ${news.join(', ')}.` : undefined }
/** Adds to lifetime totals and to today's goals, paying any goal this completes. */
export function bump(add: Record<string, number>) {
  const m = useMeta.getState(), day = today(), goals = m.goals.day === day ? m.goals : { day, level: useEco.getState().level, n: {} }, stats = { ...m.stats }, n: Record<string, number> = { ...goals.n }, defs = goalsFor(day, goals.level), won: string[] = [];
  for (const [k, v] of Object.entries(add)) { if (!v) continue; stats[k] = (stats[k] ?? 0) + v; const g = defs.find(d => d.id === k); if (!g) continue; const was = n[k] ?? 0; n[k] = Math.min(g.n, was + v); if (was < g.n && n[k] >= g.n) { pay$(g.cash); won.push(`Goal done: ${g.text(g.n)}, $${g.cash}`) } }
  useMeta.setState({ stats, goals: { ...goals, n } }); return won;
}
export const awardCtx = (): AwardCtx => { const m = useMeta.getState(), e = useEco.getState(); return { stats: m.stats, best: m.best, level: e.level, trophies: e.trophies, rep: e.rep, top: e.best, streak: m.daily.streak, stars: Object.values(m.school).reduce((a, b) => a + b, 0), blitz: m.blitz, regulars: m.regulars.length, upgrades: Object.values(useShop.getState().upgrades), styles: Object.values(m.best).filter(v => v >= 80).length } };
function checkAwards() { const c = awardCtx(), have = useMeta.getState().awards, got = AWARDS.filter(a => !have.includes(a.id) && a.at(c) >= a.n); if (!got.length) return []; useMeta.setState({ awards: [...have, ...got.map(a => a.id)] }); pay$(got.reduce((s, a) => s + a.cash, 0)); return got.map(a => `Award: ${a.name}, $${a.cash}`) }
/** Shared ending for every scored mode. */
function show(r: Partial<Result> & { score: Score; client: Client }, add: Record<string, number> = {}) { const won = [...bump({ flicks: engine?.flicks ?? 0, ...add }), ...checkAwards()]; if (won.length) sound.cash(); ui({ tut: -1, say: '', awards: won, menu: null, result: { pay: 0, tip: 0, extra: [], xp: 0, leveled: 0, line: '', ok: true, timeout: false, sandbox: false, note: unlocked(r.leveled ?? 0), ...r } }) }

export function finish(timeout = false) {
  const e = engine, u = useUI.getState(), c = u.client; if (!e || !c || u.result) return; if (e.down) e.release(); sound.tool('', false, 0, 0); const score = e.score(), eco = useEco.getState(), T = score.total, S = useSim.getState();
  if (u.sandbox) { ui({ awards: [], say: '', result: { score, client: c, pay: 0, tip: 0, extra: [], xp: 0, leveled: 0, line: 'Free cut. Save it as a house signature if you like it.', ok: true, timeout: false, sandbox: true }, tut: -1 }); return }
  if (u.mode === 'lesson') {
    const l = LESSONS.find(x => x.id === u.lesson)!, g = l.grade(e, score), stars = l.marks.filter(m => g >= m).length, was = useMeta.getState().school[l.id] ?? 0, gain = Math.max(0, stars - was), extra = gain ? [{ label: `${gain} new star${gain > 1 ? 's' : ''}`, amount: gain * 25 }] : [];
    if (gain) { useMeta.setState(m => ({ school: { ...m.school, [l.id]: stars } })); pay$(gain * 25) } const xp = 10 + gain * 30; show({ score, client: c, stars, extra, xp, leveled: gainXp(xp), ok: stars > 0, timeout, line: stars === 3 ? 'Nothing left to teach you here.' : stars ? `${Math.round(g * 100)}%. ${Math.ceil(l.marks[stars] * 100)}% gets the next star.` : `${Math.round(g * 100)}%. You need ${Math.round(l.marks[0] * 100)}% for a star.` }); return;
  }
  if (u.mode === 'blitz') {
    const ok = T >= 70, m = useMeta.getState(), cash = ok ? 12 + u.round * 4 : 0, xp = ok ? 15 + u.round * 3 : 5, cleared = ok ? u.round : u.round - 1; if (cleared > m.blitz) useMeta.setState({ blitz: cleared }); pay$(cash); if (ok) sound.cash(); if (ok) ui({ round: u.round + 1 });
    show({ score, client: c, extra: ok ? [{ label: `Round ${u.round}`, amount: cash }] : [], xp, leveled: gainXp(xp), ok, timeout: timeout && !ok, line: ok ? 'Next! Keep them moving.' : `Needed 70%. You cleared ${cleared} round${cleared === 1 ? '' : 's'}${cleared > m.blitz ? ', a new record' : ''}.` }, { cuts: 1 }); return;
  }
  if (u.mode === 'daily') {
    const d = useMeta.getState().daily, day = today(), streak = T >= 60 ? (d.day === dayBefore() ? d.streak : 0) + 1 : 0, cash = Math.round(T * 1.2) + Math.min(100, streak * 10), xp = Math.round(T * 1.1); useMeta.setState({ daily: { day, score: T, streak } }); useEco.setState({ best: Math.max(eco.best, T) }); pay$(cash);
    show({ score, client: c, extra: [{ label: 'Daily challenge', amount: cash }], xp, leveled: gainXp(xp), ok: T >= 60, timeout, share: `Fade Craft daily, ${day}: ${Math.round(T)}% on a ${c.style.name.toLowerCase()}${streak > 1 ? `, ${streak} days running` : ''}. ${location.origin}`, line: streak > 1 ? `${streak} days in a row. Come back tomorrow.` : T >= 60 ? 'Come back tomorrow to start a streak.' : 'You need 60% to keep a streak going.' }, { cuts: 1, good: T >= 80 ? 1 : 0, great: T >= 90 ? 1 : 0 }); return;
  }
  if (u.battle) {
    const R = rivalFor(eco.trophies), rival = Math.min(97, R.base + u.battle.round * 1.5 + Math.random() * R.swing), w: [number, number] = [u.battle.wins[0] + (T >= rival ? 1 : 0), u.battle.wins[1] + (T < rival ? 1 : 0)], done = w[0] === 2 || w[1] === 2 || u.battle.round === 3, won = done && w[0] > w[1], xp = Math.round(T * .8 + (won ? 150 : 0)), prize = 300 + eco.level * 15 + eco.trophies * 40, extra = won ? [{ label: 'Tournament prize', amount: prize }] : []; if (won) { useEco.setState({ trophies: eco.trophies + 1, cash: eco.cash + prize }); sound.cash() }
    ui({ battle: done ? null : { round: u.battle.round + 1, wins: w } }); show({ score, client: c, extra, xp, leveled: gainXp(xp), line: done ? (won ? `You beat ${R.name}. The trophy’s yours.` : `${R.name} took it this time.`) : T >= rival ? 'You take the round.' : `${R.name} takes the round.`, ok: T >= rival, timeout, battle: { round: u.battle.round, you: T, rival, wins: w, done } }, { cuts: 1 }); return;
  }
  const D = { relaxed: { need: -8, pay: .85 }, normal: { need: 0, pay: 1 }, pro: { need: 5, pay: 1.35 } }[u.difficulty], love = c.visits ? 1.1 + Math.min(.4, c.visits * .05) : 1;
  const need = (c.vip ? 85 : { Patient: 55, Chatty: 58, Rushed: 58, Picky: 66, Perfectionist: 70, Fidgety: 54, Sleepy: 55 }[c.personality]) + D.need, ok = T >= need && !timeout, combo = T >= 90 && !timeout ? eco.combo + 1 : 0, ev = u.event;
  const pay = Math.round(c.pay * (1 + eco.level * .02) * (ok ? 1 : T > 40 ? .5 : 0) * D.pay * love * (ev === 'blackout' ? 1.4 : 1)), tip = Math.round(ok ? c.pay * .75 * Math.max(0, (T - need + 8) / (108 - need)) * (1 + lvl('tips') * .15 + tier('decor') * .12) * (u.earOnly ? 1.5 : 1) * (ev === 'rush' ? 1.5 : ev === 'payday' ? 2 : 1) * (1 + Math.min(.5, combo * .1)) * D.pay * love : 0), extra: Result['extra'] = [];
  if (ok && lvl('merch') && T > 80) extra.push({ label: 'Product sale', amount: lvl('merch') * 6 }); if (tier('staff')) extra.push({ label: 'Apprentices', amount: Math.round(tier('staff') * (6 + Math.min(300, started) * .07) * (1 + eco.level * .03)) });
  const clean = score.loose < 12 && !score.nicks; if (ev === 'inspector') { extra.push({ label: clean ? 'Inspector: spotless' : 'Inspector: fined', amount: clean ? 50 + eco.level * 3 : -20 }); ui({ event: 'none' }) }
  const speed = S.total ? Math.max(0, S.left / S.total - .25) : 0, flow = Math.min(15, Math.round(e.flicks * 1.5)), xp = Math.round((T * .55 + (c.vip ? 60 : 0) + combo * 8 + flow + (ok ? speed * 45 : 0)) * (1 + tier('lights') * .12)), sum = pay + tip + extra.reduce((a, x) => a + x.amount, 0), stars = T / 20;
  useEco.setState({ cash: Math.max(0, eco.cash + sum), rep: Math.min(5, Math.max(0, eco.rep + (stars - eco.rep) * (c.vip ? .3 : .12))), combo, best: Math.max(eco.best, T), cuts: eco.cuts + 1, tutorial: true });
  // Regulars: happy people come back, and unhappy ones find another barber.
  const m = useMeta.getState(), mine = m.regulars.find(r => r.seed === c.seed); let regulars = m.regulars, news: string | undefined;
  if (mine) { if (T < 50) { regulars = regulars.filter(r => r !== mine); news = `${c.name} won’t be coming back.` } else regulars = regulars.map(r => r === mine ? { ...r, visits: r.visits + 1, best: Math.max(r.best, T) } : r) }
  else if (!c.vip && !c.signature && ok && regulars.length < 8 && (T >= 90 || T >= 80 && Math.random() < .45) && !regulars.some(r => r.name === c.name)) { regulars = [...regulars, { seed: c.seed, name: c.name, styleId: c.style.id, visits: 1, best: T }]; news = `${c.name} is now a regular. Regulars pay more each visit.` }
  useMeta.setState({ regulars, best: c.signature ? m.best : { ...m.best, [c.style.id]: Math.max(m.best[c.style.id] ?? 0, T) }, history: [{ name: c.name, style: c.signature ?? c.style.name, score: T, day: today() }, ...m.history].slice(0, 20) });
  if (sum > 0) sound.cash(); const leveled = gainXp(xp);
  show({ score, client: c, pay, tip, extra, xp, leveled, ok, timeout, flicks: e.flicks, regular: news, line: timeout ? 'Sorry, I’ve run out of time. I have to go.' : any(LINES[T >= 90 ? 'great' : ok ? 'good' : T > 50 ? 'ok' : 'bad']) },
    { cuts: 1, good: T >= 80 ? 1 : 0, great: T >= 90 ? 1 : 0, earned: Math.max(0, pay + tip), tips: tip, clean: ok && clean ? 1 : 0, fast: T >= 75 && S.total && S.left > S.total / 2 ? 1 : 0, beards: ok && c.startBeard ? 1 : 0, dyes: ok && c.dye ? 1 : 0, vips: ok && c.vip ? 1 : 0, dark: T >= 80 && ev === 'blackout' ? 1 : 0 });
}
const HOME = { screen: 'shop', client: null, result: null, sandbox: false, battle: null, mode: 'normal', mirror: false, say: '', awards: [] } as const;
export function leaveResult() {
  const u = useUI.getState(), L = useEco.getState().level, wasNormal = u.mode === 'normal'; if (u.battle && u.result?.battle && !u.result.battle.done) { battleRound(); return } if (u.mode === 'blitz' && u.result?.ok) { blitzRound(); return }
  let { event, eventLeft } = u;
  if (wasNormal && event !== 'none' && event !== 'inspector' && --eventLeft <= 0) { toast({ rush: 'Rush hour’s over.', payday: 'Payday’s over.', blackout: 'The power’s back on.' }[event as 'rush'] ?? ''); event = 'none' }
  else if (wasNormal && event === 'none' && L >= 3 && Math.random() < .24) { const k = Math.random(); if (k < .35) { event = 'rush'; eventLeft = 3; toast('Saturday rush: next 3 clients tip 1.5×, but won’t wait as long.') } else if (k < .6) { event = 'payday'; eventLeft = 2; toast('Payday: tips are doubled for 2 clients.') } else if (k < .8 && L >= 5) { event = 'blackout'; eventLeft = 1; toast('Power cut! Work by torchlight for 1.4× pay.') } else { event = 'inspector'; eventLeft = 1; toast('An inspector’s watching. Finish the next cut clean, with no nicks.') } }
  engine = null; ui({ ...HOME, awards: [], event, eventLeft, panel: u.mode === 'lesson' || u.mode === 'daily' || u.mode === 'blitz' || u.mode === 'battle' ? 'modes' : u.panel }); fillQueue();
}
/** Walk away from a cut: no pay, no penalty beyond the lost combo. */
export function abandon() { const u = useUI.getState(); sound.tool('', false, 0, 0); if (u.mode === 'normal') useEco.setState({ combo: 0 }); engine = null; ui({ ...HOME, awards: [], confirm: false, menu: null, tut: -1 }); fillQueue() }
/** Back button: closes the top-most thing. Returns false when there is nothing left to close. */
export function goBack() { const u = useUI.getState(); if (u.result) leaveResult(); else if (u.confirm) ui({ confirm: false }); else if (u.menu) ui({ menu: null }); else if (u.screen === 'cut') ui({ confirm: true }); else if (u.panel) ui({ panel: null }); else return false; return true }
export function startBattle() { ui({ battle: { round: 1, wins: [0, 0] } }); battleRound() }
function battleRound() { const L = useEco.getState().level; startCut(makeClient(uid++, L), { seconds: 210, mode: 'battle' }) }
export function startBlitz() { ui({ round: 1 }); blitzRound() }
function blitzRound() { const r = useUI.getState().round, c = makeClient(uid++, 1, { styleId: 'buzz' }); startCut({ ...c, startBeard: false, beard: 'none', personality: 'Rushed', dialogue: 'Buzz it. Quick as you can!', specs: ['#2 all over', '70% to get through'] }, { seconds: Math.max(35, 80 - r * 5), mode: 'blitz' }) }
/** The same client for everyone on the same day. */
export function startDaily() { const day = today(); if (useMeta.getState().daily.day === day) return; const c = makeClient(uid++, 14, { seed: daySeed(day) }); startCut({ ...c, dialogue: `${c.dialogue} One try only!` }, { seconds: 330, mode: 'daily' }) }
export function startLesson(id: string) { const l = LESSONS.find(x => x.id === id); if (!l) return; const c = makeClient(uid++, 1, { seed: daySeed(l.id), styleId: l.style }); ui({ lesson: id }); startCut({ ...c, beard: 'none', startBeard: false, ...l.client, name: l.name, dialogue: l.text, specs: [l.tip] }, { seconds: l.secs, mode: 'lesson' }); if (engine) { l.setup(engine); engine.begin(); setView(l.view); setTool(l.tool) } }
export function freeCut(sig?: Signature, styleId?: string) { const c = makeClient(uid++, 20, { styleId: styleId ?? any(STYLES).id }), style: StyleSpec = c.style; startCut({ ...c, dialogue: 'Do whatever you like. I trust you.', specs: sig ? c.specs : [`Guide shown: ${style.name}`, 'No timer, every tool unlocked'], dye: null }, { sandbox: true, signature: sig, mode: 'free' }) }
export function buyLook(kind: 'cape' | 'skin', id: string) { const list = kind === 'cape' ? CAPES : SKINS, x = list.find(i => i.id === id), m = useMeta.getState(), have = kind === 'cape' ? m.capes : m.skins; if (!x) return; if (!have.includes(id)) { if (useEco.getState().cash < x.cost) return; pay$(-x.cost); sound.cash(); useMeta.setState(kind === 'cape' ? { capes: [...have, id] } : { skins: [...have, id] }) } else sound.click(); useMeta.setState(kind === 'cape' ? { cape: id } : { skin: id }) }
/** Runs once when the app opens: pays what the apprentices earned while it was shut. */
export function welcome() { const m = useMeta.getState(), n = tier('staff'), h = m.seen ? Math.min(8, Math.max(0, (Date.now() - m.seen) / 36e5)) : 0; if (n && h > .25) { const cash = Math.round(h * n * 12 * (1 + useEco.getState().level * .03)); pay$(cash); ui({ away: cash }) } useMeta.setState({ seen: Date.now() }); if (!useEco.getState().cuts) useMeta.setState({ news: NEWS }) }
export function saveSignature(name: string) { const e = engine, s = useShop.getState(); if (!e) return; if (s.signatures.length >= 12) { toast('You already have 12. Delete one first.'); return } useShop.setState({ signatures: [...s.signatures, { id: Date.now().toString(36), name: name.trim().slice(0, 24) || 'Signature', data: packTarget(e.len) }] }); toast('Saved to house signatures.') }
export function addSignature(code: string) { const o = JSON.parse(code) as Signature; if (typeof o.name !== 'string' || typeof o.data !== 'string') throw new Error('That isn’t a style code.'); unpackTarget(o.data, buildMasks(0)); const s = useShop.getState(); if (s.signatures.length >= 12) throw new Error('You already have 12. Delete one first.'); useShop.setState({ signatures: [...s.signatures, { id: Date.now().toString(36), name: o.name.slice(0, 24), data: o.data }] }) }
export function buyUpgrade(id: UpgradeId) { const t = tier(id), cost = UPGRADES[id].cost[t + 1], e = useEco.getState(); if (cost === undefined || e.cash < cost) return; useEco.setState({ cash: e.cash - cost }); useShop.setState({ upgrades: { ...useShop.getState().upgrades, [id]: t + 1 } }); sound.cash() }
export function buySkill(id: string) { const e = useEco.getState(), S = SKILLS.find(s => s.id === id)!, n = e.skills[id] ?? 0; if (e.points < 1 || n >= S.max) return; useEco.setState({ points: e.points - 1, skills: { ...e.skills, [id]: n + 1 } }); sound.level() }
