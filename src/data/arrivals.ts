/**
 * The exodus (Marius, 03.12): a huge asteroid impact set off climate disasters and Earth is
 * becoming uninhabitable. There are no space stations. Humanity flees to Mars in arks, first a
 * handful of people, then hundreds, then tens of thousands. Earth tells you ahead of time; beds,
 * landing capacity and life support have to be ready before an ark arrives.
 *
 * Pacing (Marius, 03.12): a game for many hours, not 30–40 minutes. In the best case (a good,
 * active player) the colony passes 1 000 colonists after about two hours and then grows about
 * tenfold every hour, to 1 billion after about eight. The schedule below is Earth's launch
 * capacity, i.e. that best case. A player who is behind gets smaller arks (see `readyShare`), so the
 * run takes longer instead of every ark being lost.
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
    // From the dome to about 1 000 colonists in 70 minutes (two hours into the run).
    { fromWave: 1, gapMinutes: 4, growth: 1.32 },
    // Then ten times more every hour: 10 arks an hour, each 10^(1/10) ≈ 1.26 × the one before.
    { fromWave: 19, gapMinutes: 6, growth: 1.259 },
  ] as ArkStage[],
  /**
   * Earth only fills an ark for people you can take in: at most this many times the beds that will
   * be free when it arrives (counting housing being printed and domes being expanded), and never
   * fewer than `minAdaptiveSize`. A player who is ready gets the full schedule.
   */
  readyShare: 2,
  minAdaptiveSize: 10,
  /**
   * Exodus Command's plan was to evacuate this many people (Marius, 08.12). It only ever gets one
   * billion out: Earth fills arks until the colony (on Mars and in orbit) reaches the run's goal of
   * 1 billion, and when the last of that billion leaves, Earth collapses (EARTH_COLLAPSE).
   */
  plannedEvacuation: 3_000_000_000,
  /**
   * Marius, 08.12: no more than this many people can move to Mars before it is fully terraformed.
   * Earth holds the arks back at this mark (counting everyone on Mars and in orbit) until then.
   */
  limitBeforeTerraformed: 500_000_000,
  /** What Exodus Command says the first time it holds the arks back at that limit. */
  holdText: 'Mars cannot take more people until it can hold them under an open sky. We are holding the arks on the pads until you have finished terraforming. Every day they wait costs us.',
  /** Earth announces an ark this long before it lands (at most; the first arks come sooner). */
  leadSeconds: 6 * 60,
  /** Share of the gap used as warning time when the gap is short. */
  leadShareOfGap: 0.75,
  /**
   * An ark that arrives waits in orbit, a backlog of people waiting to come down, with dwindling
   * supplies (Marius, 03.12). It brings this many seconds of food, water and air per person. Everyone
   * still on board uses them up, so the more people land, the longer the rest can wait. When they
   * run out, whoever is still on board is lost.
   */
  orbitSupplySeconds: 15 * 60,
  /** The ark sends a last warning when its supplies last this long (Marius, 08.12). */
  orbitFinalWarningSeconds: 2 * 60,
  /** Colonists per minute that can land with no landing infrastructure (small drop pods at the dome). */
  podLandingPerMinute: 3,
  /** Morale per colonist lost in orbit, and the most one ark can cost. */
  moralePerLost: -2,
  moraleLostCap: -15,
  /** Morale per colonist left behind on Earth (you said no), and the cap per ark. */
  moralePerLeftBehind: -0.5,
  moraleLeftBehindCap: -8,
} as const;


/**
 * Earth's habitability over the run (run hours → %). Shown as a clock in the Earth panel. Earth gets
 * worse slowly with time, and faster as people leave (EARTH_EXODUS_HABITABILITY); the lower of the
 * two counts. It reaches 0 % only when the last ark has left (EARTH_COLLAPSE).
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

/**
 * Habitability by how many people have left Earth (log10 of colonists sent → %): every launch site,
 * factory and farm that goes into the arks is one Earth no longer has. 10^9 is the last of the billion.
 */
export const EARTH_EXODUS_HABITABILITY: [number, number][] = [
  [0, 61],
  [2, 58],
  [3, 54],
  [4, 48],
  [5, 40],
  [6, 31],
  [7, 22],
  [8, 12],
  [9, 3],
];

/**
 * Earth's collapse (Marius, 08.12): the plan was 3 billion, but when the last of the billion leaves
 * Earth, Exodus Command sends its final transmission and habitability hits 0 %. It is shown as a big,
 * quiet screen while Earth goes dark, and tells why the end came so early: a second impactor nobody
 * had identified (the unsettling log messages, data/log.ts), so big it was not destroyed by hitting
 * Earth, and it is now on course for Mars. The screen comes when the meteor countdown starts (the
 * run's goal is reached), and the meteor is seen growing in the sky for those 2.5 minutes. The game
 * asks for your favourite colour there; the meteor comes in the colour furthest from it (the rebirth).
 * If the colony still falls short of a billion later (people lost in orbit, deaths), straggler ships
 * that nobody scheduled bring the rest, so the run's goal can always be reached.
 */
export const EARTH_COLLAPSE = {
  /** Added to the announcement of the ark that carries the last of the billion. */
  finalArkText: 'This is the last ark. There will not be another.',
  /** The log message when the last ark has left (the screen tells it in full). */
  message: {
    from: 'Exodus Command',
    text: 'The last ark has cleared orbit. The plan was three billion; we got one billion out. The relay is on batteries now.',
  },
  /** The big, quiet screen. Lines fade in one at a time. */
  screen: {
    eyebrow: 'Final transmission · Exodus Command',
    title: 'Earth falls silent',
    lines: [
      'The last ark has cleared orbit. The plan was three billion people. We got one billion out.',
      'You deserve to know why the end came so early. It was not the asteroid the world had watched for years. It was the object nobody could identify until it was too late, so big that it did not break apart when it struck us. It tore through the crust and went on.',
      'We have tracked what is left of it. It is on course for Mars.',
      'Everyone who is left of us is with you now. Look after them. There is nowhere else.',
    ],
    colorTitle: 'Before the relay goes dark',
    colorText: 'Pick your favourite colour. The meteor will come in the colour that stands furthest from it.',
  },
  /** Senders and where they come from, in turn, for straggler ships after the collapse. */
  stragglers: [
    { from: 'Unknown ship', text: 'Survivors from a shelter in the Andes, on a rocket rebuilt from three wrecks.' },
    { from: 'Unknown ship', text: 'A mining crew from Svalbard, flying a cargo hauler that was never meant to carry people.' },
    { from: 'Unknown ship', text: 'A hospital ship from the Pacific fleet, launched from a drowned spaceport.' },
    { from: 'Unknown ship', text: 'Nobody on board has said where they launched from. They only ask for beds.' },
  ],
} as const;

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
