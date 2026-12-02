import type { BuildingId } from './types';

/**
 * Which drawing each building uses (Marius, 02.12: flat 2D side views, see the asset proposal
 * https://claude.ai/artifact/XiXgk4VGhQj2GF2c2yeEG3). The name is the file
 * assets/buildings/building-<name>.svg. Upgrades get their own drawing; the four dome stages too.
 */
export const BUILDING_ART: Record<BuildingId, string> = {
  escapeCapsule: 'escape-capsule',
  solarPanel: 'solar-panel',
  regolithScraper: 'regolith-scraper',
  iceExtractor: 'ice-extractor',
  o2Generator: 'o2-generator',
  hydroBox: 'hydro-box',
  domeFoundation: 'dome-foundation',
  domeFrame: 'dome-frame',
  domeGlazing: 'dome-glazing',
  pressureDome: 'pressure-dome',
  bunkPod: 'bunk-pod',
  batteryBank: 'battery-bank',
  researchLab: 'research-lab',
  storageDepot: 'storage-depot',
  oreDrill: 'ore-drill',
  smelter: 'smelter',
  workshop: 'workshop',
  greenhouse: 'greenhouse',
  habitatModule: 'habitat-module',
  geothermalTap: 'geothermal-tap',
  printBay: 'print-bay',
  sifter: 'sifter',
  glassKiln: 'glass-kiln',
  bauxiteDrill: 'bauxite-drill',
  aluminiumRefinery: 'aluminium-refinery',
  batteryBank2: 'battery-bank-2',
};

/** Drawings for things that are not buildings: add-ons, vehicles, events and links between buildings. */
export const EXTRA_ART = {
  spoolExtruder: 'spool-extruder',
  rover: 'rover',
  dropPod: 'drop-pod',
  conveyor: 'conveyor',
} as const;
