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
 * Autoclicker shield (Marius, 08.12): no penalty, extra clicks just stop counting.
 * - At most `maxPerSecond` clicks count within any second; faster clicks are ignored.
 * - Clicks spaced almost exactly alike (only a machine does that) count less and less: once the
 *   last `window` gaps vary by less than `evenSpread` (std/mean), each such click lowers the effect
 *   by `fadePerClick`, down to 0. One uneven click gives the effect back.
 * - A gap longer than `resetGapMs` starts a fresh window, so a pause never counts as "even".
 */
export const CLICK_GUARD = {
  maxPerSecond: 15,
  window: 12,
  evenSpread: 0.04,
  fadePerClick: 0.05,
  resetGapMs: 2000,
} as const;
