import { BALANCE } from '../../data';
import { lerpCurve } from '../queries';
import type { GameState } from '../state';

/**
 * AFK rules (design doc, "AFK-modus"):
 * - Nothing runs while the tab is closed (there is no offline catch-up).
 * - After 10 min without input the game goes AFK: 50 % for the first hour,
 *   falling 1 %/min to 20 % at 1.5 h, 20 % until 5 h, then 0 %.
 * - Any input resets the AFK period.
 */
export function afkMultiplierFor(afkSeconds: number): number {
  const { curve, multiplierAfterEnd } = BALANCE.afk;
  if (afkSeconds > curve[curve.length - 1]![0]) return multiplierAfterEnd;
  return lerpCurve(curve, afkSeconds);
}

export function isAfk(state: GameState, now: number): boolean {
  return (now - state.afk.lastInputAt) / 1000 >= BALANCE.afk.idleSecondsBeforeAfk;
}

/** Advances the AFK clock and returns the production multiplier for this tick. */
export function updateAfk(state: GameState, dt: number, now: number): number {
  if (!isAfk(state, now)) {
    state.afk.afkSeconds = 0;
    return 1;
  }
  state.afk.afkSeconds += dt;
  return afkMultiplierFor(state.afk.afkSeconds);
}

export function markActive(state: GameState, now = Date.now()): void {
  state.afk.lastInputAt = now;
  state.afk.afkSeconds = 0;
}
