import type { ResourceAmounts } from './types';

export type ClickActionId = 'mineRegolith' | 'digIce' | 'meltIce' | 'electrolyze' | 'makeSpool';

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
  makeSpool: { id: 'makeSpool', name: 'Make Spool', inputs: { regolith: 25 }, outputs: {}, scaling: 'none', description: '25 kg Regolith → 1 Composite Spool in 8 s' },
};

export const SPOOL_MAKER = { seconds: 8, powerKw: 2, regolith: 25 } as const;

export type UpgradeId = 'reinforcedScoop' | 'batchMelter' | 'twinScoop' | 'fineNozzle';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  cost: ResourceAmounts;
  description: string;
}

export const UPGRADES: Record<UpgradeId, UpgradeDef> = {
  reinforcedScoop: { id: 'reinforcedScoop', name: 'Reinforced Scoop', cost: { regolith: 40, spool: 1 }, description: 'Mine Regolith and Dig Ice give 2 kg per click.' },
  batchMelter: { id: 'batchMelter', name: 'Batch Melter', cost: { regolith: 60, spool: 2 }, description: 'Melt Ice and Electrolyze process 3 units per click.' },
  twinScoop: { id: 'twinScoop', name: 'Twin Scoop', cost: { regolith: 200, spool: 3 }, description: 'Mine Regolith and Dig Ice give 4 kg per click.' },
  // Replaced the Auto-Spooler (Marius, 29.11): the Spool Extruder automates spools, this makes it better.
  fineNozzle: { id: 'fineNozzle', name: 'Fine Nozzle', cost: { regolith: 150, spool: 4 }, description: 'Spool Extruders need 15 kg Regolith per Spool instead of 25.' },
};
