# Planetcolonizer – notes for Claude

- Marius writes Norwegian; reply to him in Norwegian. Everything in the game (UI text, names, assets) is English. PC only.
- Workflow: no pull requests. Commit and push straight to `main`; the Actions workflow runs `npm run check`, `npm test`, `npm run build`. Work and deploys run from Claude Desktop on Marius's laptop (not the cloud); deploy target is his VPS (not set up yet); other projects live there, so never touch anything outside the game's own folder.
- After every work session, add a dated entry (newest on top, Norwegian) to the project's living report `/mnt/project-files/PROGRESS_REPORT.md` with what changed, QA results and open questions.
- Keep `src/core` free of DOM/Svelte imports so it stays testable and can drive a headless balance simulator.
- Put content and numbers in `src/data`, never hard-code them in systems or components.
- Keep the 3D planet light (one sphere, no heavy models or post-processing).
- Before pushing: `npm run check && npm test && npm run build`.
