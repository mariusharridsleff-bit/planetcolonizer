/**
 * Headless balance simulator: a scripted "good, active player" plays the first hour
 * using only the public engine (src/core), and we record when each milestone happens.
 * Alpha gets a second Regolith Scraper early (room for it, and it unlocks the Spool Extruder).
 * Compare the result with the targets in "Planetcolonizer – Den første timen", chapter 10.
 *
 * Run it with `npm run sim` (writes docs/SIM_REPORT.md) or through `npm test`.
 */
import { BUILDINGS, LOG_MESSAGES, REGIONS, RESOURCE_IDS, RESOURCES, SPOOL_MAKER, TECHS, UPGRADES, UPGRADE_ONLY, BUILDING_IDS, type BuildingId, type ResourceId, type TechId, type UpgradeId } from '../data';
import {
  answerLog,
  secondsToDaylightChange,
  buildBlocker,
  buyUpgrade,
  click,
  createInitialState,
  foundBase,
  idleColonists,
  isClickUnlocked,
  isTechAvailable,
  isUpgradeUnlocked,
  launchRover,
  canAfford,
  canFoundBase,
  freeSite,
  canLaunchRover,
  build,
  repairBuilding,
  setWorkers,
  toggleBuilding,
  bedsForNextArk,
  roomFor,
  isBuildingUnlocked,
  buildingCost,
  amountAt,
  amountTotal,
  storageCap,
  buyExtruder,
  extruderCost,
  isExtruderUnlocked,
  toggleExtruder,
  startResearch,
  tick,
  upgradeBuilding,
  upgradeCost,
  type GameState,
  type Telemetry,
} from '../core';

export interface SimOptions {
  /** Clicks per second while the player has nothing better to do (the plan assumes 3–4). */
  clicksPerSecond?: number;
  minutes?: number;
  seed?: number;
  /**
   * An attentive player answers Earth, repairs faults and uses the On/Off switches.
   * A careless one only clicks and builds (default: attentive).
   */
  attentive?: boolean;
  /** Label for reports. */
  name?: string;
  /** Gets the final state (used to make saves for screenshots). */
  onFinish?: (state: GameState) => void;
  /**
   * An idle player: does nothing between check-ins, then makes a handful of decisions
   * (and clicks) every this many seconds.
   */
  checkInSeconds?: number;
  /** Called after every tick (for debugging balance in tests). */
  probe?: (state: GameState, t: Telemetry) => void;
  /** Extra decisions after the scripted plan (the long-run player in sim/longRun.ts). */
  extra?: (state: GameState, t: Telemetry | null, now: number) => void;
}

export interface Milestone {
  id: string;
  label: string;
  /** Target minute from the plan, if it gives one. */
  target?: number;
  /** Run seconds when it happened, or null if it never did. */
  at: number | null;
}

export interface SimResult {
  name: string;
  milestones: Milestone[];
  /** Seconds each material sat on a full store at every base (production wasted). */
  capSeconds: Partial<Record<ResourceId, number>>;
  /** kg of Regolith that came from clicking. */
  manualRegolith: number;
  builtTypes: BuildingId[];
  /** Messages from Earth that ran out without an answer. */
  deadLogs: number;
  final: {
    colonists: number;
    peakColonists: number;
    died: number;
    bases: number;
    achievements: number;
    researchDone: TechId[];
    brownoutSeconds: number;
    minOxygen: number;
    /** Lowest share of its cap each life resource reached after the dome (0-1). */
    minLifeShare: { oxygen: number; water: number; food: number };
    clicks: number;
    morale: number;
    plots: string[];
  };
  /** Brownout seconds by day and night, and average daytime surplus (kW) in the last 20 min, per base. */
  power: Record<string, { brownoutDay: number; brownoutNight: number; surplusDayKw: number; daySamples: number }>;
  /** One row per 5 minutes. */
  timeline: { minute: number; colonists: number; oxygen: number; water: number; food: number; regolith: number; spool: number; iron: number; morale: number }[];
}

const MILESTONES: { id: string; label: string; target?: number; test: (s: GameState) => boolean }[] = [
  { id: 'firstBreath', label: 'First Breath (10 kg O₂ made)', target: 2, test: (s) => s.achievements.includes('firstBreath') },
  { id: 'solar', label: 'First Solar Panel', target: 3, test: (s) => s.stats.everBuilt.includes('solarPanel') },
  { id: 'scraper', label: 'Regolith Scraper', target: 3, test: (s) => s.stats.everBuilt.includes('regolithScraper') },
  { id: 'ice', label: 'Ice Extractor', target: 6, test: (s) => s.stats.everBuilt.includes('iceExtractor') },
  { id: 'o2', label: 'O₂ Generator', target: 6, test: (s) => s.stats.everBuilt.includes('o2Generator') },
  { id: 'hydro', label: 'Hydro Box', target: 10, test: (s) => s.stats.everBuilt.includes('hydroBox') },
  { id: 'sifter', label: 'Sifter (Silica)', test: (s) => s.stats.everBuilt.includes('sifter') },
  { id: 'kiln', label: 'Glass Kiln (Glass)', test: (s) => s.stats.everBuilt.includes('glassKiln') },
  { id: 'depot', label: 'Storage Depot', test: (s) => s.stats.everBuilt.includes('storageDepot') },
  { id: 'foundation', label: 'Dome Foundation (stage 1)', test: (s) => s.stats.everBuilt.includes('domeFoundation') },
  { id: 'frame', label: 'Dome Frame (stage 2)', test: (s) => s.stats.everBuilt.includes('domeFrame') },
  { id: 'glazing', label: 'Dome Glazing (stage 3)', test: (s) => s.stats.everBuilt.includes('domeGlazing') },
  { id: 'glassblower', label: 'Glassblower (200 kg Glass)', test: (s) => s.achievements.includes('glassblower') },
  { id: 'battery', label: 'First Battery Bank', test: (s) => s.stats.everBuilt.includes('batteryBank') },
  { id: 'insulation', label: 'Kiln Insulation', test: (s) => s.upgrades.includes('kilnInsulation') },
  { id: 'kilns5', label: 'Five Glass Kilns', test: (s) => s.bases[0]!.buildings.filter((b) => b.type === 'glassKiln' && b.status === 'active').length >= 5 },
  { id: 'dome', label: 'Pressure Dome (phase 2)', target: 15, test: (s) => s.domeAt !== null },
  { id: 'firstColonist', label: 'First colonist (Not Alone)', target: 15, test: (s) => s.stats.colonistsArrived > 0 },
  { id: 'lab', label: 'Research Lab', target: 3, test: (s) => s.stats.everBuilt.includes('researchLab') },
  { id: 'rover', label: 'Rover Navigation researched', target: 20, test: (s) => s.research.done.includes('roverNavigation') },
  { id: 'explored', label: 'Rover finds a second region', target: 24, test: (s) => s.exploredRegions.length >= 2 },
  { id: 'beta', label: 'Base Beta founded (Two Bases)', target: 30, test: (s) => s.bases.length >= 2 },
  { id: 'transport', label: 'Inter-Base Transport researched', test: (s) => s.research.done.includes('interBaseTransport') },
  { id: 'storm', label: 'Solar Storm survived', target: 31, test: (s) => s.stats.stormsSurvived > 0 },
  { id: 'iron', label: 'First iron (Iron Age)', target: 33, test: (s) => (s.stats.produced.iron ?? 0) > 0 },
  { id: 'tools', label: 'First Iron Tools', target: 38, test: (s) => (s.stats.produced.ironTools ?? 0) > 0 },
  { id: 'ten', label: '10 colonists (Ten Strong)', target: 40, test: (s) => s.colonists >= 10 },
  { id: 'extruder', label: 'First Spool Extruder', test: (s) => s.bases.some((b) => b.buildings.some((x) => x.extruder)) },
  { id: 'gamma', label: 'Base Gamma founded', target: 45, test: (s) => s.bases.length >= 3 },
  { id: 'greenhouse', label: 'First Greenhouse', target: 45, test: (s) => s.stats.everBuilt.includes('greenhouse') },
  { id: 'twenty', label: '20 colonists', target: 60, test: (s) => s.colonists >= 20 },
  { id: 'steel', label: 'Steel Metallurgy started', target: 60, test: (s) => s.research.active === 'steelMetallurgy' || s.research.done.includes('steelMetallurgy') },
];

/** Build orders per base role, roughly as in chapter 11 of the plan. */
// Marius, 08.12: the Research Lab comes early and researches the rest of phase 1's buildings.
const ALPHA_PLAN: BuildingId[] = ['solarPanel', 'regolithScraper', 'researchLab', 'solarPanel', 'iceExtractor', 'o2Generator', 'sifter', 'glassKiln', 'regolithScraper', 'solarPanel', 'regolithScraper', 'sifter', 'glassKiln', 'solarPanel', 'hydroBox', 'storageDepot', 'glassKiln', 'domeFoundation', 'sifter', 'glassKiln', 'batteryBank', 'glassKiln', 'bunkPod', 'solarPanel', 'bunkPod', 'geothermalTap', 'geothermalTap'];
const IRON_PLAN: BuildingId[] = ['solarPanel', 'solarPanel', 'oreDrill', 'smelter', 'solarPanel', 'bunkPod', 'workshop', 'batteryBank', 'solarPanel', 'solarPanel'];
const FOOD_PLAN: BuildingId[] = ['solarPanel', 'regolithScraper', 'hydroBox', 'bauxiteDrill', 'aluminiumRefinery', 'solarPanel', 'hydroBox', 'bunkPod', 'iceExtractor', 'o2Generator', 'solarPanel', 'bunkPod', 'batteryBank', 'solarPanel', 'solarPanel'];
const RESEARCH_ORDER: TechId[] = ['glassmaking', 'bulkStorage', 'energyStorage', 'foodPreservation', 'roverNavigation', 'printerMk2', 'landingGuidance', 'interBaseTransport', 'geothermal', 'smelting', 'overdrive', 'toolMaking', 'hydroponics2', 'habitatModules', 'steelMetallurgy'];
const UPGRADE_ORDER: UpgradeId[] = ['reinforcedScoop', 'batchMelter', 'twinScoop', 'fineNozzle', 'kilnInsulation'];
/** Who gets idle colonists first. */
const JOB_PRIORITY: BuildingId[] = ['greenhouse', 'hydroBox', 'o2Generator', 'iceExtractor', 'researchLab', 'oreDrill', 'smelter', 'workshop', 'regolithScraper'];
/** Preferred answer per log message (index into its choices). */
const LOG_ANSWER: Record<string, number> = {};
for (const m of LOG_MESSAGES) if (m.choices) LOG_ANSWER[m.id] = 0;

/** Alpha is the start base, Beta the iron base, Gamma (and later) food and housing. */
function planFor(_state: GameState, baseIndex: number): BuildingId[] {
  return baseIndex === 0 ? ALPHA_PLAN : baseIndex === 1 ? IRON_PLAN : FOOD_PLAN;
}

/** The next item in a base's build order that is not built yet (counting duplicates). */
function nextInPlan(state: GameState, baseIndex: number): BuildingId | null {
  const base = state.bases[baseIndex]!;
  const have = new Map<BuildingId, number>();
  for (const b of base.buildings) {
    // Upgraded buildings still count as their plan entry.
    const t = b.type === 'greenhouse' ? 'hydroBox' : b.type === 'habitatModule' ? 'bunkPod' : b.type === 'batteryBank2' ? 'batteryBank'
      : b.type === 'domeFrame' || b.type === 'domeGlazing' || b.type === 'pressureDome' ? 'domeFoundation' : b.type;
    have.set(t, (have.get(t) ?? 0) + 1);
  }
  const seen = new Map<BuildingId, number>();
  for (const id of planFor(state, baseIndex)) {
    // Buildings that need another region (e.g. Bauxite Drill) are skipped where they can't stand,
    // and ones still waiting for research are skipped until it is done (Marius, 08.12).
    const blocker = buildBlocker(state, base, id);
    if (blocker === 'deposit' || blocker === 'locked') continue;
    seen.set(id, (seen.get(id) ?? 0) + 1);
    if ((have.get(id) ?? 0) < seen.get(id)!) return id;
  }
  return null;
}

/**
 * What an attentive player does with the On/Off switches: research only while the grid
 * can carry it, and no oxygen production that drinks the last water.
 */
function manageGrid(state: GameState, t: Telemetry | null, now: number) {
  for (const base of state.bases) {
    const p = t?.power[base.id];
    for (const b of base.buildings) {
      if (b.status !== 'active') continue;
      if (b.type === 'researchLab') {
        const tight = !!p && (p.brownout || (!t?.day && p.batteryKj < p.batteryCapKj * 0.5 && p.generationKw < p.demandKw));
        if (tight === b.enabled) toggleBuilding(state, b.uid, now);
      }
      // Tools for everyone at work, then save the iron for Greenhouses and Habitat Modules.
      if (b.type === 'workshop') {
        // A small stock of tools is enough (each lasts 10 minutes); the rest of the iron goes to upgrades.
        const want = amountAt(state, 'ironTools', base) < 8;
        if (want !== b.enabled) toggleBuilding(state, b.uid, now);
      }
      if (b.type === 'o2Generator') {
        const want = state.resources.oxygen < 60 || (state.resources.water > 30 && state.resources.oxygen < 150);
        if (want !== b.enabled) toggleBuilding(state, b.uid, now);
      }
    }
  }
}

function lifeLow(state: GameState, t: Telemetry | null): boolean {
  return state.resources.oxygen < 12 && (t?.rates.oxygen ?? -1) < 0;
}

/** One decision of the scripted player. Returns true if it used its click. */
function decide(state: GameState, t: Telemetry | null, now: number, attentive = true): boolean {
  if (attentive) {
    // Answer Earth right away.
    for (const msg of state.log) {
      if (msg.deadline !== null && msg.answered === null && !msg.expired) answerLog(state, msg.id, LOG_ANSWER[msg.id] ?? 0, now);
    }
    // Repair faults.
    for (const base of state.bases) for (const b of base.buildings) if (b.broken) repairBuilding(state, b.uid, now);
    manageGrid(state, t, now);
  }

  // Get beds ready before the next ark lands, and land the people in orbit faster.
  const ark = state.arrivals;
  if (ark.announced && ark.size > bedsForNextArk(state)) {
    const home = state.bases.find((b) => roomFor(state, b, 'bunkPod') > 0 && buildBlocker(state, b, 'bunkPod') === null);
    if (home && !home.buildings.some((b) => b.type === 'bunkPod' && b.status === 'printing')) build(state, home.id, 'bunkPod', now);
  }
  if (ark.orbit.length && isBuildingUnlocked(state, 'landingPad') && !state.bases.some((b) => b.buildings.some((x) => x.type === 'landingPad'))) {
    if (buildBlocker(state, state.bases[0]!, 'landingPad') === null) build(state, state.bases[0]!.id, 'landingPad', now);
  }

  // Breathe.
  if (lifeLow(state, t) && isClickUnlocked(state, 'electrolyze')) {
    if (state.resources.water >= 1) return click(state, 'electrolyze', now);
    if (state.resources.ice >= 1) return click(state, 'meltIce', now);
    if (isClickUnlocked(state, 'digIce')) return click(state, 'digIce', now);
  }

  for (const id of UPGRADE_ORDER) {
    if (!state.upgrades.includes(id) && isUpgradeUnlocked(state, id) && canAfford(state, UPGRADES[id].cost)) buyUpgrade(state, id, now);
  }

  // Follow the "Power deficit" alert: a Solar Panel where the sun does not cover the demand.
  if (t?.day) {
    for (const base of state.bases) {
      const p = t.power[base.id];
      const printing = base.buildings.some((b) => b.type === 'solarPanel' && b.status === 'printing');
      if (p && !printing && p.generationKw < p.requestedKw - 0.05 && buildBlocker(state, base, 'solarPanel') === null) build(state, base.id, 'solarPanel', now);
    }
  }

  // Follow the night: if the batteries will not last until sunrise, print one more Battery Bank there.
  if (t && !t.day && state.stats.everBuilt.includes('batteryBank')) {
    const toSunrise = secondsToDaylightChange(state) ?? 0;
    for (const base of state.bases) {
      const p = t.power[base.id];
      if (!p) continue;
      const gap = p.requestedKw - p.generationKw;
      const short = p.brownout || (gap > 0 && p.batteryKj / gap < toSunrise);
      const printing = base.buildings.some((b) => b.type === 'batteryBank' && b.status === 'printing');
      if (short && !printing && buildBlocker(state, base, 'batteryBank') === null) build(state, base.id, 'batteryBank', now);
    }
  }

  // Build: the first base's plan has priority until the dome stands.
  state.bases.forEach((base, i) => {
    const next = nextInPlan(state, i);
    if (next && buildBlocker(state, base, next) === null) build(state, base.id, next, now);
  });
  // In-place upgrades once researched: food first, then beds, then batteries.
  const UPGRADE_PRIORITY: BuildingId[] = ['domeFoundation', 'domeFrame', 'domeGlazing', 'hydroBox', 'bunkPod', 'batteryBank'];
  for (const type of UPGRADE_PRIORITY) for (const base of state.bases) {
    for (const b of base.buildings) {
      if (b.type !== type) continue;
      const to = BUILDINGS[b.type].upgradesTo;
      if (!to || b.status !== 'active') continue;
      if (canAfford(state, upgradeCost(b.type, to), base)) upgradeBuilding(state, b.uid, now);
    }
  }

  // Spool Extruders on every Scraper once they unlock; switch them off when Spools pile up.
  for (const base of state.bases) {
    for (const b of base.buildings) {
      if (b.type !== 'regolithScraper' || b.status !== 'active') continue;
      if (!b.extruder && isExtruderUnlocked(state) && canAfford(state, extruderCost(), base)) buyExtruder(state, b.uid, now);
      if (b.extruder) {
        const want = amountAt(state, 'spool', base) < 15 || amountAt(state, 'regolith', base) > 500;
        if (want !== !!b.extruderOn) toggleExtruder(state, b.uid, now);
      }
    }
  }

  // Research.
  if (!state.research.active) {
    const tech = RESEARCH_ORDER.find((id) => isTechAvailable(state, id));
    if (tech) startResearch(state, tech, now);
  }

  // Explore: iron first, then ice.
  if (!state.rover.targetRegion) {
    // Iron first, then a region with aluminium (and ice if possible).
    const score = (r: (typeof REGIONS)[number]) =>
      (state.exploredRegions.some((id) => REGIONS.find((x) => x.id === id)?.tags.includes('ironRich')) ? 0 : 4 * Number(r.tags.includes('ironRich'))) +
      2 * Number(r.tags.includes('aluminiumRich')) + Number(r.tags.includes('iceRich'));
    const wanted = REGIONS.filter((r) => !state.exploredRegions.includes(r.id)).sort((a, b) => score(b) - score(a));
    const target = wanted.find((r) => canLaunchRover(state, r.id));
    if (target && (state.exploredRegions.length < 3)) launchRover(state, target.id, now);
  }
  // Found bases: an iron base first, then a food base, at most three in the first hour.
  if (state.bases.length < 3) {
    const free = REGIONS.filter((r) => state.exploredRegions.includes(r.id) && freeSite(state, r.id) !== null && !state.bases.some((b) => b.regionId === r.id));
    const iron = free.find((r) => r.tags.includes('ironRich'));
    const food = free.find((r) => r.tags.includes('iceRich') && r.tags.includes('aluminiumRich')) ?? free.find((r) => r.tags.includes('iceRich')) ?? free.find((r) => !r.tags.includes('dusty')) ?? free[0];
    const pick = state.bases.length === 1 ? iron : food;
    if (pick && canFoundBase(state, pick.id)) foundBase(state, pick.id, now);
  }

  // Put idle colonists to work.
  for (const type of JOB_PRIORITY) {
    for (const base of state.bases) {
      for (const b of base.buildings) {
        if (b.type !== type || b.status !== 'active') continue;
        while (idleColonists(state) > 0 && b.workers < BUILDINGS[b.type].workerSlots) {
          if (!setWorkers(state, b.uid, b.workers + 1, now)) break;
        }
      }
    }
  }

  // Use the click.
  // Make Spools only while the next planned building still needs more of them (keep Regolith for the rest).
  const alpha = state.bases[0]!;
  const next = nextInPlan(state, 0);
  const need = next ? buildingCost(state, alpha, next) : {};
  const spoolsShort = state.resources.spool < (need.spool ?? 0) + 2;
  const regolithLeft = state.resources.regolith - SPOOL_MAKER.regolith >= Math.min(need.regolith ?? 0, 40) || state.resources.spool < (need.spool ?? 0);
  if (state.spoolJob === null && state.resources.regolith >= SPOOL_MAKER.regolith && state.resources.spool < 40 && (spoolsShort ? regolithLeft || !next : false || state.resources.regolith > 500)) {
    return click(state, 'makeSpool', now);
  }
  if (state.resources.water < 25 && state.resources.ice >= 1) return click(state, 'meltIce', now);
  if (state.resources.water < 25 && isClickUnlocked(state, 'digIce') && state.resources.ice < 10) return click(state, 'digIce', now);
  // A full Regolith store is wasted clicks: sift it into Silica for the Glass Kilns instead.
  if (isClickUnlocked(state, 'siftSilica') && amountAt(state, 'regolith') >= storageCap(state, 'regolith') * 0.5 && amountAt(state, 'silica') < storageCap(state, 'silica') - 1) {
    return click(state, 'siftSilica', now);
  }
  return click(state, 'mineRegolith', now);
}

export function simulateFirstHour(opts: SimOptions = {}): SimResult {
  const cps = opts.clicksPerSecond ?? 3;
  const minutes = opts.minutes ?? 60;
  const start = 1_700_000_000_000;
  const state = createInitialState(start);
  state.rng = opts.seed ?? 12345;

  const dt = 0.1;
  const clickEvery = 1 / cps;
  let clickTimer = 0;
  let t: Telemetry | null = null;
  const milestones: Milestone[] = MILESTONES.map((m) => ({ id: m.id, label: m.label, target: m.target, at: null }));
  const timeline: SimResult['timeline'] = [];
  let brownoutSeconds = 0;
  const powerByBase: SimResult['power'] = {};
  let minOxygen = state.resources.oxygen;
  const minLifeShare = { oxygen: 1, water: 1, food: 1 };
  let manualRegolith = 0;
  let peakColonists = 0;
  const capSeconds: Partial<Record<ResourceId, number>> = {};

  const steps = Math.round((minutes * 60) / dt);
  for (let i = 1; i <= steps; i++) {
    const now = start + state.simSeconds * 1000;
    clickTimer += dt;
    if (opts.checkInSeconds) {
      // Idle: a short visit every few minutes, otherwise hands off.
      clickTimer = 0;
      if (Math.floor(state.simSeconds / opts.checkInSeconds) !== Math.floor((state.simSeconds + dt) / opts.checkInSeconds)) {
        for (let k = 0; k < 10; k++) {
          decide(state, t, now, opts.attentive ?? true);
          opts.extra?.(state, t, now);
        }
      }
    }
    while (!opts.checkInSeconds && clickTimer >= clickEvery) {
      clickTimer -= clickEvery;
      const before = amountTotal(state, 'regolith');
      const clicksBefore = state.stats.clicks;
      decide(state, t, now, opts.attentive ?? true);
      opts.extra?.(state, t, now);
      // Regolith that came straight from a Mine Regolith click.
      if (state.stats.clicks > clicksBefore) manualRegolith += Math.max(0, amountTotal(state, 'regolith') - before);
    }
    t = tick(state, dt, start + (state.simSeconds + dt) * 1000);
    opts.probe?.(state, t);
    if (Object.values(t.power).some((p) => p.brownout)) brownoutSeconds += dt;
    for (const base of state.bases) {
      const p = t.power[base.id];
      if (!p) continue;
      const row = (powerByBase[base.name] ??= { brownoutDay: 0, brownoutNight: 0, surplusDayKw: 0, daySamples: 0 });
      if (p.brownout) t.day ? (row.brownoutDay += dt) : (row.brownoutNight += dt);
      if (t.day && state.simSeconds > 40 * 60) {
        row.surplusDayKw += p.generationKw - p.demandKw;
        row.daySamples += 1;
      }
    }
    minOxygen = Math.min(minOxygen, state.resources.oxygen);
    if (state.domeAt !== null) {
      for (const id of ['oxygen', 'water', 'food'] as const) minLifeShare[id] = Math.min(minLifeShare[id], state.resources[id] / storageCap(state, id));
    }
    // Time each material sits on a full store (wasted production) once it has been made.
    for (const id of RESOURCE_IDS) {
      if (!(state.stats.produced[id] ?? 0)) continue;
      const full = state.bases.every((base) => amountAt(state, id, base) >= storageCap(state, id, base) - 0.5);
      if (full) capSeconds[id] = (capSeconds[id] ?? 0) + dt;
    }
    if (state.colonists > peakColonists) peakColonists = state.colonists;
    for (let k = 0; k < MILESTONES.length; k++) {
      if (milestones[k]!.at === null && MILESTONES[k]!.test(state)) milestones[k]!.at = state.simSeconds;
    }
    if (i % Math.round(300 / dt) === 0) {
      const r = state.resources;
      timeline.push({ minute: Math.round(state.simSeconds / 60), colonists: state.colonists, oxygen: r.oxygen, water: r.water, food: r.food, regolith: amountTotal(state, 'regolith'), spool: amountTotal(state, 'spool'), iron: amountTotal(state, 'iron'), morale: state.morale });
    }
  }

  opts.onFinish?.(state);
  return {
    name: opts.name ?? `${cps} clicks/s`,
    milestones,
    timeline,
    power: powerByBase,
    capSeconds,
    manualRegolith,
    builtTypes: [...state.stats.everBuilt],
    deadLogs: state.log.filter((m) => m.expired).length,
    final: {
      colonists: state.colonists,
      peakColonists: state.stats.peakColonists,
      died: state.stats.colonistsDied,
      bases: state.bases.length,
      achievements: state.achievements.length,
      researchDone: [...state.research.done],
      brownoutSeconds,
      minOxygen,
      minLifeShare,
      clicks: state.stats.clicks,
      morale: state.morale,
      plots: state.bases.map((b) => `${b.name}: ${b.buildings.map((x) => BUILDINGS[x.type].name).join(', ')}`),
    },
  };
}

const n0 = (n: number) => Math.max(0, Math.round(n)).toString();

function mmss(seconds: number | null): string {
  if (seconds === null) return 'never';
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Markdown report (Norwegian headings, English game names) for docs/SIM_REPORT.md. */
export function formatReport(r: SimResult, opts: SimOptions = {}): string {
  const lines: string[] = [];
  lines.push('# Balanseringssimulator – den første timen', '');
  lines.push(`Skriptet spiller: aktiv spiller med ${opts.clicksPerSecond ?? 3} klikk/s, svarer straks på loggen, bygger etter planen i kap. 11, forsker i rekkefølgen ${RESEARCH_ORDER.map((id) => TECHS[id].name).join(' → ')}.`);
  lines.push('Generert av `npm run sim`. Mål = tidspunkt fra «Den første timen», kap. 10.', '');
  lines.push('| Milepæl | Mål | Simulert | Avvik |', '|---|---|---|---|');
  for (const m of r.milestones) {
    const diff = m.at !== null && m.target !== undefined ? Math.round(m.at / 60 - m.target) : null;
    const flag = m.at === null ? '❌' : diff !== null && Math.abs(diff) > 5 ? '⚠️' : '✅';
    lines.push(`| ${m.label} | ${m.target !== undefined ? `~${m.target} min` : ''} | ${mmss(m.at)} | ${flag} ${diff === null ? '' : `${diff > 0 ? '+' : ''}${diff} min`} |`);
  }
  const f = r.final;
  lines.push('', '## Etter timen', '');
  lines.push(`- Kolonister: ${f.colonists} (topp ${f.peakColonists}), døde: ${f.died}`);
  lines.push(`- Baser: ${f.bases}, achievements: ${f.achievements}, trivsel: ${Math.round(f.morale)} %`);
  lines.push(`- Forskning ferdig: ${f.researchDone.map((id) => TECHS[id].name).join(', ') || 'ingen'}`);
  lines.push(`- Sekunder med brownout: ${Math.round(f.brownoutSeconds)}, laveste oksygen: ${f.minOxygen.toFixed(1)} kg, klikk: ${f.clicks}`);
  lines.push(`- Laveste nivå etter domen (andel av lageret): oksygen ${Math.round(f.minLifeShare.oxygen * 100)} %, vann ${Math.round(f.minLifeShare.water * 100)} %, mat ${Math.round(f.minLifeShare.food * 100)} %`);
  lines.push('', '## Strøm per base', '', '| Base | Brownout dag (s) | Brownout natt (s) | Snitt overskudd dag, siste 20 min |', '|---|---|---|---|');
  for (const [name, p] of Object.entries(r.power)) {
    lines.push(`| ${name} | ${Math.round(p.brownoutDay)} | ${Math.round(p.brownoutNight)} | ${p.daySamples ? (p.surplusDayKw / p.daySamples).toFixed(1) + ' kW' : '–'} |`);
  }
  lines.push('', '## Basene', '');
  for (const p of f.plots) lines.push(`- ${p}`);
  lines.push('', '## Hvert 5. minutt', '', '| Min | Kolonister | O₂ kg | Vann L | Mat kg | Regolith kg | Spools | Iron kg | Trivsel |', '|---|---|---|---|---|---|---|---|---|');
  for (const row of r.timeline) {
    lines.push(`| ${row.minute} | ${row.colonists} | ${n0(row.oxygen)} | ${n0(row.water)} | ${n0(row.food)} | ${n0(row.regolith)} | ${n0(row.spool)} | ${n0(row.iron)} | ${Math.round(row.morale)} % |`);
  }
  return lines.join('\n') + '\n';
}


// ---------- Several players, and what they tell us ----------

export const VARIANTS: SimOptions[] = [
  { name: 'Active (3 clicks/s, attentive)', clicksPerSecond: 3 },
  { name: 'Casual (1 click/s, attentive)', clicksPerSecond: 1 },
  { name: 'Mostly idle (0.3 clicks/s)', clicksPerSecond: 0.3 },
  { name: 'Idle (checks in every 5 min)', checkInSeconds: 300 },
  { name: 'Careless (3 clicks/s, never answers or repairs)', clicksPerSecond: 3, attentive: false },
  { name: 'Active, other luck (seed 7)', clicksPerSecond: 3, seed: 7 },
];

const at = (r: SimResult, id: string) => r.milestones.find((m) => m.id === id)?.at ?? null;
const min = (s: number | null) => (s === null ? 'never' : `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`);

/** Findings worth looking at, computed from the runs (logic gaps, too easy, what is required). */
export function findIssues(runs: SimResult[]): string[] {
  const out: string[] = [];
  const base = runs[0]!;
  // Waste: a store that is full for a long time means production is too generous or storage too small.
  for (const [id, sec] of Object.entries(base.capSeconds) as [ResourceId, number][]) {
    if (sec > 10 * 60) out.push(`**${RESOURCES[id].name}** står på fullt lager i ${Math.round(sec / 60)} av 60 min hos den aktive spilleren. Produksjonen er for raus eller lageret for lite.`);
  }
  // Long waits between milestones break the "next goal in 30 s – 5 min" rule.
  const times = base.milestones.filter((m) => m.at !== null).map((m) => ({ label: m.label, at: m.at! })).sort((a, b) => a.at - b.at);
  for (let i = 1; i < times.length; i++) {
    const gap = times[i]!.at - times[i - 1]!.at;
    if (gap > 6 * 60) out.push(`Lang pause: ${Math.round(gap / 60)} min fra «${times[i - 1]!.label}» til «${times[i]!.label}» (regelen er neste mål innen 5 min).`);
  }
  // Buildings nobody needs.
  const built = new Set(runs.flatMap((r) => r.builtTypes));
  const never = BUILDING_IDS.filter((id) => id !== 'escapeCapsule' && !UPGRADE_ONLY.has(id) && !built.has(id));
  if (never.length) out.push(`Aldri bygget av noen spiller: ${never.map((id) => BUILDINGS[id].name).join(', ')}. Enten trengs de ikke, eller de åpnes for sent.`);
  // Casual and idle players.
  for (const r of runs.slice(1)) {
    const dome = at(r, 'dome');
    const domeBase = at(base, 'dome');
    if (dome === null) out.push(`**${r.name}** får aldri Pressure Dome i løpet av timen.`);
    else if (domeBase !== null && dome > domeBase * 1.8) out.push(`**${r.name}** bruker ${min(dome)} på Pressure Dome (aktiv: ${min(domeBase)}). Fase 1 avhenger mye av klikking.`);
    if (r.final.died > base.final.died + 2) out.push(`**${r.name}** mister ${r.final.died} kolonister (aktiv: ${base.final.died}).`);
  }
  // Too easy: everything done long before the hour.
  const steel = at(base, 'steel');
  if (steel !== null && steel < 45 * 60) out.push(`For lett for en aktiv spiller: Steel Metallurgy starter allerede etter ${min(steel)} (mål ~60 min).`);
  const life = base.final.minLifeShare;
  const lowest = Math.min(life.oxygen, life.water, life.food);
  if (base.final.died === 0 && lowest > 0.25) out.push(`Ingen kolonister døde, og verken oksygen, vann eller mat gikk under ${Math.round(lowest * 100)} % av lageret hos den aktive spilleren. Livsgrunnlaget er ikke noen trussel etter fase 1.`);
  return out;
}

export function formatVariants(runs: SimResult[]): string {
  const ids = ['dome', 'firstColonist', 'beta', 'iron', 'ten', 'twenty', 'steel'];
  const labels = ids.map((id) => runs[0]!.milestones.find((m) => m.id === id)!.label.replace(/ \(.*\)/, ''));
  const lines = ['## Flere spillere', '', `| Spiller | ${labels.join(' | ')} | Kolonister | Døde | Ubesvarte | Brownout |`, `|---|${ids.map(() => '---').join('|')}|---|---|---|---|`];
  for (const r of runs) {
    lines.push(`| ${r.name} | ${ids.map((id) => min(at(r, id))).join(' | ')} | ${r.final.colonists} | ${r.final.died} | ${r.deadLogs} | ${Math.round(r.final.brownoutSeconds / 60)} min |`);
  }
  const base = runs[0]!;
  lines.push('', `Den aktive spilleren gravde ${Math.round(base.manualRegolith)} kg Regolith for hånd i løpet av timen.`);
  lines.push('', '## Funn (automatisk)', '');
  const issues = findIssues(runs);
  for (const i of issues) lines.push(`- ${i}`);
  if (!issues.length) lines.push('- Ingen åpenbare problemer funnet.');
  return lines.join('\n') + '\n';
}
