# Planetcolonizer – notes for Claude

- Marius writes Norwegian; reply to him in Norwegian. Everything in the game (UI text, names, assets) is English. PC only.
- Workflow: no pull requests. Commit and push straight to `main`; the Actions workflow runs `npm run check`, `npm test`, `npm run build`. Work and deploys run from Claude Desktop on Marius's laptop (not the cloud); deploy with `npm run deploy` to his VPS (`/opt/planetcolonizer`, Docker + nginx behind Traefik, see `deploy/`); other projects live there, so never touch anything outside the game's own folder.
- Read `BACKLOG.md` (ideas, missing features, bugs) before every work session and tick things off when done.
- After every work session, add a dated entry (newest on top, Norwegian) to the project's living report `/mnt/project-files/PROGRESS_REPORT.md` with what changed, QA results and open questions.
- Keep `src/core` free of DOM/Svelte imports so it stays testable and can drive a headless balance simulator.
- Put content and numbers in `src/data`, never hard-code them in systems or components.
- Keep the 3D planet light (one sphere, no heavy models or post-processing).
- Follow `docs/STYLE_GUIDE.md` for look, text, units and code; put all art/media in `assets/`.
- Before pushing: `npm run check && npm test && npm run build`.
- Performance (08.12): the engine runs on a plain object; the UI's `g.s` is a reactive copy kept in step by `src/ui/mirror.ts`. UI code changes state only through `act()`, and heavy read-only work over all bases/buildings uses `live()` (plain state, re-runs every step). `npm run perf` times the engine on a 24-base, 1-billion stress save (`src/sim/stress.ts`).
