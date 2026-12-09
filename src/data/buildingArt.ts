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
  rationStore: 'ration-store',
  rationSilo: 'ration-store',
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
  landingPad: 'landing-pad',
  spaceport: 'spaceport',
  // Phase 3 and 4 (03.12). Tier 2 mines and factories reuse the drawing of the tier they replace for
  // now (drawn bigger in the scene); the new kinds of building have their own.
  steelMill: 'steel-mill',
  regolithExcavator: 'regolith-scraper',
  deepOreDrill: 'ore-drill',
  bauxiteExcavator: 'bauxite-drill',
  arcFurnace: 'smelter',
  silicaPlant: 'sifter',
  floatGlassLine: 'glass-kiln',
  aluminiumWorks: 'aluminium-refinery',
  spoolWorks: 'workshop',
  electrolysisPlant: 'electrolysis-plant',
  deepIceMine: 'ice-extractor',
  farmDome: 'farm-dome',
  habitatBlock: 'habitat-block',
  habitatSpire: 'habitat-block',
  subsurfaceCity: 'arcology-tower',
  siloComplex: 'silo-complex',
  researchInstitute: 'research-lab',
  smr: 'smr',
  aserithFoundry: 'aserith-foundry',
  atmosphereProcessor: 'electrolysis-plant',
  aquiferTap: 'ice-extractor',
  verticalFarm: 'farm-dome',
  arcologyTower: 'arcology-tower',
  fusionReactor: 'fusion-reactor',
  massDriver: 'mass-driver',
  skyhook: 'skyhook',
  // Terraforming (Marius, 08.12): their own drawings.
  greenhouseGasFactory: 'greenhouse-gas-factory',
  shieldUplink: 'shield-uplink',
  polarMelter: 'polar-melter',
  cometArray: 'comet-array',
  algaePond: 'algae-pond',
  mossGarden: 'moss-garden',
  seedForest: 'seed-forest',
  hiveTower: 'arcology-tower',
  canopyBlock: 'arcology-tower',
  craterRing: 'arcology-tower',
  shellSector: 'arcology-tower',
  canteen: 'canteen',
  park: 'park',
  clinic: 'clinic',
  recHall: 'rec-hall',
  holoTheatre: 'holo-theatre',
};

/** Drawings for things that are not buildings: add-ons, vehicles, events and links between buildings. */
export const EXTRA_ART = {
  spoolExtruder: 'spool-extruder',
  rover: 'rover',
  dropPod: 'drop-pod',
  conveyor: 'conveyor',
} as const;

/**
 * The base scene (Marius, 02.12): a side view with the dome in the middle and buildings around it.
 * Power and batteries stand behind on the left, homes, labs and storage behind on the right, the
 * Regolith and metal chains in front on the left (so their conveyors meet), life support in front on
 * the right. `order` counts outward from the dome. `scale` makes a building bigger or smaller than its row.
 */
export type SceneSlot = 'center' | 'backLeft' | 'backRight' | 'frontLeft' | 'frontRight';

export const BUILDING_SCENE: Record<BuildingId, { slot: SceneSlot; order: number; scale?: number }> = {
  domeFoundation: { slot: 'center', order: 0 },
  domeFrame: { slot: 'center', order: 0 },
  domeGlazing: { slot: 'center', order: 0 },
  pressureDome: { slot: 'center', order: 0 },
  escapeCapsule: { slot: 'frontRight', order: 0, scale: 0.95 },
  o2Generator: { slot: 'frontRight', order: 1 },
  iceExtractor: { slot: 'frontRight', order: 2 },
  hydroBox: { slot: 'frontRight', order: 3 },
  greenhouse: { slot: 'frontRight', order: 3, scale: 1.1 },
  glassKiln: { slot: 'frontLeft', order: 1 },
  sifter: { slot: 'frontLeft', order: 2 },
  regolithScraper: { slot: 'frontLeft', order: 3 },
  workshop: { slot: 'frontLeft', order: 4 },
  smelter: { slot: 'frontLeft', order: 5 },
  oreDrill: { slot: 'frontLeft', order: 6 },
  aluminiumRefinery: { slot: 'frontLeft', order: 7 },
  bauxiteDrill: { slot: 'frontLeft', order: 8 },
  solarPanel: { slot: 'backLeft', order: 1 },
  geothermalTap: { slot: 'backLeft', order: 2 },
  batteryBank: { slot: 'backLeft', order: 3 },
  batteryBank2: { slot: 'backLeft', order: 3 },
  printBay: { slot: 'backLeft', order: 4, scale: 1.2 },
  bunkPod: { slot: 'backRight', order: 1 },
  habitatModule: { slot: 'backRight', order: 1, scale: 1.1 },
  researchLab: { slot: 'backRight', order: 2 },
  storageDepot: { slot: 'backRight', order: 3, scale: 0.9 },
  rationStore: { slot: 'frontRight', order: 4, scale: 0.8 },
  rationSilo: { slot: 'frontRight', order: 4, scale: 1.2 },
  landingPad: { slot: 'backRight', order: 4 },
  spaceport: { slot: 'backRight', order: 4, scale: 1.2 },
  steelMill: { slot: 'frontLeft', order: 5, scale: 1.2 },
  regolithExcavator: { slot: 'frontLeft', order: 3, scale: 1.3 },
  deepOreDrill: { slot: 'frontLeft', order: 6, scale: 1.3 },
  bauxiteExcavator: { slot: 'frontLeft', order: 8, scale: 1.3 },
  arcFurnace: { slot: 'frontLeft', order: 5, scale: 1.3 },
  silicaPlant: { slot: 'frontLeft', order: 2, scale: 1.3 },
  floatGlassLine: { slot: 'frontLeft', order: 1, scale: 1.3 },
  aluminiumWorks: { slot: 'frontLeft', order: 7, scale: 1.3 },
  spoolWorks: { slot: 'frontLeft', order: 4, scale: 1.3 },
  aserithFoundry: { slot: 'frontLeft', order: 9, scale: 1.2 },
  electrolysisPlant: { slot: 'frontRight', order: 1, scale: 1.2 },
  atmosphereProcessor: { slot: 'frontRight', order: 1, scale: 1.5 },
  deepIceMine: { slot: 'frontRight', order: 2, scale: 1.3 },
  aquiferTap: { slot: 'frontRight', order: 2, scale: 1.5 },
  farmDome: { slot: 'frontRight', order: 3, scale: 1.2 },
  verticalFarm: { slot: 'frontRight', order: 3, scale: 1.5 },
  habitatBlock: { slot: 'backRight', order: 1, scale: 1.2 },
  habitatSpire: { slot: 'backRight', order: 1, scale: 1.3 },
  subsurfaceCity: { slot: 'backRight', order: 1, scale: 1.5 },
  arcologyTower: { slot: 'backRight', order: 1, scale: 1.4 },
  hiveTower: { slot: 'backRight', order: 1, scale: 1.5 },
  canopyBlock: { slot: 'backRight', order: 1, scale: 1.6 },
  craterRing: { slot: 'backRight', order: 1, scale: 1.7 },
  shellSector: { slot: 'backRight', order: 1, scale: 1.8 },
  researchInstitute: { slot: 'backRight', order: 2, scale: 1.3 },
  siloComplex: { slot: 'backRight', order: 3, scale: 1.1 },
  massDriver: { slot: 'backRight', order: 5, scale: 1.3 },
  skyhook: { slot: 'backRight', order: 5, scale: 1.4 },
  smr: { slot: 'backLeft', order: 2, scale: 1.1 },
  fusionReactor: { slot: 'backLeft', order: 2, scale: 1.3 },
  greenhouseGasFactory: { slot: 'frontLeft', order: 10, scale: 1.3 },
  shieldUplink: { slot: 'backLeft', order: 3, scale: 1.4 },
  polarMelter: { slot: 'frontRight', order: 5, scale: 1.3 },
  cometArray: { slot: 'backRight', order: 6, scale: 1.5 },
  algaePond: { slot: 'frontRight', order: 6, scale: 1.2 },
  mossGarden: { slot: 'frontRight', order: 6, scale: 1.3 },
  seedForest: { slot: 'frontRight', order: 6, scale: 1.5 },
  // Decorations (08.12) stand with the homes, behind on the right.
  canteen: { slot: 'backRight', order: 7, scale: 1.2 },
  park: { slot: 'backRight', order: 8, scale: 1.2 },
  clinic: { slot: 'backRight', order: 9, scale: 1.2 },
  recHall: { slot: 'backRight', order: 10, scale: 1.2 },
  holoTheatre: { slot: 'backRight', order: 11, scale: 1.2 },
};

/** Material flows drawn as conveyor belts when the two buildings stand next to each other. */
export const CONVEYOR_LINKS: [BuildingId, BuildingId][] = [
  ['regolithScraper', 'sifter'],
  ['sifter', 'glassKiln'],
  ['oreDrill', 'smelter'],
  ['smelter', 'workshop'],
  ['bauxiteDrill', 'aluminiumRefinery'],
  ['iceExtractor', 'o2Generator'],
  ['regolithExcavator', 'silicaPlant'],
  ['silicaPlant', 'floatGlassLine'],
  ['deepOreDrill', 'arcFurnace'],
  ['arcFurnace', 'steelMill'],
  ['bauxiteExcavator', 'aluminiumWorks'],
  ['deepIceMine', 'electrolysisPlant'],
];

/** Scene size in drawing units, ground lines per row and how big each row is drawn. */
export const SCENE = {
  width: 650,
  height: 180,
  /** Ground line (y) and size of the back row, the dome and the front row. */
  back: { ground: 116, scale: 0.5 },
  center: { ground: 144, scale: 1.55 },
  front: { ground: 170, scale: 0.62 },
  /** A big base is drawn smaller down to this size; past it the scene scrolls sideways instead. */
  minZoom: 0.8,
  /** Like buildings drawn side by side; more get a ×N sign (Marius, 02.12). */
  maxCopies: 5,
  /** How far each extra copy is moved, as a share of its width (they overlap a little). */
  copyStep: 0.5,
  /** Empty margin on each side of a 160-wide drawing, which neighbours may overlap. */
  sideMargin: 22,
  /** Space between two groups. */
  gap: 6,
} as const;

/**
 * Small building icons on the planet itself (Marius, 08.12, from the asset proposal). Each base gets
 * one icon per kind of building, in a small honeycomb under the base marker (its label sits above).
 * The columns keep the scene's sides: power and the Regolith chain on the left, life support and homes
 * on the right. The icon is assets/icons/buildings/icon-<drawing name>.svg in the category colour.
 * Distances are in planet radii (the planet has radius 1).
 */
export const PLANET_ICONS = {
  /** From the base marker down to the first row. */
  top: 0.05,
  /** Distance between neighbouring icons. */
  spacing: 0.038,
  /** The rows bend up at the ends like a smile, hugging the base. */
  curve: 0.8,
  /** Icon size when the camera is 0.6 above the surface (the base zoom). */
  size: 0.026,
  /** Further out the icons grow a little so they stay readable, closer in they shrink (share of size). */
  minScale: 0.6,
  maxScale: 1.3,
  /** Left to right, like the base scene. */
  slotOrder: ['backLeft', 'frontLeft', 'frontRight', 'backRight'] as SceneSlot[],
  /** Icons fade in below this camera distance (the region zoom starts at 3.2) and are full at the second. */
  fadeFrom: 3.3,
  fadeTo: 2.7,
} as const;

/**
 * Base name labels on the planet (Marius, 09.12): with 20+ bases they piled on top of each other.
 * Zoomed out to the whole planet, only the base you are at keeps its label once there are more than
 * `orbitAllUpTo` bases; zoomed in, every label shows, but one that would cover another is left out
 * (the base you are at always wins). Click a marker or zoom in to see the rest.
 */
export const PLANET_LABELS = {
  orbitAllUpTo: 4,
  /** Extra room (px) kept around each label when checking for overlap. */
  gap: 4,
} as const;
