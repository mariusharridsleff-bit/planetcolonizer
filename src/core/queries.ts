/** Read-only helpers over GameState. No mutation in this file. */
import {
  BALANCE,
  BUILDINGS,
  SPOOL_EXTRUDER,
  REGIONS,
  BASE_SITES,
  RESOURCE_IDS,
  RESOURCES,
  TECHS,
  UPGRADES,
  UPGRADE_ONLY,
  DASHBOARDS,
  DEPOSIT_RULES,
  type DepositKind,
  type DashboardId,
  type BuildingCategory,
  type BuildingId,
  type ResourceAmounts,
  type ResourceId,
  type TechId,
} from '../data';
import type { Base, GameState, PlacedBuilding } from './state';

/** Life support one person uses per second, after recycling research (Closed-Loop Air…). */
export function consumptionPerColonist(state: GameState, id: 'oxygen' | 'water' | 'food'): number {
  let use: number = BALANCE.consumptionPerColonist[id];
  for (const tech of state.research.done) use *= TECHS[tech].consumption?.[id] ?? 1;
  return use;
}

/**
 * Generations (Marius, 03.12): research that makes every building of a kind work ×10 harder.
 * Cached per list of finished research, since it is asked for every building every tick.
 */
const boostCache = new WeakMap<TechId[], { n: number; boost: Partial<Record<BuildingCategory, number>> }>();
export function categoryBoost(state: GameState, category: BuildingCategory): number {
  const done = state.research.done;
  let hit = boostCache.get(done);
  if (!hit || hit.n !== done.length) {
    const boost: Partial<Record<BuildingCategory, number>> = {};
    for (const id of done) for (const [cat, m] of Object.entries(TECHS[id]?.boost ?? {}) as [BuildingCategory, number][]) boost[cat] = (boost[cat] ?? 1) * m;
    hit = { n: done.length, boost };
    boostCache.set(done, hit);
  }
  return hit.boost[category] ?? 1;
}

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

/** How many colonists the base's Pressure Dome can house (0 without a finished dome). */
export function domeCapacity(state: GameState, base: Base): number {
  if (!hasBuilding(base, 'pressureDome')) return 0;
  const tier = domeTier(base);
  return base === state.bases[0] ? tier.startBaseCapacity : tier.capacity;
}

/** The dome tier a base has now (Pressure Dome, Grand Dome…). */
export function domeTier(base: Base) {
  const level = base.domeLevel ?? 1;
  return BALANCE.domeLevels.find((d) => d.level === level) ?? BALANCE.domeLevels[0]!;
}

/** The next dome tier and its price, or null when there is none (yet). */
export function nextDomeTier(base: Base) {
  const next = BALANCE.domeLevels.find((d) => d.level === (base.domeLevel ?? 1) + 1);
  return next?.cost ? (next as typeof next & { cost: ResourceAmounts; seconds: number; techs: TechId[] }) : null;
}

/** Research the next dome tier still needs (empty when it can be built). */
export function domeTierMissingTechs(state: GameState, base: Base): TechId[] {
  return (nextDomeTier(base)?.techs ?? []).filter((t) => !state.research.done.includes(t));
}

/** Beds on a base, counting housing that is still printing or upgrading (so you can't overbuild). */
export function plannedBeds(base: Base): number {
  return base.buildings.reduce((sum, b) => sum + (BUILDINGS[b.upgradeTo ?? b.type].beds ?? 0), 0);
}

/** Beds that count: finished housing, up to what the dome can hold. */
export function bedsAt(state: GameState, base: Base): number {
  let beds = 0;
  for (const b of base.buildings) if (b.status === 'active') beds += BUILDINGS[b.type].beds ?? 0;
  return Math.min(beds, domeCapacity(state, base));
}

/** How many of a type there are on a base (also printing ones), for the price growth. */
export function countOnBase(base: Base, type: BuildingId): number {
  return base.buildings.filter((b) => b.type === type || b.upgradeTo === type).length;
}

/** The price of the next one of this type on this base: base price × growth^(how many there are). */
export function buildingCost(base: Base, type: BuildingId, extra = 0): ResourceAmounts {
  const def = BUILDINGS[type];
  const factor = Math.pow(def.costGrowth ?? 1, countOnBase(base, type) + extra);
  const out: ResourceAmounts = {};
  for (const id of Object.keys(def.cost) as ResourceId[]) out[id] = Math.ceil((def.cost[id] ?? 0) * factor);
  return out;
}

/** Total price of the next `n` of a type on a base. */
export function bulkCost(base: Base, type: BuildingId, n: number): ResourceAmounts {
  const out: ResourceAmounts = {};
  for (let k = 0; k < n; k++) {
    const c = buildingCost(base, type, k);
    for (const id of Object.keys(c) as ResourceId[]) out[id] = (out[id] ?? 0) + (c[id] ?? 0);
  }
  return out;
}

export function hasBuilding(base: Base, type: BuildingId, activeOnly = true): boolean {
  return base.buildings.some((b) => b.type === type && (!activeOnly || b.status === 'active'));
}

/** A finished Research Lab or Research Institute anywhere (research needs one). */
export function hasResearchBuilding(state: GameState): boolean {
  return state.bases.some((base) => base.buildings.some((b) => b.status === 'active' && BUILDINGS[b.type].category === 'research'));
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

function baseCapOf(state: GameState, base: Base, id: ResourceId): number {
  let bonus = 0;
  for (const b of base.buildings) if (b.status === 'active') bonus += BUILDINGS[b.type].storageBonus ?? 0;
  return RESOURCES[id].baseCap + bonus * categoryBoost(state, 'storage');
}

/** Storage cap for a resource as seen from a base (one base's cap while it keeps its own materials). */
export function storageCap(state: GameState, id: ResourceId, base: Base | undefined = currentBase(state)): number {
  if (isLocalResource(id) && !isPooled(state) && base) return baseCapOf(state, base, id);
  return state.bases.reduce((sum, b) => sum + baseCapOf(state, b, id), 0);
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
  return state.bases.reduce((sum, base) => sum + bedsAt(state, base), 0);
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

/** How many of this building the base can take: the unique rule, and dome capacity for housing (ignores cost). */
export function roomFor(state: GameState, base: Base, type: BuildingId): number {
  const def = BUILDINGS[type];
  if (def.unique) return base.buildings.some((b) => b.type === type) ? 0 : 1;
  if (def.beds) return Math.max(0, Math.floor((domeCapacity(state, base) - plannedBeds(base)) / def.beds));
  return Number.POSITIVE_INFINITY;
}

/** How many you can afford right now at the current price (ignores housing). */
export function affordableCount(state: GameState, cost: ResourceAmounts, base: Base | undefined = currentBase(state)): number {
  let n = Number.POSITIVE_INFINITY;
  for (const id of Object.keys(cost) as ResourceId[]) {
    const c = cost[id] ?? 0;
    if (c > 0) n = Math.min(n, Math.floor(amountAt(state, id, base) / c));
  }
  return n;
}

/** The most of this building you could print right now (the "Max" choice). Prices grow, so count up. */
export function maxBuildable(state: GameState, base: Base, type: BuildingId): number {
  const blocker = buildBlocker(state, base, type);
  if (blocker !== null && blocker !== 'cost') return 0;
  const room = Math.min(roomFor(state, base, type), 1000);
  let n = 0;
  while (n < room && canAfford(state, bulkCost(base, type, n + 1), base)) n++;
  return n;
}

/** Resources missing for a click action (e.g. Melt Ice without Ice), or empty if it can run. */
export function clickShortage(state: GameState, inputs: ResourceAmounts): ResourceId[] {
  return missingResources(state, inputs);
}

/** Beds an in-place upgrade adds (Bunk Pod -> Habitat Module), which must fit in the dome. */
export function upgradeExtraBeds(from: BuildingId, to: BuildingId): number {
  return Math.max(0, (BUILDINGS[to].beds ?? 0) - (BUILDINGS[from].beds ?? 0));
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

export type BuildBlocker = 'locked' | 'unique' | 'housing' | 'deposit' | 'cost' | null;

export function buildBlocker(state: GameState, base: Base, type: BuildingId): BuildBlocker {
  const def = BUILDINGS[type];
  if (!isBuildingUnlocked(state, type)) return 'locked';
  if (def.unique && base.buildings.some((b) => b.type === type)) return 'unique';
  if (def.beds && roomFor(state, base, type) < 1) return 'housing';
  if (def.deposit && !(base.deposits?.[def.deposit]?.size ?? 0)) return 'deposit';
  if (!canAfford(state, buildingCost(base, type), base)) return 'cost';
  return null;
}

/** The price of an in-place upgrade is the difference in cost between the two tiers. */
export function upgradeCost(from: BuildingId, to: BuildingId): ResourceAmounts {
  const b = BUILDINGS[to].cost;
  // A building that can also be printed new is rebuilt from the ground: its full first price.
  if (BUILDINGS[to].buildable) return { ...b };
  const a = BUILDINGS[from].cost;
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

/** Emergency Rations: everything but food buildings runs slower while the colony lives on them. */
export function rationsFactor(state: GameState, category?: BuildingCategory): number {
  if (!state.onRations) return 1;
  if (category && (BALANCE.rations.fullSpeedCategories as readonly string[]).includes(category)) return 1;
  return BALANCE.rations.slowdown;
}

/** The most Emergency Rations the colony keeps: the capsule's reserve plus every Ration Store (Marius, 08.12). */
export function rationsCap(state: GameState): number {
  let bonus = 0;
  for (const base of state.bases) for (const b of base.buildings) if (b.status === 'active') bonus += BUILDINGS[b.type].rationsBonus ?? 0;
  return BALANCE.rations.max + bonus;
}

/** Seconds the rations last at today's head count. */
export function rationsSeconds(state: GameState): number {
  const perSec = consumptionPerColonist(state, 'food') * (state.colonists + 1) * BALANCE.rations.useShare;
  return state.rations / perSec;
}

export function achievementMultiplier(state: GameState): number {
  return 1 + state.achievements.length * BALANCE.achievementBonusEach;
}

/** Wall-clock record time in seconds (counts while the tab is closed too). */
export function recordSeconds(state: GameState, now = Date.now()): number {
  return Math.max(0, (now - state.runStartedAt) / 1000);
}

/** Bought upgrades that make a building type work harder (Kiln Insulation). 1 = none. */
export function upgradeBoost(state: GameState, type: BuildingId): number {
  let m = categoryBoost(state, BUILDINGS[type].category);
  for (const id of state.upgrades) {
    const boost = UPGRADES[id].boost;
    if (boost?.building === type) m *= boost.multiplier;
  }
  return m;
}

// ---------- Dashboards ----------

/** A global dashboard is open when its phase (and research or building, if any) has come. */
export function isDashboardUnlocked(state: GameState, id: DashboardId): boolean {
  const def = DASHBOARDS.find((d) => d.id === id);
  if (!def) return false;
  const u = def.unlock;
  if (state.phase < u.phase) return false;
  if (u.tech && !state.research.done.includes(u.tech)) return false;
  if (u.building && !(state.stats.everBuilt as string[]).includes(u.building)) return false;
  return true;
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

// ---------- Deposits (Marius, 03.12) ----------

/**
 * How fast mines on this deposit work (0.25–1): full speed while the rich top layer lasts, then
 * slower the more has been taken, and never below the floor. 0 if the base has no such deposit.
 */
export function depositFactor(base: Base, kind: DepositKind): number {
  const d = base.deposits?.[kind];
  if (!d || d.size <= 0) return 0;
  const { richShare, floor } = DEPOSIT_RULES;
  const used = d.mined / d.size;
  if (used <= richShare) return 1;
  return Math.max(floor, 1 - ((1 - floor) * (used - richShare)) / (1 - richShare));
}

/** kg left in a deposit (0 when it is worn down to the floor; mines still work at floor speed). */
export function depositLeft(base: Base, kind: DepositKind): number {
  const d = base.deposits?.[kind];
  return d ? Math.max(0, d.size - d.mined) : 0;
}

/** "Rich", "Thinning" or "Worn out" for the UI. */
export function depositStatus(base: Base, kind: DepositKind): 'rich' | 'thinning' | 'worn' {
  const f = depositFactor(base, kind);
  return f >= 1 ? 'rich' : f <= DEPOSIT_RULES.floor + 1e-9 ? 'worn' : 'thinning';
}

/** Degrees between two regions on the globe. */
function degreesBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const r = Math.PI / 180;
  const c = Math.sin(a.lat * r) * Math.sin(b.lat * r) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.cos((a.lon - b.lon) * r);
  return Math.acos(Math.max(-1, Math.min(1, c))) / r;
}

/** Rover expedition time to a region: longer the farther it is from your nearest base. */
export function expeditionSeconds(state: GameState, regionId: string): number {
  const target = REGIONS.find((r) => r.id === regionId);
  if (!target) return 0;
  let nearest = 180;
  for (const base of state.bases) {
    const from = REGIONS.find((r) => r.id === base.regionId);
    if (from) nearest = Math.min(nearest, degreesBetween(from, target));
  }
  const e = DEPOSIT_RULES.expedition;
  return Math.round(e.baseSeconds + nearest * e.secondsPerDegree);
}

/** Rover survey time near a base: each survey from the same base goes a little farther. */
export function surveySeconds(base: Base): number {
  const s = DEPOSIT_RULES.survey;
  return Math.round(s.tripSeconds * Math.pow(s.tripGrowth, base.surveys ?? 0));
}

// ---------- Base sites (Marius, 08.12) ----------

/** How many base sites the Rover has found in a region (0 while unexplored). */
export function sitesFound(state: GameState, regionId: string): number {
  if (!state.exploredRegions.includes(regionId)) return 0;
  return Math.min(BASE_SITES.perRegion, Math.max(1, state.sitesFound?.[regionId] ?? 1));
}

/** Regions besides the landing region that have a base. */
export function foundedOtherRegions(state: GameState): number {
  const home = state.bases[0]?.regionId;
  return new Set(state.bases.map((b) => b.regionId).filter((id) => id !== home)).size;
}

/** Extra sites (B, C) open once you have founded bases in enough other regions. */
export function extraSitesUnlocked(state: GameState): boolean {
  return foundedOtherRegions(state) >= BASE_SITES.unlockAfterRegions;
}

/** The first found site in a region with no base on it, or null. */
export function freeSite(state: GameState, regionId: string): number | null {
  const n = sitesFound(state, regionId);
  for (let i = 0; i < n; i++) {
    if (!state.bases.some((b) => b.regionId === regionId && (b.site ?? 0) === i)) return i;
  }
  return null;
}

/** True if the Rover can go and scout another base site in this (explored) region. */
export function siteToScout(state: GameState, regionId: string): boolean {
  return state.exploredRegions.includes(regionId) && extraSitesUnlocked(state) && sitesFound(state, regionId) < BASE_SITES.perRegion;
}

/** "Site B" etc. */
export function siteName(site: number): string {
  return BASE_SITES.names[site] ?? `Site ${site + 1}`;
}

/** Where a base site sits on the globe. */
export function siteLatLon(regionId: string, site: number): { lat: number; lon: number } {
  const r = REGIONS.find((x) => x.id === regionId);
  const [dLat, dLon] = BASE_SITES.offsets[site] ?? [0, 0];
  return { lat: (r?.lat ?? 0) + dLat, lon: (r?.lon ?? 0) + dLon };
}
