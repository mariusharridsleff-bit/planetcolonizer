/**
 * Everything the player can do. Each action validates, mutates state, marks the player
 * as active (resets AFK) and returns true on success.
 */
import {
  AUTOMATION,
  AUTOMATION_RULES,
  type AutomationRuleId,
  ACCIDENTS,
  BALANCE,
  NAME_RULES,
  DEPOSIT_RULES,
  SPOOL_EXTRUDER,
  BUILDINGS,
  CLICK_ACTIONS,
  REGIONS,
  SPOOL_MAKER,
  UPGRADES,
  RESOURCE_IDS,
  type BuildingId,
  type ClickActionId,
  type ResourceAmounts,
  type ResourceId,
  type TechId,
  type UpgradeId,
} from '../data';
import { cleanName, nameAllowed } from './names';
import {
  hasResearchBuilding,
  buildBlocker,
  canAfford,
  buildingCost,
  domeCapacity,
  expeditionSeconds,
  surveySeconds,
  freeSite,
  siteToScout,
  plannedBeds,
  upgradeExtraBeds,
  extruderCost,
  isExtruderUnlocked,
  nextDomeTier,
  findBuilding,
  getBase,
  amountAt,
  currentBase,
  stockOf,
  hasBuilding,
  idleColonists,
  isBuildingUnlocked,
  isTechAvailable,
  isClickUnlocked,
  isTechDone,
  storageCap,
  upgradeCost,
} from './queries';
import { createBase, newBuilding, type Base, type GameState } from './state';
import { markActive } from './systems/afk';
import { addProduced } from './systems/production';
import { applyLogEffects, messageDef } from './systems/events';
import { printSlots, surveyTarget } from './systems/progress';
import { rebirthMultiplier } from './boosts';
import { cometSite, nextShieldTech } from './systems/terraform';
import { COMET_NAMES, TERRAFORM } from '../data';

const BASE_NAMES = [
  'Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta', 'Iota', 'Kappa', 'Lambda', 'Mu',
  'Nu', 'Xi', 'Omicron', 'Pi', 'Rho', 'Sigma', 'Tau', 'Upsilon', 'Phi', 'Chi', 'Psi', 'Omega',
];

/** Pay from the store this base uses (its own materials until Inter-Base Transport). */
function pay(state: GameState, cost: ResourceAmounts, base: Base | undefined = currentBase(state)) {
  for (const id of Object.keys(cost) as ResourceId[]) stockOf(state, base, id)[id] -= cost[id] ?? 0;
}

/** The base with the Escape Capsule (the Spool Maker lives there). */
function capsuleBase(state: GameState): Base {
  return state.bases.find((b) => b.buildings.some((x) => x.type === 'escapeCapsule')) ?? state.bases[0]!;
}

// ---------- Clicks ----------

function clickYield(state: GameState, id: ClickActionId): number {
  const def = CLICK_ACTIONS[id];
  if (def.scaling === 'scoop') return state.upgrades.includes('twinScoop') ? 3 : state.upgrades.includes('reinforcedScoop') ? 2 : 1;
  if (def.scaling === 'batch') return state.upgrades.includes('batchMelter') ? 3 : 1;
  return 1;
}

export function click(state: GameState, id: ClickActionId, now = Date.now()): boolean {
  if (!isClickUnlocked(state, id)) return false;
  markActive(state, now);
  state.stats.clicks += 1;

  if (id === 'makeSpool') {
    const store = stockOf(state, capsuleBase(state), 'regolith');
    if (state.spoolJob !== null || store.regolith < SPOOL_MAKER.regolith) return false;
    store.regolith -= SPOOL_MAKER.regolith;
    state.spoolJob = SPOOL_MAKER.seconds;
    return true;
  }

  // Manual work happens where the Commander stands.
  const def = CLICK_ACTIONS[id];
  const here = currentBase(state);
  let n = clickYield(state, id);
  // Batch actions are limited by what you have.
  for (const [rid, per] of Object.entries(def.inputs) as [ResourceId, number][]) {
    n = Math.min(n, Math.floor(amountAt(state, rid, here) / per));
  }
  if (n <= 0) return false;
  for (const [rid, per] of Object.entries(def.inputs) as [ResourceId, number][]) stockOf(state, here, rid)[rid] -= per * n;
  for (const [rid, per] of Object.entries(def.outputs) as [ResourceId, number][]) {
    const store = stockOf(state, here, rid);
    const before = store[rid];
    // Emergency Rations: hungry hands only manage half (Marius, 02.12).
    const share = (state.onRations ? BALANCE.rations.clickShare : 1) * rebirthMultiplier(state, 'clicks');
    store[rid] = Math.min(storageCap(state, rid, here), before + per * n * share);
    addProduced(state, rid, store[rid] - before);
  }
  return true;
}

// ---------- Upgrades ----------

export function isUpgradeUnlocked(state: GameState, id: UpgradeId): boolean {
  switch (id) {
    case 'reinforcedScoop':
      return state.stats.everBuilt.includes('solarPanel');
    case 'batchMelter':
      return (state.stats.produced.water ?? 0) >= 10;
    case 'twinScoop':
      return state.stats.everBuilt.includes('regolithScraper');
    case 'kilnInsulation':
      return state.achievements.includes('glassblower');
    case 'fineNozzle':
      return state.bases.some((base) => base.buildings.some((b) => b.extruder));
  }
}

export function buyUpgrade(state: GameState, id: UpgradeId, now = Date.now()): boolean {
  const def = UPGRADES[id];
  if (state.upgrades.includes(id) || !isUpgradeUnlocked(state, id) || !canAfford(state, def.cost)) return false;
  markActive(state, now);
  pay(state, def.cost);
  state.upgrades.push(id);
  return true;
}

// ---------- Buildings ----------

export function build(state: GameState, baseId: string, type: BuildingId, now = Date.now()): boolean {
  const base = getBase(state, baseId);
  if (!base || buildBlocker(state, base, type) !== null) return false;
  markActive(state, now);
  startPrint(state, base, type);
  return true;
}

function startPrint(state: GameState, base: Base, type: BuildingId): void {
  pay(state, buildingCost(state, base, type), base);
  base.buildings.push(newBuilding(state, type, true, BUILDINGS[type].printSeconds));
}

// ---------- Build queue (Print Scheduler, Marius 08.12) ----------

/**
 * Lines up `count` of a building on a base's build queue. At most BALANCE.buildQueue.maxTypes
 * different buildings; the same building again adds to its line. Returns how many were added.
 */
export function queueBuild(state: GameState, baseId: string, type: BuildingId, count: number, now = Date.now()): number {
  const base = getBase(state, baseId);
  if (!base || !isTechDone(state, 'printScheduler') || count <= 0) return 0;
  const blocker = buildBlocker(state, base, type);
  if (blocker === 'locked' || blocker === 'unique' || blocker === 'deposit') return 0;
  const q = (base.queue ??= []);
  let entry = q.find((e) => e.type === type);
  if (!entry) {
    if (q.length >= BALANCE.buildQueue.maxTypes) return 0;
    entry = { type, count: 0 };
    q.push(entry);
  }
  const add = Math.min(count, BALANCE.buildQueue.maxCount - entry.count);
  entry.count += add;
  markActive(state, now);
  return add;
}

/** Takes a building off the build queue (nothing was paid for it). */
export function unqueueBuild(state: GameState, baseId: string, type: BuildingId, now = Date.now()): boolean {
  const base = getBase(state, baseId);
  const i = base?.queue?.findIndex((e) => e.type === type) ?? -1;
  if (!base?.queue || i < 0) return false;
  base.queue.splice(i, 1);
  markActive(state, now);
  return true;
}

/**
 * Each tick: when the printer has a free slot, the first building in the queue is paid for and
 * started as soon as the base can afford it. Strictly in order, so a big one is not starved.
 * Buildings that can no longer be printed at all (a unique one already stands) leave the queue.
 */
export function updateBuildQueue(state: GameState): void {
  if (!isTechDone(state, 'printScheduler')) return;
  for (const base of state.bases) {
    const q = base.queue;
    if (!q?.length) continue;
    let free = printSlots(state, base) - base.buildings.filter((b) => b.status === 'printing').length;
    while (free > 0 && q.length) {
      const head = q[0]!;
      const blocker = buildBlocker(state, base, head.type);
      if (blocker === 'cost' || blocker === 'housing') break;
      if (blocker !== null || head.count <= 0) {
        q.shift();
        continue;
      }
      startPrint(state, base, head.type);
      free--;
      if (--head.count <= 0) q.shift();
    }
  }
}

/** Buy more: queue up to `count` prints (Infinity = Max). Returns how many were queued. */
export function buildMany(state: GameState, baseId: string, type: BuildingId, count: number, now = Date.now()): number {
  let n = 0;
  while (n < count && build(state, baseId, type, now)) n++;
  return n;
}

/** Expand a base's Pressure Dome to the next tier (Grand Dome). Housing keeps working meanwhile. */
export function expandDome(state: GameState, baseId: string, now = Date.now()): boolean {
  const base = getBase(state, baseId);
  if (!base || !hasBuilding(base, 'pressureDome') || base.domeExpanding) return false;
  const next = nextDomeTier(base);
  if (!next || next.techs.some((t) => !isTechDone(state, t)) || !canAfford(state, next.cost, base)) return false;
  markActive(state, now);
  pay(state, next.cost, base);
  base.domeExpanding = next.seconds;
  return true;
}

/** Fit a Spool Extruder to a Regolith Scraper. It starts switched on. */
export function buyExtruder(state: GameState, uid: number, now = Date.now()): boolean {
  const found = findBuilding(state, uid);
  const b = found?.building;
  if (!b || b.type !== SPOOL_EXTRUDER.building || b.extruder || b.status !== 'active') return false;
  if (!isExtruderUnlocked(state) || !canAfford(state, extruderCost(), found!.base)) return false;
  markActive(state, now);
  pay(state, extruderCost(), found!.base);
  b.extruder = true;
  b.extruderOn = true;
  b.extruderKg = 0;
  return true;
}

export function toggleExtruder(state: GameState, uid: number, now = Date.now()): boolean {
  const b = findBuilding(state, uid)?.building;
  if (!b?.extruder) return false;
  markActive(state, now);
  b.extruderOn = !b.extruderOn;
  return true;
}

const FAULT = ACCIDENTS.find((a) => a.effect.kind === 'equipmentFault')!.effect;
export const REPAIR_COST = FAULT.kind === 'equipmentFault' ? FAULT.repairCost : { spool: 1 };

/** Repair a building stopped by an Equipment Fault. */
export function repairBuilding(state: GameState, uid: number, now = Date.now()): boolean {
  const found = findBuilding(state, uid);
  if (!found?.building.broken || !canAfford(state, REPAIR_COST, found.base)) return false;
  markActive(state, now);
  pay(state, REPAIR_COST, found.base);
  found.building.broken = false;
  state.stats.faultsRepaired += 1;
  return true;
}

export function upgradeBuilding(state: GameState, uid: number, now = Date.now()): boolean {
  const found = findBuilding(state, uid);
  if (!found) return false;
  const { building } = found;
  const target = BUILDINGS[building.type].upgradesTo;
  if (!target || building.status !== 'active' || !isBuildingUnlocked(state, target)) return false;
  const cost = upgradeCost(building.type, target);
  const extraBeds = upgradeExtraBeds(building.type, target);
  if (!canAfford(state, cost, found.base)) return false;
  if (extraBeds && plannedBeds(found.base) + extraBeds > domeCapacity(state, found.base)) return false;
  markActive(state, now);
  pay(state, cost, found.base);
  building.status = 'upgrading';
  building.upgradeTo = target;
  building.timer = BALANCE.upgradeDowntimeSeconds;
  return true;
}

/**
 * Upgrade up to `count` of one kind of building on a base (a stack's "Upgrade all"), oldest first.
 * Stops at the first one that can't be paid for or doesn't fit in the dome. Returns how many started.
 */
export function upgradeMany(state: GameState, baseId: string, type: BuildingId, count = Number.POSITIVE_INFINITY, now = Date.now()): number {
  const base = getBase(state, baseId);
  if (!base) return 0;
  let n = 0;
  for (const b of base.buildings.filter((x) => x.type === type && x.status === 'active')) {
    if (n >= count || !upgradeBuilding(state, b.uid, now)) break;
    n++;
  }
  return n;
}

export function toggleBuilding(state: GameState, uid: number, now = Date.now()): boolean {
  const found = findBuilding(state, uid);
  if (!found || found.building.type === 'escapeCapsule') return false;
  markActive(state, now);
  found.building.enabled = !found.building.enabled;
  delete found.building.pausedUntil;
  return true;
}

/** Switch one building on or off (no-op for the capsule). */
export function setEnabled(state: GameState, uid: number, on: boolean, now = Date.now()): boolean {
  const found = findBuilding(state, uid);
  if (!found || found.building.type === 'escapeCapsule' || found.building.enabled === on) return false;
  markActive(state, now);
  found.building.enabled = on;
  return true;
}

/** Switch every building of one type on a base on or off (stacked cards). Returns how many changed. */
export function setGroupEnabled(state: GameState, baseId: string, type: BuildingId, on: boolean, now = Date.now()): number {
  const base = getBase(state, baseId);
  if (!base) return 0;
  let n = 0;
  for (const b of base.buildings) if (b.type === type && setEnabled(state, b.uid, on, now)) n++;
  return n;
}

/** The green "Turn on all" button: every building on the base on again. */
export function turnOnAll(state: GameState, baseId: string, now = Date.now()): number {
  const base = getBase(state, baseId);
  if (!base) return 0;
  let n = 0;
  for (const b of base.buildings) if (setEnabled(state, b.uid, true, now)) n++;
  return n;
}

export function setWorkers(state: GameState, uid: number, workers: number, now = Date.now()): boolean {
  const found = findBuilding(state, uid);
  if (!found) return false;
  const { building } = found;
  const slots = BUILDINGS[building.type].workerSlots;
  const max = Math.min(slots, building.workers + idleColonists(state));
  const next = Math.max(0, Math.min(max, Math.round(workers)));
  if (next === building.workers) return false;
  markActive(state, now);
  building.workers = next;
  return true;
}

/** Overdrive: click a building for double speed for 10 s (30 s cooldown). */
export function overdrive(state: GameState, uid: number, now = Date.now()): boolean {
  const found = findBuilding(state, uid);
  if (!found || !isTechDone(state, 'overdrive')) return false;
  const b = found.building;
  if (b.status !== 'active' || b.boostCooldown > 0 || BUILDINGS[b.type].workerSlots === 0) return false;
  markActive(state, now);
  b.boost = BALANCE.overdrive.durationSeconds;
  b.boostCooldown = BALANCE.overdrive.cooldownSeconds;
  return true;
}

// ---------- Bases, travel, rover ----------

export function travelTo(state: GameState, baseId: string, now = Date.now()): boolean {
  if (!getBase(state, baseId)) return false;
  markActive(state, now);
  state.currentBaseId = baseId;
  return true;
}

/** True while the Rover is out (on an expedition or a survey). */
export function isRoverBusy(state: GameState): boolean {
  return state.rover.targetRegion !== null || !!state.rover.surveyBaseId;
}

/**
 * Send the Rover to a region: to explore it if it is unexplored, or to scout another base site
 * there once extra sites are unlocked (Marius, 08.12).
 */
export function canLaunchRover(state: GameState, regionId: string): boolean {
  return (
    isTechDone(state, 'roverNavigation') &&
    !isRoverBusy(state) &&
    (!state.exploredRegions.includes(regionId) || siteToScout(state, regionId)) &&
    REGIONS.some((r) => r.id === regionId) &&
    canAfford(state, BALANCE.rover.cost)
  );
}

/** Expedition: the farther the region from your nearest base, the longer the trip (and the bigger the deposits). */
export function launchRover(state: GameState, regionId: string, now = Date.now()): boolean {
  if (!canLaunchRover(state, regionId)) return false;
  markActive(state, now);
  pay(state, BALANCE.rover.cost);
  const trip = expeditionSeconds(state, regionId);
  state.rover = { targetRegion: regionId, remaining: trip, total: trip };
  return true;
}

/** Survey nearby (Marius, 03.12): the Rover looks for a small deposit close to this base. */
export function canSurvey(state: GameState, baseId: string): boolean {
  const base = getBase(state, baseId);
  return !!base && isTechDone(state, 'roverNavigation') && !isRoverBusy(state) && surveyTarget(base, state) !== null && canAfford(state, DEPOSIT_RULES.survey.cost, base);
}

export function launchSurvey(state: GameState, baseId: string, now = Date.now()): boolean {
  if (!canSurvey(state, baseId)) return false;
  const base = getBase(state, baseId)!;
  markActive(state, now);
  pay(state, DEPOSIT_RULES.survey.cost, base);
  const trip = surveySeconds(base, state);
  state.rover = { targetRegion: null, remaining: trip, total: trip, surveyBaseId: baseId };
  return true;
}

/**
 * Rename a base (Marius, 08.12): once its Pressure Dome stands, the player can give it a name.
 * Spaces are tidied, the length is capped, and two bases cannot share a name. Returns the name
 * that was kept, or null when the name was refused.
 */
export function cleanBaseName(name: string): string {
  return cleanName(name, NAME_RULES.maxLength.base);
}

/** Why a base name was refused, for the rename box. Null when it is fine. */
export function baseNameProblem(state: GameState, baseId: string, name: string): 'empty' | 'taken' | 'notAllowed' | null {
  const clean = cleanBaseName(name);
  if (!clean) return 'empty';
  if (!nameAllowed(clean)) return 'notAllowed';
  if (state.bases.some((b) => b.id !== baseId && b.name.toLowerCase() === clean.toLowerCase())) return 'taken';
  return null;
}

export function canRenameBase(state: GameState, baseId: string): boolean {
  const base = getBase(state, baseId);
  return !!base && hasBuilding(base, 'pressureDome');
}

export function renameBase(state: GameState, baseId: string, name: string, now = Date.now()): string | null {
  if (!canRenameBase(state, baseId)) return null;
  if (baseNameProblem(state, baseId, name)) return null;
  const clean = cleanBaseName(name);
  markActive(state, now);
  getBase(state, baseId)!.name = clean;
  return clean;
}

/**
 * The colony leader name (Marius, 09.12): optional, shown in History and kept over rebirths (later
 * on a leaderboard). Asked at the first rebirth and settable in Settings. An empty name clears it.
 * Returns the name kept, '' when cleared, or null when refused.
 */
export function setLeaderName(state: GameState, name: string): string | null {
  const clean = cleanName(name, NAME_RULES.maxLength.leader);
  if (!clean) {
    state.legacy.leaderName = null;
    return '';
  }
  if (!nameAllowed(clean)) return null;
  state.legacy.leaderName = clean;
  return clean;
}

export function canFoundBase(state: GameState, regionId: string): boolean {
  return (
    hasBuilding(state.bases[0]!, 'pressureDome') &&
    freeSite(state, regionId) !== null &&
    canAfford(state, BALANCE.newBaseKit.cost)
  );
}

/** A New Base Kit always costs the same and lands with a Pressure Dome. */
export function foundBase(state: GameState, regionId: string, now = Date.now()): boolean {
  if (!canFoundBase(state, regionId)) return false;
  markActive(state, now);
  pay(state, BALANCE.newBaseKit.cost);
  const n = state.bases.length;
  const name = BASE_NAMES[n] ?? `${n + 1}`;
  const site = freeSite(state, regionId)!;
  let id = name.toLowerCase();
  while (state.bases.some((b) => b.id === id)) id += '-2';
  const base = createBase(id, `Base ${name}`, regionId, site);
  base.buildings.push(newBuilding(state, 'pressureDome', false));
  state.bases.push(base);
  // The kit lands with some materials, so the base can start before Inter-Base Transport.
  for (const [id, n] of Object.entries(BALANCE.newBaseKit.cargo) as [ResourceId, number][]) {
    const store = stockOf(state, base, id);
    store[id] = Math.min(storageCap(state, id, base), store[id] + n);
  }
  return true;
}

// ---------- Research ----------

export function startResearch(state: GameState, tech: TechId, now = Date.now()): boolean {
  const hasLab = hasResearchBuilding(state);
  if (!hasLab || state.research.active || !isTechAvailable(state, tech)) return false;
  markActive(state, now);
  state.research.active = tech;
  state.research.progressRp = 0;
  return true;
}

// ---------- Priorities and automation ----------

/** Set a base's brownout order (first = keeps power longest). Must be the same categories, reordered. */
export function setPowerPriority(state: GameState, baseId: string, order: string[], now = Date.now()): boolean {
  const base = getBase(state, baseId);
  if (!base) return false;
  const same = order.length === base.powerPriority.length && order.every((c) => base.powerPriority.includes(c));
  if (!same || new Set(order).size !== order.length) return false;
  markActive(state, now);
  base.powerPriority = [...order];
  return true;
}

/** Move one category up or down in a base's brownout order. */
export function movePowerPriority(state: GameState, baseId: string, category: string, toIndex: number, now = Date.now()): boolean {
  const base = getBase(state, baseId);
  if (!base || !base.powerPriority.includes(category)) return false;
  const order = base.powerPriority.filter((c) => c !== category);
  order.splice(Math.max(0, Math.min(order.length, toIndex)), 0, category);
  return setPowerPriority(state, baseId, order, now);
}

/** Switch an automation rule on or off, or change its threshold (needs Colony Automation). */
export function setAutomationRule(state: GameState, id: AutomationRuleId, patch: { on?: boolean; value?: number }, now = Date.now()): boolean {
  const def = AUTOMATION_RULES.find((r) => r.id === id);
  if (!def || !isTechDone(state, def.tech ?? AUTOMATION.tech)) return false;
  markActive(state, now);
  const rule = (state.automation.rules[id] ??= { on: !!def.defaultOn });
  if (patch.on !== undefined) rule.on = patch.on;
  if (patch.value !== undefined && def.value) rule.value = Math.max(def.value.min, Math.min(def.value.max, patch.value));
  return true;
}

/** Whether Spare the inputs may pause this kind of building (one switch per stack, Marius 08.12). */
export function setSpareInputsFor(state: GameState, type: BuildingId, on: boolean, now = Date.now()): boolean {
  if (!isTechDone(state, 'processControl')) return false;
  markActive(state, now);
  const off = new Set(state.automation.spareOff ?? []);
  if (on) off.delete(type);
  else off.add(type);
  state.automation.spareOff = [...off];
  return true;
}

/** Spare the inputs can pause this building type: it makes something out of something. */
export function canSpareInputs(type: BuildingId): boolean {
  const def = BUILDINGS[type];
  return Object.keys(def.inputs ?? {}).length > 0 && Object.keys(def.outputs ?? {}).length > 0;
}

// ---------- Chapter scenes ----------

/** Close the scene on screen (the next one in the queue, if any, shows after it). */
export function dismissScene(state: GameState): boolean {
  const id = state.scenes.queue.shift();
  if (!id) return false;
  if (!state.scenes.seen.includes(id)) state.scenes.seen.push(id);
  return true;
}

// ---------- Log ----------

export function answerLog(state: GameState, msgId: string, choice: number, now = Date.now()): boolean {
  const msg = state.log.find((m) => m.id === msgId);
  const def = msg && messageDef(msg);
  if (!msg || !def?.choices || msg.answered !== null || msg.expired) return false;
  const c = def.choices[choice];
  if (!c) return false;
  markActive(state, now);
  msg.answered = choice;
  msg.deadline = null;
  applyLogEffects(state, c.effects);
  return true;
}

/** Debug helper for development builds only. */
export function cheatResources(state: GameState): void {
  for (const base of state.bases) for (const id of RESOURCE_IDS) stockOf(state, base, id)[id] = storageCap(state, id, base);
}

// ---------- Ice comets (Marius, 08.12) ----------

/** Why a base cannot send a comet now, or null if it can. */
export function cometBlocker(state: GameState, baseId: string): 'noArray' | 'inFlight' | 'cost' | null {
  const base = getBase(state, baseId);
  const array = base?.buildings.find((b) => BUILDINGS[b.type].cometLauncher && b.status === 'active' && !b.broken);
  if (!base || !array) return 'noArray';
  if (state.comets.some((c) => c.baseId === baseId)) return 'inFlight';
  if (!canAfford(state, TERRAFORM.comet.cost, base)) return 'cost';
  return null;
}

/** Sends an ice comet from this base's Comet Guidance Array. One in flight per array. */
export function launchComet(state: GameState, baseId: string, now = Date.now()): boolean {
  if (cometBlocker(state, baseId) !== null) return false;
  const base = getBase(state, baseId)!;
  markActive(state, now);
  pay(state, TERRAFORM.comet.cost, base);
  const n = state.stats.cometsLaunched ?? 0;
  const round = Math.floor(n / COMET_NAMES.length);
  const name = `${COMET_NAMES[n % COMET_NAMES.length]}${round > 0 ? ` ${['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][round - 1] ?? round + 1}` : ''}`;
  const site = cometSite(state);
  state.comets.push({ name, baseId, lat: site.lat, lon: site.lon, eta: TERRAFORM.comet.flightSeconds, total: TERRAFORM.comet.flightSeconds });
  state.stats.cometsLaunched = n + 1;
  return true;
}

// ---------- L1 Magnetic Shield (Marius, 08.12) ----------

/** Why this base cannot start the next shield section now, or null if it can. */
export function shieldBlocker(state: GameState, baseId: string): 'noUplink' | 'done' | 'building' | 'research' | 'cost' | null {
  const base = getBase(state, baseId);
  if (!base || !base.buildings.some((b) => BUILDINGS[b.type].shieldUplink && b.status === 'active' && !b.broken)) return 'noUplink';
  const tech = nextShieldTech(state);
  if (!tech) return 'done';
  if (state.shield.building) return 'building';
  if (!state.research.done.includes(tech)) return 'research';
  if (!canAfford(state, TERRAFORM.shield.cost, base)) return 'cost';
  return null;
}

/** Launches and starts assembling the next section of the shield at L1. */
export function buildShieldSection(state: GameState, baseId: string, now = Date.now()): boolean {
  if (shieldBlocker(state, baseId) !== null) return false;
  markActive(state, now);
  pay(state, TERRAFORM.shield.cost, getBase(state, baseId)!);
  state.shield.building = { remaining: TERRAFORM.shield.seconds, total: TERRAFORM.shield.seconds };
  return true;
}
