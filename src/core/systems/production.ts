import { BALANCE, BUILDINGS, type ResourceId } from '../../data';
import { extruderKgPerSpool } from '../queries';
import type { Base, GameState, PlacedBuilding } from '../state';

export type Rates = Partial<Record<ResourceId, number>>;

/** Efficiency from staffing: 0 workers 50 %, each tooled worker +50 %, untooled +25 %, Commander +50 %. */
export function staffingEfficiency(workers: number, toolFraction: number, commanderHere: boolean): number {
  const w = BALANCE.workers;
  const tooled = workers * toolFraction;
  const untooled = workers - tooled;
  return w.baseEfficiency + tooled * w.perWorkerWithTools + untooled * w.perWorkerWithoutTools + (commanderHere ? w.commanderBonus : 0);
}

/** Share of assigned workers that have Iron Tools, and tool wear for this tick. */
export function updateTools(state: GameState, dt: number): number {
  let assigned = 0;
  for (const base of state.bases) for (const b of base.buildings) if (b.status === 'active' && b.powered) assigned += b.workers;
  if (assigned === 0) return 1;
  const equipped = Math.min(assigned, Math.floor(state.resources.ironTools));
  state.resources.ironTools = Math.max(0, state.resources.ironTools - (equipped * dt) / BALANCE.workers.toolLifetimeSeconds);
  return equipped / assigned;
}

function addProduced(state: GameState, id: ResourceId, amount: number) {
  if (amount > 0) state.stats.produced[id] = (state.stats.produced[id] ?? 0) + amount;
}

/**
 * Runs every powered building on a base. Inputs limit outputs proportionally, and outputs
 * are clamped to storage caps. Returns RP produced (research is handled separately).
 */
export function runBuildings(
  state: GameState,
  base: Base,
  dt: number,
  multiplier: number,
  toolFraction: number,
  caps: Record<ResourceId, number>,
  rates: Rates,
): number {
  const commanderHere = state.currentBaseId === base.id;
  let rp = 0;
  for (const b of base.buildings) {
    if (b.status !== 'active' || !b.powered || !b.enabled || b.broken) continue;
    const def = BUILDINGS[b.type];
    const eff = efficiencyOf(b, toolFraction, commanderHere) * multiplier;

    if (def.rpPerWorker) {
      const researchers = b.workers + (commanderHere ? 1 : 0);
      rp += researchers * def.rpPerWorker * multiplier * dt;
      continue;
    }
    if (!def.outputs) continue;

    let ratio = 1;
    for (const [id, perSec] of Object.entries(def.inputs ?? {}) as [ResourceId, number][]) {
      const need = perSec * eff * dt;
      if (need > 0) ratio = Math.min(ratio, state.resources[id] / need);
    }
    // A Spool Extruder takes the Scraper's Regolith and makes Spools (until Spools are full).
    if (b.extruder && b.extruderOn && state.resources.spool < caps.spool) {
      const kg = (def.outputs.regolith ?? 0) * eff * dt;
      const perSpool = extruderKgPerSpool(state);
      b.extruderKg = (b.extruderKg ?? 0) + kg;
      rates.spool = (rates.spool ?? 0) + kg / perSpool / dt;
      while (b.extruderKg >= perSpool && state.resources.spool < caps.spool) {
        b.extruderKg -= perSpool;
        state.resources.spool += 1;
        addProduced(state, 'spool', 1);
      }
      continue;
    }

    // Do not burn inputs if every output is already full.
    const allFull = (Object.keys(def.outputs) as ResourceId[]).every((id) => state.resources[id] >= caps[id]);
    if (allFull) ratio = 0;
    ratio = Math.max(0, Math.min(1, ratio));
    if (ratio === 0) continue;

    for (const [id, perSec] of Object.entries(def.inputs ?? {}) as [ResourceId, number][]) {
      const used = perSec * eff * dt * ratio;
      state.resources[id] -= used;
      rates[id] = (rates[id] ?? 0) - used / dt;
    }
    for (const [id, perSec] of Object.entries(def.outputs) as [ResourceId, number][]) {
      const before = state.resources[id];
      state.resources[id] = Math.min(caps[id], before + perSec * eff * dt * ratio);
      const gained = state.resources[id] - before;
      addProduced(state, id, gained);
      rates[id] = (rates[id] ?? 0) + gained / dt;
    }
  }
  return rp;
}

export function efficiencyOf(b: PlacedBuilding, toolFraction: number, commanderHere: boolean): number {
  const def = BUILDINGS[b.type];
  if (def.workerSlots === 0) return 1;
  const boost = b.boost > 0 ? BALANCE.overdrive.multiplier : 1;
  return staffingEfficiency(b.workers, toolFraction, commanderHere) * boost;
}

export { addProduced };
