import { BALANCE } from '../../data';
import { storageCap, totalBeds } from '../queries';
import type { GameState } from '../state';
import type { Flows, Rates } from './production';

const LIFE = ['oxygen', 'water', 'food'] as const;

/** Colonists (and the Commander) breathe, drink and eat. Missing life support kills colonists, never you. */
export function updateLife(state: GameState, dt: number, rates: Rates, flows?: Flows): void {
  const people = state.colonists + 1;
  for (const id of LIFE) {
    const use = BALANCE.consumptionPerColonist[id] * people * dt;
    const before = state.resources[id];
    state.resources[id] = Math.max(0, before - use);
    rates[id] = (rates[id] ?? 0) - use / dt;
    if (flows) flows.used[id] = (flows.used[id] ?? 0) + use / dt;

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
  const { max, refillAboveFoodShare, refillPerSecond } = BALANCE.rations;
  if (state.rations >= max) return;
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

/** Seconds between drop pods: 90 s at 60 % station morale, faster when they are happier. */
export function podInterval(state: GameState): number {
  return BALANCE.dropPods.intervalSeconds * Math.max(0.5, 1.6 - state.stationMorale / 100);
}

/** Drop pods from the space stations. */
export function updateDropPods(state: GameState, dt: number, rates: Rates): number {
  if (state.domeAt === null) return 0;
  const pods = state.dropPods;
  // Earth gets worse, and the stations get gloomier unless you help them.
  state.stationMorale = clampMorale(state.stationMorale - (BALANCE.stations.decayPerMinute / 60) * dt);
  if (state.suppliesCooldown > 0) state.suppliesCooldown = Math.max(0, state.suppliesCooldown - dt);
  pods.timer -= dt;
  if (pods.timer > 0) return 0;
  pods.timer += podInterval(state);
  // Unhappy people stay up there.
  if (state.stationMorale < BALANCE.stations.noPodsBelow) return 0;

  const freeBeds = totalBeds(state) - state.colonists;
  if (freeBeds < BALANCE.dropPods.minFreeBeds) return 0;

  const people = state.colonists + 1;
  const lifeOk = LIFE.every((id) => {
    if ((rates[id] ?? 0) >= 0) return true;
    const perSec = BALANCE.consumptionPerColonist[id] * people;
    return state.resources[id] / perSec >= BALANCE.dropPods.minReserveSeconds;
  });
  if (!lifeOk) return 0;

  let size: number = BALANCE.dropPods.colonistsPerPod;
  if (pods.nextPodSize !== null && freeBeds >= pods.nextPodSize) {
    size = pods.nextPodSize;
    pods.nextPodSize = null;
  } else if (pods.penaltyPods > 0) {
    size = 1;
    pods.penaltyPods -= 1;
  }
  if (state.stationMorale >= BALANCE.stations.bonusColonistAt) size += 1;
  size = Math.min(size, freeBeds);
  state.colonists += size;
  state.stats.colonistsArrived += size;
  state.stats.peakColonists = Math.max(state.stats.peakColonists, state.colonists);
  return size;
}

