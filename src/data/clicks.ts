import type { ResourceAmounts } from './types';

export type ClickActionId = 'mineRegolith' | 'digIce' | 'meltIce' | 'electrolyze' | 'makeSpool' | 'siftSilica';

export interface ClickActionDef {
  id: ClickActionId;
  name: string;
  /** Consumed per click (times the batch size). */
  inputs: ResourceAmounts;
  /** Gained per click (times the yield/batch size). */
  outputs: ResourceAmounts;
  /** Which upgrade stat scales this action. */
  scaling: 'scoop' | 'batch' | 'none';
  description: string;
}

/** Source: "Planetcolonizer – Den første timen", chapter 3. Unlock rules live in core/systems/unlocks.ts. */
export const CLICK_ACTIONS: Record<ClickActionId, ClickActionDef> = {
  mineRegolith: { id: 'mineRegolith', name: 'Mine Regolith', inputs: {}, outputs: { regolith: 1 }, scaling: 'scoop', description: '+1 kg Regolith' },
  digIce: { id: 'digIce', name: 'Dig Ice', inputs: {}, outputs: { ice: 1 }, scaling: 'scoop', description: '+1 kg Ice' },
  meltIce: { id: 'meltIce', name: 'Melt Ice', inputs: { ice: 1 }, outputs: { water: 1 }, scaling: 'batch', description: '1 kg Ice → 1 L Water' },
  electrolyze: { id: 'electrolyze', name: 'Electrolyze', inputs: { water: 1 }, outputs: { oxygen: 0.9 }, scaling: 'batch', description: '1 L Water → 0.9 kg Oxygen' },
  // Balance 01.12: a use for clicks when Regolith is full, so the Glass Kilns become the limit, not the Sifters.
  siftSilica: { id: 'siftSilica', name: 'Sift Silica', inputs: { regolith: 3 }, outputs: { silica: 1 }, scaling: 'none', description: '3 kg Regolith → 1 kg Silica' },
  makeSpool: { id: 'makeSpool', name: 'Make Spool', inputs: { regolith: 25 }, outputs: {}, scaling: 'none', description: '25 kg Regolith → 1 Composite Spool in 6 s' },
};

/** Balance 01.12: 6 s instead of 8 (Spools were the bottleneck from ~10 min). */
export const SPOOL_MAKER = { seconds: 6, powerKw: 2, regolith: 25 } as const;

export type UpgradeId = 'reinforcedScoop' | 'batchMelter' | 'twinScoop' | 'fineNozzle' | 'kilnInsulation';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  cost: ResourceAmounts;
  description: string;
  /** Makes every building of this type work (and draw power) this much harder. */
  boost?: { building: import('./types').BuildingId; multiplier: number };
}

export const UPGRADES: Record<UpgradeId, UpgradeDef> = {
  reinforcedScoop: { id: 'reinforcedScoop', name: 'Reinforced Scoop', cost: { regolith: 40, spool: 1 }, description: 'Mine Regolith and Dig Ice give 2 kg per click.' },
  batchMelter: { id: 'batchMelter', name: 'Batch Melter', cost: { regolith: 60, spool: 2 }, description: 'Melt Ice and Electrolyze process 3 units per click.' },
  twinScoop: { id: 'twinScoop', name: 'Twin Scoop', cost: { regolith: 200, spool: 3 }, description: 'Mine Regolith and Dig Ice give 3 kg per click.' },
  // Replaced the Auto-Spooler (Marius, 29.11): the Spool Extruder automates spools, this makes it better.
  // Balance 01.12: a goal on the long way to the dome (unlocks with the Glassblower achievement).
  kilnInsulation: { id: 'kilnInsulation', name: 'Kiln Insulation', cost: { regolith: 400, spool: 12, glass: 60 }, boost: { building: 'glassKiln', multiplier: 1.5 }, description: 'Glass Kilns work 50 % faster (and draw 50 % more power).' },
  fineNozzle: { id: 'fineNozzle', name: 'Fine Nozzle', cost: { regolith: 150, spool: 4 }, description: 'Spool Extruders need 15 kg Regolith per Spool instead of 25.' },
};

/**
 * Autoclicker shield (Marius, 08.12, tightened 09.12): a machine's clicks stop counting.
 * - At most `maxPerSecond` clicks count within any second; faster clicks are ignored.
 * - If the last `windowClicks` clicks were spaced alike or follow a "normal" pattern, that is a
 *   warning and clicks stop working. Patterns: a repeating rhythm (200, 400, 200, 400 ms), gaps
 *   that grow by the same amount (100, 200, 300 – "1, 2, 3, 4, 5") or the same factor
 *   (20, 40, 80, 160), and cycles of up to `maxCycle` of any of those. Each further
 *   `windowClicks` such clicks while stopped is another warning.
 * - Moving the mouse does not help. Clicks work again once the last `recoverClicks` clicks have an
 *   uneven rhythm: no pattern, and gaps that spread at least `humanSpread` (standard deviation
 *   over average) around their average, without a pause longer than `pauseMs`.
 * - "Alike" means within `toleranceMs` or `toleranceShare` of each other, whichever is larger
 *   (timers in autoclickers wobble a few ms; people vary far more).
 */
export const CLICK_GUARD = {
  maxPerSecond: 12,
  /** Marius, 09.12: 15 rather than 10, to keep false alarms for steady human clickers down. */
  windowClicks: 15,
  recoverClicks: 10,
  cycleClicks: 20,
  maxCycle: 6,
  toleranceMs: 3,
  toleranceShare: 0.025,
  humanSpread: 0.06,
  pauseMs: 2000,
  /** Warned this many times in one run: its record time does not count (Marius, 09.12: 5). */
  voidRecordAfter: 5,
} as const;
