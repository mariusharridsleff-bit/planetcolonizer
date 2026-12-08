import { BALANCE } from '../../data';
import { consumptionPerColonist, rationsCap, storageCap, totalBeds } from '../queries';
import type { GameState } from '../state';
import { addFlowBy, type Flows, type Rates } from './production';

const LIFE = ['oxygen', 'water', 'food'] as const;

/** Colonists (and the Commander) breathe, drink and eat. Missing life support kills colonists, never you. */
export function updateLife(state: GameState, dt: number, rates: Rates, flows?: Flows): void {
  const people = state.colonists + 1;
  for (const id of LIFE) {
    const use = consumptionPerColonist(state, id) * people * dt;
    const before = state.resources[id];
    state.resources[id] = Math.max(0, before - use);
    rates[id] = (rates[id] ?? 0) - use / dt;
    if (flows) flows.used[id] = (flows.used[id] ?? 0) + use / dt;
    addFlowBy(flows, 'used', id, 'colonists', use / dt);

    // Food that is not there comes out of the Emergency Rations, as long as they last.
    const fed = id === 'food' && eatRations(state, use - before);
    if (state.resources[id] <= 0 && state.colonists > 0 && !fed) {
      state.deathTimers[id] += dt;
      if (state.deathTimers[id] >= BALANCE.deathIntervalSeconds[id]) {
        state.deathTimers[id] = 0;
        killColonist(state);
      }
    } else {
      state.deathTimers[id] = 0;
    }
  }
  refillRations(state, dt, rates);
}

/**
 * Emergency Rations (Marius, 02.12): covers `missing` kg of Food. Returns true if everyone ate.
 * Sets `onRations`, which slows the whole colony down (see `rationsFactor`).
 */
function eatRations(state: GameState, missing: number): boolean {
  if (missing <= 0) {
    state.onRations = false;
    return true;
  }
  const { useShare } = BALANCE.rations;
  const eaten = Math.min(state.rations, missing * useShare);
  state.rations -= eaten;
  state.onRations = state.rations > 0 || eaten > 0;
  if (state.rations <= 1e-9) {
    state.rations = 0;
    state.onRations = false;
  }
  return eaten >= missing * useShare - 1e-12;
}

/** Spent rations are packed again from spare Food. */
function refillRations(state: GameState, dt: number, rates: Rates): void {
  const { refillAboveFoodShare } = BALANCE.rations;
  const max = rationsCap(state);
  if (state.rations >= max) return;
  // A bigger reserve packs faster, so a full refill always takes about as long.
  const refillPerSecond = BALANCE.rations.refillPerSecond * (max / BALANCE.rations.max);
  const spare = state.resources.food - storageCap(state, 'food') * refillAboveFoodShare;
  if (spare <= 0) return;
  const packed = Math.min(refillPerSecond * dt, max - state.rations, spare);
  state.resources.food -= packed;
  state.rations += packed;
  rates.food = (rates.food ?? 0) - packed / dt;
}

export function killColonist(state: GameState): void {
  if (state.colonists <= 0) return;
  state.colonists -= 1;
  state.stats.colonistsDied += 1;
  state.morale = clampMorale(state.morale + BALANCE.morale.onColonistDeath);
  releaseExcessWorkers(state);
}

/** If there are more assigned workers than colonists, unassign from the most recently built buildings. */
export function releaseExcessWorkers(state: GameState): void {
  let assigned = state.bases.reduce((s, base) => s + base.buildings.reduce((t, b) => t + b.workers, 0), 0);
  for (let i = state.bases.length - 1; i >= 0 && assigned > state.colonists; i--) {
    const base = state.bases[i]!;
    for (let j = base.buildings.length - 1; j >= 0 && assigned > state.colonists; j--) {
      const b = base.buildings[j]!;
      const take = Math.min(b.workers, assigned - state.colonists);
      b.workers -= take;
      assigned -= take;
    }
  }
}

export function clampMorale(m: number): number {
  return Math.max(0, Math.min(100, m));
}

/** Slow morale drift: food surplus and free beds raise it. */
export function updateMorale(state: GameState, dt: number, rates: Rates): void {
  let delta = 0;
  if ((rates.food ?? 0) > 0) delta += (BALANCE.morale.foodSurplusPerMinute / 60) * dt;
  if (state.domeAt !== null && totalBeds(state) > state.colonists) delta += (BALANCE.morale.freeBedsPerMinute / 60) * dt;
  state.morale = clampMorale(state.morale + delta);
}
