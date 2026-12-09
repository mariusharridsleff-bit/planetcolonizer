import {
  ARRIVALS,
  BALANCE,
  REGIONS,
  BASE_SITES,
  RESOURCE_IDS,
  RESOURCES,
  START_REGION,
  TERRAFORMING_METERS,
  HISTORY,
  type AchievementId,
  type AutomationRuleId,
  type BuildingId,
  type DepositKind,
  type LogMessageDef,
  type MeteorColorId,
  type RebirthBoostId,
  type ResourceId,
  type TechId,
  type TerraformMeterId,
  type UpgradeId,
} from '../data';

/** Bump when the save format changes, and add a step in save.ts `migrate`. */
export const SAVE_VERSION = 9;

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
  /** Paused by Spare the inputs until this sim second (Process Control, 08.12). */
  pausedUntil?: number;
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
  /** Which base site in the region (0 = Site A). Several bases can share a region (Marius, 08.12). */
  site: number;
  buildings: PlacedBuilding[];
  /** Build queue (Print Scheduler): waits until it can be paid, then prints in order. */
  queue?: { type: BuildingId; count: number }[];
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
  /** Deposits this base mines (kg): how big, and how much has been taken (Marius, 03.12). */
  deposits: Partial<Record<DepositKind, Deposit>>;
  /** How many times the Rover has surveyed near this base (each survey finds less). */
  surveys?: number;
}

export interface Deposit {
  size: number;
  mined: number;
}

/** An ark from Earth that is in orbit, bringing its people down as fast as landing allows. */
export interface ArkInOrbit {
  wave: number;
  name: string;
  waiting: number;
  /**
   * Food, water and air left on board, in person-seconds (Marius, 03.12: the arks are a backlog in
   * orbit with dwindling supplies). Everyone waiting uses 1 per second; at 0 they are lost.
   */
  supplies: number;
  /** The last warning (ARRIVALS.orbitFinalWarningSeconds) has gone out; cleared if supplies recover. */
  warned?: boolean;
}

export interface ActiveLogMessage {
  id: string;
  /** Run seconds when it arrived. */
  arrivedAt: number;
  /** Seconds left to answer, or null if no choice is needed. */
  deadline: number | null;
  answered: number | null;
  expired: boolean;
  /** A message made by the engine with live numbers (ark announcements), instead of one from LOG_MESSAGES. */
  custom?: LogMessageDef;
}

export interface ActiveAccident {
  id: string;
  /** Seconds until it hits (warning phase), then seconds left of the effect. */
  warning: number;
  remaining: number;
  /** Set once the instant part of the effect has been applied. */
  hit?: boolean;
  /** What happened, for the colony log (e.g. "Solar Panel destroyed at Base Alpha"). */
  outcome?: string;
  /** Where it happened, for the pulsing marker on the planet: a base, or a region (Rover). */
  baseId?: string;
  regionId?: string;
  /** The building it hit, so a click can flash it. */
  uid?: number;
}

/** One finished run, kept over rebirths for the History panel. */
export interface PastRun {
  rebirth: number;
  /** Record-clock seconds the run lasted. */
  seconds: number;
  /** The autoclicker shield caught this run too often: its time does not count as a record. */
  recordVoid?: boolean;
  peakColonists: number;
  /** The meteor that ended it. */
  meteor: MeteorColorId | 'rainbow';
  /** Run summary (Marius, 08.12). Missing in runs from before it existed. */
  milestones?: Record<string, number>;
  died?: number;
  lostInOrbit?: number;
  /** Achievements earned in this run. */
  achievements?: string[];
  /** A few numbers for fun facts. */
  /** Numbers for the fun facts (RUN_FUN_FACTS keys). */
  facts?: Record<string, number>;
  /** The colony leader's name when the run ended (for a leaderboard later). */
  leaderName?: string;
}

/**
 * What survives the meteor (Marius, 08.12): boosts, the favourite colour and the list of runs.
 * Added without a save-version bump: older saves get the empty default from `createInitialState`.
 */
export interface Legacy {
  /** Every boost picked, in order. The same id twice stacks. */
  boosts: RebirthBoostId[];
  favoriteColor: MeteorColorId | null;
  /** The three boosts drawn for the next meteor, so a reload does not draw new ones. */
  offer: RebirthBoostId[] | null;
  runs: PastRun[];
  /** Seconds until the meteor hits once the run's goal is reached; 0 = the rebirth screen is due. */
  meteorIn: number | null;
  /** Optional colony leader name (Marius, 09.12), shown in History; asked at the first rebirth. */
  leaderName: string | null;
  /** The first-rebirth question about the leader name was answered or skipped. */
  leaderAsked?: boolean;
}

export interface Comet {
  name: string;
  /** The base whose Comet Guidance Array sent it. */
  baseId: string;
  /** Where it comes down (an empty crater). */
  lat: number;
  lon: number;
  eta: number;
  total: number;
}

export interface GameState {
  version: number;
  /** Wall-clock ms when this run started. The record clock is wall-clock based. */
  runStartedAt: number;
  /** Seconds the simulation has actually run (tab open). */
  simSeconds: number;
  phase: Phase;
  rebirths: number;
  legacy: Legacy;

  resources: Record<ResourceId, number>;
  colonists: number;
  morale: number;

  bases: Base[];
  /** The base the Commander is standing on (gets the Commander bonus). */
  currentBaseId: string;
  exploredRegions: string[];
  /** Base sites the Rover has found per explored region (1 = only Site A). Missing = 1. */
  sitesFound: Record<string, number>;
  nextUid: number;

  upgrades: UpgradeId[];
  /** Spool Maker job in the Escape Capsule: seconds left, or null if idle. */
  spoolJob: number | null;

  research: {
    done: TechId[];
    active: TechId | null;
    progressRp: number;
  };

  /**
   * The Rover: on an expedition to a region (targetRegion), or surveying near a base (surveyBaseId).
   * `total` is the whole trip time, for the progress bar.
   */
  rover: { targetRegion: string | null; remaining: number; total?: number; surveyBaseId?: string };

  /** simSeconds when the first Pressure Dome was finished (drives the day/night clock), or null. */
  domeAt: number | null;
  daylight: { wasDay: boolean; nightClean: boolean };

  /**
   * Arks from Earth (Marius, 03.12). `wave` is the number of the next ark, `nextAt` the run second
   * it arrives (null before the first dome), `size` its colonists. `announced` once Earth has told you.
   * Arrived arks wait in `orbit` while their people land (`landingCredit` = colonists ready to come down).
   */
  arrivals: {
    wave: number;
    nextAt: number | null;
    size: number;
    announced: boolean;
    /** Colonists from a deferred ark, added to the next one. */
    carry: number;
    orbit: ArkInOrbit[];
    landingCredit: number;
    /** Colonists Earth has sent so far. */
    sent?: number;
    /** The announced ark carries the last of the billion (Marius, 08.12). */
    final?: boolean;
    /** Run second when the last ark left and Earth collapsed (EARTH_COLLAPSE), if it has. */
    collapsedAt?: number;
    /** The collapse screen has been read and the favourite colour picked for this run's meteor. */
    collapseSeen?: boolean;
  };
  deathTimers: Record<'oxygen' | 'water' | 'food', number>;
  /** Emergency Rations in kg (BALANCE.rations). Eaten when Food is empty. */
  rations: number;
  /** True while the colony lives on rations: everything runs at half speed. */
  onRations: boolean;
  toolWear: number;
  /**
   * The planet meters (design doc ch. 7), in their own units (kPa, °C, %). They start at Mars today;
   * terraforming methods (phase 5) raise them, and the 3D planet follows (Marius, 08.12).
   */
  terraform: Record<TerraformMeterId, number>;
  /** Ice comets on their way to Mars (Marius, 08.12). `eta` and `total` in seconds. */
  comets: Comet[];
  /** The L1 Magnetic Shield: sections finished, and the one being assembled (seconds left / total). */
  shield: { sections: number; building: { remaining: number; total: number } | null };

  log: ActiveLogMessage[];
  firedLog: string[];
  accidents: ActiveAccident[];
  firedAccidents: string[];
  /** Run seconds when each random accident fires next. */
  accidentSchedule: Record<string, number>;
  /** Good weather (data/weather.ts): the spell running now, and run seconds when the next may come (optional: older saves lack it). */
  weather?: { id: string | null; remaining: number; nextAt: number | null };
  /** Seed for the game's own random numbers, so runs and the simulator are reproducible. */
  rng: number;

  achievements: AchievementId[];

  /**
   * Samples over time for the Statistics dashboard. `every` doubles (and old points are thinned)
   * when the arrays are full, so a long run still fits.
   */
  history: { every: number; next: number; t: number[]; series: Record<string, number[]> };

  /** Automation rules (Colony Automation research), with the player's thresholds. */
  automation: {
    rules: Partial<Record<AutomationRuleId, { on: boolean; value?: number }>>;
    timer: number;
    /** Building types the player took out of Spare the inputs (one switch per stack, Marius 08.12). */
    spareOff?: BuildingId[];
  };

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
    /** Colonists who were still on an ark when it could not wait any more. */
    colonistsLost: number;
    /** Colonists you asked Earth not to send (they stayed behind). */
    leftBehind: number;
    nightsWithoutBrownout: number;
    stormsSurvived: number;
    /** Accidents Repair Drones fixed at once (optional: older saves lack it). */
    droneRepairs?: number;
    /** Times the autoclicker shield blocked clicks this run (Marius, 08.12). */
    autoclicker?: number;
    /** Most clicks that counted within one second this run (Marius, 09.12). */
    peakCps?: number;
    meteorsSeen: number;
    faultsRepaired: number;
    peakColonists: number;
    everBuilt: BuildingId[];
    /** Record-clock second each RUN_MILESTONES moment was reached this run. */
    milestones?: Record<string, number>;
    /** Achievements already earned when this run started (so the summary shows only new ones). */
    achievementsAtStart?: string[];
    /** Ice comets sent toward Mars, and those that came down (optional: older saves lack them). */
    cometsLaunched?: number;
    cometsLanded?: number;
  };
}

export function createBase(id: string, name: string, regionId: string, site = 0): Base {
  return {
    id,
    name,
    regionId,
    site,
    buildings: [],
    batteryKj: 0,
    // The capsule (Spool Maker) is switched off last: without Spools nothing can be built at all.
    powerPriority: ['core', 'oxygen', 'water', 'food', 'housing', 'landing', 'project', 'research', 'terraform', 'decoration', 'mine', 'factory', 'storage', 'power', 'battery'],
    brownout: false,
    deposits: regionDeposits(regionId, site),
  };
}

/** The deposits a base founded at this site of the region starts with (later sites are bigger). */
export function regionDeposits(regionId: string, site = 0): Partial<Record<DepositKind, Deposit>> {
  const region = REGIONS.find((r) => r.id === regionId);
  const scale = BASE_SITES.depositScale[site] ?? 1;
  const out: Partial<Record<DepositKind, Deposit>> = {};
  for (const [kind, size] of Object.entries(region?.deposits ?? {}) as [DepositKind, number][]) out[kind] = { size: Math.round(size * scale), mined: 0 };
  return out;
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
    legacy: { boosts: [], favoriteColor: null, offer: null, runs: [], meteorIn: null, leaderName: null },
    resources,
    colonists: 0,
    morale: BALANCE.morale.start,
    bases: [],
    currentBaseId: 'alpha',
    exploredRegions: [START_REGION],
    sitesFound: {},
    nextUid: 1,
    upgrades: [],
    spoolJob: null,
    research: { done: [], active: null, progressRp: 0 },
    rover: { targetRegion: null, remaining: 0 },
    domeAt: null,
    daylight: { wasDay: true, nightClean: true },
    arrivals: { wave: 1, nextAt: null, size: ARRIVALS.firstSize, announced: false, carry: 0, orbit: [], landingCredit: 0 },
    deathTimers: { oxygen: 0, water: 0, food: 0 },
    rations: BALANCE.rations.start,
    onRations: false,
    toolWear: 0,
    terraform: Object.fromEntries(TERRAFORMING_METERS.map((m) => [m.id, m.now])) as Record<TerraformMeterId, number>,
    comets: [],
    shield: { sections: 0, building: null },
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
      colonistsLost: 0,
      leftBehind: 0,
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
