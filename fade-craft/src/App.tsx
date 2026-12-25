import { useEffect } from 'react';
import { useMeta, useUI } from './store/stores';
import { applyTheme } from './themes';
import { Cut } from './ui/Cut';
import { ResultSheet, Shop } from './ui/Shop';
import { sound } from './audio';
import { Welcome } from './ui/Extras';
import { welcome } from './store/game';
import { useBack, useScale } from './ui/hooks';
export function App() { const { screen, theme, toast, result, volume, music, station, client, scale } = useUI(); useScale(scale); useBack(); useEffect(() => applyTheme(theme), [theme]); useEffect(() => { sound.setVolume(volume); sound.setMusic(music); sound.setStation(station) }, [volume, music, station]); useEffect(() => { welcome(); let gone = 0; const f = () => { if (document.hidden) gone = Date.now(); else if (gone && Date.now() - gone > 9e5) { useMeta.setState({ seen: gone }); welcome() } }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f) }, []);
  return <>{screen === 'shop' ? <Shop /> : <Cut key={client?.id} />}{result && <ResultSheet />}<Welcome />{toast && <div className="toast" role="status">{toast}</div>}</> }
