import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Fixed file names keep the hosting list short and the offline copy simple.
export default defineConfig({ plugins: [react()], build: { outDir: 'dist', assetsInlineLimit: 60000, rollupOptions: { output: { entryFileNames: 'app.js', chunkFileNames: '[name].js', assetFileNames: '[name][extname]' } } } });
