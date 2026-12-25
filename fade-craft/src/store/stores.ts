import { create } from 'zustand';
import { AWARDS, CAPES, GOALS, LESSONS, NEWS, SKINS } from '../sim/extras';
import { STYLES } from '../sim/data';
import { THEMES } from '../themes';
import type { Client, DyeId, EventKind, Mode, Score, Signature, ThemeId, ToolId, UpgradeId, ViewId, VipKind } from '../types';
/** Simulation read-outs for the screen. The engine itself lives outside React. */
export interface SimState { tool: ToolId; guard: number; lever: number; shear: number; blade: 'taper' | 'fade'; product: 'clay' | 'pomade' | 'salt'; view: ViewId; score: Score | null; heat: number; left: number; total: number; redness: number; dye: DyeId; undo: number; hint: Hint | null }
export interface Hint { label: string; tool: 'clipper' | 'shears'; size: number; lever: number }
export const useSim = create<SimState>(() => ({ tool: 'clipper', guard: 4, lever: 0, shear: 4, blade: 'taper', product: 'clay', view: 'front', score: null, heat: 0, left: 1, total: 1, redness: 0, dye: 'platinum', undo: 0, hint: null }));
export interface EcoState { cash: number; xp: number; level: number; points: number; skills: Record<string, number>; rep: number; combo: number; best: number; cuts: number; trophies: number; tutorial: boolean }
export const ECO0: EcoState = { cash: 40, xp: 0, level: 1, points: 0, skills: {}, rep: 3, combo: 0, best: 0, cuts: 0, trophies: 0, tutorial: false };
export const useEco = create<EcoState>(() => ({ ...ECO0 }));
export interface ShopState { upgrades: Record<UpgradeId, number>; signatures: Signature[] }
export const SHOP0: ShopState = { upgrades: { clippers: 0, chair: 0, lights: 0, decor: 0, staff: 0 }, signatures: [] };
export const useShop = create<ShopState>(() => structuredClone(SHOP0));
/** Someone who liked their cut enough to come back. The seed keeps their face the same. */
export interface Regular { seed: number; name: string; styleId: string; visits: number; best: number }
export interface Past { name: string; style: string; score: number; day: string }
export interface MetaState { awards: string[]; stats: Record<string, number>; best: Record<string, number>; regulars: Regular[]; daily: { day: string; score: number; streak: number }; goals: { day: string; level: number; n: Record<string, number> }; school: Record<string, number>; blitz: number; capes: string[]; cape: string; skins: string[]; skin: string; history: Past[]; seen: number; news: number }
export const META0: MetaState = { awards: [], stats: {}, best: {}, regulars: [], daily: { day: '', score: 0, streak: 0 }, goals: { day: '', level: 1, n: {} }, school: {}, blitz: 0, capes: ['house'], cape: 'house', skins: ['stock'], skin: 'stock', history: [], seen: 0, news: 0 };
export const useMeta = create<MetaState>(() => structuredClone(META0));
export interface Result { stars?: number; note?: string; flicks?: number; regular?: string; share?: string; score: Score; client: Client; pay: number; tip: number; extra: { label: string; amount: number }[]; xp: number; leveled: number; line: string; ok: boolean; timeout: boolean; battle?: { round: number; you: number; rival: number; wins: [number, number]; done: boolean }; sandbox: boolean }
export type Panel = null | 'modes' | 'upgrades' | 'goals' | 'signatures' | 'settings';
export type Menu = null | 'client' | 'view' | 'tool' | 'size' | 'help' | 'score';
export type Level = 'relaxed' | 'normal' | 'pro';
export type Station = 'lofi' | 'bounce' | 'jazz' | 'calm';
export interface UIState { mode: Mode; lesson: string; round: number; mirror: boolean; say: string; away: number; awards: string[]; haptic: boolean; reach: number; lefty: boolean; station: Station; difficulty: Level; menu: Menu; scale: number; recent: ToolId[]; screen: 'shop' | 'cut'; panel: Panel; guides: boolean; heatmap: boolean; blueprint: boolean; earOnly: boolean; theme: ThemeId; volume: number; music: boolean; quality: number; assist: boolean; client: Client | null; next: Client[]; result: Result | null; event: EventKind; eventLeft: number; toast: string; tut: number; sandbox: boolean; battle: { round: number; wins: [number, number] } | null; confirm: boolean; vipDue: VipKind | null }
export const PREFS = ['guides', 'blueprint', 'earOnly', 'theme', 'volume', 'music', 'quality', 'assist', 'scale', 'haptic', 'reach', 'lefty', 'station', 'difficulty'] as const;
export const useUI = create<UIState>(() => ({ mode: 'normal', lesson: '', round: 0, mirror: false, say: '', away: 0, awards: [], haptic: true, reach: 58, lefty: false, station: 'lofi', difficulty: 'normal', menu: null, scale: 1, recent: ['clipper', 'trimmer', 'shears'], screen: 'shop', panel: null, guides: true, heatmap: false, blueprint: true, earOnly: false, theme: 'classic', volume: .7, music: true, quality: 1, assist: true, client: null, next: [], result: null, event: 'none', eventLeft: 0, toast: '', tut: -1, sandbox: false, battle: null, confirm: false, vipDue: null }));

const KEY = 'fadecraft-save-v1';
export function exportSave() { const u = useUI.getState(); return JSON.stringify({ v: 1, eco: useEco.getState(), shop: useShop.getState(), meta: useMeta.getState(), prefs: Object.fromEntries(PREFS.map(p => [p, u[p]])) }) }
const num = (v: unknown, d: number, lo = 0, hi = 1e9) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const nums = (o: unknown, ids: string[] | null, hi = 1e9) => { const out: Record<string, number> = {}; if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if ((ids ? ids.includes(k) : /^[a-z]{1,16}$/.test(k)) && typeof v === 'number') out[k] = num(v, 0, 0, hi); return out };
const owned = (a: unknown, ids: string[], first?: string) => [...new Set([...(first ? [first] : []), ...(Array.isArray(a) ? a.filter(x => ids.includes(x)) : [])])] as string[];
/** Older saves have no meta part, so everything falls back to a fresh start. */
function readMeta(m: Partial<MetaState> | undefined): MetaState {
  const M = m && typeof m === 'object' ? m : {}, styles = STYLES.map(s => s.id), capes = owned(M.capes, CAPES.map(c => c.id), 'house'), skins = owned(M.skins, SKINS.map(c => c.id), 'stock'), text = (v: unknown, n: number) => typeof v === 'string' ? v.slice(0, n) : '';
  return { awards: owned(M.awards, AWARDS.map(a => a.id)), stats: nums(M.stats, null), best: nums(M.best, styles, 100), school: nums(M.school, LESSONS.map(l => l.id), 3), blitz: Math.round(num(M.blitz, 0, 0, 999)), capes, cape: capes.includes(M.cape!) ? M.cape! : 'house', skins, skin: skins.includes(M.skin!) ? M.skin! : 'stock',
    regulars: (Array.isArray(M.regulars) ? M.regulars : []).filter(r => r && styles.includes(r.styleId) && typeof r.seed === 'number').slice(0, 8).map(r => ({ seed: num(r.seed, 1, 0, 1e9) | 0, name: text(r.name, 20), styleId: r.styleId, visits: Math.round(num(r.visits, 1, 1, 999)), best: num(r.best, 0, 0, 100) })),
    daily: { day: text(M.daily?.day, 10), score: num(M.daily?.score, 0, 0, 100), streak: Math.round(num(M.daily?.streak, 0, 0, 9999)) }, goals: { day: text(M.goals?.day, 10), level: Math.round(num(M.goals?.level, 1, 1, 50)), n: nums(M.goals?.n, GOALS.map(g => g.id)) },
    history: (Array.isArray(M.history) ? M.history : []).filter(Boolean).slice(0, 20).map(h => ({ name: text(h.name, 20), style: text(h.style, 30), score: num(h.score, 0, 0, 100), day: text(h.day, 10) })), seen: num(M.seen, 0, 0, 1e14), news: num(M.news, 0, 0, NEWS) };
}
/** Loads a save or share code. Every field is checked, so a damaged code can't break the game. */
export function importSave(text: string) {
  const s = JSON.parse(text); if (!s || typeof s !== 'object' || !s.eco || !s.shop) throw new Error('That isn’t a Fade Craft save code.'); const e = s.eco, sk: Record<string, number> = {}; for (const [k, v] of Object.entries(e.skills ?? {})) sk[k] = Math.round(num(v, 0, 0, 3));
  useEco.setState({ cash: Math.round(num(e.cash, 40)), xp: num(e.xp, 0), level: Math.round(num(e.level, 1, 1, 50)), points: Math.round(num(e.points, 0, 0, 60)), skills: sk, rep: num(e.rep, 3, 0, 5), combo: Math.round(num(e.combo, 0)), best: num(e.best, 0, 0, 100), cuts: Math.round(num(e.cuts, 0)), trophies: Math.round(num(e.trophies, 0)), tutorial: !!e.tutorial });
  const up = { ...SHOP0.upgrades }; for (const k of Object.keys(up) as UpgradeId[]) up[k] = Math.round(num(s.shop.upgrades?.[k], 0, 0, 3));
  useShop.setState({ upgrades: up, signatures: (Array.isArray(s.shop.signatures) ? s.shop.signatures : []).filter((x: Signature) => x && typeof x.name === 'string' && typeof x.data === 'string').slice(0, 12).map((x: Signature, i: number) => ({ id: String(x.id ?? i), name: x.name.slice(0, 24), data: x.data })) });
  useMeta.setState(readMeta(s.meta));
  const p = s.prefs ?? {}, out: Partial<UIState> = {}; for (const k of ['guides', 'blueprint', 'earOnly', 'music', 'assist', 'haptic', 'lefty'] as const) if (typeof p[k] === 'boolean') out[k] = p[k]; if (Object.keys(THEMES).includes(p.theme)) out.theme = p.theme; if (['lofi', 'bounce', 'jazz', 'calm'].includes(p.station)) out.station = p.station; if (['relaxed', 'normal', 'pro'].includes(p.difficulty)) out.difficulty = p.difficulty; out.reach = num(p.reach, 58, 0, 100); out.volume = num(p.volume, .7, 0, 1); out.quality = num(p.quality, 1, .4, 1); out.scale = num(p.scale, 1, .8, 1.4); useUI.setState(out);
}
let t = 0, pending = false;
/** Leaving the app only writes the whole save when something is waiting, so an old tab can't overwrite newer progress. */
export function autosave() { clearTimeout(t); pending = true; t = window.setTimeout(() => { pending = false; try { localStorage.setItem(KEY, exportSave()) } catch { /* storage full or blocked: keep playing */ } }, 300) }
export function boot() { try { const s = localStorage.getItem(KEY); if (s) importSave(s) } catch { /* damaged save: start fresh */ } useEco.subscribe(autosave); useShop.subscribe(autosave); useMeta.subscribe(autosave); const left = () => { if (!document.hidden) return; try { if (pending) { clearTimeout(t); pending = false; localStorage.setItem(KEY, exportSave()) } const o = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (o?.meta) { o.meta.seen = Date.now(); localStorage.setItem(KEY, JSON.stringify(o)) } } catch { /* storage full or blocked */ } }; document.addEventListener('visibilitychange', left);
  // Another tab saved: take its progress, unless a cut is under way here.
  addEventListener('storage', ev => { if (ev.key !== KEY || !ev.newValue || useUI.getState().screen !== 'shop') return; try { importSave(ev.newValue); clearTimeout(t); pending = false } catch { /* ignore a damaged save */ } }); useUI.subscribe((a, b) => { if (PREFS.some(p => a[p] !== b[p])) autosave() }); void navigator.storage?.persist?.().catch(() => {}) }
export function wipe() { useMeta.setState({ ...structuredClone(META0), news: NEWS }); useEco.setState({ ...ECO0 }); useShop.setState(structuredClone(SHOP0)) }
