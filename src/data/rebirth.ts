import type { BuildingCategory, ResourceAmounts, TechId } from './types';

/**
 * Rebirth (Marius, 28.11 and 08.12): pick your favourite colour, and a meteor in the opposite colour
 * wipes everything except you, the starting base and your boosts. Before it hits you pick one boost
 * out of three drawn at random from a big pool (BOOSTS). Boosts stack: every rebirth adds one more,
 * and picking the same boost again stacks it too. The 10th meteor is a rainbow (cosmetic only).
 */
export const REBIRTH = {
  /** How many boosts the meteor offers to pick from. */
  offerCount: 3,
  /**
   * Marius, 08.12: the meteor is not summoned by hand. It comes by itself this many seconds after the
   * run's goal is reached (1 billion colonists and Mars fully terraformed). A hard reset in Settings
   * gives no boost.
   */
  goalColonists: 1_000_000_000,
  autoDelaySeconds: 150,
  /** Rare (gold) boosts can only be drawn from this rebirth on (Marius, 08.12: not before 2 rebirths). */
  rareFromRebirths: 2,
  /** Draw weight of a rare boost against 1 for a normal one. */
  rareWeight: 0.35,
  /** This rebirth's meteor is a rainbow (the same effect, only the look). */
  rainbowAt: 10,
  /** Seconds the meteor animation runs before the new run starts. */
  meteorSeconds: 4,
} as const;

export type MeteorColorId = 'red' | 'orange' | 'yellow' | 'green' | 'cyan' | 'blue' | 'violet' | 'magenta';

export interface MeteorColorDef {
  id: MeteorColorId;
  name: string;
  hex: string;
  /** The meteor comes in the opposite colour, never the one you picked. */
  opposite: MeteorColorId;
}

export const METEOR_COLORS: Record<MeteorColorId, MeteorColorDef> = {
  red: { id: 'red', name: 'Red', hex: '#e5484d', opposite: 'cyan' },
  orange: { id: 'orange', name: 'Orange', hex: '#f08a3c', opposite: 'blue' },
  yellow: { id: 'yellow', name: 'Yellow', hex: '#f2c14e', opposite: 'violet' },
  green: { id: 'green', name: 'Green', hex: '#4cc38a', opposite: 'magenta' },
  cyan: { id: 'cyan', name: 'Cyan', hex: '#3fd0e0', opposite: 'red' },
  blue: { id: 'blue', name: 'Blue', hex: '#4a7dff', opposite: 'orange' },
  violet: { id: 'violet', name: 'Violet', hex: '#9b6bff', opposite: 'yellow' },
  magenta: { id: 'magenta', name: 'Magenta', hex: '#e05fc4', opposite: 'green' },
};
export const METEOR_COLOR_IDS = Object.keys(METEOR_COLORS) as MeteorColorId[];

/**
 * What a boost does. Multipliers stack by multiplying (two Lean Fabrication picks: ×0.9 × 0.9).
 * Below 1 means less (cost, time, use); above 1 means more.
 */
export type BoostEffect =
  /** Every building of these kinds works harder (same hook as the generation research). */
  | { kind: 'category'; categories: BuildingCategory[]; multiplier: number }
  /** All production (like morale and achievements). */
  | { kind: 'production'; multiplier: number }
  /** Price of every building. */
  | { kind: 'buildCost'; multiplier: number }
  /** How fast the printers print new buildings. */
  | { kind: 'printSpeed'; multiplier: number }
  /** Every storage cap. */
  | { kind: 'storage'; multiplier: number }
  /** Oxygen, water and food each person uses. */
  | { kind: 'consumption'; multiplier: number }
  /** Colonists on every ark from Earth. */
  | { kind: 'arkSize'; multiplier: number }
  /** How long an ark's supplies last in orbit. */
  | { kind: 'arkSupplies'; multiplier: number }
  /** Rover trip time (expeditions and surveys). */
  | { kind: 'roverTime'; multiplier: number }
  /** What manual work (click actions) gives. */
  | { kind: 'clicks'; multiplier: number }
  /** Extra resources in the capsule when the run starts (capped by storage). */
  | { kind: 'startResources'; amounts: ResourceAmounts }
  /** Research that is already done when the run starts. */
  | { kind: 'startResearch'; techs: TechId[] };

export type BoostKind = BoostEffect['kind'];

export type RebirthBoostId =
  | 'rapidInsight'
  | 'greaterArks'
  | 'leanFabrication'
  | 'hotNozzles'
  | 'deepVaults'
  | 'thriftyLungs'
  | 'supplyCache'
  | 'seasonedMiners'
  | 'forgeMasters'
  | 'sunCatchers'
  | 'greenThumb'
  | 'landingBeacons'
  | 'colonySpirit'
  | 'deepLarders'
  | 'swiftRover'
  | 'strongArms'
  | 'archivedNotes'
  // Rare (gold), from the 3rd run on
  | 'goldenAge'
  | 'exodusFleet'
  | 'masterBuilders'
  | 'quantumArchive';

export interface RebirthBoostDef {
  id: RebirthBoostId;
  name: string;
  /** One line, shown on the card. */
  description: string;
  effect: BoostEffect;
  /** How many times it can be picked over all rebirths (missing = no limit). */
  maxStacks?: number;
  /** A rare gold boost: stronger, drawn less often, and only after REBIRTH.rareFromRebirths rebirths. */
  rare?: boolean;
}

/** The pool the meteor draws from (Marius, 08.12: many ideas, three random ones to pick from). */
export const BOOSTS: Record<RebirthBoostId, RebirthBoostDef> = {
  rapidInsight: { id: 'rapidInsight', name: 'Rapid Insight', description: 'Research +25 %.', effect: { kind: 'category', categories: ['research'], multiplier: 1.25 } },
  greaterArks: { id: 'greaterArks', name: 'Greater Arks', description: 'Arks from Earth carry 20 % more colonists.', effect: { kind: 'arkSize', multiplier: 1.2 } },
  leanFabrication: { id: 'leanFabrication', name: 'Lean Fabrication', description: 'Every building costs 10 % less.', effect: { kind: 'buildCost', multiplier: 0.9 } },
  hotNozzles: { id: 'hotNozzles', name: 'Hot Nozzles', description: 'The printers print buildings 25 % faster.', effect: { kind: 'printSpeed', multiplier: 1.25 } },
  deepVaults: { id: 'deepVaults', name: 'Deep Vaults', description: 'Every storage cap +50 %.', effect: { kind: 'storage', multiplier: 1.5 } },
  thriftyLungs: { id: 'thriftyLungs', name: 'Thrifty Lungs', description: 'Colonists use 10 % less oxygen, water and food.', effect: { kind: 'consumption', multiplier: 0.9 } },
  supplyCache: {
    id: 'supplyCache', name: 'Supply Cache', description: 'Start with +20 Spools, +200 kg Regolith and +60 kg Glass.',
    effect: { kind: 'startResources', amounts: { spool: 20, regolith: 200, glass: 60 } }, maxStacks: 3,
  },
  seasonedMiners: { id: 'seasonedMiners', name: 'Seasoned Miners', description: 'Mines +20 %.', effect: { kind: 'category', categories: ['mine'], multiplier: 1.2 } },
  forgeMasters: { id: 'forgeMasters', name: 'Forge Masters', description: 'Factories +20 %.', effect: { kind: 'category', categories: ['factory'], multiplier: 1.2 } },
  sunCatchers: { id: 'sunCatchers', name: 'Sun Catchers', description: 'Power plants make 20 % more power.', effect: { kind: 'category', categories: ['power'], multiplier: 1.2 } },
  greenThumb: { id: 'greenThumb', name: 'Green Thumb', description: 'Oxygen, water and food buildings +20 %.', effect: { kind: 'category', categories: ['oxygen', 'water', 'food'], multiplier: 1.2 } },
  landingBeacons: { id: 'landingBeacons', name: 'Landing Beacons', description: 'Colonists land from orbit 25 % faster.', effect: { kind: 'category', categories: ['landing'], multiplier: 1.25 } },
  colonySpirit: { id: 'colonySpirit', name: 'Colony Spirit', description: 'All production +5 %.', effect: { kind: 'production', multiplier: 1.05 } },
  deepLarders: { id: 'deepLarders', name: 'Deep Larders', description: 'Arks waiting in orbit have supplies for 50 % longer.', effect: { kind: 'arkSupplies', multiplier: 1.5 } },
  swiftRover: { id: 'swiftRover', name: 'Swift Rover', description: 'Rover trips take 30 % less time.', effect: { kind: 'roverTime', multiplier: 0.7 } },
  strongArms: { id: 'strongArms', name: 'Strong Arms', description: 'Manual work gives 50 % more.', effect: { kind: 'clicks', multiplier: 1.5 } },
  archivedNotes: {
    id: 'archivedNotes', name: 'Archived Notes', description: 'Start with Glassmaking, Food Preservation, Bulk Storage and Energy Storage researched.',
    effect: { kind: 'startResearch', techs: ['glassmaking', 'foodPreservation', 'bulkStorage', 'energyStorage'] }, maxStacks: 1,
  },
  goldenAge: { id: 'goldenAge', name: 'Golden Age', description: 'All production +25 %.', effect: { kind: 'production', multiplier: 1.25 }, rare: true },
  exodusFleet: { id: 'exodusFleet', name: 'Exodus Fleet', description: 'Arks from Earth carry 50 % more colonists.', effect: { kind: 'arkSize', multiplier: 1.5 }, rare: true },
  masterBuilders: { id: 'masterBuilders', name: 'Master Builders', description: 'Every building costs 25 % less.', effect: { kind: 'buildCost', multiplier: 0.75 }, rare: true },
  quantumArchive: { id: 'quantumArchive', name: 'Quantum Archive', description: 'Research +60 %.', effect: { kind: 'category', categories: ['research'], multiplier: 1.6 }, rare: true },
};
export const BOOST_IDS = Object.keys(BOOSTS) as RebirthBoostId[];

/**
 * Split times shown in the run summary (Marius, 08.12): when each moment of the run was reached, on
 * the record clock. Kept per run in History after the meteor.
 */
export type MilestoneCheck =
  | { kind: 'dome' }
  | { kind: 'phase'; phase: 3 | 4 | 5 | 6 }
  | { kind: 'colonists'; count: number }
  | { kind: 'terraformed' }
  | { kind: 'earthCollapsed' };

export const RUN_MILESTONES: { id: string; name: string; check: MilestoneCheck }[] = [
  { id: 'dome', name: 'First Pressure Dome', check: { kind: 'dome' } },
  { id: 'col1k', name: '1 000 colonists', check: { kind: 'colonists', count: 1_000 } },
  { id: 'phase3', name: 'Phase 3 · The City', check: { kind: 'phase', phase: 3 } },
  { id: 'phase4', name: 'Phase 4 · The Metropolis', check: { kind: 'phase', phase: 4 } },
  { id: 'col1m', name: '1 million colonists', check: { kind: 'colonists', count: 1_000_000 } },
  { id: 'phase5', name: 'Phase 5 · Terraforming', check: { kind: 'phase', phase: 5 } },
  { id: 'col500m', name: '500 million colonists', check: { kind: 'colonists', count: 500_000_000 } },
  { id: 'terraformed', name: 'Mars terraformed', check: { kind: 'terraformed' } },
  { id: 'phase6', name: 'Phase 6 · Megacities', check: { kind: 'phase', phase: 6 } },
  { id: 'collapse', name: 'Earth fell silent', check: { kind: 'earthCollapsed' } },
  { id: 'goal', name: '1 billion colonists', check: { kind: 'colonists', count: 1_000_000_000 } },
];
