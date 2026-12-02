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
      level: 2, name: 'Grand Dome', capacity: 200, startBaseCapacity: 250,
      cost: { spool: 40, regolith: 400, glass: 200, iron: 80, aluminium: 60 },
      seconds: 60,
    },
  ],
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
    /** kg in the capsule at the start, and the most the colony keeps. */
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
    refillPerSecond: 0.05,
  },

  workers: {
    /** Efficiency of a building with nobody working there. */
    baseEfficiency: 0.5,
    perWorkerWithTools: 0.5,
    perWorkerWithoutTools: 0.25,
    /** The Commander counts as one tooled worker in every building on the base they stand on. */
    commanderBonus: 0.5,
    toolLifetimeSeconds: 600,
  },

  morale: {
    start: 70,
    /** Piecewise-linear morale -> production multiplier. */
    curve: [
      [0, 0.8],
      [50, 1.0],
      [100, 1.1],
    ] as [number, number][],
    foodSurplusPerMinute: 1,
    freeBedsPerMinute: 0.5,
    onColonistDeath: -10,
    onBrownout: -5,
    /** A brownout episode ends after the grid has been fine this long; morale is hit once per episode. */
    brownoutClearSeconds: 10,
    /**
     * During a brownout the battery is left to recharge: switched-off buildings stay off until
     * it is back at this share of its capacity (or the sun covers the demand). Stops flicker.
     */
    brownoutRestartBatteryShare: 0.5,
    /** Ignoring the stations hurts (Marius, 29.11): morale, and the next pods come late and half empty. */
    onIgnoredMessage: -20,
  },

  /**
   * Morale on the space stations (Marius, 29.11): unhappy people do not move down to Mars.
   * It drifts down as Earth gets worse; helping the stations raises it.
   */
  stations: {
    startMorale: 60,
    /**
     * Per minute from phase 2 (after the first dome). Marius, 29.11: 1 %/min. Turn this down if
     * keeping the stations happy takes too much of the player's attention.
     */
    decayPerMinute: 1,
    /** Below this, no drop pods come at all. */
    noPodsBelow: 30,
    /** At or above this, every drop pod carries one extra colonist. */
    bonusColonistAt: 75,
    onIgnoredMessage: -15,
    /** "Send supplies" from phase 2: what it costs, what it gives, and how often. */
    supplies: { cost: { food: 15, water: 20 }, morale: 6, cooldownSeconds: 60 },
  },

  dropPods: {
    /** At 60 % station morale. Happier stations send pods more often (×(1.6 − morale)). */
    intervalSeconds: 90,
    colonistsPerPod: 2,
    minFreeBeds: 2,
    /** A pod only comes if life support lasts at least this long (or is rising). */
    minReserveSeconds: 300,
    /** After an ignored message, this many pods only carry one colonist. */
    penaltyPods: 3,
    /** After an ignored message the next drop pod is delayed by this long. */
    ignoredDelaySeconds: 180,
  },

  daylight: {
    /** Phase 1 is one long day. From phase 2: */
    solSeconds: 360,
    daySeconds: 240,
    /** The first night starts this long after the Pressure Dome is done. */
    firstNightAfterDomeSeconds: 240,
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
   * station messages wait until at least this long after the dome is done.
   */
  eventsAfterDomeSeconds: 60,
  /**
   * Event times in the data are from the plan, which had the dome at about 15 min. Now phase 1
   * takes 30-60 min (Marius, 29.11), so events keep their distance to the dome instead.
   */
  planDomeSeconds: 15 * 60,

  research: { rpPerResearcher: 0.5 },

  rover: { tripSeconds: 90, cost: { spool: 6, regolith: 50 } },
  newBaseKit: {
    cost: { spool: 15, regolith: 200, water: 30, oxygen: 20 },
    /** Materials the kit lands with, so a base without transport can start building. */
    cargo: { spool: 8, regolith: 120, glass: 20 },
  },

  upgradeDowntimeSeconds: 20,
  /** Printer Mk II: print speed multiplier and extra print slots. */
  printerMk2: { speed: 1.5, extraSlots: 1 },
  overdrive: { multiplier: 2, durationSeconds: 10, cooldownSeconds: 30 },

  achievementBonusEach: 0.01,

  /** "Buy more" choices in the build menu (Marius, 29.11). Max is added by the UI. */
  buyAmounts: [1, 5, 10, 25, 100, 500],

  alerts: {
    /** Warn when a life resource runs out within this many seconds. */
    lifeWarningSeconds: 120,
    /** Food runs out slowly and takes longer to fix, so it warns earlier (Marius, 02.12). */
    foodWarningSeconds: 300,
  },

  autosaveSeconds: 15,
} as const;
