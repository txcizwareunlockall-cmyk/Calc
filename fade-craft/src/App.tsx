import { useEffect } from 'react';
import { useUI } from './store/stores';
import { applyTheme } from './themes';
import { Cut } from './ui/Cut';
import { ResultSheet, Shop } from './ui/Shop';
import { sound } from './audio';
import { useBack, useScale } from './ui/hooks';
export function App() { const { screen, theme, toast, result, volume, music, client, scale } = useUI(); useScale(scale); useBack(); useEffect(() => applyTheme(theme), [theme]); useEffect(() => { sound.setVolume(volume); sound.setMusic(music) }, [volume, music]);
  return <>{screen === 'shop' ? <Shop /> : <Cut key={client?.id} />}{result && <ResultSheet />}{toast && <div className="toast" role="status">{toast}</div>}</> }
