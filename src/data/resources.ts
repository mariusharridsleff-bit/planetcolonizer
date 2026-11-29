import type { ResourceDef, ResourceId } from './types';

/** Source: "Planetcolonizer – Den første timen", chapter 2. */
export const RESOURCES: Record<ResourceId, ResourceDef> = {
  oxygen: { id: 'oxygen', name: 'Oxygen', unit: 'kg', kind: 'life', baseCap: 200, start: 30 },
  water: { id: 'water', name: 'Water', unit: 'L', kind: 'life', baseCap: 200, start: 20 },
  food: { id: 'food', name: 'Food', unit: 'kg', kind: 'life', baseCap: 100, start: 15 },
  regolith: { id: 'regolith', name: 'Regolith', unit: 'kg', kind: 'raw', baseCap: 1000, start: 0 },
  ice: { id: 'ice', name: 'Ice', unit: 'kg', kind: 'raw', baseCap: 200, start: 0 },
  spool: { id: 'spool', name: 'Composite Spool', unit: '', kind: 'filament', baseCap: 20, start: 3 },
  ironOre: { id: 'ironOre', name: 'Iron Ore', unit: 'kg', kind: 'raw', baseCap: 500, start: 0 },
  iron: { id: 'iron', name: 'Iron', unit: 'kg', kind: 'refined', baseCap: 500, start: 0 },
  ironTools: { id: 'ironTools', name: 'Iron Tools', unit: '', kind: 'tool', baseCap: 50, start: 0 },
};

export const RESOURCE_IDS = Object.keys(RESOURCES) as ResourceId[];
