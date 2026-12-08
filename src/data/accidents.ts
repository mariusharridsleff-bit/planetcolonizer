/**
 * Mild accidents. Source: "Planetcolonizer – Den første timen", chapter 8.
 * The first of each type is always mild and comes with an on-screen hint.
 */

export type AccidentEffect =
  | { kind: 'solarMultiplier'; value: number }
  /** One running building stops until the player repairs it. */
  | { kind: 'equipmentFault'; repairCost: { spool: number } }
  /** Destroys one Solar Panel, or hits the ground and leaves Iron Ore. The first one always misses. */
  | { kind: 'microMeteor'; ironOre: number; hitPanelChance: number }
  /** One running building of these categories (or types) stalls for a while, no repair needed. */
  | { kind: 'stall'; categories: string[]; types?: string[]; seconds: number }
  /** Lose a share of a shared resource (at least `min`). */
  | { kind: 'leak'; resource: 'oxygen' | 'water' | 'food'; share: number; min: number }
  /** The Rover's trip takes longer. */
  | { kind: 'roverDelay'; seconds: number }
  /** The Spool Maker's current job is lost (the Regolith comes back). */
  | { kind: 'spoolJam' };

/** An accident only happens when it has something to hit. */
export type AccidentCondition = 'night' | 'colonists' | 'roverOut' | 'spoolJob';

export interface AccidentDef {
  id: string;
  name: string;
  /** Fixed run time in seconds, or null when the event is random. */
  firstAtSeconds: number | null;
  /** Random events: earliest run time and minimum gap. */
  random?: { fromSeconds: number; minGapSeconds: number };
  warningSeconds: number;
  /** How long the effect lasts. Instant events (0) stay in the log for `ACCIDENT_NOTICE_SECONDS`. */
  durationSeconds: number;
  effect: AccidentEffect;
  /** Wait (and try again a little later) until this is true. */
  condition?: AccidentCondition;
  /** Late accidents (Marius, 08.12) wait for this phase. */
  minPhase?: 3 | 4;
  /** Dust storms show on the globe (Marius, 08.12): over the region of the base you were at when it began, or the whole planet. */
  area?: 'region' | 'planet';
  hint: string;
}

/** How long an instant accident (fault, meteor) stays visible in the colony log. */
export const ACCIDENT_NOTICE_SECONDS = 20;

export const ACCIDENTS: AccidentDef[] = [
  {
    id: 'dustGust', name: 'Dust Gust', firstAtSeconds: 8 * 60, warningSeconds: 10, durationSeconds: 30,
    effect: { kind: 'solarMultiplier', value: 0.5 },
    hint: 'Dust on the panels. Solar output is halved for 30 s. Dig by hand meanwhile.',
  },
  {
    id: 'solarStorm', name: 'Solar Storm', firstAtSeconds: 30 * 60, warningSeconds: 60, durationSeconds: 45,
    effect: { kind: 'solarMultiplier', value: 0 },
    hint: 'Solar panels go offline for 45 s. Charge your Battery Bank and switch off low-priority buildings.',
  },
  {
    id: 'equipmentFault', name: 'Equipment Fault', firstAtSeconds: null,
    random: { fromSeconds: 10 * 60, minGapSeconds: 8 * 60 }, warningSeconds: 0, durationSeconds: 0,
    effect: { kind: 'equipmentFault', repairCost: { spool: 1 } },
    hint: 'A building has stopped. Click Repair (1 Spool).',
  },
  {
    id: 'microMeteor', name: 'Micro Meteor', firstAtSeconds: 40 * 60, warningSeconds: 15, durationSeconds: 0,
    effect: { kind: 'microMeteor', ironOre: 40, hitPanelChance: 0.5 },
    hint: 'A micro meteor is incoming. If it hits a Solar Panel, print a new one.',
  },
  // ---- More mild setbacks (Marius, 29.11). All random, none before the first dome. ----
  {
    id: 'frozenPipe', name: 'Frozen Pipe', firstAtSeconds: null, condition: 'night',
    random: { fromSeconds: 12 * 60, minGapSeconds: 9 * 60 }, warningSeconds: 0, durationSeconds: 0,
    effect: { kind: 'stall', categories: ['water', 'oxygen'], seconds: 40 },
    hint: 'The night froze a pipe. The building thaws by itself in 40 s.',
  },
  {
    id: 'sealLeak', name: 'Seal Leak', firstAtSeconds: null, condition: 'colonists',
    random: { fromSeconds: 14 * 60, minGapSeconds: 10 * 60 }, warningSeconds: 0, durationSeconds: 0,
    effect: { kind: 'leak', resource: 'oxygen', share: 0.08, min: 3 },
    hint: 'A dome seal leaked. Some Oxygen is gone, so keep a reserve.',
  },
  {
    id: 'sandClog', name: 'Sand Clog', firstAtSeconds: null,
    random: { fromSeconds: 16 * 60, minGapSeconds: 8 * 60 }, warningSeconds: 0, durationSeconds: 0,
    effect: { kind: 'stall', categories: ['mine'], types: ['sifter'], seconds: 30 },
    hint: 'Fine dust clogged a machine. It clears itself in 30 s.',
  },
  {
    id: 'roverStuck', name: 'Rover Stuck', firstAtSeconds: null, condition: 'roverOut',
    random: { fromSeconds: 15 * 60, minGapSeconds: 6 * 60 }, warningSeconds: 0, durationSeconds: 0,
    effect: { kind: 'roverDelay', seconds: 40 },
    hint: 'The Rover is stuck in soft sand. The trip takes 40 s longer.',
  },
  {
    id: 'spoolJam', name: 'Spool Jam', firstAtSeconds: null, condition: 'spoolJob',
    random: { fromSeconds: 12 * 60, minGapSeconds: 7 * 60 }, warningSeconds: 0, durationSeconds: 0,
    effect: { kind: 'spoolJam' },
    hint: 'The Spool Maker jammed and lost the Spool it was making. The Regolith is back in storage.',
  },
  // ---- Late game (Marius, 08.12): more kinds of trouble in the City and the Metropolis, still mild. ----
  {
    id: 'dustStorm', name: 'Dust Storm', firstAtSeconds: null, minPhase: 3, area: 'region',
    random: { fromSeconds: 0, minGapSeconds: 25 * 60 }, warningSeconds: 60, durationSeconds: 5 * 60,
    effect: { kind: 'solarMultiplier', value: 0.6 },
    hint: 'A regional dust storm. Solar output is down 40 % for 5 min. Geothermal and reactors keep running.',
  },
  {
    id: 'mineCollapse', name: 'Tunnel Collapse', firstAtSeconds: null, minPhase: 3,
    random: { fromSeconds: 0, minGapSeconds: 15 * 60 }, warningSeconds: 0, durationSeconds: 0,
    effect: { kind: 'stall', categories: ['mine'], seconds: 90 },
    hint: 'A mine tunnel caved in. Nobody was hurt; the crew shores it up and the mine is back in 90 s.',
  },
  {
    id: 'reactorScram', name: 'Reactor Scram', firstAtSeconds: null, minPhase: 3,
    random: { fromSeconds: 0, minGapSeconds: 20 * 60 }, warningSeconds: 0, durationSeconds: 0,
    effect: { kind: 'stall', categories: [], types: ['smr', 'fusionReactor', 'geothermalTap'], seconds: 60 },
    hint: 'A sensor tripped the safety system and a power plant shut down. It restarts by itself in 60 s.',
  },
  {
    id: 'domeBreach', name: 'Dome Breach', firstAtSeconds: null, minPhase: 3, condition: 'colonists',
    random: { fromSeconds: 0, minGapSeconds: 20 * 60 }, warningSeconds: 0, durationSeconds: 0,
    effect: { kind: 'leak', resource: 'oxygen', share: 0.04, min: 10 },
    hint: 'A panel cracked in a dome. Crews sealed it fast, but some Oxygen escaped.',
  },
  {
    id: 'globalDustStorm', name: 'Global Dust Storm', firstAtSeconds: null, minPhase: 4, area: 'planet',
    random: { fromSeconds: 0, minGapSeconds: 45 * 60 }, warningSeconds: 2 * 60, durationSeconds: 10 * 60,
    effect: { kind: 'solarMultiplier', value: 0.5 },
    hint: 'Dust covers the whole planet. Solar output is halved for 10 min. Fusion and reactors keep running.',
  },
  {
    id: 'coolantLeak', name: 'Coolant Leak', firstAtSeconds: null, minPhase: 4, condition: 'colonists',
    random: { fromSeconds: 0, minGapSeconds: 25 * 60 }, warningSeconds: 0, durationSeconds: 0,
    effect: { kind: 'leak', resource: 'water', share: 0.05, min: 20 },
    hint: 'A cooling loop sprang a leak. Some Water boiled off before the valves closed.',
  },
];
