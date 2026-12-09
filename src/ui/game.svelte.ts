/**
 * Bridges the pure engine (src/core) and the Svelte UI.
 * The GameState lives inside a deep Svelte `$state` proxy, so the engine can mutate it
 * in place and components update with fine-grained reactivity. Ticks run on a fixed
 * 100 ms interval with real elapsed time.
 */
import { writable } from 'svelte/store';
import { autoclickWarning } from './autoclickWarning.svelte';
import { patch } from './mirror';
import { clearDashboardsSeen } from './dashboards/seen.svelte';
import { playSfx, setMusicMood, setMusicPhase } from './audio';
import { detectSoundEvents, SoundEventGate, soundCounters } from './soundEvents';
import { isScenesOn } from './prefs';
import { BALANCE, LOOP, RESOURCE_IDS, type AchievementId, type BuildingId, type DashboardId, type ResourceId } from '../data';
import {
  advance,
  collapseScreenDue,
  primeTotals,
  setTickCache,
  setTotalsReadHook,
  holdClocks,
  travelTo,
  type AlertTarget,
  clearSave,
  createInitialState,
  currentBase,
  isLocalResource,
  isPooled,
  loadFromStorage,
  saveToStorage,
  type GameState,
  type Telemetry,
} from '../core';

/** A long hidden-tab gap is simulated, but capped so a frozen laptop does not run hours at once. */
const MAX_CATCHUP_SECONDS = 5 * 60;

/**
 * The engine runs on `raw`, a plain object (fast). `g.s` is a reactive copy for the UI, kept in
 * step by `sync()`, which writes only what changed (see mirror.ts; performance test 08.12).
 * The UI reads `g.s` and changes the state only through `act()`.
 */
let raw: GameState = loadFromStorage() ?? createInitialState();
let shadow: GameState = structuredClone(raw);

/** `g.s` is the game state, `g.t` the latest telemetry, `g.now` wall-clock ms of the last tick. */
export const g = $state<{
  s: GameState;
  t: Telemetry | null;
  now: number;
  rates: Partial<Record<ResourceId, number>>;
  /** Smoothed gross flows over the whole colony (dashboards). */
  made: Partial<Record<ResourceId, number>>;
  used: Partial<Record<ResourceId, number>>;
  /** Space pauses the colony (Marius, 08.12). Not saved; nothing runs, not even the run clock. */
  paused: boolean;
}>({
  s: structuredClone(raw),
  t: null,
  now: Date.now(),
  rates: {},
  made: {},
  used: {},
  paused: false,
});

/** A screen to read is open: everything stands still, the run clock too. */
export function readingScreenOpen(s: GameState): boolean {
  return (s.scenes.queue.length > 0 && isScenesOn()) || collapseScreenDue(s);
}

/**
 * Per-base sums (beds, storage, batteries) are counted on the engine's plain state after each
 * step, and the UI reads them from there instead of walking every building through the reactive
 * copy. Reading them makes the UI re-run once the next step has counted them again.
 */
const totalsVersion = $state({ v: 0 });
setTotalsReadHook(() => void totalsVersion.v);

/** Copy what the engine changed into the reactive state the UI reads. */
function sync(): void {
  patch(g.s as unknown as Record<string, unknown>, raw as unknown as Record<string, unknown>, shadow as unknown as Record<string, unknown>);
  setTickCache(true);
  primeTotals(raw);
  totalsVersion.v++;
}

/** Pause or resume the colony (Space). */
export function togglePause(): void {
  g.paused = !g.paused;
}

/** Rates shown in the UI are smoothed over ~2 s so they do not jump between + and − every tick. */
const RATE_SMOOTHING = 0.06;

/**
 * Where each resource comes from and goes to, per second, smoothed like the rates (Marius, 08.12:
 * hover a resource in the top bar). Not reactive on its own; the top bar reads it when rates change.
 */
const flowBy: { made: Record<string, Record<string, number>>; used: Record<string, Record<string, number>> } = { made: {}, used: {} };
function smoothFlowBy(t: Telemetry) {
  for (const kind of ['made', 'used'] as const) {
    const now = (t.flows.by?.[kind] ?? {}) as Record<string, Record<string, number>>;
    for (const id of new Set([...Object.keys(flowBy[kind]), ...Object.keys(now)])) {
      const prev = (flowBy[kind][id] ??= {});
      const cur = now[id] ?? {};
      for (const src of new Set([...Object.keys(prev), ...Object.keys(cur)])) {
        const v = (prev[src] ?? 0) + ((cur[src] ?? 0) - (prev[src] ?? 0)) * RATE_SMOOTHING;
        if (Math.abs(v) < 1e-6 && !cur[src]) delete prev[src];
        else prev[src] = v;
      }
    }
  }
}

/** Per-source flows for one resource, biggest first, per second. */
export function flowBreakdown(id: ResourceId): { made: [string, number][]; used: [string, number][] } {
  const sort = (m: Record<string, number> | undefined) => Object.entries(m ?? {}).filter(([, v]) => v > 1e-5).sort((a, b) => b[1] - a[1]);
  return { made: sort(flowBy.made[id]), used: sort(flowBy.used[id]) };
}

function smoothRates(t: Telemetry) {
  smoothFlowBy(t);
  const next: Partial<Record<ResourceId, number>> = {};
  // While bases keep their own materials, show the rates of the base the Commander is on.
  const here = currentBase(raw);
  const local = t.ratesByBase[here.id] ?? {};
  for (const id of RESOURCE_IDS) {
    const prev = g.rates[id];
    const cur = (isLocalResource(id) && !isPooled(raw) ? local[id] : t.rates[id]) ?? 0;
    next[id] = prev === undefined ? cur : prev + (cur - prev) * RATE_SMOOTHING;
  }
  g.rates = next;
  const made: Partial<Record<ResourceId, number>> = {};
  const used: Partial<Record<ResourceId, number>> = {};
  for (const id of RESOURCE_IDS) {
    const m = t.flows.made[id] ?? 0;
    const u = t.flows.used[id] ?? 0;
    made[id] = g.made[id] === undefined ? m : g.made[id]! + (m - g.made[id]!) * RATE_SMOOTHING;
    used[id] = g.used[id] === undefined ? u : g.used[id]! + (u - g.used[id]!) * RATE_SMOOTHING;
  }
  g.made = made;
  g.used = used;
}

/**
 * Achievements earned since the page loaded, waiting for their popup (UI only, not saved).
 * Found by comparing the state's list after each loop step, so none are missed when one
 * loop step runs many engine ticks.
 */
export const achievementQueue = $state<{ ids: AchievementId[] }>({ ids: [] });
let announced = raw.achievements.length;
function queueNewAchievements() {
  const list = raw.achievements;
  if (list.length > announced) achievementQueue.ids.push(...list.slice(announced));
  announced = list.length;
}

/** Game events that make a sound (arks, research, messages, losses…), found the same way. */
let soundPrev = soundCounters(raw);
const soundGate = new SoundEventGate();
function playEventSounds() {
  const next = soundCounters(raw);
  const id = soundGate.pick(detectSoundEvents(soundPrev, next), performance.now() / 1000);
  soundPrev = next;
  if (id) playSfx(id);
}

/**
 * The engine's plain state for heavy read-only work in the UI (all bases, all buildings): fast,
 * because it skips the reactive copy. Re-runs the caller after every engine step and action.
 */
export function live(): GameState {
  void totalsVersion.v;
  return raw;
}

/** The engine's own (plain, not reactive) state: for saving and exporting. Do not change it. */
export function getState(): GameState {
  return raw;
}

/** Run a player action against the state. All changes from the UI go through here. */
export function act<T>(fn: (s: GameState) => T): T {
  const out = fn(raw);
  sync();
  return out;
}

export function replaceState(next: GameState): void {
  raw = next;
  shadow = structuredClone(next);
  g.s = structuredClone(next);
  announced = next.achievements.length;
  achievementQueue.ids = [];
  soundPrev = soundCounters(next);
  saveToStorage(raw);
}

/** Set while the page reloads after a reset, so autosave and the unload save cannot write the old run back. */
let wiping = false;

/**
 * Wipes the run from this browser and reloads the page, so the planet, dashboards and all
 * UI-only state start fresh too. Preferences (sound, story scenes) are kept.
 */
export function resetGame(): void {
  wiping = true;
  if (timer) clearInterval(timer);
  try {
    clearSave();
    clearDashboardsSeen();
  } catch {
    /* storage blocked: the reload below still starts a fresh run in memory */
  }
  location.reload();
}

/**
 * The meteor has hit (rebirth): store the new run and reload the page, so the planet, dashboards
 * and all UI-only state start fresh, like a reset.
 */
export function startNewRun(next: GameState): void {
  wiping = true;
  if (timer) clearInterval(timer);
  try {
    saveToStorage(next);
    clearDashboardsSeen();
  } catch {
    /* storage blocked: nothing more we can do than reload */
  }
  location.reload();
}

/**
 * A short, fine-grained power trail per base for the Energy dashboard's day/night curve
 * (UI only, not saved): one point every few seconds over the last two sols.
 */
const TRAIL_STEP = 4;
const TRAIL_POINTS = Math.ceil((2 * BALANCE.daylight.solSeconds) / TRAIL_STEP);
export const trail = $state<{ t: number[]; day: boolean[]; bases: Record<string, { gen: number[]; use: number[]; bat: number[] }> }>({ t: [], day: [], bases: {} });
let trailNext = 0;
function recordTrail(t: Telemetry) {
  const now = raw.simSeconds;
  if (now < trailNext && now >= trailNext - TRAIL_STEP * 2) return;
  trailNext = now + TRAIL_STEP;
  const n = trail.t.length;
  trail.t.push(now);
  trail.day.push(t.day);
  for (const [id, p] of Object.entries(t.power)) {
    const row = (trail.bases[id] ??= { gen: new Array(n).fill(0), use: new Array(n).fill(0), bat: new Array(n).fill(0) });
    row.gen.push(p.generationKw);
    row.use.push(p.requestedKw);
    row.bat.push(p.batteryKj);
  }
  if (trail.t.length > TRAIL_POINTS) {
    trail.t.shift();
    trail.day.shift();
    for (const row of Object.values(trail.bases)) {
      row.gen.shift();
      row.use.shift();
      row.bat.shift();
    }
  }
}

let last = performance.now();
let sinceSave = 0;
/** The tab is in the background: the game holds still (Marius, 08.12), like a pause. */
let tabHidden = typeof document !== 'undefined' && document.hidden;

function onVisibility(): void {
  if (document.hidden) {
    tabHidden = true;
    if (!wiping) saveToStorage(raw);
    return;
  }
  // Back in front: the time away does not count. Browsers slow timers in background tabs, so
  // settle the last stretch here instead of waiting for the next tick.
  const nowWall = Date.now();
  if (tabHidden) {
    holdClocks(raw, nowWall - g.now);
    sync();
  }
  g.now = nowWall;
  last = performance.now();
  tabHidden = false;
}
let skipSync = false;
let timer: ReturnType<typeof setInterval> | null = null;

/** How the engine keeps up (UI only): ms per engine tick, smoothed, and how often the loop had to cut time. */
export const perf = $state({ tickMs: 0, behind: 0, syncMs: 0 });
// Readable from the browser console (and the performance test): planetcolonizerPerf.
if (typeof window !== 'undefined') (window as unknown as { planetcolonizerPerf: typeof perf }).planetcolonizerPerf = perf;

/**
 * How many seconds to simulate in this loop step, and in what steps, so the engine stays within
 * its budget. A slow PC takes longer steps (and at worst lets the colony run a little slower)
 * instead of falling further behind each step until the page freezes.
 */
function plan(dt: number): { seconds: number; step: number } {
  const maxTicks = Math.max(1, Math.floor(LOOP.budgetMs / Math.max(perf.tickMs, 0.01)));
  const step = Math.min(LOOP.maxStepSeconds, Math.max(BALANCE.tickSeconds, dt / maxTicks));
  return { seconds: Math.min(dt, maxTicks * step), step };
}

export function startLoop(): void {
  if (timer) return;
  last = performance.now();
  timer = setInterval(() => {
    const nowPerf = performance.now();
    const dt = Math.min((nowPerf - last) / 1000, MAX_CATCHUP_SECONDS);
    const nowWall = Date.now();
    // Reading screens (chapter and phase scenes, Earth's final transmission) pause the game too (Marius, 08.12).
    // Another browser tab in front (Marius, 08.12): everything stops, the record clock too.
    // The autoclicker warning pauses too until it is closed (Marius, 09.12).
    const hold = g.paused || tabHidden || readingScreenOpen(raw) || autoclickWarning.open;
    if (hold) holdClocks(raw, nowWall - g.now);
    last = nowPerf;
    g.now = nowWall;
    let t: Telemetry | null = null;
    if (!hold) {
      const { seconds, step } = plan(dt);
      const ticks = Math.max(1, Math.ceil(seconds / step - 1e-9));
      const start = performance.now();
      t = advance(raw, seconds, g.now, step);
      const ms = (performance.now() - start) / ticks;
      perf.tickMs = perf.tickMs === 0 ? ms : perf.tickMs + (ms - perf.tickMs) * 0.1;
      perf.behind = perf.behind * 0.95 + (seconds < dt - 1e-6 ? 0.05 : 0);
    }
    // A huge colony takes a while to copy to the UI: then every other step is enough.
    skipSync = !skipSync && perf.syncMs > LOOP.slowSyncMs;
    if (skipSync) {
      // The engine step turned its counts off: count again so the UI never walks the reactive copy.
      setTickCache(true);
      primeTotals(raw);
    } else {
      const syncStart = performance.now();
      sync();
      perf.syncMs += (performance.now() - syncStart - perf.syncMs) * 0.1;
    }
    if (t) {
      g.t = t;
      smoothRates(t);
      recordTrail(t);
      setMusicMood(!t.day);
      setMusicPhase(raw.phase);
    }
    queueNewAchievements();
    playEventSounds();
    sinceSave += dt;
    if (sinceSave >= BALANCE.autosaveSeconds && !wiping) {
      sinceSave = 0;
      saveToStorage(raw);
    }
  }, BALANCE.tickSeconds * 1000);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('beforeunload', () => {
    if (!wiping) saveToStorage(raw);
  });
}

// ---- UI-only state (not saved) ----

export type Panel = 'none' | 'research' | 'decorations' | 'colonists' | 'history' | 'settings' | 'regions' | 'dashboards';
export type ZoomLevel = 'orbit' | 'region' | 'base';
/** Which dashboard floats over the planet. It follows the zoom level unless pinned. */
export type Dash = 'planet' | 'region' | 'base';
export type BuyAmount = number | 'max';

export interface Highlight {
  uid?: number;
  category?: string;
  /** performance.now() when the highlight fades. */
  until: number;
}

export interface UiState {
  panel: Panel;
  /** The floating dashboard is open. */
  baseOpen: boolean;
  zoom: ZoomLevel;
  dash: Dash;
  pinned: boolean;
  /** Region nearest the middle of the screen (for the region dashboard). */
  focusRegion: string | null;
  menuOpen: boolean;
  highlight: Highlight | null;
  /** A building icon clicked on the planet: the base view opens that building's close-up. */
  openBuilding: { baseId: string; type: BuildingId; at: number } | null;
  buyAmount: BuyAmount;
  /** A shortage hint (Marius, 08.12): open the build menu on this building and flash it. */
  buildFocus: { type: BuildingId; at: number } | null;
  /** Briefly flash the colony log (alert pointing at a pending message). */
  logFlash: number;
  /** The global dashboard on screen. */
  dashTab: DashboardId;
  /** Fly the planet camera to this base (keys 1-9, Marius 08.12). */
  flyBase: { id: string; at: number } | null;
  /** Developer preview: show dashboards from later phases (open the game with ?dev). */
  previewLocked: boolean;
  /** Developer preview: overall terraforming 0..1 shown on the planet instead of the real meters (?dev only). */
  terraformPreview: number | null;
}

export const ui = writable<UiState>({
  panel: 'none',
  baseOpen: true,
  zoom: 'orbit',
  dash: 'base',
  pinned: false,
  focusRegion: null,
  menuOpen: false,
  highlight: null,
  openBuilding: null,
  buyAmount: 1,
  buildFocus: null,
  logFlash: 0,
  dashTab: 'resources',
  flyBase: null,
  previewLocked: typeof location !== 'undefined' && new URLSearchParams(location.search).has('dev'),
  terraformPreview: null,
});

export function openDashboard(tab: DashboardId): void {
  ui.update((u) => ({ ...u, panel: 'dashboards', dashTab: tab }));
}

const ZOOM_DASH: Record<ZoomLevel, Dash> = { orbit: 'planet', region: 'region', base: 'base' };

/** Called by the planet when the camera crosses a zoom level. */
export function followZoom(zoom: ZoomLevel): void {
  ui.update((u) => (u.pinned ? { ...u, zoom } : { ...u, zoom, dash: ZOOM_DASH[zoom], baseOpen: true }));
}

export function showDash(dash: Dash): void {
  ui.update((u) => ({ ...u, dash, baseOpen: true, panel: 'none' }));
}

/** Flash buildings on the base dashboard for a few seconds (alerts use this). */
export function highlight(target: { uid?: number; category?: string }): void {
  ui.update((u) => ({ ...u, highlight: { ...target, until: performance.now() + 4000 } }));
}

/**
 * Go where an alert or a shortage hint points: a building, a category, the build menu or a panel.
 * Shared by the alerts, the top bar and the build menu (Marius, 08.12: a button that jumps to it).
 */
export function goTo(t: AlertTarget): void {
  if (t.panel === 'log') {
    ui.update((u) => ({ ...u, logFlash: performance.now() }));
    return;
  }
  if (t.panel) {
    ui.update((u) => ({ ...u, panel: t.panel as Panel }));
    return;
  }
  if (t.baseId && t.baseId !== g.s.currentBaseId) act((s) => travelTo(s, t.baseId!));
  showDash('base');
  if (t.build) ui.update((u) => ({ ...u, buildFocus: { type: t.build!, at: performance.now() } }));
  else if (t.uid !== undefined || t.category) highlight({ uid: t.uid, category: t.category });
}
