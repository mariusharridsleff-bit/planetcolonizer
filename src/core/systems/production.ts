import { BALANCE, BUILDINGS, type ResourceId } from '../../data';
import { categoryBoost, depositFactor, extruderKgPerSpool, rationsFactor, stockOf, upgradeBoost } from '../queries';
import type { Base, GameState, PlacedBuilding } from '../state';
import { terraformDone, terraformMissing, type TerraformRates } from './terraform';

export type Rates = Partial<Record<ResourceId, number>>;

/** Gross flows for the dashboards: what was made and what was used, per second (both positive). */
export interface Flows {
  made: Rates;
  used: Rates;
  /**
   * The same flows split by where they come from or go to (Marius, 08.12: hover a resource to see
   * it). Keys are building ids, or 'colonists' and 'spoolMaker'.
   */
  by?: { made: Partial<Record<ResourceId, Record<string, number>>>; used: Partial<Record<ResourceId, Record<string, number>>> };
}

/** Adds a flow to the per-source split (if the caller keeps one). */
export function addFlowBy(flows: Flows | undefined, kind: 'made' | 'used', id: ResourceId, source: string, perSecond: number): void {
  if (!flows?.by || perSecond === 0) return;
  const m = (flows.by[kind][id] ??= {});
  m[source] = (m[source] ?? 0) + perSecond;
}

/** What a producing building did this tick: running, short of an input, or idle because its output is full. */
export type BuildingRun = 'running' | 'starved' | 'full';

/** Inputs and outputs of each building type as lists, made once (the tick runs them for every building). */
const FLOWS_OF = new Map<string, { inputs: [ResourceId, number][]; outputs: [ResourceId, number][] }>();
function flowsOf(type: PlacedBuilding['type']) {
  let hit = FLOWS_OF.get(type);
  if (!hit) {
    const def = BUILDINGS[type];
    hit = { inputs: Object.entries(def.inputs ?? {}) as [ResourceId, number][], outputs: Object.entries(def.outputs ?? {}) as [ResourceId, number][] };
    FLOWS_OF.set(type, hit);
  }
  return hit;
}

function add(r: Rates, id: ResourceId, v: number) {
  r[id] = (r[id] ?? 0) + v;
}

/** Efficiency from staffing: 0 workers 50 %, each tooled worker +50 %, untooled +25 %, Commander +50 %. */
export function staffingEfficiency(workers: number, toolFraction: number, commanderHere: boolean, base: number = BALANCE.workers.baseEfficiency): number {
  const w = BALANCE.workers;
  const tooled = workers * toolFraction;
  const untooled = workers - tooled;
  return base + tooled * w.perWorkerWithTools + untooled * w.perWorkerWithoutTools + (commanderHere ? w.commanderBonus : 0);
}

/** Share of a base's workers that have Iron Tools right now (read only, no wear). */
export function toolShare(state: GameState, base: Base): number {
  let assigned = 0;
  for (const b of base.buildings) if (b.status === 'active' && b.enabled) assigned += b.workers;
  if (assigned === 0) return 1;
  return Math.min(assigned, Math.floor(stockOf(state, base, 'ironTools').ironTools)) / assigned;
}

/** Share of a base's workers that have Iron Tools (from the tools that base can reach), and tool wear. */
export function updateTools(state: GameState, base: Base, dt: number): number {
  let assigned = 0;
  for (const b of base.buildings) if (b.status === 'active' && b.powered) assigned += b.workers;
  if (assigned === 0) return 1;
  const store = stockOf(state, base, 'ironTools');
  const equipped = Math.min(assigned, Math.floor(store.ironTools));
  store.ironTools = Math.max(0, store.ironTools - (equipped * dt) / BALANCE.workers.toolLifetimeSeconds);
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
  flows?: Flows,
  runs?: Record<number, BuildingRun>,
  /** Gross output per building this tick (per second), for the dashboards. */
  perBuilding?: Record<number, Rates>,
  /** Collects what terraforming buildings would add, per meter per hour (applied in tick, with the soft cap). */
  terra?: TerraformRates,
): number {
  const commanderHere = state.currentBaseId === base.id;
  let rp = 0;
  // Boosts are the same for every building of a type, so they are worked out once per type.
  const boosts = new Map<string, number>();
  const researchBoost = categoryBoost(state, 'research');
  for (const b of base.buildings) {
    if (b.status !== 'active' || !b.powered || !b.enabled || b.broken || (b.stalled ?? 0) > 0) continue;
    const def = BUILDINGS[b.type];
    // Emergency Rations: half speed, except food buildings (the way out).
    const rations = rationsFactor(state, def.category);
    // Mines slow down as their deposit runs thin (Marius, 03.12).
    const deposit = def.deposit ? base.deposits?.[def.deposit] : undefined;
    const thin = def.deposit ? depositFactor(base, def.deposit) : 1;
    let upgrade = boosts.get(b.type);
    if (upgrade === undefined) boosts.set(b.type, (upgrade = upgradeBoost(state, b.type)));
    const eff = efficiencyOf(b, toolFraction, commanderHere, upgrade) * multiplier * rations * thin;

    if (def.rpPerWorker) {
      const researchers = b.workers + (commanderHere ? 1 : 0);
      rp += researchers * def.rpPerWorker * researchBoost * multiplier * rations * dt;
      continue;
    }
    // Terraforming (Marius, 08.12): raises the planet meters instead of filling a store.
    if (def.terraform) {
      if (terraformMissing(state, def).length > 0 || terraformDone(state, def)) {
        if (runs) runs[b.uid] = terraformDone(state, def) ? 'full' : 'starved';
        continue;
      }
      let share = 1;
      for (const [id, perSec] of Object.entries(def.inputs ?? {}) as [ResourceId, number][]) {
        const need = perSec * eff * dt;
        if (need > 0) share = Math.min(share, stockOf(state, base, id)[id] / need);
      }
      share = Math.max(0, Math.min(1, share));
      if (runs) runs[b.uid] = share < 0.99 ? 'starved' : 'running';
      if (share === 0) continue;
      for (const [id, perSec] of Object.entries(def.inputs ?? {}) as [ResourceId, number][]) {
        const used = perSec * eff * dt * share;
        stockOf(state, base, id)[id] -= used;
        rates[id] = (rates[id] ?? 0) - used / dt;
        if (flows) add(flows.used, id, used / dt);
      }
      if (terra) for (const [id, perHour] of Object.entries(def.terraform) as [keyof TerraformRates, number][]) terra[id] = (terra[id] ?? 0) + perHour * eff * share;
      continue;
    }
    if (!def.outputs) continue;

    const io = flowsOf(b.type);
    let ratio = 1;
    for (const [id, perSec] of io.inputs) {
      const need = perSec * eff * dt;
      if (need > 0) ratio = Math.min(ratio, stockOf(state, base, id)[id] / need);
    }
    // A Spool Extruder takes the Scraper's Regolith and makes Spools (until Spools are full).
    const spools = stockOf(state, base, 'spool');
    if (b.extruder && b.extruderOn && spools.spool < caps.spool) {
      const kg = (def.outputs.regolith ?? 0) * eff * dt;
      if (deposit) deposit.mined += kg;
      const perSpool = extruderKgPerSpool(state);
      b.extruderKg = (b.extruderKg ?? 0) + kg;
      rates.spool = (rates.spool ?? 0) + kg / perSpool / dt;
      if (flows) add(flows.made, 'spool', kg / perSpool / dt);
      addFlowBy(flows, 'made', 'spool', 'spoolExtruder', kg / perSpool / dt);
      if (runs) runs[b.uid] = 'running';
      if (perBuilding) perBuilding[b.uid] = { spool: kg / perSpool / dt };
      while (b.extruderKg >= perSpool && spools.spool < caps.spool) {
        b.extruderKg -= perSpool;
        spools.spool += 1;
        addProduced(state, 'spool', 1);
      }
      continue;
    }

    // Do not burn inputs if every output is already full.
    const allFull = io.outputs.every(([id]) => stockOf(state, base, id)[id] >= caps[id]);
    if (runs) runs[b.uid] = allFull ? 'full' : ratio < 0.99 ? 'starved' : 'running';
    if (allFull) ratio = 0;
    ratio = Math.max(0, Math.min(1, ratio));
    if (ratio === 0) continue;

    for (const [id, perSec] of io.inputs) {
      const used = perSec * eff * dt * ratio;
      stockOf(state, base, id)[id] -= used;
      rates[id] = (rates[id] ?? 0) - used / dt;
      if (flows) add(flows.used, id, used / dt);
      addFlowBy(flows, 'used', id, b.type, used / dt);
    }
    for (const [id, perSec] of io.outputs) {
      const store = stockOf(state, base, id);
      const before = store[id];
      store[id] = Math.min(caps[id], before + perSec * eff * dt * ratio);
      const gained = store[id] - before;
      if (deposit) deposit.mined += gained;
      addProduced(state, id, gained);
      rates[id] = (rates[id] ?? 0) + gained / dt;
      if (flows) add(flows.made, id, gained / dt);
      addFlowBy(flows, 'made', id, b.type, gained / dt);
      if (perBuilding) add((perBuilding[b.uid] ??= {}), id, gained / dt);
    }
  }
  return rp;
}

/** `upgrade` is the boost from bought upgrades for this building type (see `upgradeBoost`). */
export function efficiencyOf(b: PlacedBuilding, toolFraction: number, commanderHere: boolean, upgrade = 1): number {
  const def = BUILDINGS[b.type];
  if (def.workerSlots === 0) return 1;
  const boost = b.boost > 0 ? BALANCE.overdrive.multiplier : 1;
  const base = BALANCE.workers.baseEfficiencyByCategory[def.category] ?? BALANCE.workers.baseEfficiency;
  return staffingEfficiency(b.workers, toolFraction, commanderHere, base) * boost * upgrade;
}

export { addProduced };
