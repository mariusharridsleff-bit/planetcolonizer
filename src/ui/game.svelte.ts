/**
 * Bridges the pure engine (src/core) and the Svelte UI.
 * The GameState lives inside a deep Svelte `$state` proxy, so the engine can mutate it
 * in place and components update with fine-grained reactivity. Ticks run on a fixed
 * 100 ms interval with real elapsed time.
 */
import { writable } from 'svelte/store';
import { BALANCE, RESOURCE_IDS, type ResourceId } from '../data';
import {
  advance,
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

/** `g.s` is the game state, `g.t` the latest telemetry, `g.now` wall-clock ms of the last tick. */
export const g = $state<{ s: GameState; t: Telemetry | null; now: number; rates: Partial<Record<ResourceId, number>> }>({
  s: loadFromStorage() ?? createInitialState(),
  t: null,
  now: Date.now(),
  rates: {},
});

/** Rates shown in the UI are smoothed over ~2 s so they do not jump between + and − every tick. */
const RATE_SMOOTHING = 0.06;
function smoothRates(t: Telemetry) {
  const next: Partial<Record<ResourceId, number>> = {};
  // While bases keep their own materials, show the rates of the base the Commander is on.
  const here = currentBase(g.s);
  const local = t.ratesByBase[here.id] ?? {};
  for (const id of RESOURCE_IDS) {
    const prev = g.rates[id];
    const cur = (isLocalResource(id) && !isPooled(g.s) ? local[id] : t.rates[id]) ?? 0;
    next[id] = prev === undefined ? cur : prev + (cur - prev) * RATE_SMOOTHING;
  }
  g.rates = next;
}

export function getState(): GameState {
  return g.s;
}

/** Run a player action against the state. */
export function act<T>(fn: (s: GameState) => T): T {
  return fn(g.s);
}

export function replaceState(next: GameState): void {
  g.s = next;
  saveToStorage($state.snapshot(g.s) as GameState);
}

export function resetGame(): void {
  replaceState(createInitialState());
}

let last = performance.now();
let sinceSave = 0;
let timer: ReturnType<typeof setInterval> | null = null;

export function startLoop(): void {
  if (timer) return;
  last = performance.now();
  timer = setInterval(() => {
    const nowPerf = performance.now();
    const dt = Math.min((nowPerf - last) / 1000, MAX_CATCHUP_SECONDS);
    last = nowPerf;
    g.now = Date.now();
    const t = advance(g.s, dt, g.now);
    if (t) {
      g.t = t;
      smoothRates(t);
    }
    sinceSave += dt;
    if (sinceSave >= BALANCE.autosaveSeconds) {
      sinceSave = 0;
      saveToStorage(g.s);
    }
  }, BALANCE.tickSeconds * 1000);
  window.addEventListener('beforeunload', () => saveToStorage(g.s));
}

// ---- UI-only state (not saved) ----

export type Panel = 'none' | 'research' | 'colonists' | 'history' | 'settings' | 'regions';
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
  buyAmount: BuyAmount;
  /** Briefly flash the station log (alert pointing at a pending message). */
  logFlash: number;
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
  buyAmount: 1,
  logFlash: 0,
});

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
