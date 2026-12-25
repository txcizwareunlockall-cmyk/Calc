import { useEffect, useState } from 'react';
import { goBack } from '../store/game';
export function useMedia(q: string) { const [m, set] = useState(() => matchMedia(q).matches); useEffect(() => { const x = matchMedia(q), f = () => set(x.matches); f(); x.addEventListener('change', f); return () => x.removeEventListener('change', f) }, [q]); return m }
/** Big enough for the docks to stay open beside the head. */
export const useWide = () => useMedia('(min-width:1000px) and (min-height:560px)');
/** Interface size: grows with large screens, times the player's own setting. */
export function useScale(own: number) { useEffect(() => { const f = () => { const w = innerWidth, h = innerHeight, auto = w >= 1000 && h >= 560 ? Math.min(2.4, Math.max(.86, Math.min(w / 1360, h / 780))) : 1; document.documentElement.style.setProperty('--z', String(Math.round(auto * own * 100) / 100)) }; f(); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [own]) }
/** Android back closes menus first, and only leaves the app from the front page. */
export function useBack() { useEffect(() => { const arm = () => history.pushState({ fc: 1 }, ''); if (!history.state?.fc) arm(); const f = () => { if (goBack()) arm() }; const re = () => { if (!history.state?.fc) arm() }; addEventListener('popstate', f); addEventListener('pointerup', re); return () => { removeEventListener('popstate', f); removeEventListener('pointerup', re) } }, []) }
export const fullscreen = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.().catch(() => {}) };
