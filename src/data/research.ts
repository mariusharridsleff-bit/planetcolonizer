import type { TechDef, TechId } from './types';

/** Source: "Planetcolonizer – Den første timen", chapter 7. */
export const TECHS: Record<TechId, TechDef> = {
  roverNavigation: { id: 'roverNavigation', name: 'Rover Navigation', costRp: 50, requires: [], description: 'Unlocks the Rover and region exploration.' },
  overdrive: { id: 'overdrive', name: 'Overdrive', costRp: 60, requires: [], description: 'Click a building for double speed for 10 s.' },
  smelting: { id: 'smelting', name: 'Smelting', costRp: 100, requires: ['roverNavigation'], description: 'Unlocks Ore Drill, Smelter, Bauxite Drill and Aluminium Refinery.' },
  toolMaking: { id: 'toolMaking', name: 'Tool Making', costRp: 150, requires: ['smelting'], description: 'Unlocks Workshop and Iron Tools.' },
  hydroponics2: { id: 'hydroponics2', name: 'Hydroponics II', costRp: 200, requires: [], description: 'Greenhouse (upgrade of Hydro Box).' },
  habitatModules: { id: 'habitatModules', name: 'Habitat Modules', costRp: 250, requires: ['smelting'], description: 'Habitat Module (upgrade of Bunk Pod).' },
  // Marius, 29.11: until this is researched, every base keeps its own materials.
  interBaseTransport: { id: 'interBaseTransport', name: 'Inter-Base Transport', costRp: 80, requires: ['roverNavigation'], description: 'Cargo shuttles link your bases: they share one store of Regolith, Spools, Iron and tools. Before this, every base keeps its own.' },
  steelMetallurgy: { id: 'steelMetallurgy', name: 'Steel Metallurgy', costRp: 500, requires: ['toolMaking'], description: 'Steel, and the start of phase 3.' },
};

export const TECH_IDS = Object.keys(TECHS) as TechId[];
