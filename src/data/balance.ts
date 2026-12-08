import type { AmenityKind } from './types';
import type { ResourceAmounts, TechId } from './types';
import { GEN_DOME_LEVELS } from './generations';

/**
 * Global balance constants. Source: "Planetcolonizer – Den første timen" and the design doc.
 * Every number here is a first draft and meant to be tuned.
 */
export const BALANCE = {
  /**
   * No plots any more (Marius, 29.11): everything is built around the dome. The only limit on a
   * base is how many colonists its Pressure Dome can house (beds from Bunk Pods / Habitat Modules).
   */
  domeCapacity: 30,
  /** The start base's dome is bigger (it also had the most room before: 26 vs 20 plots). */
  domeCapacityStartBase: 40,
  /**
   * Dome tiers (Marius, 29.11): the first dome is only the start. Level 2 is the Grand Dome.
   * Later phases add the SuperDome (tens of thousands) and beyond, on the way to 1 billion.
   */
  domeLevels: [
    { level: 1, name: 'Pressure Dome', capacity: 30, startBaseCapacity: 40 },
    {
      level: 2, name: 'Grand Dome', capacity: 1000, startBaseCapacity: 1200,
      cost: { spool: 40, regolith: 250, glass: 150, iron: 80, aluminium: 60 },
      seconds: 60, techs: ['domeEngineering', 'largeFormatPrinter'],
    },
    // Marius, 03.12: best case about ten times more colonists every hour. Each tier holds ten times
    // the one before: Grand Dome ~2 h into the run, SuperDome ~3 h, Arcology Dome ~4 h, then generations.
    {
      level: 3, name: 'SuperDome', capacity: 10_000, startBaseCapacity: 12_000,
      cost: { spool: 40, regolith: 400, glass: 1500, steel: 800, aluminium: 300 },
      seconds: 300, techs: ['superDomes'],
    },
    {
      level: 4, name: 'Arcology Dome', capacity: 100_000, startBaseCapacity: 120_000,
      cost: { spool: 40, steel: 3000, glass: 3000, aserith: 500, aluminium: 1000 },
      seconds: 900, techs: ['arcologies'],
    },
    // Generations 5–8: Hive Dome, Canopy City, Crater City, Continental Shell (src/data/generations.ts).
    ...GEN_DOME_LEVELS,
  ] as { level: number; name: string; capacity: number; startBaseCapacity: number; cost?: ResourceAmounts; seconds?: number; techs?: TechId[] }[],
  tickSeconds: 0.1,

  /** Per colonist per second (the Commander also breathes). */
  // Balance 01.12: life support was never a threat after phase 1 (oxygen never under 88 kg), so people need more.
  consumptionPerColonist: { oxygen: 0.03, water: 0.015, food: 0.007 },
  /** One colonist dies every N seconds while this resource is at 0. */
  deathIntervalSeconds: { oxygen: 20, water: 60, food: 120 },

  /**
   * Emergency Rations (Marius, 02.12): a small, dense reserve that kicks in when Food is empty, so
   * nobody starves while you fix it. Living on them is slow: everything runs at half speed and
   * manual work gives 50 %. Food buildings keep full speed, so growing more food is the way out.
   */
  rations: {
    /** kg in the capsule at the start, and the most the colony keeps without a Ration Store. */
    start: 60,
    max: 60,
    /** 1 kg of rations covers 4 kg of Food (Commander alone: ~2.4 h, 12 colonists: ~45 min). */
    useShare: 0.25,
    /** Production, research, printing and the Spool Maker run this fast while on rations. */
    slowdown: 0.5,
    /** Building categories that keep full speed on rations. */
    fullSpeedCategories: ['food'],
    /** Manual work (click actions) gives this share. */
    clickShare: 0.5,
    /** Spent rations are packed again from Food while Food is above this share of its storage. */
    refillAboveFoodShare: 0.5,
    /** kg per second for the first 60 kg of capacity; a bigger reserve packs faster in step (Ration Store). */
    refillPerSecond: 0.05,
  },

  workers: {
    /** Efficiency of a building with nobody working there. */
    baseEfficiency: 0.5,
    /**
     * Marius, 03.12 (better a little too easy than too hard): life support runs mostly on its own,
     * so keeping everyone alive does not take half the colony's workers.
     */
    baseEfficiencyByCategory: { oxygen: 0.8, water: 0.8, food: 0.8, decoration: 0 } as Partial<Record<string, number>>,
    perWorkerWithTools: 0.5,
    perWorkerWithoutTools: 0.25,
    /** The Commander counts as one tooled worker in every building on the base they stand on. */
    commanderBonus: 0.5,
    toolLifetimeSeconds: 600,
  },

  morale: {
    start: 70,
    /** Piecewise-linear morale -> production multiplier. Morale is what the colony pays in work (08.12). */
    curve: [
      // Marius, 08.12: low morale gives no bonus and no penalty, only good morale pays.
      [0, 1.0],
      [50, 1.0],
      [100, 1.2],
    ] as [number, number][],
    /**
     * Morale drifts toward a target (Marius, 08.12: like SimCity, but work instead of money).
     * Target = base + each amenity kind × its coverage (share of colonists it serves) + modifiers.
     */
    targetBase: 70,
    /** The Decorations (after 15 000 colonists) lift it the rest of the way to 100. */
    perAmenity: { canteen: 6, park: 6, clinic: 6, recHall: 6, theatre: 6 } as Record<AmenityKind, number>,
    /** Living on Emergency Rations. */
    rationsTarget: -10,
    /** How fast morale moves toward its target, points per minute (both ways). Fast enough that a brownout heals in a minute or two. */
    driftPerMinute: 4,
    onColonistDeath: -10,
    onBrownout: -5,
    /** A brownout episode ends after the grid has been fine this long; morale is hit once per episode. */
    brownoutClearSeconds: 10,
    /**
     * During a brownout the battery is left to recharge: switched-off buildings stay off until
     * it is back at this share of its capacity (or the sun covers the demand). Stops flicker.
     */
    brownoutRestartBatteryShare: 0.5,
    /** Ignoring a message hurts (Marius, 29.11): the worst choice is made for you, and morale drops. */
    onIgnoredMessage: -20,
  },

  daylight: {
    /** Phase 1 is one long day. From phase 2: */
    solSeconds: 360,
    daySeconds: 240,
    /** The first night starts this long after the Pressure Dome is done. */
    firstNightAfterDomeSeconds: 240,
    /** Phase 1's long day on the globe: the sun stands this many degrees before noon (morning light). */
    phaseOneHourAngle: -40,
  },

  afk: {
    idleSecondsBeforeAfk: 10 * 60,
    /** [AFK seconds, multiplier] – linear between points, see core/systems/afk.ts. */
    curve: [
      [0, 0.5],
      [60 * 60, 0.5],
      [90 * 60, 0.2],
      [5 * 60 * 60, 0.2],
    ] as [number, number][],
    multiplierAfterEnd: 0,
  },

  logChoiceDeadlineSeconds: 120,

  /**
   * Nothing happens to you before the first Pressure Dome (Marius, 29.11): accidents and
   * messages from Earth wait until at least this long after the dome is done.
   */
  eventsAfterDomeSeconds: 60,
  /**
   * Event times in the data are from the plan, which had the dome at about 15 min. Now phase 1
   * takes 30-60 min (Marius, 29.11), so events keep their distance to the dome instead.
   */
  planDomeSeconds: 15 * 60,

  research: { rpPerResearcher: 0.5 },

  /** Expedition cost; the trip time depends on the distance (DEPOSIT_RULES.expedition). */
  rover: { cost: { spool: 6, regolith: 50 } },
  newBaseKit: {
    cost: { spool: 15, regolith: 200, water: 30, oxygen: 20 },
    /** Materials the kit lands with, so a base without transport can start building. */
    cargo: { spool: 8, regolith: 120, glass: 20 },
  },

  upgradeDowntimeSeconds: 20,
  /** Printer Mk II: print speed multiplier and extra print slots. */
  printerMk2: { speed: 1.5, extraSlots: 1 },
  /** Renaming a base (Marius, 08.12): allowed once its Pressure Dome stands. */
  baseName: { maxLength: 24 },
  overdrive: { multiplier: 2, durationSeconds: 10, cooldownSeconds: 30 },

  /** "Buy more" choices in the build menu (Marius, 29.11). Max is added by the UI. */
  buyAmounts: [1, 5, 10, 25, 100],
  /** Build queue (Print Scheduler, Marius 08.12): different buildings per base, and how many a Max press lines up. */
  buildQueue: { maxTypes: 4, maxCount: 100, maxPress: 25 },

  alerts: {
    /** Warn when a life resource runs out within this many seconds. */
    lifeWarningSeconds: 120,
    /** Food runs out slowly and takes longer to fix, so it warns earlier (Marius, 02.12). */
    foodWarningSeconds: 300,
  },

  autosaveSeconds: 30,
} as const;
