import { create } from 'zustand';
import type { Client, EventKind, Score, Signature, ThemeId, ToolId, UpgradeId, ViewId, VipKind } from '../types';
/** Simulation read-outs for the screen. The engine itself lives outside React. */
export interface SimState { tool: ToolId; guard: number; lever: number; shear: number; blade: 'taper' | 'fade'; product: 'clay' | 'pomade' | 'salt'; view: ViewId; score: Score | null; heat: number; left: number; total: number; redness: number }
export const useSim = create<SimState>(() => ({ tool: 'clipper', guard: 4, lever: 0, shear: 4, blade: 'taper', product: 'clay', view: 'front', score: null, heat: 0, left: 1, total: 1, redness: 0 }));
export interface EcoState { cash: number; xp: number; level: number; points: number; skills: Record<string, number>; rep: number; combo: number; best: number; cuts: number; trophies: number; tutorial: boolean }
export const ECO0: EcoState = { cash: 40, xp: 0, level: 1, points: 0, skills: {}, rep: 3, combo: 0, best: 0, cuts: 0, trophies: 0, tutorial: false };
export const useEco = create<EcoState>(() => ({ ...ECO0 }));
export interface ShopState { upgrades: Record<UpgradeId, number>; signatures: Signature[] }
export const SHOP0: ShopState = { upgrades: { clippers: 0, chair: 0, lights: 0, decor: 0, staff: 0 }, signatures: [] };
export const useShop = create<ShopState>(() => structuredClone(SHOP0));
export interface Result { score: Score; client: Client; pay: number; tip: number; extra: { label: string; amount: number }[]; xp: number; leveled: number; line: string; ok: boolean; timeout: boolean; battle?: { round: number; you: number; rival: number; wins: [number, number]; done: boolean }; sandbox: boolean }
export type Panel = null | 'modes' | 'upgrades' | 'skills' | 'signatures' | 'settings';
export type Menu = null | 'client' | 'view' | 'tool' | 'size' | 'help' | 'score';
export interface UIState { menu: Menu; scale: number; recent: ToolId[]; screen: 'shop' | 'cut'; panel: Panel; guides: boolean; heatmap: boolean; blueprint: boolean; earOnly: boolean; theme: ThemeId; volume: number; music: boolean; quality: number; assist: boolean; client: Client | null; next: Client[]; result: Result | null; event: EventKind; eventLeft: number; toast: string; tut: number; sandbox: boolean; battle: { round: number; wins: [number, number] } | null; confirm: boolean; vipDue: VipKind | null }
export const PREFS = ['guides', 'blueprint', 'earOnly', 'theme', 'volume', 'music', 'quality', 'assist', 'scale'] as const;
export const useUI = create<UIState>(() => ({ menu: null, scale: 1, recent: ['clipper', 'trimmer', 'shears'], screen: 'shop', panel: null, guides: true, heatmap: false, blueprint: true, earOnly: false, theme: 'classic', volume: .7, music: true, quality: 1, assist: true, client: null, next: [], result: null, event: 'none', eventLeft: 0, toast: '', tut: -1, sandbox: false, battle: null, confirm: false, vipDue: null }));

const KEY = 'fadecraft-save-v1';
export function exportSave() { const u = useUI.getState(); return JSON.stringify({ v: 1, eco: useEco.getState(), shop: useShop.getState(), prefs: Object.fromEntries(PREFS.map(p => [p, u[p]])) }) }
const num = (v: unknown, d: number, lo = 0, hi = 1e9) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
/** Loads a save or share code. Every field is checked, so a damaged code can't break the game. */
export function importSave(text: string) {
  const s = JSON.parse(text); if (!s || typeof s !== 'object' || !s.eco || !s.shop) throw new Error('That isn’t a Fade Craft save code.'); const e = s.eco, sk: Record<string, number> = {}; for (const [k, v] of Object.entries(e.skills ?? {})) sk[k] = Math.round(num(v, 0, 0, 3));
  useEco.setState({ cash: Math.round(num(e.cash, 40)), xp: num(e.xp, 0), level: Math.round(num(e.level, 1, 1, 50)), points: Math.round(num(e.points, 0, 0, 60)), skills: sk, rep: num(e.rep, 3, 0, 5), combo: Math.round(num(e.combo, 0)), best: num(e.best, 0, 0, 100), cuts: Math.round(num(e.cuts, 0)), trophies: Math.round(num(e.trophies, 0)), tutorial: !!e.tutorial });
  const up = { ...SHOP0.upgrades }; for (const k of Object.keys(up) as UpgradeId[]) up[k] = Math.round(num(s.shop.upgrades?.[k], 0, 0, 3));
  useShop.setState({ upgrades: up, signatures: (Array.isArray(s.shop.signatures) ? s.shop.signatures : []).filter((x: Signature) => x && typeof x.name === 'string' && typeof x.data === 'string').slice(0, 12).map((x: Signature, i: number) => ({ id: String(x.id ?? i), name: x.name.slice(0, 24), data: x.data })) });
  const p = s.prefs ?? {}, out: Partial<UIState> = {}; for (const k of ['guides', 'blueprint', 'earOnly', 'music', 'assist'] as const) if (typeof p[k] === 'boolean') out[k] = p[k]; if (['classic', 'studio', 'neon', 'pastel', 'access'].includes(p.theme)) out.theme = p.theme; out.volume = num(p.volume, .7, 0, 1); out.quality = num(p.quality, 1, .4, 1); out.scale = num(p.scale, 1, .8, 1.4); useUI.setState(out);
}
let t = 0;
export function autosave() { clearTimeout(t); t = window.setTimeout(() => { try { localStorage.setItem(KEY, exportSave()) } catch { /* storage full or blocked: keep playing */ } }, 300) }
export function boot() { try { const s = localStorage.getItem(KEY); if (s) importSave(s) } catch { /* damaged save: start fresh */ } useEco.subscribe(autosave); useShop.subscribe(autosave); useUI.subscribe((a, b) => { if (PREFS.some(p => a[p] !== b[p])) autosave() }); void navigator.storage?.persist?.().catch(() => {}) }
export function wipe() { useEco.setState({ ...ECO0 }); useShop.setState(structuredClone(SHOP0)) }
