import {
  BALANCE,
  RESOURCE_IDS,
  RESOURCES,
  START_REGION,
  HISTORY,
  type AchievementId,
  type AutomationRuleId,
  type BuildingId,
  type ResourceId,
  type TechId,
  type UpgradeId,
} from '../data';

/** Bump when the save format changes, and add a step in save.ts `migrate`. */
export const SAVE_VERSION = 6;

/** Phases 3-6 come later; dashboards for them already know which phase they open in. */
export type Phase = 1 | 2 | 3 | 4 | 5 | 6;

export interface PlacedBuilding {
  uid: number;
  type: BuildingId;
  /** printing -> active; upgrading pauses it; off = switched off by the player or a brownout. */
  status: 'printing' | 'active' | 'upgrading';
  /** Seconds left of printing/upgrading. */
  timer: number;
  /** Player switch. */
  enabled: boolean;
  /** Set each tick by the power system. */
  powered: boolean;
  workers: number;
  /** Overdrive boost seconds left, and cooldown. */
  boost: number;
  boostCooldown: number;
  /** Upgrade target while status === 'upgrading'. */
  upgradeTo?: BuildingId;
  /** Switched off by an automation rule (and switched on again by it). */
  autoOff?: boolean;
  /** Stopped by an Equipment Fault until repaired. */
  broken?: boolean;
  /** Seconds left of a stall (Frozen Pipe, Sand Clog). Runs again by itself. */
  stalled?: number;
  /** Spool Extruder add-on (Regolith Scraper): bought, switched on, and kg of Regolith in it. */
  extruder?: boolean;
  extruderOn?: boolean;
  extruderKg?: number;
}

export interface Base {
  id: string;
  name: string;
  regionId: string;
  buildings: PlacedBuilding[];
  /** Energy stored in this base's Battery Banks (kJ). */
  batteryKj: number;
  /** Brownout shutdown order (first = switched off LAST). */
  powerPriority: string[];
  /** Was this base in brownout last tick (for edge-triggered penalties). */
  brownout: boolean;
  /**
   * This base's own materials (Regolith, Spools, Iron…) until Inter-Base Transport is researched.
   * Life support (Oxygen, Water, Food) is always shared, and the first base uses `state.resources`.
   */
  stock?: Partial<Record<ResourceId, number>>;
  /** 1 = Pressure Dome, 2 = Grand Dome (expanded in place). */
  domeLevel?: number;
  /** Seconds left of a dome expansion (housing keeps working meanwhile). */
  domeExpanding?: number;
  /** In a brownout episode (survives short flickers at the edge of an empty battery). */
  brownoutEpisode?: boolean;
  /** Seconds the grid has been fine since the last brownout tick. */
  powerOkFor?: number;
}

export interface ActiveLogMessage {
  id: string;
  /** Run seconds when it arrived. */
  arrivedAt: number;
  /** Seconds left to answer, or null if no choice is needed. */
  deadline: number | null;
  answered: number | null;
  expired: boolean;
}

export interface ActiveAccident {
  id: string;
  /** Seconds until it hits (warning phase), then seconds left of the effect. */
  warning: number;
  remaining: number;
  /** Set once the instant part of the effect has been applied. */
  hit?: boolean;
  /** What happened, for the station log (e.g. "Solar Panel destroyed at Base Alpha"). */
  outcome?: string;
  /** Where it happened, for the pulsing marker on the planet: a base, or a region (Rover). */
  baseId?: string;
  regionId?: string;
  /** The building it hit, so a click can flash it. */
  uid?: number;
}

export interface GameState {
  version: number;
  /** Wall-clock ms when this run started. The record clock is wall-clock based. */
  runStartedAt: number;
  /** Seconds the simulation has actually run (tab open). */
  simSeconds: number;
  phase: Phase;
  rebirths: number;

  resources: Record<ResourceId, number>;
  colonists: number;
  morale: number;
  /** Morale up on the space stations (0-100). Unhappy people do not move down. */
  stationMorale: number;
  /** Seconds until "Send supplies" can be used again. */
  suppliesCooldown: number;

  bases: Base[];
  /** The base the Commander is standing on (gets the Commander bonus). */
  currentBaseId: string;
  exploredRegions: string[];
  nextUid: number;

  upgrades: UpgradeId[];
  /** Spool Maker job in the Escape Capsule: seconds left, or null if idle. */
  spoolJob: number | null;

  research: {
    done: TechId[];
    active: TechId | null;
    progressRp: number;
  };

  rover: { targetRegion: string | null; remaining: number };

  /** simSeconds when the first Pressure Dome was finished (drives the day/night clock), or null. */
  domeAt: number | null;
  daylight: { wasDay: boolean; nightClean: boolean };

  dropPods: { timer: number; penaltyPods: number; nextPodSize: number | null };
  deathTimers: Record<'oxygen' | 'water' | 'food', number>;
  /** Emergency Rations in kg (BALANCE.rations). Eaten when Food is empty. */
  rations: number;
  /** True while the colony lives on rations: everything runs at half speed. */
  onRations: boolean;
  toolWear: number;

  log: ActiveLogMessage[];
  firedLog: string[];
  accidents: ActiveAccident[];
  firedAccidents: string[];
  /** Run seconds when each random accident fires next. */
  accidentSchedule: Record<string, number>;
  /** Seed for the game's own random numbers, so runs and the simulator are reproducible. */
  rng: number;

  achievements: AchievementId[];

  /**
   * Samples over time for the Statistics dashboard. `every` doubles (and old points are thinned)
   * when the arrays are full, so a long run still fits.
   */
  history: { every: number; next: number; t: number[]; series: Record<string, number[]> };

  /** Automation rules (Colony Automation research), with the player's thresholds. */
  automation: { rules: Partial<Record<AutomationRuleId, { on: boolean; value?: number }>>; timer: number };

  /** Chapter scenes (data/scenes.ts): seen ones, and ones waiting to be shown. */
  scenes: { seen: string[]; queue: string[] };

  afk: {
    /** Wall-clock ms of the last player input. */
    lastInputAt: number;
    /** Seconds spent in the current AFK period. */
    afkSeconds: number;
  };

  stats: {
    clicks: number;
    produced: Partial<Record<ResourceId, number>>;
    colonistsArrived: number;
    colonistsDied: number;
    nightsWithoutBrownout: number;
    stormsSurvived: number;
    meteorsSeen: number;
    faultsRepaired: number;
    peakColonists: number;
    everBuilt: BuildingId[];
  };
}

export function createBase(id: string, name: string, regionId: string): Base {
  return {
    id,
    name,
    regionId,
    buildings: [],
    batteryKj: 0,
    // The capsule (Spool Maker) is switched off last: without Spools nothing can be built at all.
    powerPriority: ['core', 'oxygen', 'water', 'food', 'housing', 'project', 'research', 'mine', 'factory', 'storage', 'power', 'battery'],
    brownout: false,
  };
}

export function newBuilding(state: GameState, type: BuildingId, printing: boolean, timer = 0): PlacedBuilding {
  return {
    uid: state.nextUid++,
    type,
    status: printing ? 'printing' : 'active',
    timer,
    enabled: true,
    powered: true,
    workers: 0,
    boost: 0,
    boostCooldown: 0,
  };
}

export function createInitialState(now = Date.now()): GameState {
  const resources = Object.fromEntries(RESOURCE_IDS.map((id) => [id, RESOURCES[id].start])) as Record<ResourceId, number>;
  const state: GameState = {
    version: SAVE_VERSION,
    runStartedAt: now,
    simSeconds: 0,
    phase: 1,
    rebirths: 0,
    resources,
    colonists: 0,
    morale: BALANCE.morale.start,
    stationMorale: BALANCE.stations.startMorale,
    suppliesCooldown: 0,
    bases: [],
    currentBaseId: 'alpha',
    exploredRegions: [START_REGION],
    nextUid: 1,
    upgrades: [],
    spoolJob: null,
    research: { done: [], active: null, progressRp: 0 },
    rover: { targetRegion: null, remaining: 0 },
    domeAt: null,
    daylight: { wasDay: true, nightClean: true },
    dropPods: { timer: BALANCE.dropPods.intervalSeconds, penaltyPods: 0, nextPodSize: null },
    deathTimers: { oxygen: 0, water: 0, food: 0 },
    rations: BALANCE.rations.start,
    onRations: false,
    toolWear: 0,
    log: [],
    firedLog: [],
    accidents: [],
    firedAccidents: [],
    accidentSchedule: {},
    rng: (now ^ 0x9e3779b9) >>> 0,
    achievements: [],
    scenes: { seen: [], queue: [] },
    history: { every: HISTORY.everySeconds, next: 0, t: [], series: {} },
    automation: { rules: {}, timer: 0 },
    afk: { lastInputAt: now, afkSeconds: 0 },
    stats: {
      clicks: 0,
      produced: {},
      colonistsArrived: 0,
      colonistsDied: 0,
      nightsWithoutBrownout: 0,
      stormsSurvived: 0,
      meteorsSeen: 0,
      faultsRepaired: 0,
      peakColonists: 0,
      everBuilt: ['escapeCapsule'],
    },
  };
  const alpha = createBase('alpha', 'Base Alpha', START_REGION);
  alpha.buildings.push(newBuilding(state, 'escapeCapsule', false));
  state.bases.push(alpha);
  return state;
}
