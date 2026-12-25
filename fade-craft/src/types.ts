export type ToolId = 'clipper' | 'trimmer' | 'foil' | 'razor' | 'shears' | 'comb' | 'spray' | 'duster' | 'foam' | 'thinning' | 'dryer' | 'product' | 'towel' | 'dye';
export type DyeId = 'platinum' | 'copper' | 'crimson' | 'ocean' | 'violet' | 'emerald' | 'rose';
export type Design = 'line' | 'double' | 'zigzag';
export type Mode = 'normal' | 'free' | 'daily' | 'lesson' | 'blitz' | 'battle';
export type BladeId = 'taper' | 'fade';
export type ProductId = 'clay' | 'pomade' | 'salt';
export type ViewId = 'front' | 'left' | 'right' | 'back' | 'top';
export type ThemeId = 'classic' | 'studio' | 'neon' | 'pastel' | 'access' | 'sunset' | 'forest' | 'royal';
export type HairType = 1 | 2 | 3 | 4;
export type Personality = 'Patient' | 'Picky' | 'Chatty' | 'Rushed' | 'Perfectionist' | 'Fidgety' | 'Sleepy';
export type FadeHeight = 'none' | 'low' | 'mid' | 'high';
export type FadeShape = 'straight' | 'drop' | 'burst' | 'taper';
export type BeardGoal = 'none' | 'shave' | 'stubble' | 'shape';
export type Branch = 'precision' | 'efficiency' | 'business';
export type UpgradeId = 'clippers' | 'chair' | 'lights' | 'decor' | 'staff';
export type VipKind = 'musician' | 'athlete' | 'groom' | 'actor';
export type EventKind = 'none' | 'rush' | 'inspector' | 'battle' | 'blackout' | 'payday';

/** What one hair cell holds. The engine keeps these as flat arrays for speed; Engine.cell(i) gives this view. */
export interface HairCell { lengthMm: number; density: number; growthAngle: number; baseColor: string; highlightColor: string; isWet: boolean; productHold: number }

export interface StyleSpec {
  id: string; name: string; height: FadeHeight; shape: FadeShape; baseMm: number; sideMm: number;
  topMm: number; crownMm: number; fringeMm: number; backMm?: number; design?: Design; hawk?: boolean; slick?: boolean; level: number;
}
export interface HeadShape { width: number; jaw: number; ear: number; nose: number }
export interface Client {
  id: number; name: string; shape: HeadShape; skin: [number, number, number]; hair: [number, number, number]; highlight: [number, number, number];
  type: HairType; density: number; recession: number; startBeard: boolean; personality: Personality; eye: string; seed: number;
  style: StyleSpec; beard: BeardGoal; product: ProductId | null; vip: VipKind | null; dialogue: string; specs: string[]; patience: number; pay: number;
  signature?: string; dye: DyeId | null; /** Set when this is a returning client: how many times they've been before. */ visits?: number;
}
export interface Score { total: number; length: number; blend: number; symmetry: number; lineup: number; safety: number; redness: number; nicks: number; loose: number; note: string }
export interface Signature { id: string; name: string; data: string }
