/**
 * Long-run pacing check (Marius, 03.12: "this should be playable for many hours, not 30–40 minutes").
 * The first-hour player from firstHour.ts plays the first 75 minutes. Then a growth player takes
 * over. It is data-driven: it always builds the best building it has unlocked for a job, so new
 * tiers in src/data are picked up without changes here. Each decision round it:
 * - researches (housing, life support and landing first),
 * - keeps oxygen, water and food ahead of everyone here, in orbit and on the next ark,
 * - keeps every base's power above demand day and night,
 * - keeps the materials that buildings cost flowing (with their input chains),
 * - puts idle colonists to work and keeps the labs staffed,
 * - prints housing before arks land, expands domes, adds landing capacity,
 * - surveys thin deposits, and founds new bases when every dome is full.
 *
 * It only uses the public engine (src/core). Run with `npm run sim:long` (writes docs/SIM_LONG_REPORT.md).
 */
import { TERRAFORMING_METERS, BALANCE, BUILDINGS, BUILDING_IDS, GENERATIONS, SPOOL_EXTRUDER, genTechId, type GenRole, DEPOSIT_KINDS, DEPOSITS, REGIONS, TECHS, TECH_IDS, UPGRADE_ONLY, type BuildingCategory, type BuildingId, type DepositKind, type ResourceAmounts, type ResourceId, type TechId } from '../data';
import {
  AMENITY_KINDS,
  amenityCoverage,
  amountAt,
  answerLog,
  arkName,
  bedsForNextArk,
  build,
  buildBlocker,
  buildingCost,
  canAfford,
  canFoundBase,
  canLaunchRover,
  canSurvey,
  categoryBoost,
  consumptionPerColonist,
  depositFactor,
  domeCapacity,
  domeTierMissingTechs,
  earthHabitability,
  expandDome,
  expeditionSeconds,
  foundBase,
  idleColonists,
  isBuildingUnlocked,
  isPooled,
  isRoverBusy,
  isTechAvailable,
  landingPerMinute,
  launchRover,
  launchSurvey,
  nextDomeTier,
  plannedBeds,
  repairBuilding,
  roomFor,
  setWorkers,
  startResearch,
  storageCap,
  tick,
  totalBeds,
  toggleExtruder,
  toggleBuilding,
  turnOnAll,
  buyExtruder,
  isExtruderUnlocked,
  upgradeBuilding,
  upgradeCost,
  upgradeMany,
  waitingInOrbit,
  cometBlocker,
  shieldBlocker,
  buildShieldSection,
  launchComet,
  terraformDone,
  terraformMissing,
  terraformProgress,
  type Base,
  type GameState,
  type Telemetry,
} from '../core';
import { simulateFirstHour } from './firstHour';

const LIFE = ['oxygen', 'water', 'food'] as const;
type Life = (typeof LIFE)[number];
const LIFE_CATEGORY: Record<Life, BuildingCategory> = { oxygen: 'oxygen', water: 'water', food: 'food' };

/** Research that matters most for growth comes first; the rest by price. */
const RESEARCH_FIRST: TechId[] = [
  'roverNavigation', 'geothermal', 'landingGuidance', 'interBaseTransport', 'smelting', 'printerMk2', 'habitatModules', 'toolMaking',
  'hydroponics2', 'domeEngineering', 'largeFormatPrinter', 'steelMetallurgy', 'industrialLogistics', 'heavyIndustry', 'advancedResearch',
  'advancedLifeSupport', 'agriDomes', 'highDensityHousing', 'orbitalLogistics', 'fission', 'superDomes', 'closedLoopAir', 'waterReclamation',
  'massDriverTech', 'habitatSpires', 'groundRadar', 'aserithSynthesis', 'planetaryLifeSupport', 'fusion', 'arcologies', 'skyhookTech',
  // Each generation: computing first, power before the machines that need it.
  ...GENERATIONS.flatMap((g) => [...(['computing', 'energy', 'industry', 'habitation', 'lifeSupport', 'orbital'] as GenRole[]).map((r) => genTechId(g.gen, r)), ...(g.gen === 5 ? (['subsurfaceCities'] as TechId[]) : [])]),
];

const printingAt = (base: Base, type: BuildingId) => base.buildings.some((b) => (b.type === type || b.upgradeTo === type) && b.status !== 'active');
const printingAnywhere = (state: GameState, type: BuildingId) => state.bases.some((b) => printingAt(b, type));
const busyPrinting = (base: Base) => base.buildings.filter((b) => b.status !== 'active').length;
const stockAt = (state: GameState, id: ResourceId, base: Base) => amountAt(state, id, base);

/** What one of `type` does for `id` per second (positive = makes it). */
function outputOf(type: BuildingId, id: ResourceId): number {
  return BUILDINGS[type].outputs?.[id] ?? 0;
}

/** Unlocked, buildable-from-scratch buildings that make `id`, best first. */
function producersOf(state: GameState, id: ResourceId, category?: BuildingCategory): BuildingId[] {
  return BUILDING_IDS.filter((t) => !UPGRADE_ONLY.has(t) && outputOf(t, id) > 0 && (!category || BUILDINGS[t].category === category) && isBuildingUnlocked(state, t)).sort(
    (a, b) => outputOf(b, id) - outputOf(a, id),
  );
}

/**
 * Builds the best producer of `id` it can afford somewhere, if none of that kind is printing.
 * Older tiers are only built when the best one cannot be built anywhere (no deposit).
 */
function buildProducer(state: GameState, id: ResourceId, now: number, category?: BuildingCategory): boolean {
  // Producers we have that stand still for lack of power: power first, not more producers.
  for (const base of state.bases) {
    if (base.buildings.some((b) => b.status === 'active' && b.enabled && !b.powered && outputOf(b.type, id) > 0)) {
      wantPower.add(base.id);
      return false;
    }
  }
  const short = (tele?.rates[id] ?? 0) <= 0;
  let waitFor: { base: Base; type: BuildingId } | null = null;
  for (const type of producersOf(state, id, category)) {
    if (printingAnywhere(state, type)) return false;
    const kind = BUILDINGS[type].deposit;
    const bases = state.bases
      .filter((b) => b.buildings.some((x) => x.type === 'pressureDome') || b === state.bases[0])
      .filter((b) => !kind || (b.deposits[kind]?.size ?? 0) > 0)
      .sort((a, b) => (kind ? depositFactor(b, kind) - depositFactor(a, kind) : 0) || (spare[b.id] ?? 0) - (spare[a.id] ?? 0));
    if (!bases.length) {
      // No base has this deposit: a reason to found one where it is.
      if (kind) needDeposit.add(kind);
      continue; // try an older tier
    }
    for (const base of bases) {
      // Only where the power is there for it; otherwise ask for more power at that base first.
      if (!hasPowerFor(base, type)) {
        wantPower.add(base.id);
        continue;
      }
      if (buildBlocker(state, base, type) === null && place(state, base.id, type, now)) {
        spare[base.id] = (spare[base.id] ?? 0) + BUILDINGS[type].powerKw;
        return true;
      }
    }
    // The best tier is possible but not affordable yet: make sure its inputs come, and wait for it,
    // unless we are running dry, then an older tier that can be built now will do.
    waitFor ??= { base: bases[0]!, type };
    void short; // an older tier that can be built now is better than waiting
  }
  if (waitFor) feedCost(state, buildingCost(state, waitFor.base, waitFor.type), now);
  return false;
}

/** Telemetry of the last tick, spare kW per base (day, with what is printing), bases that need power. */
let tele: Telemetry | null = null;
let spare: Record<string, number> = {};
const wantPower = new Set<string>();
const needDeposit = new Set<DepositKind>();
const hasPowerFor = (base: Base, type: BuildingId) => BUILDINGS[type].powerKw >= 0 || (spare[base.id] ?? 0) >= -BUILDINGS[type].powerKw;

/**
 * While saving up for housing, builds that would eat a material it is short of wait, unless they
 * make one of those materials.
 */
let savingShort: ResourceId[] = [];
function place(state: GameState, baseId: string, type: BuildingId, now: number): boolean {
  const def = BUILDINGS[type];
  if (savingShort.length && !def.beds) {
    const eats = savingShort.some((id) => (def.cost[id] ?? 0) > 0);
    const makes = savingShort.some((id) => (def.outputs?.[id] ?? 0) > 0);
    if (eats && !makes) return false;
  }
  return build(state, baseId, type, now);
}

/** Builds `type` at `base` if it is affordable and the base has the power for it. */
function tryBuild(state: GameState, base: Base, type: BuildingId, now: number): boolean {
  if (!hasPowerFor(base, type)) {
    wantPower.add(base.id);
    return false;
  }
  if (buildBlocker(state, base, type) !== null || !place(state, base.id, type, now)) return false;
  spare[base.id] = (spare[base.id] ?? 0) + BUILDINGS[type].powerKw;
  return true;
}

/** Materials a building we want is short of: get them made. */
const feeding = new Set<ResourceId>();
function feedCost(state: GameState, cost: ResourceAmounts, now: number) {
  for (const [id, n] of Object.entries(cost) as [ResourceId, number][]) {
    if (LIFE.includes(id as Life) || feeding.has(id)) continue;
    const have = Math.max(...state.bases.map((b) => stockAt(state, id, b)));
    if (have >= n) continue;
    // Can't ever hold it: more storage.
    if (n > Math.max(...state.bases.map((b) => storageCap(state, id, b)))) {
      buildStorage(state, now);
      continue;
    }
    feeding.add(id);
    // Already coming in fast enough (within five minutes): wait.
    if ((tele?.rates[id] ?? 0) * 300 >= n - have) continue;
    buildProducer(state, id, now);
  }
}

function buildStorage(state: GameState, now: number) {
  const type: BuildingId = isBuildingUnlocked(state, 'siloComplex') ? 'siloComplex' : 'storageDepot';
  if (printingAnywhere(state, type)) return;
  const base = state.bases[0]!;
  if (buildBlocker(state, base, type) === null) place(state, base.id, type, now);
  else feedCost(state, buildingCost(state, base, type), now);
}

/** The best unlocked building of a category (by beds, landing rate or power). */
function bestOf(state: GameState, score: (t: BuildingId) => number): BuildingId | undefined {
  return BUILDING_IDS.filter((t) => !UPGRADE_ONLY.has(t) && score(t) > 0 && isBuildingUnlocked(state, t)).sort((a, b) => score(b) - score(a))[0];
}

/**
 * Keeps every base's power above what its machines ask for: power that runs day and night when it is
 * unlocked, else Solar Panels for the day plus Battery Banks for the night. Returns false while a
 * base is short (nothing else is built until it is fixed).
 */
/** Buildings the bot switched off to get a base out of a power hole (uid). */
const shed = new Set<number>();

/**
 * What a player does when a base is stuck in a brownout and can't pay for more power: switch the
 * factories off, so the labs and mines get the power and bring in what the next power plant costs.
 * They go on again once the base has power to spare.
 */
function shedLoad(state: GameState, t: Telemetry) {
  for (const base of state.bases) {
    const p = t.power[base.id];
    if (!p) continue;
    const short = p.brownout || !!base.brownoutEpisode;
    let back = false; // one back on per check, so the base does not flip in and out of brownout
    for (const b of base.buildings) {
      const cat = BUILDINGS[b.type].category;
      if (cat !== 'factory' || process.env.NO_SHED) continue;
      if (short && b.enabled && b.status === 'active') {
        b.enabled = false;
        shed.add(b.uid);
      } else if (!short && !back && shed.has(b.uid) && p.generationKw > p.requestedKw + Math.max(0, -BUILDINGS[b.type].powerKw) * 1.5) {
        b.enabled = true;
        shed.delete(b.uid);
        back = true;
      }
    }
  }
}

function managePower(state: GameState, t: Telemetry, now: number): boolean {
  shedLoad(state, t);
  let ok = true;
  const { solSeconds, daySeconds } = BALANCE.daylight;
  const night = solSeconds - daySeconds;
  for (const base of state.bases) {
    const p = t.power[base.id];
    if (!p) continue;
    const active = base.buildings.filter((b) => b.status === 'active');
    // Energy research makes every power plant stronger (×10 per generation).
    const boost = categoryBoost(state, 'power');
    const steady = active.filter((b) => BUILDINGS[b.type].powerKw > 0 && !BUILDINGS[b.type].solar).reduce((s, b) => s + BUILDINGS[b.type].powerKw * boost, 0);
    const solar = active.filter((b) => BUILDINGS[b.type].solar).reduce((s, b) => s + BUILDINGS[b.type].powerKw * boost, 0);
    const want = p.requestedKw * 1.15 + 3;
    const short = p.brownout || (t.day && p.generationKw < p.requestedKw);
    if (short) ok = false;
    if (base.buildings.some((b) => b.status !== 'active' && (BUILDINGS[b.upgradeTo ?? b.type].powerKw > 0 || BUILDINGS[b.upgradeTo ?? b.type].batteryKj))) continue;
    if (steady >= want) continue;
    const type = bestOf(state, (x) => (BUILDINGS[x].solar || BUILDINGS[x].category !== 'power' ? 0 : BUILDINGS[x].powerKw));
    if (type && buildBlocker(state, base, type) === null) {
      place(state, base.id, type, now);
      continue;
    }
    // The best is not affordable yet: any steady power that is, so the base gets out of trouble.
    const cheaper = BUILDING_IDS.filter((x) => BUILDINGS[x].category === 'power' && !BUILDINGS[x].solar && BUILDINGS[x].powerKw > 0 && x !== type && buildBlocker(state, base, x) === null);
    if (short && cheaper.length) {
      place(state, base.id, cheaper[0]!, now);
      if (type) feedCost(state, buildingCost(state, base, type), now);
      continue;
    }
    // No steady power yet (or not affordable): the sun by day, batteries for the night.
    const nightNeed = (want - steady) * night;
    if (solar + steady < want * 1.6 && buildBlocker(state, base, 'solarPanel') === null) place(state, base.id, 'solarPanel', now);
    else if (p.batteryCapKj < nightNeed && buildBlocker(state, base, 'batteryBank') === null) place(state, base.id, 'batteryBank', now);
    else if (type) feedCost(state, buildingCost(state, base, type), now);
    else if (short) feedCost(state, buildingCost(state, base, 'solarPanel'), now);
  }
  return ok;
}

let nextAt = 0;
export function longPlayer(state: GameState, t: Telemetry | null, now: number): void {
  if (state.simSeconds < nextAt || state.domeAt === null || !t) return;
  nextAt = state.simSeconds + 2;
  feeding.clear();
  wantPower.clear();
  needDeposit.clear();
  savingShort = [];
  tele = t;
  spare = {};
  for (const base of state.bases) {
    const p = t.power[base.id];
    const boost = categoryBoost(state, 'power');
    const steady = base.buildings.filter((b) => b.status === 'active' && BUILDINGS[b.type].powerKw > 0 && !BUILDINGS[b.type].solar).reduce((s, b) => s + BUILDINGS[b.type].powerKw * boost, 0);
    const solar = base.buildings.filter((b) => b.status === 'active' && BUILDINGS[b.type].solar).reduce((s, b) => s + BUILDINGS[b.type].powerKw * boost, 0);
    const printingDraw = base.buildings.filter((b) => b.status !== 'active').reduce((s, b) => s + Math.max(0, -BUILDINGS[b.upgradeTo ?? b.type].powerKw), 0);
    // What the base could run in daylight, after what it already asks for and what is printing.
    spare[base.id] = steady + solar - (p?.requestedKw ?? 0) - printingDraw;
  }

  // Answer Earth, repair faults.
  for (const msg of state.log) if (msg.deadline !== null && msg.answered === null && !msg.expired) answerLog(state, msg.id, 0, now);
  for (const base of state.bases) for (const b of base.buildings) if (b.broken) repairBuilding(state, b.uid, now);

  // Research.
  if (!state.research.active) {
    const tech = RESEARCH_FIRST.find((id) => isTechAvailable(state, id)) ?? TECH_IDS.filter((id) => isTechAvailable(state, id)).sort((a, b) => TECHS[a].costRp - TECHS[b].costRp)[0];
    if (tech) startResearch(state, tech, now);
  }

  const a = state.arrivals;
  const coming = waitingInOrbit(state) + (a.announced ? a.size : 0);
  const people = state.colonists + 1;

  // Power first: a base in brownout switches its machines off, and everything else looks short,
  // so no new machines until it is fixed (housing and research go on).
  const powerOk = managePower(state, t, now);
  // The first-hour player switches machines off to save power; with enough power, all on again.

  // Housing ahead of the arks: everyone here, in orbit and on the next ark, plus a little.
  const wanted = state.colonists + coming + Math.max(4, Math.round(state.colonists * 0.05));
  const needBeds = totalBeds(state) < wanted || (a.announced && a.size > bedsForNextArk(state));
  let saving = false;
  let savingFor: ResourceAmounts = {};
  if (needBeds) {
    // The biggest housing that fits in some dome (a 50 000-bed tower does not fit in a dome with 30 000 free).
    const housing = BUILDING_IDS.filter((x) => !UPGRADE_ONLY.has(x) && (BUILDINGS[x].beds ?? 0) > 0 && isBuildingUnlocked(state, x)).sort((x, y) => BUILDINGS[y].beds! - BUILDINGS[x].beds!);
    const best = housing[0];
    const type = housing.find((x) => state.bases.some((base) => roomFor(state, base, x) > 0));
    let done = false;
    // A dome too full for the best housing: rebuild old housing one tier up (Upgrade all), if it pays off.
    if (best && type !== best) {
      for (const base of state.bases) {
        const kinds = [...new Set(base.buildings.map((b) => b.type))].filter((k) => {
          const to = BUILDINGS[k].upgradesTo;
          return to && BUILDINGS[to].beds && BUILDINGS[to].beds! > BUILDINGS[k].beds! && isBuildingUnlocked(state, to);
        });
        // Smallest housing first: it gains the most per bed of dome.
        for (const k of kinds.sort((x, y) => BUILDINGS[x].beds! - BUILDINGS[y].beds!)) {
          const to = BUILDINGS[k].upgradesTo!;
          if (base.buildings.some((b) => b.upgradeTo === to)) continue;
          if (canAfford(state, upgradeCost(k, to), base)) done = upgradeMany(state, base.id, k, 20, now) > 0 || done;
          else feedCost(state, upgradeCost(k, to), now);
        }
      }
    }
    if (type && !done) {
      // Biggest housing where it fits; else upgrade small housing in place; else grow a dome.
      for (const base of state.bases) {
        if (done || printingAt(base, type)) continue;
        if (roomFor(state, base, type) > 0) {
          done = tryBuild(state, base, type, now);
          if (!done && buildBlocker(state, base, type) === 'cost') {
            feedCost(state, buildingCost(state, base, type), now);
            saving = true;
            savingFor = buildingCost(state, base, type);
          }
          if (!done) done = true; // wait for this one rather than spreading out
        }
      }
    }
  }
  for (const base of state.bases) {
    const cap = domeCapacity(state, base);
    const next = nextDomeTier(base);
    if (cap > 0 && next && !base.domeExpanding && plannedBeds(base) >= cap * 0.7 && domeTierMissingTechs(state, base).length === 0) {
      if (!expandDome(state, base.id, now)) {
        feedCost(state, next.cost, now);
        if (needBeds) {
          saving = true;
          savingFor = next.cost;
        }
      }
    }
  }
  savingShort = saving ? (Object.keys(savingFor) as ResourceId[]).filter((id) => amountAt(state, id, state.bases[0]!) < (savingFor[id] ?? 0)) : [];

  // Landing: bring the next ark down well inside the time its supplies last.
  const landing = bestOf(state, (x) => BUILDINGS[x].landingPerMinute ?? 0);
  if (landing && landingPerMinute(state) * 6 < Math.max(coming, a.size)) {
    let done = false;
    for (const base of state.bases) {
      for (const b of base.buildings) {
        const to = BUILDINGS[b.type].upgradesTo;
        if (to && BUILDINGS[to].landingPerMinute && b.status === 'active' && isBuildingUnlocked(state, to) && canAfford(state, upgradeCost(b.type, to), base)) done = upgradeBuilding(state, b.uid, now) || done;
      }
    }
    if (!done && !printingAnywhere(state, landing)) {
      const base = state.bases[0]!;
      if (!tryBuild(state, base, landing, now) && buildBlocker(state, base, landing) === 'cost') feedCost(state, buildingCost(state, base, landing), now);
    }
  }

  // Life support for everyone here and everyone who can land (has a bed), with 10 % to spare.
  // While saving up for housing, only what keeps the people here alive.
  const landable = Math.min(coming, Math.max(0, totalBeds(state) - state.colonists));
  for (const id of LIFE) {
    const per = consumptionPerColonist(state, id);
    const net = t.rates[id] ?? 0;
    const low = amountAt(state, id) < storageCap(state, id) * 0.5;
    const target = saving || !powerOk ? per * people * 0.02 : per * landable + per * people * 0.1;
    // A full store shows a net of zero: that is not a shortage (more machines would only eat power).
    const full = amountAt(state, id) >= storageCap(state, id) * 0.95;
    if (!full && (net < target || (low && net < per * people * 0.2))) buildProducer(state, id, now, LIFE_CATEGORY[id]);
  }

  // Composite Spools: every building costs them. Early on they come from Spool Extruders on the
  // Regolith Scrapers (later Spool Works); extruders run while the spool store is not nearly full.
  const spoolCap = storageCap(state, 'spool', state.bases[0]!);
  const spoolLow = amountAt(state, 'spool', state.bases[0]!) < spoolCap * 0.8;
  for (const base of state.bases) {
    for (const b of base.buildings) {
      const on = spoolLow && !savingShort.includes('regolith');
      if (b.extruder && b.extruderOn !== on) toggleExtruder(state, b.uid, now);
    }
  }
  if (spoolLow && (t.rates.spool ?? 0) < spoolCap / 600 && isExtruderUnlocked(state) && producersOf(state, 'spool').length === 0) {
    const scraper = state.bases.flatMap((base) => base.buildings).find((b) => b.type === SPOOL_EXTRUDER.building && b.status === 'active' && !b.extruder);
    if (scraper) buyExtruder(state, scraper.uid, now);
    else buildProducer(state, 'regolith', now);
  }

  // Materials buildings are made of: keep each one coming while its store is not full.
  const MATERIALS: ResourceId[] = ['regolith', 'spool', 'silica', 'glass', 'ironOre', 'iron', 'aluminiumOre', 'aluminium', 'steel', 'aserith'];
  for (const id of powerOk ? MATERIALS : []) {
    if (producersOf(state, id).length === 0) continue;
    const net = t.rates[id] ?? 0;
    const cap = storageCap(state, id, state.bases[0]!);
    const have = stockAt(state, id, state.bases[0]!);
    // Aim to fill the store in about ten minutes, and never run dry (saving: only never run dry).
    if (saving ? net <= 0 && have < cap * 0.2 : have < cap * 0.7 && net < cap / 600) buildProducer(state, id, now);
  }

  // Saving up: factories that eat a material the housing needs pause (unless they make one it needs).
  const shortOf = savingShort;
  // What the housing needs, and everything that goes into making it (Sifter → Silica → Glass).
  const needed = new Set<ResourceId>(Object.keys(savingFor) as ResourceId[]);
  for (let depth = 0; depth < 3; depth++) {
    for (const id of [...needed]) for (const type of producersOf(state, id)) for (const input of Object.keys(BUILDINGS[type].inputs ?? {})) needed.add(input as ResourceId);
  }
  for (const base of state.bases) {
    for (const b of base.buildings) {
      const def = BUILDINGS[b.type];
      if (def.category !== 'factory' || !def.inputs || b.type === 'workshop') continue;
      const eats = shortOf.some((id) => (def.inputs![id] ?? 0) > 0);
      const makes = Object.keys(def.outputs ?? {}).some((id) => needed.has(id as ResourceId));
      const on = !(saving && eats && !makes);
      if (b.enabled !== on) toggleBuilding(state, b.uid, now);
    }
  }

  // A small stock of Iron Tools is enough (each lasts ten minutes); the rest of the iron is for building.
  const workshops = state.bases.reduce((n, b) => n + b.buildings.filter((x) => x.type === 'workshop').length, 0);
  if (amountAt(state, 'ironTools', state.bases[0]!) < 10 && workshops < 2 && isBuildingUnlocked(state, 'workshop')) buildProducer(state, 'ironTools', now);
  for (const base of state.bases) {
    for (const b of base.buildings) {
      if (b.type === 'workshop' && b.enabled === amountAt(state, 'ironTools', base) > 40) toggleBuilding(state, b.uid, now);
    }
  }

  // Workers: idle colonists go where there is room, life support first, then labs, then the rest.
  const order: BuildingCategory[] = ['research', 'oxygen', 'water', 'food', 'decoration', 'factory', 'mine', 'power'];
  let idle = idleColonists(state);
  for (const cat of order) {
    for (const base of state.bases) {
      for (const b of base.buildings) {
        if (idle <= 0) break;
        const def = BUILDINGS[b.type];
        if (def.category !== cat || b.status !== 'active' || b.workers >= def.workerSlots) continue;
        const add = Math.min(idle, def.workerSlots - b.workers);
        if (setWorkers(state, b.uid, b.workers + add, now)) idle -= add;
      }
    }
  }

  // Morale (08.12): enough Canteens and Parks for everyone, the best tier unlocked, when not saving up
  // and there are idle hands to staff them (amenities cost work), and spools to spare.
  if (powerOk && !saving && idle >= 2 && amountAt(state, 'spool', state.bases[0]!) >= 20) {
    const cover = amenityCoverage(state);
    for (const kind of AMENITY_KINDS) {
      if (cover[kind] >= 0.95) continue;
      const type = bestOf(state, (x) => (BUILDINGS[x].amenity === kind ? (BUILDINGS[x].serves ?? 0) : 0));
      if (!type || printingAnywhere(state, type)) continue;
      const domed = state.bases.filter((b) => b.buildings.some((x) => x.type === 'pressureDome' && x.status === 'active'));
      if (!domed.some((base) => tryBuild(state, base, type, now)) && domed[0]) feedCost(state, buildingCost(state, domed[0], type), now);
    }
  }

  // Labs first: researchers come from machines (which still run at half speed without anyone).
  for (const lab of state.bases.flatMap((b) => b.buildings).filter((b) => BUILDINGS[b.type].category === 'research' && b.status === 'active')) {
    while (lab.workers < BUILDINGS[lab.type].workerSlots) {
      const donor = state.bases.flatMap((x) => x.buildings).find((b) => ['factory', 'mine', 'power', 'storage'].includes(BUILDINGS[b.type].category) && b.workers > 0);
      if (!donor) break;
      setWorkers(state, donor.uid, donor.workers - 1, now);
      if (!setWorkers(state, lab.uid, lab.workers + 1, now)) break;
    }
  }
  // Research capacity: about one researcher per 15 colonists, Labs upgraded to Institutes.
  const labs = state.bases.flatMap((b) => b.buildings.filter((x) => BUILDINGS[x.type].category === 'research'));
  const slots = labs.reduce((s, b) => s + BUILDINGS[b.upgradeTo ?? b.type].workerSlots, 0);
  for (const base of state.bases) {
    for (const b of base.buildings) {
      const to = BUILDINGS[b.type].upgradesTo;
      if (to && BUILDINGS[to].category === 'research' && b.status === 'active' && isBuildingUnlocked(state, to)) {
        if (savingShort.length) continue;
        if (canAfford(state, upgradeCost(b.type, to), base)) upgradeBuilding(state, b.uid, now);
        else feedCost(state, upgradeCost(b.type, to), now);
      }
    }
  }
  if (slots < people / 15 && !printingAnywhere(state, 'researchLab')) {
    const base = state.bases[0]!;
    tryBuild(state, base, 'researchLab', now);
  }

  // Terraforming (phase 5): keep one of each useful method printing, on the base where it is cheapest,
  // and send a comet whenever an array is free. Never while saving up for housing or short of power.
  if (state.phase >= 5 && powerOk && !saving) {
    const methods = BUILDING_IDS.filter((x) => BUILDINGS[x].terraform && isBuildingUnlocked(state, x));
    for (const type of methods) {
      const def = BUILDINGS[type];
      if (terraformDone(state, def) || terraformMissing(state, def).length > 0 || printingAnywhere(state, type)) continue;
      const base = [...state.bases].filter((b) => domeCapacity(state, b) > 0).sort((x, y) => buildingCost(state, x, type).steel! - buildingCost(state, y, type).steel!)[0];
      if (base && buildBlocker(state, base, type) === null) place(state, base.id, type, now);
    }
    const arrays = state.bases.filter((b) => b.buildings.some((x) => BUILDINGS[x.type].cometLauncher));
    if (isBuildingUnlocked(state, 'cometArray') && arrays.length === 0 && !printingAnywhere(state, 'cometArray')) {
      if (buildBlocker(state, state.bases[0]!, 'cometArray') === null) place(state, state.bases[0]!.id, 'cometArray', now);
    }
    for (const b of arrays) if (cometBlocker(state, b.id) === null && terraformProgress(state) < 1) launchComet(state, b.id, now);
    // The L1 shield: an uplink on Alpha, then each section as soon as research and materials allow.
    const alpha = state.bases[0]!;
    if (isBuildingUnlocked(state, 'shieldUplink') && !alpha.buildings.some((x) => x.type === 'shieldUplink') && buildBlocker(state, alpha, 'shieldUplink') === null) place(state, alpha.id, 'shieldUplink', now);
    if (shieldBlocker(state, alpha.id) === null) buildShieldSection(state, alpha.id, now);
  }

  // Bases where a building waited for power: add power there.
  for (const id of wantPower) {
    const base = state.bases.find((b) => b.id === id)!;
    if (base.buildings.some((b) => b.status !== 'active' && BUILDINGS[b.upgradeTo ?? b.type].powerKw > 0)) continue;
    const type = bestOf(state, (x) => (BUILDINGS[x].solar || BUILDINGS[x].category !== 'power' ? 0 : BUILDINGS[x].powerKw)) ?? 'solarPanel';
    if (buildBlocker(state, base, type) === null) place(state, base.id, type, now);
    else if (type !== 'solarPanel' && buildBlocker(state, base, 'solarPanel') === null) place(state, base.id, 'solarPanel', now);
    else feedCost(state, buildingCost(state, base, type), now);
  }

  // Thin deposits: survey nearby.
  if (!isRoverBusy(state) && !savingShort.length) {
    const thin = state.bases
      .map((base) => ({ base, f: Math.min(...DEPOSIT_KINDS.filter((k) => base.buildings.some((b) => BUILDINGS[b.type].deposit === k)).map((k) => depositFactor(base, k)), 1) }))
      .filter((x) => x.f < 0.85)
      .sort((x, y) => x.f - y.f)[0];
    if (thin && canSurvey(state, thin.base.id)) launchSurvey(state, thin.base.id, now);
  }

  // A material needs a deposit no base has (aluminium needs Bauxite): found a base where it is.
  if (needDeposit.size) {
    const has = (r: (typeof REGIONS)[number]) => [...needDeposit].some((k) => (r.deposits[k] ?? 0) > 0);
    const free = REGIONS.filter((r) => !state.bases.some((b) => b.regionId === r.id) && has(r));
    const known = free.filter((r) => state.exploredRegions.includes(r.id)).sort((x, y) => expeditionSeconds(state, x.id) - expeditionSeconds(state, y.id))[0];
    if (known) {
      if (canFoundBase(state, known.id)) foundBase(state, known.id, now);
      else feedCost(state, BALANCE.newBaseKit.cost, now);
    } else if (!isRoverBusy(state)) {
      const next = free.sort((x, y) => expeditionSeconds(state, x.id) - expeditionSeconds(state, y.id))[0];
      if (next && canLaunchRover(state, next.id)) launchRover(state, next.id, now);
    }
  }

  // Every dome full and none can grow now: explore, and found a base at the biggest deposits found.
  const full = state.bases.every((b) => domeCapacity(state, b) === 0 || (plannedBeds(b) >= domeCapacity(state, b) * 0.8 && (!nextDomeTier(b) || domeTierMissingTechs(state, b).length > 0)));
  const thinEverywhere = state.bases.every((b) => DEPOSIT_KINDS.every((k) => !b.deposits[k] || depositFactor(b, k) < 0.6));
  if (full || thinEverywhere) {
    const free = REGIONS.filter((r) => state.exploredRegions.includes(r.id) && !state.bases.some((b) => b.regionId === r.id));
    const total = (r: (typeof REGIONS)[number]) => Object.values(r.deposits).reduce((s, v) => s + (v ?? 0), 0);
    const pick = free.sort((x, y) => total(y) - total(x))[0];
    if (pick && canFoundBase(state, pick.id)) foundBase(state, pick.id, now);
    else if (!isRoverBusy(state)) {
      const next = REGIONS.filter((r) => !state.exploredRegions.includes(r.id)).sort((x, y) => expeditionSeconds(state, x.id) - expeditionSeconds(state, y.id))[0];
      if (next && canLaunchRover(state, next.id)) launchRover(state, next.id, now);
    }
  }
}

export interface LongRow {
  hour: number;
  colonists: number;
  beds: number;
  inOrbit: number;
  died: number;
  lost: number;
  wave: number;
  arkSize: number;
  bases: number;
  phase: number;
  research: number;
  terraformed: number;
  /** Research points per second right now. */
  rp: number;
  earth: number;
  /** Lowest mine speed on any base that mines it. */
  worst: number;
}

/**
 * Plays `hours` of a run: the first-hour player for 75 minutes, then the growth player alone in
 * coarser steps (`dt`) so a whole day stays quick to simulate.
 */
export function simulateLong(hours = 12, dt = 0.5): { rows: LongRow[]; final: GameState; milestones: { label: string; at: number | null }[] } {
  nextAt = 0;
  shed.clear();
  let state: GameState | null = null;
  const handOver = 75;
  simulateFirstHour({ minutes: Math.min(handOver, hours * 60), extra: longPlayer, onFinish: (s) => (state = s) });
  const s = state! as GameState;
  const start = 1_700_000_000_000;
  // The first-hour player switches machines off to save power; the growth player starts with all on.
  for (const base of s.bases) turnOnAll(s, base.id, start + s.simSeconds * 1000);
  const rows: LongRow[] = [];
  const marks: { label: string; test: (s: GameState) => boolean; at: number | null }[] = [
    { label: 'Fase 3 (Steel Metallurgy)', test: (x) => x.phase >= 3, at: null },
    { label: 'Første SuperDome', test: (x) => x.bases.some((b) => (b.domeLevel ?? 1) >= 3), at: null },
    { label: '1 000 kolonister', test: (x) => x.colonists >= 1000, at: null },
    { label: 'Fase 4 (Aserith)', test: (x) => x.phase >= 4, at: null },
    { label: 'Første Arcology Dome', test: (x) => x.bases.some((b) => (b.domeLevel ?? 1) >= 4), at: null },
    { label: '10 000 kolonister', test: (x) => x.colonists >= 10000, at: null },
    { label: '100 000 kolonister', test: (x) => x.colonists >= 100_000, at: null },
    { label: '1 million kolonister', test: (x) => x.colonists >= 1_000_000, at: null },
    { label: '10 millioner kolonister', test: (x) => x.colonists >= 10_000_000, at: null },
    { label: '100 millioner kolonister', test: (x) => x.colonists >= 100_000_000, at: null },
    { label: '1 milliard kolonister', test: (x) => x.colonists >= 1_000_000_000, at: null },
    { label: 'Fase 5 (Terraforming)', test: (x) => x.phase >= 5, at: null },
    { label: '25 % terraformet', test: (x) => terraformProgress(x) >= 0.25, at: null },
    { label: '50 % terraformet', test: (x) => terraformProgress(x) >= 0.5, at: null },
    { label: '75 % terraformet', test: (x) => terraformProgress(x) >= 0.75, at: null },
    ...TERRAFORMING_METERS.map((m) => ({ label: `${m.name} ferdig`, test: (x: GameState) => x.terraform[m.id] >= m.target - 1e-9, at: null as number | null })),
    { label: '100 % terraformet', test: (x) => terraformProgress(x) >= 1 - 1e-9, at: null },
    { label: 'All forskning ferdig', test: (x) => x.research.done.length === TECH_IDS.length, at: null },
  ];
  const probe = () => {
    rows.push({
      hour: Math.round((s.simSeconds / 3600) * 10) / 10,
      colonists: s.colonists,
      beds: totalBeds(s),
      inOrbit: waitingInOrbit(s),
      died: s.stats.colonistsDied,
      lost: s.stats.colonistsLost,
      wave: s.arrivals.wave,
      arkSize: s.arrivals.size,
      bases: s.bases.length,
      phase: s.phase,
      research: s.research.done.length,
      terraformed: terraformProgress(s),
      rp: lastRp,
      earth: earthHabitability(s),
      worst: Math.min(1, ...s.bases.flatMap((b) => DEPOSIT_KINDS.filter((k) => b.deposits[k] && b.buildings.some((x) => BUILDINGS[x.type].deposit === k)).map((k) => depositFactor(b, k)))),
    });
  };
  let nextRow = 1800;
  let t: Telemetry | null = null;
  const rebirths = s.rebirths;
  let lastRp = 0;
  while (s.simSeconds < hours * 3600 - 1e-6 && s.rebirths === rebirths) {
    const now = start + s.simSeconds * 1000;
    longPlayer(s, t, now);
    t = tick(s, dt, now + dt * 1000);
    lastRp = t.rpPerSecond;
    for (const m of marks) if (m.at === null && m.test(s)) m.at = s.simSeconds;
    // The run's goal is reached: stop before the Rebirth meteor wipes the colony.
    if (s.colonists >= 1e9 && terraformProgress(s) >= 1 - 1e-9) break;
    if (s.simSeconds >= nextRow - 1e-6) {
      probe();
      nextRow += 1800;
    }
  }
  if (!rows.length || rows[rows.length - 1]!.hour < hours) probe();
  return { rows, final: s, milestones: marks.map(({ label, at }) => ({ label, at })) };
}

/** Markdown report (Norwegian, game names in English). */
export function formatLongReport(hours: number, r: ReturnType<typeof simulateLong>): string {
  const pct = (v: number | undefined) => (v === undefined ? '–' : `${Math.round(v * 100)} %`);
  const hm = (sec: number | null) => (sec === null ? 'ikke nådd' : `${Math.floor(sec / 3600)} t ${String(Math.round((sec % 3600) / 60)).padStart(2, '0')} min`);
  const lines = [
    '# Balanseringssimulator – lang runde',
    '',
    `Den aktive spilleren fra den første timen spiller de første 75 minuttene. Deretter tar en enkel vekstspiller over: den forsker, bygger alltid det beste bygget den har låst opp, holder livsgrunnlag og strøm foran arkene, printer senger og landingsplass før de lander, utvider domer, sender Roveren på survey og grunnlegger nye baser når domene er fulle. ${hours} timer, generert av \`npm run sim:long\`.`,
    '',
    '## Milepæler',
    '',
    '| Milepæl | Når |',
    '|---|---|',
    ...r.milestones.map((m) => `| ${m.label} | ${hm(m.at)} |`),
    '',
    '## Hver halvtime',
    '',
    '| Time | Kolonister | Senger | I bane | Døde | Tapt i bane | Neste ark | Størrelse | Baser | Fase | Forskning | RP/s | Terraformet | Jorda | Tregeste mine |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|',
  ];
  for (const row of r.rows) {
    lines.push(`| ${row.hour} | ${row.colonists} | ${row.beds} | ${row.inOrbit} | ${row.died} | ${row.lost} | ${arkName(row.wave)} | ${row.arkSize} | ${row.bases} | ${row.phase} | ${row.research} | ${Math.round(row.rp).toLocaleString('en-US')} | ${pct(row.terraformed)} | ${Math.round(row.earth)} % | ${pct(row.worst)} |`);
  }
  const f = r.final;
  lines.push('', '## Til slutt', '');
  lines.push(`- Kolonister: ${f.colonists} (topp ${f.stats.peakColonists}), ankommet ${f.stats.colonistsArrived}, døde ${f.stats.colonistsDied}, tapt i bane ${f.stats.colonistsLost}, ble igjen på Jorda ${f.stats.leftBehind}`);
  lines.push(`- Terraforming: ${pct(terraformProgress(f))}; ${Object.entries(f.terraform).map(([k, v]) => `${k} ${Math.round(v * 10) / 10}`).join(', ')}; kometer ${f.stats.cometsLanded ?? 0}`);
  lines.push(`- Forskning: ${f.research.done.length} av ${TECH_IDS.length}${f.research.active ? ` (forsker på ${TECHS[f.research.active].name})` : ''}`);
  for (const base of f.bases) {
    const deps = DEPOSIT_KINDS.filter((k: DepositKind) => base.deposits[k]).map((k) => `${DEPOSITS[k].name} ${Math.round(base.deposits[k]!.mined / 1000)}/${Math.round(base.deposits[k]!.size / 1000)} t (${pct(depositFactor(base, k))})`);
    const counts = new Map<string, number>();
    for (const b of base.buildings) counts.set(BUILDINGS[b.type].name, (counts.get(BUILDINGS[b.type].name) ?? 0) + 1);
    lines.push(`- ${base.name} (${REGIONS.find((x) => x.id === base.regionId)?.name}), dometrinn ${base.domeLevel ?? 1}, ${domeCapacity(f, base)} plasser: ${deps.join(', ')}; surveys ${base.surveys ?? 0}`);
    lines.push(`  - Bygg: ${[...counts].map(([n, c]) => `${n} ×${c}`).join(', ')}`);
  }
  lines.push(`- Lager (Alpha): ${(['regolith', 'spool', 'glass', 'iron', 'aluminium', 'steel', 'aserith'] as ResourceId[]).map((id) => `${id} ${Math.round(amountAt(f, id, f.bases[0]!))}/${Math.round(storageCap(f, id, f.bases[0]!))}`).join(', ')}${isPooled(f) ? ' (felles lager)' : ''}`);
  return lines.join('\n') + '\n';
}
