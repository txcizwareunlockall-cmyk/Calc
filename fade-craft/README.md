# Fade Craft: Master Barber Sim

React 18, TypeScript, Vite, Zustand and a 2D canvas. `npm i`, then `npm run dev`, `npm test` or `npm run build`.

- `src/sim` – head shape, hair cells, tools, targets, scoring (no browser code, so it's testable)
- `src/sim/extras.ts` – goals, awards, barber school, rivals, capes and what clients say
- `src/render` – software head renderer, hair strands, shop scene and tools
- `src/store` – simulation, economy, shop and screen state, plus the game flow
- `src/ui` – screens
- `dist` – the built game that gets hosted. Run the build before committing.
