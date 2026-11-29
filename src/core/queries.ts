/** Read-only helpers over GameState. No mutation in this file. */
import {
  BALANCE,
  BUILDINGS,
  SPOOL_EXTRUDER,
  REGIONS,
  RESOURCE_IDS,
  RESOURCES,
  TECHS,
  UPGRADE_ONLY,
  type BuildingId,
  type ResourceAmounts,
  type ResourceId,
  type TechId,
} from '../data';
import type { Base, GameState, PlacedBuilding } from './state';

export function getBase(state: GameState, id: string): Base | undefined {
  return state.bases.find((b) => b.id === id);
}

export function currentBase(state: GameState): Base {
  return getBase(state, state.currentBaseId) ?? state.bases[0]!;
}

export function findBuilding(state: GameState, uid: number): { base: Base; building: PlacedBuilding } | undefined {
  for (const base of state.bases) {
    const building = base.buildings.find((b) => b.uid === uid);
    if (building) return { base, building };
  }
  return undefined;
}

export function plotsUsed(base: Base): number {
  return base.buildings.reduce((sum, b) => sum + BUILDINGS[b.upgradeTo ?? b.type].plots, 0);
}

/** 16 plots, plus more once the base has a finished Pressure Dome. */
export function plotsTotal(base: Base): number {
  const dome = base.buildings.some((b) => b.type === 'pressureDome' && b.status === 'active');
  if (!dome) return BALANCE.plotsPerBase;
  const startBase = base.buildings.some((b) => b.type === 'escapeCapsule');
  return BALANCE.plotsPerBase + (startBase ? BALANCE.domeBonusPlotsStartBase : BALANCE.domeBonusPlots);
}

export function plotsFree(base: Base): number {
  return plotsTotal(base) - plotsUsed(base);
}

export function hasBuilding(base: Base, type: BuildingId, activeOnly = true): boolean {
  return base.buildings.some((b) => b.type === type && (!activeOnly || b.status === 'active'));
}

// ---------- Where resources are kept ----------

/** Materials (raw, refined, Spools, tools) are kept per base until Inter-Base Transport. */
export function isLocalResource(id: ResourceId): boolean {
  return RESOURCES[id].kind !== 'life';
}

/** After Inter-Base Transport all bases share one store. */
export function isPooled(state: GameState): boolean {
  return state.research.done.includes('interBaseTransport');
}

/** True when this resource at this base lives in the base's own store. */
function usesOwnStock(state: GameState, base: Base | undefined, id: ResourceId): boolean {
  return !!base && !isPooled(state) && isLocalResource(id) && base !== state.bases[0];
}

/**
 * The record that holds this resource for this base: the shared `state.resources`
 * (life support, the first base, everything after Inter-Base Transport) or the base's own stock.
 */
export function stockOf(state: GameState, base: Base | undefined, id: ResourceId): Record<ResourceId, number> {
  if (!usesOwnStock(state, base, id)) return state.resources;
  base!.stock ??= {};
  base!.stock[id] ??= 0;
  return base!.stock as Record<ResourceId, number>;
}

/** How much of a resource the base can use (defaults to the base the Commander is on). */
export function amountAt(state: GameState, id: ResourceId, base: Base | undefined = currentBase(state)): number {
  return stockOf(state, base, id)[id];
}

/** Everything the colony has of a resource, over all bases. */
export function amountTotal(state: GameState, id: ResourceId): number {
  let n = state.resources[id];
  if (isLocalResource(id) && !isPooled(state)) for (const base of state.bases.slice(1)) n += base.stock?.[id] ?? 0;
  return n;
}

function baseCapOf(base: Base, id: ResourceId): number {
  let cap = RESOURCES[id].baseCap;
  for (const b of base.buildings) if (b.status === 'active') cap += BUILDINGS[b.type].storageBonus ?? 0;
  return cap;
}

/** Storage cap for a resource as seen from a base (one base's cap while it keeps its own materials). */
export function storageCap(state: GameState, id: ResourceId, base: Base | undefined = currentBase(state)): number {
  if (isLocalResource(id) && !isPooled(state) && base) return baseCapOf(base, id);
  return state.bases.reduce((sum, b) => sum + baseCapOf(b, id), 0);
}

export function storageCaps(state: GameState, base?: Base): Record<ResourceId, number> {
  return Object.fromEntries(RESOURCE_IDS.map((id) => [id, storageCap(state, id, base ?? currentBase(state))])) as Record<ResourceId, number>;
}

export function batteryCapacity(base: Base): number {
  return base.buildings.reduce(
    (sum, b) => sum + (b.status === 'active' ? (BUILDINGS[b.type].batteryKj ?? 0) : 0),
    0,
  );
}

/** Beds only count on bases with a finished Pressure Dome. */
export function totalBeds(state: GameState): number {
  let beds = 0;
  for (const base of state.bases) {
    if (!hasBuilding(base, 'pressureDome')) continue;
    for (const b of base.buildings) if (b.status === 'active') beds += BUILDINGS[b.type].beds ?? 0;
  }
  return beds;
}

export function assignedWorkers(state: GameState): number {
  return state.bases.reduce((s, base) => s + base.buildings.reduce((t, b) => t + b.workers, 0), 0);
}

export function idleColonists(state: GameState): number {
  return Math.max(0, state.colonists - assignedWorkers(state));
}

export function canAfford(state: GameState, cost: ResourceAmounts, base: Base | undefined = currentBase(state)): boolean {
  return (Object.keys(cost) as ResourceId[]).every((id) => amountAt(state, id, base) >= (cost[id] ?? 0));
}

/** The resources you are short of for this cost (empty when you can afford it). */
export function missingResources(state: GameState, cost: ResourceAmounts, base: Base | undefined = currentBase(state)): ResourceId[] {
  return (Object.keys(cost) as ResourceId[]).filter((id) => amountAt(state, id, base) < (cost[id] ?? 0));
}

export function scaleCost(cost: ResourceAmounts, times: number): ResourceAmounts {
  const out: ResourceAmounts = {};
  for (const id of Object.keys(cost) as ResourceId[]) out[id] = (cost[id] ?? 0) * times;
  return out;
}

/** How many of this building fit on the base by plots and the unique rule (ignores cost). */
export function roomFor(state: GameState, base: Base, type: BuildingId): number {
  const def = BUILDINGS[type];
  if (def.unique) return base.buildings.some((b) => b.type === type) ? 0 : def.plots <= plotsFree(base) ? 1 : 0;
  if (def.plots === 0) return Number.POSITIVE_INFINITY;
  return Math.floor(plotsFree(base) / def.plots);
}

/** How many you can afford right now (ignores plots). */
export function affordableCount(state: GameState, cost: ResourceAmounts, base: Base | undefined = currentBase(state)): number {
  let n = Number.POSITIVE_INFINITY;
  for (const id of Object.keys(cost) as ResourceId[]) {
    const c = cost[id] ?? 0;
    if (c > 0) n = Math.min(n, Math.floor(amountAt(state, id, base) / c));
  }
  return n;
}

/** The most of this building you could print right now (the "Max" choice). */
export function maxBuildable(state: GameState, base: Base, type: BuildingId): number {
  const blocker = buildBlocker(state, base, type);
  if (blocker !== null && blocker !== 'cost') return 0;
  const n = Math.min(roomFor(state, base, type), affordableCount(state, BUILDINGS[type].cost, base));
  return Number.isFinite(n) ? n : 1;
}

/** Resources missing for a click action (e.g. Melt Ice without Ice), or empty if it can run. */
export function clickShortage(state: GameState, inputs: ResourceAmounts): ResourceId[] {
  return missingResources(state, inputs);
}

/** Free plots needed for an in-place upgrade (Greenhouse is bigger than Hydro Box). */
export function upgradeExtraPlots(from: BuildingId, to: BuildingId): number {
  return Math.max(0, BUILDINGS[to].plots - BUILDINGS[from].plots);
}

export function isTechDone(state: GameState, tech: TechId): boolean {
  return state.research.done.includes(tech);
}

export function isTechAvailable(state: GameState, tech: TechId): boolean {
  return !isTechDone(state, tech) && TECHS[tech].requires.every((r) => isTechDone(state, r));
}

export function isBuildingUnlocked(state: GameState, type: BuildingId): boolean {
  const u = BUILDINGS[type].unlock;
  switch (u.kind) {
    case 'start':
      return true;
    case 'never':
      return false;
    case 'research':
      return isTechDone(state, u.tech);
    case 'built':
      return state.stats.everBuilt.includes(u.building);
  }
}

/** Buildings that may appear in the build menu (upgrade-only tiers are reached in place). */
export function buildableTypes(state: GameState): BuildingId[] {
  return (Object.keys(BUILDINGS) as BuildingId[]).filter(
    (id) => !UPGRADE_ONLY.has(id) && isBuildingUnlocked(state, id),
  );
}

export type BuildBlocker = 'locked' | 'unique' | 'plots' | 'region' | 'cost' | null;

export function buildBlocker(state: GameState, base: Base, type: BuildingId): BuildBlocker {
  const def = BUILDINGS[type];
  if (!isBuildingUnlocked(state, type)) return 'locked';
  if (def.unique && base.buildings.some((b) => b.type === type)) return 'unique';
  if (plotsFree(base) < def.plots) return 'plots';
  if (def.requiresRegionTag) {
    const region = REGIONS.find((r) => r.id === base.regionId);
    if (!region?.tags.includes(def.requiresRegionTag)) return 'region';
  }
  if (!canAfford(state, def.cost, base)) return 'cost';
  return null;
}

/** The price of an in-place upgrade is the difference in cost between the two tiers. */
export function upgradeCost(from: BuildingId, to: BuildingId): ResourceAmounts {
  const a = BUILDINGS[from].cost;
  const b = BUILDINGS[to].cost;
  const out: ResourceAmounts = {};
  for (const id of Object.keys(b) as ResourceId[]) {
    const diff = (b[id] ?? 0) - (a[id] ?? 0);
    if (diff > 0) out[id] = diff;
  }
  return out;
}

/** Day/night. Phase 1 is one long day. */
export function isDay(state: GameState): boolean {
  if (state.domeAt === null) return true;
  const { solSeconds, daySeconds, firstNightAfterDomeSeconds } = BALANCE.daylight;
  const t = state.simSeconds - state.domeAt;
  if (t < firstNightAfterDomeSeconds) return true;
  return (t - firstNightAfterDomeSeconds) % solSeconds >= solSeconds - daySeconds;
}

/** Seconds until day/night flips (for the UI). */
export function secondsToDaylightChange(state: GameState): number | null {
  if (state.domeAt === null) return null;
  const { solSeconds, daySeconds, firstNightAfterDomeSeconds } = BALANCE.daylight;
  const t = state.simSeconds - state.domeAt;
  if (t < firstNightAfterDomeSeconds) return firstNightAfterDomeSeconds - t;
  const inSol = (t - firstNightAfterDomeSeconds) % solSeconds;
  const nightLen = solSeconds - daySeconds;
  return inSol < nightLen ? nightLen - inSol : solSeconds - inSol;
}

export function lerpCurve(curve: readonly (readonly [number, number])[], x: number): number {
  if (x <= curve[0]![0]) return curve[0]![1];
  for (let i = 1; i < curve.length; i++) {
    const [x1, y1] = curve[i]!;
    const [x0, y0] = curve[i - 1]!;
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
  }
  return curve[curve.length - 1]![1];
}

export function moraleMultiplier(morale: number): number {
  return lerpCurve(BALANCE.morale.curve, morale);
}

export function achievementMultiplier(state: GameState): number {
  return 1 + state.achievements.length * BALANCE.achievementBonusEach;
}

/** Wall-clock record time in seconds (counts while the tab is closed too). */
export function recordSeconds(state: GameState, now = Date.now()): number {
  return Math.max(0, (now - state.runStartedAt) / 1000);
}

// ---------- Spool Extruder ----------

/** The Spool Extruder shows up once you own two Regolith Scrapers. */
export function isExtruderUnlocked(state: GameState): boolean {
  let n = 0;
  for (const base of state.bases) for (const b of base.buildings) if (b.type === SPOOL_EXTRUDER.building && b.status === 'active') n++;
  return n >= SPOOL_EXTRUDER.unlockCount;
}

/** kg of Regolith per Spool in a Spool Extruder (less with the Fine Nozzle). */
export function extruderKgPerSpool(state: GameState): number {
  return state.upgrades.includes('fineNozzle') ? SPOOL_EXTRUDER.regolithPerSpoolFineNozzle : SPOOL_EXTRUDER.regolithPerSpool;
}

/** 50 % more than the Scraper itself, rounded up. */
export function extruderCost(): ResourceAmounts {
  const base = BUILDINGS[SPOOL_EXTRUDER.building].cost;
  const out: ResourceAmounts = {};
  for (const id of Object.keys(base) as ResourceId[]) out[id] = Math.ceil((base[id] ?? 0) * SPOOL_EXTRUDER.costMultiplier);
  return out;
}
