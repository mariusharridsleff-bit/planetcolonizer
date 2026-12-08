/**
 * The late-game stress test (Marius, 08.12: "test that the game runs smoothly with 1 billion
 * colonists and 20+ bases"). `npm run perf` grows a real 8 h simulator save to this size and
 * times the engine on it; `?stress` in the browser loads the same save to check frame time.
 */
export const STRESS = {
  /** Bases in the stress save (8 regions x 3 sites = every site on Mars). */
  bases: 24,
  colonists: 1_000_000_000,
  /** Each base gets this many copies of every building it had in the template (a Max-buying player). */
  buildingScale: 2,
  /** Housing type topped up so the colonists have beds. */
  housing: 'craterRing' as const,
  /** Engine budget: one 100 ms tick should take well under this (ms) on a normal PC. */
  tickBudgetMs: 8,
};

/**
 * The browser game loop. When ticks get expensive (late game on a slow PC), the loop takes longer
 * steps instead of falling behind and freezing the page (it did with the stress save, 08.12).
 */
export const LOOP = {
  /** Most milliseconds of engine work per loop step (the loop runs every 100 ms). */
  budgetMs: 40,
  /** Longest engine step in seconds when the loop has to catch up. */
  maxStepSeconds: 2,
  /** When copying the state to the UI takes longer than this (ms), the UI updates every other step (5 a second). */
  slowSyncMs: 5,
};

/** Low graphics (Marius, 08.12): a switch in Settings for weak PCs. Never switched on by itself. */
export const LOW_GRAPHICS = {
  /** Planet drawn at this pixel ratio (normal: the screen's, up to 1.5). */
  pixelRatio: 0.75,
  /** Planet frames per second at most (normal: the screen's refresh rate). */
  fps: 30,
  /** The game suggests Low graphics once the screen has run below this many frames a second… */
  suggestBelowFps: 24,
  /** …for this many seconds in a row. */
  suggestAfterSeconds: 10,
};
