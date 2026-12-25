import { createRoot } from 'react-dom/client';
import '@fontsource/big-shoulders-display/latin-800';
import '@fontsource/instrument-sans/latin-400.css';
import '@fontsource/instrument-sans/latin-600.css';
import './style.css';
import { App } from './App';
import { boot } from './store/stores';
boot(); createRoot(document.getElementById('root')!).render(<App />);
if ('serviceWorker' in navigator && import.meta.env.PROD) addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) });
