import { BALANCE, BUILDINGS } from '../../data';
import type { Base, PlacedBuilding } from '../../core';

/** How a building's drawing behaves. See src/ui/art/buildingArt.css. */
export type ArtState = 'printing' | 'running' | 'boost' | 'idle' | 'off' | 'brownout' | 'broken';

/**
 * The drawing follows the game: printing grows it from the ground, broken stops it with a red mark,
 * switched off greys it, a brownout makes it flicker, and a building with nothing to do stands still.
 * `efficiency` is the building's current output share (0 = nobody working).
 */
export function artStateOf(b: PlacedBuilding, base: Base, day: boolean, efficiency: number): ArtState {
  const def = BUILDINGS[b.type];
  if (b.status !== 'active') return 'printing';
  if (b.broken) return 'broken';
  if (!b.enabled) return 'off';
  if (!b.powered && def.powerKw < 0) return base.brownoutEpisode ? 'brownout' : 'off';
  if ((b.stalled ?? 0) > 0) return 'idle';
  if (def.solar && !day) return 'idle';
  if (def.workerSlots > 0 && efficiency <= 0) return 'idle';
  if (b.boost > 0) return 'boost';
  return 'running';
}

/** How far a printing or upgrading building has come (0–1). */
export function printProgress(b: PlacedBuilding): number {
  if (b.status === 'active') return 1;
  const total = b.status === 'upgrading' ? BALANCE.upgradeDowntimeSeconds : BUILDINGS[b.type].printSeconds;
  if (total <= 0) return 1;
  return Math.min(1, Math.max(0, 1 - b.timer / total));
}

const ORDER: ArtState[] = ['broken', 'boost', 'running', 'brownout', 'printing', 'idle', 'off'];

/** One drawing for a whole stack: shows the liveliest state, but a broken building always shows. */
export function stackArtState(states: ArtState[]): ArtState {
  for (const s of ORDER) if (states.includes(s)) return s;
  return 'off';
}

/** An upgrade is printed as the building it becomes (Hydro Box → Greenhouse, dome stages). */
export function artTypeOf(b: PlacedBuilding): PlacedBuilding['type'] {
  return b.status === 'upgrading' && b.upgradeTo ? b.upgradeTo : b.type;
}
