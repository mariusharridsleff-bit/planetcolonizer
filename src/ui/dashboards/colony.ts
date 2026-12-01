import { RESOURCE_IDS, RESOURCES, type ResourceId } from '../../data';
import { amountTotal, isLocalResource, isPooled, storageCap, type GameState } from '../../core';

/** The colony's whole storage cap for a resource (every base's own cap until Inter-Base Transport). */
export function colonyCap(s: GameState, id: ResourceId): number {
  if (isLocalResource(id) && !isPooled(s)) return s.bases.reduce((sum, b) => sum + storageCap(s, id, b), 0);
  return storageCap(s, id, s.bases[0]);
}

/** Resources the player has met: had some, made some, or started with some (no spoilers). */
export function knownResources(s: GameState, made: Partial<Record<ResourceId, number>>): ResourceId[] {
  return RESOURCE_IDS.filter(
    (id) => RESOURCES[id].start > 0 || (s.stats.produced[id] ?? 0) > 0 || amountTotal(s, id) > 0 || (made[id] ?? 0) > 0,
  );
}

export const KIND_NAMES: Record<string, string> = {
  life: 'Life support',
  raw: 'Raw',
  refined: 'Refined',
  filament: 'Filament',
  tool: 'Tools',
};
