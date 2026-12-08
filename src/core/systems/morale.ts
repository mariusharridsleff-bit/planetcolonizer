import { BALANCE, BUILDINGS, type AmenityKind } from '../../data';
import { isBuildingUnlocked, upgradeBoost } from '../queries';
import type { GameState } from '../state';
import { efficiencyOf, toolShare } from './production';
import { clampMorale } from './life';

/**
 * Morale (Marius, 08.12): "a bit like SimCity, but work instead of money". Amenities cost colonists
 * on staff instead of upkeep, and morale scales how hard everyone works (BALANCE.morale.curve).
 * Morale drifts toward a target; deaths, brownouts and ignored messages still knock it down at once.
 */

export const AMENITY_KINDS: AmenityKind[] = ['canteen', 'park', 'clinic', 'recHall', 'theatre'];

/** Names for the morale breakdown. */
export const AMENITY_NAMES: Record<AmenityKind, string> = { canteen: 'Canteens', park: 'Parks', clinic: 'Clinics', recHall: 'Rec Halls', theatre: 'Holo Theatres' };

/** Colonists each kind of amenity serves right now (staffed, powered and running). Generation boosts come in through `upgradeBoost`. */
export function amenityServed(state: GameState): Record<AmenityKind, number> {
  const out = Object.fromEntries(AMENITY_KINDS.map((k) => [k, 0])) as Record<AmenityKind, number>;
  // Nothing to count before they open (most of a run, and 14 000 buildings late on).
  if (!isBuildingUnlocked(state, 'canteen')) return out;
  for (const base of state.bases) {
    const here = state.currentBaseId === base.id;
    let tools: number | null = null;
    for (const b of base.buildings) {
      const def = BUILDINGS[b.type];
      if (!def.amenity || !def.serves) continue;
      if (b.status !== 'active' || !b.powered || !b.enabled || b.broken || (b.stalled ?? 0) > 0) continue;
      tools ??= toolShare(state, base);
      out[def.amenity] += def.serves * efficiencyOf(b, tools, here, upgradeBoost(state, b.type));
    }
  }
  return out;
}

/** Share of the colony (0–1) each kind of amenity covers. The Commander alone is always covered. */
export function amenityCoverage(state: GameState, served = amenityServed(state)): Record<AmenityKind, number> {
  const people = Math.max(1, state.colonists);
  return Object.fromEntries(AMENITY_KINDS.map((k) => [k, Math.min(1, served[k] / people)])) as Record<AmenityKind, number>;
}

export interface MoraleTarget {
  target: number;
  /** What adds up to the target, for the Colonists dashboard. */
  parts: { label: string; value: number; kind?: AmenityKind }[];
}

/** Where morale is heading, and why. */
export function moraleTarget(state: GameState): MoraleTarget {
  const m = BALANCE.morale;
  const cover = amenityCoverage(state);
  const parts: { label: string; value: number; kind?: AmenityKind }[] = [{ label: 'Base', value: m.targetBase }];
  for (const kind of AMENITY_KINDS) {
    // Decorations only show once they can be built.
    if (cover[kind] > 0 || isBuildingUnlocked(state, 'canteen')) parts.push({ label: AMENITY_NAMES[kind], value: m.perAmenity[kind] * cover[kind], kind });
  }
  if (state.onRations) parts.push({ label: 'Emergency Rations', value: m.rationsTarget });
  return { target: clampMorale(parts.reduce((s, p) => s + p.value, 0)), parts };
}

/** Morale moves toward its target at a steady pace, both ways. */
export function updateMorale(state: GameState, dt: number): void {
  const { target } = moraleTarget(state);
  const step = (BALANCE.morale.driftPerMinute / 60) * dt;
  const d = target - state.morale;
  state.morale = clampMorale(state.morale + Math.max(-step, Math.min(step, d)));
}
