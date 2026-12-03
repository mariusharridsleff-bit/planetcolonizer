/**
 * The exodus (Marius, 03.12): a huge asteroid impact set off climate disasters and Earth is
 * becoming uninhabitable. There are no space stations. Humanity flees to Mars in arks, first a
 * handful of people, then hundreds, then tens of thousands. Earth tells you ahead of time; beds,
 * landing capacity and life support have to be ready before an ark arrives.
 *
 * Long horizon (Marius, 03.12): this is a game for many hours, not 30–40 minutes. The schedule
 * below takes Base Alpha to a few hundred colonists in the first hours, the colony to thousands
 * after 6–10 hours and tens of thousands after 12–16 hours.
 */

/** One stretch of the ark schedule: from `fromWave` on, sizes grow by `growth` per ark. */
export interface ArkStage {
  fromWave: number;
  /** Minutes from one ark landing to the next. */
  gapMinutes: number;
  growth: number;
}

export const ARRIVALS = {
  /** Ark 1 lands this long after the first Pressure Dome is done (and is announced right away). */
  firstAfterDomeSeconds: 90,
  /** Size of ark 1. Later arks: size × growth per ark (rounded). */
  firstSize: 2,
  stages: [
    { fromWave: 1, gapMinutes: 6, growth: 1.17 },
    { fromWave: 11, gapMinutes: 10, growth: 1.17 },
    { fromWave: 21, gapMinutes: 15, growth: 1.17 },
    { fromWave: 31, gapMinutes: 20, growth: 1.15 },
    { fromWave: 51, gapMinutes: 25, growth: 1.1 },
  ] as ArkStage[],
  /** Earth announces an ark this long before it lands (at most; the first arks come sooner). */
  leadSeconds: 6 * 60,
  /** Share of the gap used as warning time when the gap is short. */
  leadShareOfGap: 0.75,
  /**
   * An ark that arrives waits in orbit while its people come down. After this long it cannot wait
   * any more, and whoever is still on board is lost (Marius: if nothing is ready they die).
   */
  orbitHoldSeconds: 10 * 60,
  /** Colonists per minute that can land with no landing infrastructure (small drop pods at the dome). */
  podLandingPerMinute: 3,
  /** Morale per colonist lost in orbit, and the most one ark can cost. */
  moralePerLost: -2,
  moraleLostCap: -15,
  /** Morale per colonist left behind on Earth (you said no), and the cap per ark. */
  moralePerLeftBehind: -0.5,
  moraleLeftBehindCap: -8,
} as const;

/** Arks are named; the list repeats with a number when it runs out (Ark Ceres II…). */
export const ARK_NAMES = [
  'Ceres', 'Hesperus', 'Meridian', 'Kestrel', 'Long Haul', 'Tamsin Reye', 'Second Chance', 'Pilgrim',
  'Aurora', 'Saint Brendan', 'Halcyon', 'Northwind', 'Lantern', 'Osprey', 'Good Hope', 'Arcadia',
  'Ilse Weber', 'Kepler', 'Tern', 'Promise', 'Baobab', 'Juniper', 'Calloway', 'Last Light',
];

/**
 * Earth's habitability over the run (run hours → %). Shown as a clock in the Earth panel. Earth gets
 * worse slowly; it never reaches 0 before the meteor (rebirth) does.
 */
export const EARTH_HABITABILITY: [number, number][] = [
  [0, 61],
  [1, 58],
  [3, 52],
  [6, 44],
  [12, 32],
  [24, 18],
  [48, 6],
  [96, 1],
];

// ---------- Deposits ----------

export type DepositKind = 'regolith' | 'ice' | 'iron' | 'bauxite';

export interface DepositDef {
  id: DepositKind;
  name: string;
  /** What the mines on it make (for the UI). */
  resourceName: string;
}

export const DEPOSITS: Record<DepositKind, DepositDef> = {
  regolith: { id: 'regolith', name: 'Regolith Deposit', resourceName: 'Regolith' },
  ice: { id: 'ice', name: 'Ice Deposit', resourceName: 'Water' },
  iron: { id: 'iron', name: 'Iron Deposit', resourceName: 'Iron Ore' },
  bauxite: { id: 'bauxite', name: 'Bauxite Deposit', resourceName: 'Aluminium Ore' },
};

export const DEPOSIT_KINDS = Object.keys(DEPOSITS) as DepositKind[];

/**
 * Deposits run thin (Marius, 03.12): mines keep full speed while the top layer lasts, then slow
 * down the more is taken, and never stop completely. Sizes are in kg (water: L of melted ice).
 */
export const DEPOSIT_RULES = {
  /** Share of a deposit that is rich: mines work at full speed until this much has been taken. */
  richShare: 0.4,
  /** Speed of the mines when the whole deposit has been taken (it never ends completely). */
  floor: 0.25,
  /**
   * Survey nearby (Rover): finds a small deposit close to a base. Each survey from the same base
   * takes longer and finds less: size × sizeDecay^n, trip × tripGrowth^n.
   */
  survey: {
    tripSeconds: 75,
    tripGrowth: 1.25,
    sizeDecay: 0.8,
    cost: { spool: 4, regolith: 40 },
    /** kg found by the first survey of each kind. */
    size: { regolith: 25_000, ice: 12_000, iron: 20_000, bauxite: 12_000 } as Record<DepositKind, number>,
  },
  /** Expedition to a new region: base trip time, and seconds per degree of distance from the nearest base. */
  expedition: { baseSeconds: 60, secondsPerDegree: 2.5 },
} as const;
