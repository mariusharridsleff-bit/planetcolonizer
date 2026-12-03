import type { ResourceDef, ResourceId } from './types';

/** Source: "Planetcolonizer – Den første timen", chapter 2. */
export const RESOURCES: Record<ResourceId, ResourceDef> = {
  // Bigger starting load (Marius, 29.11): phase 1 is about building, not breathing.
  oxygen: { id: 'oxygen', name: 'Oxygen', unit: 'kg', kind: 'life', baseCap: 200, start: 90 },
  water: { id: 'water', name: 'Water', unit: 'L', kind: 'life', baseCap: 200, start: 60 },
  food: { id: 'food', name: 'Food', unit: 'kg', kind: 'life', baseCap: 100, start: 50 },
  regolith: { id: 'regolith', name: 'Regolith', unit: 'kg', kind: 'raw', baseCap: 400, start: 0 },
  ice: { id: 'ice', name: 'Ice', unit: 'kg', kind: 'raw', baseCap: 200, start: 0 },
  spool: { id: 'spool', name: 'Composite Spool', unit: '', kind: 'filament', baseCap: 40, start: 3 },
  ironOre: { id: 'ironOre', name: 'Iron Ore', unit: 'kg', kind: 'raw', baseCap: 500, start: 0 },
  iron: { id: 'iron', name: 'Iron', unit: 'kg', kind: 'refined', baseCap: 500, start: 0 },
  ironTools: { id: 'ironTools', name: 'Iron Tools', unit: '', kind: 'tool', baseCap: 50, start: 0 },
  // New materials (Marius, 29.11): the material limit replaces the plot limit.
  silica: { id: 'silica', name: 'Silica', unit: 'kg', kind: 'raw', baseCap: 300, start: 0 },
  /** The capsule carries a little glass, enough for the first Solar Panels. */
  glass: { id: 'glass', name: 'Glass', unit: 'kg', kind: 'refined', baseCap: 200, start: 20 },
  aluminiumOre: { id: 'aluminiumOre', name: 'Aluminium Ore', unit: 'kg', kind: 'raw', baseCap: 300, start: 0 },
  aluminium: { id: 'aluminium', name: 'Aluminium', unit: 'kg', kind: 'refined', baseCap: 200, start: 0 },
  // Phase 3 (the City) and phase 4 (the Metropolis), Marius 03.12: content for many hours.
  steel: { id: 'steel', name: 'Steel', unit: 'kg', kind: 'refined', baseCap: 500, start: 0 },
  /** Invented material: a ceramic-metal lattice grown from aluminium and silica. Light, hard and clear. */
  aserith: { id: 'aserith', name: 'Aserith', unit: 'kg', kind: 'refined', baseCap: 100, start: 0 },
};

export const RESOURCE_IDS = Object.keys(RESOURCES) as ResourceId[];
