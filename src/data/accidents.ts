/**
 * Mild accidents. Source: "Planetcolonizer – Den første timen", chapter 8.
 * The first of each type is always mild and comes with an on-screen hint.
 */

export type AccidentEffect =
  | { kind: 'solarMultiplier'; value: number }
  /** One running building stops until the player repairs it. */
  | { kind: 'equipmentFault'; repairCost: { spool: number } }
  /** Destroys one Solar Panel, or hits the ground and leaves Iron Ore. The first one always misses. */
  | { kind: 'microMeteor'; ironOre: number; hitPanelChance: number };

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
  hint: string;
}

/** How long an instant accident (fault, meteor) stays visible in the station log. */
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
];
