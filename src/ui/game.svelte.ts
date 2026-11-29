/**
 * Bridges the pure engine (src/core) and the Svelte UI.
 * The GameState lives inside a deep Svelte `$state` proxy, so the engine can mutate it
 * in place and components update with fine-grained reactivity. Ticks run on a fixed
 * 100 ms interval with real elapsed time.
 */
import { writable } from 'svelte/store';
import { BALANCE } from '../data';
import {
  advance,
  createInitialState,
  loadFromStorage,
  saveToStorage,
  type GameState,
  type Telemetry,
} from '../core';

/** A long hidden-tab gap is simulated, but capped so a frozen laptop does not run hours at once. */
const MAX_CATCHUP_SECONDS = 5 * 60;

/** `g.s` is the game state, `g.t` the latest telemetry, `g.now` wall-clock ms of the last tick. */
export const g = $state<{ s: GameState; t: Telemetry | null; now: number }>({
  s: loadFromStorage() ?? createInitialState(),
  t: null,
  now: Date.now(),
});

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
    if (t) g.t = t;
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

export const ui = writable<{ panel: Panel; baseOpen: boolean; zoom: ZoomLevel; menuOpen: boolean }>({
  panel: 'none',
  baseOpen: true,
  zoom: 'orbit',
  menuOpen: false,
});
