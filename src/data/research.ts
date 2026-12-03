import type { TechDef, TechId } from './types';

/** Source: "Planetcolonizer – Den første timen", chapter 7. */
export const TECHS: Record<TechId, TechDef> = {
  roverNavigation: { id: 'roverNavigation', name: 'Rover Navigation', costRp: 50, requires: [], description: 'Unlocks the Rover: survey near a base for small deposits, or explore far regions for big ones.' },
  overdrive: { id: 'overdrive', name: 'Overdrive', costRp: 60, requires: [], description: 'Click a building for double speed for 10 s.' },
  smelting: { id: 'smelting', name: 'Smelting', costRp: 100, requires: ['roverNavigation'], description: 'Unlocks Ore Drill, Smelter, Bauxite Drill and Aluminium Refinery.' },
  toolMaking: { id: 'toolMaking', name: 'Tool Making', costRp: 150, requires: ['smelting'], description: 'Unlocks Workshop and Iron Tools.' },
  hydroponics2: { id: 'hydroponics2', name: 'Hydroponics II', costRp: 200, requires: [], description: 'Greenhouse (upgrade of Hydro Box).' },
  habitatModules: { id: 'habitatModules', name: 'Habitat Modules', costRp: 250, requires: ['smelting'], description: 'Habitat Module (upgrade of Bunk Pod).' },
  // Marius, 29.11: until this is researched, every base keeps its own materials.
  interBaseTransport: { id: 'interBaseTransport', name: 'Inter-Base Transport', costRp: 80, requires: ['roverNavigation'], description: 'Cargo shuttles link your bases: they share one store of Regolith, Spools, Iron and tools. Before this, every base keeps its own.' },
  // Marius, 29.11: energy that also works at night.
  geothermal: { id: 'geothermal', name: 'Geothermal Drilling', costRp: 120, requires: ['roverNavigation'], description: 'Geothermal Tap: a heat exchanger deep in the ground. Power day and night.' },
  // Marius, 29.11: 30-40 colonists per dome is only the start.
  domeEngineering: { id: 'domeEngineering', name: 'Dome Engineering', costRp: 300, requires: ['habitatModules'], description: 'Expand a Pressure Dome into a Grand Dome that houses 200 colonists.' },
  // Printer technology (Marius, 29.11).
  printerMk2: { id: 'printerMk2', name: 'Printer Mk II', costRp: 100, requires: [], description: 'Prints 50 % faster and two buildings at a time. Unlocks the Print Bay.' },
  largeFormatPrinter: { id: 'largeFormatPrinter', name: 'Large-Format Printer', costRp: 250, requires: ['printerMk2'], description: 'Prints the big structures: the Grand Dome now, SMRs and SuperDomes later.' },
  // Data & AI branch (design doc ch. 9 and 12): simple automation rules.
  colonyAutomation: { id: 'colonyAutomation', name: 'Colony Automation', costRp: 150, requires: ['roverNavigation'], description: 'Data & AI: simple rules that run the colony for you (Priorities dashboard).' },
  // The exodus (Marius, 03.12): arks wait in orbit, and landing capacity is a bottleneck.
  landingGuidance: { id: 'landingGuidance', name: 'Landing Guidance', costRp: 120, requires: [], description: 'Landing Pad: guided landings for 15 colonists per minute instead of 3 in drop pods.' },
  orbitalLogistics: { id: 'orbitalLogistics', name: 'Orbital Logistics', costRp: 600, requires: ['landingGuidance', 'smelting'], description: 'Upgrade Landing Pads to Spaceports: 150 colonists per minute.' },
  steelMetallurgy: { id: 'steelMetallurgy', name: 'Steel Metallurgy', costRp: 500, requires: ['toolMaking'], description: 'Steel, and the start of phase 3.' },
};

export const TECH_IDS = Object.keys(TECHS) as TechId[];
