import { BOOSTS, type BoostKind, type BuildingCategory, type RebirthBoostId } from '../data';
import type { GameState } from './state';

/** Multiplier kinds (the start-of-run boosts are applied once, in systems/rebirth.ts). */
type MultiplierKind = Exclude<BoostKind, 'category' | 'startResources' | 'startResearch'>;

interface BoostSummary {
  n: number;
  mult: Partial<Record<MultiplierKind, number>>;
  category: Partial<Record<BuildingCategory, number>>;
}

/** Cached per list of picked boosts: several of these are asked for every building every tick. */
const cache = new WeakMap<RebirthBoostId[], BoostSummary>();

function summary(state: GameState): BoostSummary {
  const list = state.legacy?.boosts ?? [];
  let hit = cache.get(list);
  if (hit && hit.n === list.length) return hit;
  hit = { n: list.length, mult: {}, category: {} };
  for (const id of list) {
    const e = BOOSTS[id]?.effect;
    if (!e) continue;
    if (e.kind === 'category') {
      for (const c of e.categories) hit.category[c] = (hit.category[c] ?? 1) * e.multiplier;
    } else if ('multiplier' in e) {
      hit.mult[e.kind] = (hit.mult[e.kind] ?? 1) * e.multiplier;
    }
  }
  cache.set(list, hit);
  return hit;
}

/** The stacked multiplier from rebirth boosts of one kind (1 = no boost). */
export function rebirthMultiplier(state: GameState, kind: MultiplierKind): number {
  return summary(state).mult[kind] ?? 1;
}

/** The stacked rebirth boost for every building of a category (1 = no boost). */
export function rebirthCategoryBoost(state: GameState, category: BuildingCategory): number {
  return summary(state).category[category] ?? 1;
}

/** How many times each boost has been picked. */
export function boostStacks(state: GameState): Partial<Record<RebirthBoostId, number>> {
  const out: Partial<Record<RebirthBoostId, number>> = {};
  for (const id of state.legacy?.boosts ?? []) out[id] = (out[id] ?? 0) + 1;
  return out;
}
