# Planetcolonizer

An idle/clicker game about colonizing and terraforming Mars. Browser, PC only, English.

Earth is collapsing. You land alone on Mars in an Escape Capsule, survive, build bases, bring
colonists from the space stations, terraform the planet and grow to one billion colonists.
There is no winning, only your record time. Then a meteor wipes it all and you go again.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # engine tests (Vitest)
npm run check     # type check (svelte-check)
npm run build     # production build in dist/
npm run sim       # balance simulator for the first hour -> docs/SIM_REPORT.md
```

Every push to `main` runs check, tests and build in GitHub Actions (`.github/workflows/qa.yml`).
Deploy to the VPS from the laptop: `npm run deploy` (runs check, tests and build first; see `deploy/`).

## Project layout

```
src/
  data/        All game content as plain data: resources, buildings, research, regions,
               balance constants, click actions, station log messages, accidents, achievements.
               Balancing happens here, not in the engine.
  core/        The pure game engine. No DOM, no Svelte. Runs in tests and headless.
    state.ts       GameState shape and a fresh run
    tick.ts        One simulation step; calls every system in order
    actions.ts     Everything the player can do (click, build, assign workers, research…)
    queries.ts     Read-only helpers (plots, caps, beds, day/night…)
    save.ts        localStorage save, export/import, version migration
    systems/       afk, power, production, life (colonists, morale, drop pods),
                   events (station log, accidents), progress (printing, research, rover),
                   achievements
  planet/      Three.js planet: procedural Mars texture, orbit/zoom, base and region markers
  ui/          Svelte 5 components; game.svelte.ts binds the engine to the UI
tests/         Vitest tests for the engine
```

## Design sources

- Game design doc (Norwegian): https://claude.ai/artifact/QVGaVZi56jpk2UAeXyz7oy
- First hour with all numbers (Norwegian): https://claude.ai/artifact/776E6UX1VjLWWAuTsSXTYM
