# Planetcolonizer – Style Guide

How the game should look, read and be built. Sources: the game design doc
(https://claude.ai/artifact/QVGaVZi56jpk2UAeXyz7oy, chapter 12 "UI/UX"), the first-hour plan
(https://claude.ai/artifact/776E6UX1VjLWWAuTsSXTYM) and what is already in `src/styles.css` and
`src/ui`. When code and this guide disagree, fix one of them in the same commit.

---

## 1. Look and feel

**Cool and techy.** A dark control room with thin glowing lines and holographic panels.
Gold and teal against red Mars dust. The planet is always visible in the middle of the screen.

- Mood: high-tech afrofuturism meets epic space opera. Elegant, glowing, almost magical
  technology next to massive industrial machines, always grounded in things you dug up.
- Calm surfaces, loud numbers. Panels stay dark and quiet; the numbers and the planet are what move.
- The planet tells the story. It goes from red desert to green valleys and blue sky. UI chrome
  never competes with it: panels are glass (`--panel-glass` + blur) where they overlap the planet.
- Dashboards appear gradually. A new system brings its own dashboard when it becomes relevant.
  Never show a control the player can't use yet.
- Classic clicker feel: big clear numbers, a rate per second everywhere, satisfying clicks,
  steady growth. The next goal is always visible and 30 s – 5 min away.
- Alerts point the way: a small warning (e.g. `⚠ Power deficit`) takes you straight to the right
  dashboard and building.
- PC only, desktop browser, landscape. No mobile layout.

## 2. Colour

All colours are CSS custom properties in `src/styles.css`. Use the tokens, never raw hex in
components (the category palette below is the one exception and lives in one place).

| Token | Value | Use |
|---|---|---|
| `--bg` | `#05080d` | Page background (radial gradient from `#0b1320`) |
| `--panel` | `#0a1018` | Top bar, side menu, fixed panels |
| `--panel-glass` | `rgba(10,16,24,0.86)` | Panels floating over the planet (with `backdrop-filter: blur(6px)`) |
| `--card` | `#0e1621` | Cards inside panels (buildings, research) |
| `--btn` | `#111b27` | Button fill |
| `--line` | `#1f2d3d` | All borders and dividers (1 px) |
| `--text` | `#dfe7ef` | Main text and numbers |
| `--text-dim` | `#a9b6c4` | Secondary text, inputs/outputs |
| `--muted` | `#6c7c8d` | Labels, eyebrows, hints |
| `--teal` | `#3ee6d6` | Positive rates, efficiency, hover/focus, progress bars, active state |
| `--gold` | `#f2c14e` | Brand, costs, goals, status, the Commander |
| `--gold-dim` / `--gold-bg` | `#6d5a2a` / 6 % gold | Goal box border / fill |
| `--red` | `#ff6b4a` | Negative rates, warnings, brownout, low life support |

Meaning is fixed: **teal = good/active/flowing, gold = value/cost/goal, red = danger/losing.**
Don't use teal or gold for decoration.

**Building categories** (tags, the housing meter, later icons on the planet) – defined once in
`BaseDashboard.svelte`, move to a shared stylesheet when a second component needs them:

| Category | Colour | Category | Colour |
|---|---|---|---|
| core | `#9aa4b1` grey | housing | `#b58cf0` violet |
| power | `#f2c14e` gold | research | `#5a7cff` blue |
| battery | `#e6a23c` amber | storage | `#8d8d8d` grey |
| mine | `#c1440e` Mars rust | factory | `#d06b9b` pink |
| water | `#3b9ede` blue | project | `#ffffff` white |
| oxygen | `#3ee6d6` teal | food | `#6cc56c` green |
| landing | `#ffb07a` peach | amenity | `#c8e06a` lime |

Exotic substances get their own signature colour when they arrive (suggestion: Aserith violet
crystal, Vyrelium cold silver-blue, Pyronth plasma orange, Sylvex bio-green). Add them to this
table when they are implemented.

## 3. Typography

Loaded from Google Fonts in `index.html`.

| Token | Font | Use |
|---|---|---|
| `--font-display` | Orbitron 500 | Brand, panel titles (`h2`), big moments. Letter-spacing 0.06–0.2em. Never for body text. |
| `--font-ui` | Inter 400/600 | Everything else. Base size 13 px. |
| `--font-mono` | JetBrains Mono | Clocks (run time, timers), codes, log timestamps |

- Eyebrow labels: 10 px, uppercase, letter-spacing 0.08–0.12em, `--muted`.
- Resource values: 15 px. Rates: 11 px.
- All numbers that change use `font-variant-numeric: tabular-nums` so they don't jitter.
- Sentence case for buttons and text ("Print a building"); UPPERCASE only for eyebrows, tags
  and the brand.

## 4. Layout

```
┌──────────────── Top bar: life support │ materials │ power, colonists │ day/night, run time ────────────────┐
│ Side │                          ┆                                   │ Next goal                        │
│ menu │   3D planet              ┆  Detail view (Planet / Region /   │ Manual work                      │
│      │   (always visible,       ┆  Base tabs): base scene on top,   │ Earth & arks, upgrades           │
│      │   nothing on top of it)  ┆  base header + stack rows below   │ ┌ Colony log (small card) ┐      │
│      │                          ┆                                   │ └──────────────────────────┘     │
└──────┴──────────────────────────┴───────────────────────────────────┴──────────────────────────────────┘
```

- Planet left, detail view right (Marius, 02.12). Default split 45/55, drag the line between them
  (25–75 %), double-click it to make the detail view big; the split is remembered in the browser
  (`LAYOUT` in `src/ui/prefs.ts`). × in the tab bar hides the detail view, the Base menu button brings it back.
- The colony log is a small card at the bottom of the right column: messages that need an answer
  come first (gold border and countdown), then the 3 newest; `Log (N more) ⌄` opens the rest.
- Spacing steps: 4, 6, 8, 12, 14, 16 px. Panel padding 14 px.
- Radius: 2 px tags, 3–4 px buttons and cards, 6 px floating panels. Nothing rounder.
- Borders: 1 px `--line`. Glow comes from colour on hover/active, not from heavy shadows.
- Global dashboards (Research, Regions, History, Settings) open from the side menu over the planet and the detail view.
- Context follows zoom: orbit → terraforming, region → extraction, base → base dashboard.

## 5. Components

| Component | Rules |
|---|---|
| **Button** | `--btn` fill, 1 px `--line` border, hover → teal border, active → 1 px down, disabled → 45 % opacity. Cost on a second line in gold, hint in `--muted` 11 px. |
| **Click action** | Full-width button with a 2 px teal progress bar along the bottom. Shows what you get (`+1 kg Regolith`). |
| **Resource readout** | Label (eyebrow) / value / rate stacked. Rate is teal, red when negative, `±0/s` when idle. Value turns red under 10 % of cap for life support. |
| **Stack** | Two or more buildings of the same type on a base stack into one compact row: `▸ Name ×N`, tag, teal `Total: …` (summed output of running ones, `x of N running`), red `⚠ N broken`, gold `N printing` and an `All on / All off` switch. Click the name to open the individual cards, each with its own switch. Stacks start closed; an alert that points at one opens it. A single building is just its card. |
| **Turn on all** | Teal button at the far right of the base header; switches every building on the base on. |
| **Card** | `--card` fill, 1 px border, 4 px radius, 8×10 px padding, 12 px text. Turned-off building → 55 % opacity. |
| **Tag** | 9 px uppercase, outlined in `currentColor`, transparent fill, category colour. |
| **Goal box** | Gold-dim border, gold-bg fill, gold title. Exactly one next goal at a time. |
| **Housing meter** | Thin bar under the base name: `Dome: 12/40 beds`. Housing is the only limit on a base; everything else is built around the dome and limited by materials (prices grow 7–15 % per extra building of a type). |
| **Empty slot / add** | Dashed teal border ("+ Print a building"). |
| **Warning** | `⚠` + short text in red; clicking it navigates to the cause. |
| **Alert chip** | Strip at the top of the planet area (`AlertBar.svelte`). Red = danger (pulses), gold = needs an answer, dim = info. Clicking travels to the base and flashes the building (gold glow). |
| **Not enough** | Red 11 px line under the cost: `Not enough Regolith and Spools`. Buttons stay clickable; a failed press shakes and plays a low buzz. |
| **Dashboard tabs** | PLANET / REGION / BASE tabs at the top of the detail view, follow the zoom unless **Pin** is on. |
| **Click feedback** | `+2 kg Regolith` floats up from the pointer in teal, button pulses teal. Sounds are synthesized with Web Audio (notes in `src/data/audio.ts`, engine in `src/ui/audio.ts`). |
| **Sound and music** | No audio files: all sound is synthesized. Effects are short, soft sine/triangle notes (peak gain ≤ 0.1); game events (ark in orbit, landing, research, message, accident, loss, new base) each have one, spaced out so they never machine-gun. Music is a slow generative ambient pad with sparse glassy bells and faint wind, darker at night, and brighter and fuller with each phase (shimmer from phase 3, soft bass from phase 4). The Rebirth meteor has the one big sound: a rising roar, then a deep boom and rumble (a ringing chord for the rainbow meteor); the music fades out for it. No sounds on menu or tab clicks. Settings has Music and Sound effects, each with on/off and a volume slider (per browser, kept on reset). Audio starts on the first click (browser rule) and pauses while the tab is hidden. |
| **Planet markers** | Small label with base name and key numbers (workers/beds, power surplus, main product, broken); accidents pulse red and a click flies there. |
| **Global dashboards** | Side menu → Dashboards (`src/ui/dashboards/`). Tab list on the left, `new` badge (gold) on unlocked ones never opened; later phases stay hidden (preview with `?dev`). Inside: stat tiles (eyebrow / mono value / dim line), tables with tabular numbers, gold section titles. |
| **Charts** | `LineChart.svelte`: 2 px lines, quiet grid, one y-axis only (different units get their own view), direct labels at the line ends plus a legend for 2+ series, crosshair tooltip on hover, night shaded. Series colours are the category tokens `--cat-*`. `Sparkline.svelte` for table rows. |
| **Chapter scene** | Full-screen card with an image from `assets/images/scene-*.svg`, a short text and one button. Can be switched off in Settings. |
| **Emergency Rations** | `Rations` readout right after Food in the top bar: `Reserve` (muted) normally; while in use the value and `IN USE · ×0.5` turn red and a thin red outline blinks. A red alert chip says time left and what to do, the goal box turns red (`Grow more food`), and click actions show `Emergency Rations: 50 %` in red. |
| **Reset game** | Solid gold button with ⚠ at the bottom of Settings (the one deliberately loud button). Opens a confirm dialog: gold border, `WARNING` eyebrow, says all progress will be lost, points to Export save; gold "Yes, reset everything" + Cancel. Resetting wipes the save and reloads the page; sound/scene preferences stay. |

New components reuse these before inventing a look.

## 6. Writing and naming (in-game text)

- **All in-game text is English.** Docs for Marius and the progress report are Norwegian.
- Voice: short, practical, a little dry. Colony log messages are from people on dying Earth
  (Exodus Command, Earth Relay) and the arks on their way: human and specific, never jokey about
  the collapse. Arks have names (Ark Ceres, Ark Kestrel…).
- Buttons are verbs: Mine Regolith, Dig Ice, Melt Ice, Print, Research, Assign.
- **Names are Title Case** for resources, buildings, research and regions: Composite Spool,
  Regolith Scraper, Hydro Box, Pressure Dome, Habitat Module.
- Chemistry uses real subscripts: O₂, CO₂, H₂O (not O2) in visible text. IDs stay ASCII (`o2Generator`).
- **Real substances** keep their real names (Regolith, Ice, Iron Ore, Iron, Palladium, Platinum, Helium-3).
- **Exotic Mars substances** are invented, two or three syllables, sound mineral/elemental and a
  bit alien, end in a material-like suffix: **Aserith** (crystal, stores energy),
  **Vyrelium** (magnetic, levitates), **Pyronth** (plasma from the mantle),
  **Sylvex** (programmable microstructures). New ones follow the same pattern and get a one-line
  description of what they unlock.
- Building names say what the thing is, plainly (Ore Drill, Smelter, Workshop). Tiers upgrade in
  place and get a new name (Hydro Box → Greenhouse, Bunk Pod → Habitat Module).

## 7. Numbers and units

Real units, never abstract letters for physical amounts.

| Quantity | Units (scale up as the game grows) |
|---|---|
| Mass | kg → t → Mt → Gt |
| Volume | L (water) |
| Power | kW → MW → GW → TW |
| Energy stored | kJ → MJ → GJ |
| People | plain count (colonists) |

- Use the helpers in `src/ui/format.ts`: `num`, `amount` (adds the unit), `rate` (`+1.23/s`,
  `−0.012/s` with a real minus sign), `clock` (`mm:ss` / `h:mm:ss`), `costText`.
- Count-only things (Spools, Iron Tools, colonists) have no unit.
- Thousands separator is a comma via `en-US`; large numbers use k / M / B / T suffixes only when
  there is no physical unit to scale.
- Percentages with a space: `Morale 72 %`, `150 %` efficiency.

## 8. Planet and graphics

- One sphere, procedural texture, thin atmosphere, stars. No heavy models, no post-processing.
- Changes to the planet are visual feedback for progress (colour, ice, clouds, city lights) and
  are driven by game state, not by timers.
- **Building art** (Marius, 02.12, proposal https://claude.ai/artifact/XiXgk4VGhQj2GF2c2yeEG3): flat 2D
  side views, one SVG per building in `assets/buildings/building-<name>.svg`, 160×120 with the ground at
  y = 100 so they can stand together in a base scene. Dark hull (`--hull`) outlined in the category
  colour (`--c`, set from `--cat-*`), glass in teal, lights in gold. Moving parts carry `ba-*` classes
  (`ba-spin`, `ba-belt`, `ba-bob`, `ba-steam`…) that `src/ui/art/buildingArt.css` animates; keep each
  file under 4 kB and use only classes the stylesheet knows (a test checks both).
- `BuildingArt.svelte` shows a drawing in one of seven states from the game (`artStateOf`): printing
  (grows from the ground up to a gold printer line, outline dashed in gold), running, boost (Overdrive,
  faster and glowing), idle (nothing to do, or a Solar Panel at night: still), off (grey), brownout
  (flickers, slow) and broken (still, red ⚠). Which drawing a building uses lives in `BUILDING_ART`
  (`src/data/buildingArt.ts`).
- **Base scene** (`BaseScene.svelte`, top of the base view): the dome in the middle, power and batteries
  behind on the left, homes, labs and storage behind on the right, the Regolith and metal chains in front
  on the left, life support in front on the right (`BUILDING_SCENE` in `src/data/buildingArt.ts`). At most
  5 like buildings are drawn, more get a gold `×N` sign; linked neighbours get a conveyor that runs while
  they work (`CONVEYOR_LINKS`). A big base is drawn smaller down to 80 %, then scrolls sideways. Night
  darkens the sky. A drop pod lands by the dome when colonists arrive. `▴ Scene` folds it away (remembered).
- Click a building in the scene (or the drawing in front of a stack row) for the close-up: a big drawing,
  name, description and total, and only that stack in the list below. `← Base` goes back.
- List thumbnails stand still (`still`); the scene and close-up are where things move.
- The region view shows the Rover driving across while it explores, and the base's dome if there is one.
- Planet icons (Marius, 08.12): one flat line icon per kind of building in a dark disc ringed in the
  category colour, standing on the surface in a small honeycomb under the base marker (the label sits
  above). Columns keep the scene's sides (power and the Regolith chain left, life support and homes
  right). A gold `×N` when there are more; grey when all are off, a red ring and `!` when one is broken.
  They fade in from the region zoom and are faint dots from orbit. Hover shows name and count; click
  travels to the base and opens that building's close-up. Icons: `assets/icons/buildings/icon-<drawing>.svg`
  (24 px grid, `currentColor`), numbers in `PLANET_ICONS` (`src/data/buildingArt.ts`).

## 9. Where things live (docs and assets)

Everything shared between the chat and Claude Code lives in the repo, with copies of the
documents in the project folder so the chat can read them too.

```
docs/
  STYLE_GUIDE.md      this file (copy in the project folder)
PROGRESS_REPORT.md    living report, newest first, Norwegian (copy in the project folder)
assets/               all source art and media, in the repo
  icons/              UI and building icons (SVG, category colour, 24 px grid)
  buildings/          building art: animated 2D side views (SVG, 160×120)
  images/             concept art, scene images for phase chapters, meteor gallery
  figures/            diagrams and figures for docs (production chains, tech tree…)
  audio/              click sounds, ambience, alerts
  brand/              logo, favicon source, social preview image
public/               files served as-is at the site root (favicon.svg)
```

- Name files in kebab-case, English, with what and variant: `icon-solar-panel.svg`,
  `meteor-rainbow.png`, `sfx-click-mine.ogg`.
- Prefer SVG for icons and figures, WebP/PNG for images, OGG for audio. Keep files small;
  the whole game should stay a light download.
- Game code imports from `assets/` (Vite hashes and bundles what is used). Only files that must
  keep a fixed URL go in `public/`.
- Every new asset that came from somewhere else gets its source and licence in `assets/CREDITS.md`.

## 10. Code conventions

- **Layers:** `src/data` (content and numbers) → `src/core` (pure engine, no DOM/Svelte/Three)
  → `src/ui` (Svelte 5) and `src/planet` (Three.js). Dependencies only point that way.
- **No numbers in systems or components.** Every cost, rate, cap and timer lives in `src/data`
  (`balance.ts` for global constants). Note the source chapter in a comment.
- **IDs:** camelCase strings, typed as unions in `src/data/types.ts` (`'ironOre'`, `'o2Generator'`).
  Display names live only in data.
- **Files:** `camelCase.ts` for modules, `PascalCase.svelte` for components, one component per file.
- TypeScript strict with `noUncheckedIndexedAccess`. No `any`.
- Svelte 5 runes (`$state`, `$derived`). Game state binds through `src/ui/game.svelte.ts`.
- Styles: scoped `<style>` in each component using the tokens; global tokens only in `src/styles.css`.
- Comments explain *why*, in English. JSDoc on data fields that aren't obvious.
- Engine rules get Vitest tests in `tests/`. Saves are versioned; bump and migrate in `save.ts`
  when the state shape changes.
- Before pushing: `npm run check && npm test && npm run build`. Push to `main`, then `npm run deploy`.
