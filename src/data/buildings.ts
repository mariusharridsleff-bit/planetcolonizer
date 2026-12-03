import type { BuildingDef, BuildingId } from './types';

/**
 * Source: "Planetcolonizer – Den første timen", chapter 4.
 * Production numbers are per second at 100 % efficiency (one worker, or the Commander).
 * printSeconds are first guesses inside the 10–30 s range from the plan.
 * No plots (Marius, 29.11): buildings stand outside, around the base's Pressure Dome. The only
 * limit on a base is how many colonists its dome can house (BALANCE.domeCapacity). Materials are
 * the limit instead: every extra building of a type costs more (costGrowth, design doc ch. 10).
 */
export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  escapeCapsule: {
    id: 'escapeCapsule', name: 'Escape Capsule', category: 'core', cost: {},
    powerKw: 3, workerSlots: 0, printSeconds: 0, unlock: { kind: 'never' }, unique: true,
    description: 'Your landing capsule. Holds a 3D printer, a Spool Maker and a small power plant.',
  },

  // ---- Phase 1: Survival ----
  solarPanel: {
    id: 'solarPanel', name: 'Solar Panel', category: 'power',
    costGrowth: 1.15, cost: { spool: 1, regolith: 20, glass: 4 }, powerKw: 3, solar: true, workerSlots: 0, printSeconds: 10,
    unlock: { kind: 'start' }, description: '+3 kW in daylight.',
  },
  regolithScraper: {
    id: 'regolithScraper', name: 'Regolith Scraper', category: 'mine',
    costGrowth: 1.12, cost: { spool: 3, regolith: 40 }, powerKw: -1, outputs: { regolith: 0.6 }, workerSlots: 2,
    printSeconds: 15, deposit: 'regolith', unlock: { kind: 'built', building: 'solarPanel' },
    description: 'Scrapes regolith from the surface (0.6 kg/s). Mine T1.',
  },
  iceExtractor: {
    id: 'iceExtractor', name: 'Ice Extractor', category: 'water',
    costGrowth: 1.12, cost: { spool: 3, regolith: 60 }, powerKw: -2, outputs: { water: 0.3 }, workerSlots: 2,
    printSeconds: 15, deposit: 'ice', unlock: { kind: 'built', building: 'solarPanel' },
    description: 'Digs and melts ice into drinking water. Water T1.',
  },
  o2Generator: {
    id: 'o2Generator', name: 'O₂ Generator', category: 'oxygen',
    costGrowth: 1.12, cost: { spool: 2, regolith: 40 }, powerKw: -2, inputs: { water: 0.2 }, outputs: { oxygen: 0.18 },
    workerSlots: 2, printSeconds: 15, unlock: { kind: 'built', building: 'solarPanel' },
    description: 'Splits water into oxygen. Oxygen T1.',
  },
  hydroBox: {
    id: 'hydroBox', name: 'Hydro Box', category: 'food',
    costGrowth: 1.12, cost: { spool: 2, regolith: 30, water: 20 }, powerKw: -1, inputs: { water: 0.03 },
    // Balance 02.12: 0.02 kg/s fed under 3 people with two workers, so food ran out right after the dome.
    outputs: { food: 0.04 }, workerSlots: 2, printSeconds: 15, upgradesTo: 'greenhouse',
    unlock: { kind: 'built', building: 'iceExtractor' }, description: 'Grows food from water. Food T1.',
  },
  // Balance 01.12: the dome is built in four stages, so the long wait for Glass has goals in between.
  // Each stage is upgraded in place; the price of a stage is the difference to the one before.
  // Glazing costs more Glass than one base can store (260 kg in one go), so a Storage Depot comes first.
  domeFoundation: {
    id: 'domeFoundation', name: 'Dome Foundation', category: 'project',
    cost: { spool: 10, regolith: 200 }, powerKw: 0, workerSlots: 0,
    printSeconds: 20, unique: true, upgradesTo: 'domeFrame', unlock: { kind: 'built', building: 'o2Generator' },
    description: 'Stage 1 of 4 of the Pressure Dome: a sealed ring in the regolith.',
  },
  domeFrame: {
    id: 'domeFrame', name: 'Dome Frame', category: 'project',
    cost: { spool: 25, regolith: 400, glass: 100 }, powerKw: 0, workerSlots: 0,
    printSeconds: 20, unique: true, upgradesTo: 'domeGlazing', unlock: { kind: 'built', building: 'domeFoundation' },
    description: 'Stage 2 of 4 of the Pressure Dome: the frame and the first panes.',
  },
  domeGlazing: {
    id: 'domeGlazing', name: 'Dome Glazing', category: 'project',
    cost: { spool: 35, regolith: 450, glass: 360 }, powerKw: 0, workerSlots: 0,
    printSeconds: 20, unique: true, upgradesTo: 'pressureDome', unlock: { kind: 'built', building: 'domeFrame' },
    description: 'Stage 3 of 4 of the Pressure Dome: every pane in place.',
  },
  pressureDome: {
    id: 'pressureDome', name: 'Pressure Dome', category: 'project',
    cost: { spool: 45, regolith: 550, glass: 600, water: 80, oxygen: 50 }, powerKw: -1, workerSlots: 0,
    printSeconds: 30, unique: true, unlock: { kind: 'built', building: 'domeGlazing' },
    description: 'Stage 4 of 4: sealed and filled with air. Lets colonists live here. Completes phase 1.',
  },

  // ---- Phase 2: Outpost ----
  bunkPod: {
    id: 'bunkPod', name: 'Bunk Pod', category: 'housing',
    costGrowth: 1.15, cost: { spool: 2, regolith: 50 }, powerKw: -0.5, beds: 4, workerSlots: 0, printSeconds: 10,
    upgradesTo: 'habitatModule', unlock: { kind: 'built', building: 'pressureDome' },
    description: '4 beds. Housing T1.',
  },
  batteryBank: {
    id: 'batteryBank', name: 'Battery Bank', category: 'battery',
    costGrowth: 1.1, cost: { spool: 4, regolith: 80 }, powerKw: 0, batteryKj: 2400, workerSlots: 0, printSeconds: 15, upgradesTo: 'batteryBank2',
    // Balance 01.12: a small goal before the dome brings the first night.
    unlock: { kind: 'built', building: 'domeFrame' }, description: 'Stores 2 400 kJ (10 kW for 4 minutes).',
  },
  researchLab: {
    id: 'researchLab', name: 'Research Lab', category: 'research',
    costGrowth: 1.07, cost: { spool: 5, regolith: 100 }, powerKw: -3, rpPerWorker: 0.5, workerSlots: 4, printSeconds: 20,
    unlock: { kind: 'built', building: 'pressureDome' }, description: '0.5 RP/s per researcher, up to 4.',
  },
  storageDepot: {
    id: 'storageDepot', name: 'Storage Depot', category: 'storage',
    costGrowth: 1.25, cost: { spool: 3, regolith: 120, glass: 10 }, powerKw: 0, storageBonus: 300, workerSlots: 0, printSeconds: 10,
    // Balance 01.12: needed in phase 1, the Pressure Dome costs more than one base can store.
    unlock: { kind: 'built', building: 'glassKiln' }, description: '+300 to every storage cap on this base.',
  },
  oreDrill: {
    id: 'oreDrill', name: 'Ore Drill', category: 'mine',
    costGrowth: 1.1, cost: { spool: 4, regolith: 60 }, powerKw: -2, outputs: { ironOre: 0.5 }, workerSlots: 2,
    printSeconds: 20, deposit: 'iron', unlock: { kind: 'research', tech: 'smelting' },
    description: 'Drills iron ore from an Iron Deposit. Mine T1.',
  },
  smelter: {
    id: 'smelter', name: 'Smelter', category: 'factory',
    costGrowth: 1.07, cost: { spool: 8, regolith: 150 }, powerKw: -3, inputs: { ironOre: 0.5 }, outputs: { iron: 0.25 },
    workerSlots: 2, printSeconds: 25, unlock: { kind: 'research', tech: 'smelting' },
    description: 'Smelts iron ore into iron. Factory T1.',
  },
  workshop: {
    id: 'workshop', name: 'Workshop', category: 'factory',
    costGrowth: 1.07, cost: { spool: 8, iron: 30 }, powerKw: -2, inputs: { iron: 5 / 12 }, outputs: { ironTools: 1 / 12 },
    workerSlots: 2, printSeconds: 25, unlock: { kind: 'research', tech: 'toolMaking' },
    description: 'Turns 5 kg iron into Iron Tools every 12 s. Factory T1.',
  },
  greenhouse: {
    id: 'greenhouse', name: 'Greenhouse', category: 'food',
    cost: { spool: 5, iron: 20, glass: 30, water: 40 }, powerKw: -2, inputs: { water: 0.06 }, outputs: { food: 0.08 },
    workerSlots: 2, printSeconds: 20, unlock: { kind: 'research', tech: 'hydroponics2' },
    description: 'Upgrade of Hydro Box. Food T2.',
  },
  habitatModule: {
    id: 'habitatModule', name: 'Habitat Module', category: 'housing',
    cost: { spool: 6, iron: 40, aluminium: 30, regolith: 100 }, powerKw: -2, beds: 25, workerSlots: 0, printSeconds: 20,
    unlock: { kind: 'research', tech: 'habitatModules' }, description: 'Upgrade of Bunk Pod. 25 beds. Housing T2.',
  },
  // ---- Energy beyond the sun (Marius, 29.11): Solar -> Geothermal -> SMR -> fusion (later phases) ----
  geothermalTap: {
    id: 'geothermalTap', name: 'Geothermal Tap', category: 'power',
    costGrowth: 1.15, cost: { spool: 6, regolith: 150, glass: 30 }, powerKw: 4, workerSlots: 0, printSeconds: 30,
    unlock: { kind: 'research', tech: 'geothermal' },
    description: '+4 kW day and night from a heat exchanger in the ground.',
  },

  // ---- Printer technology (Marius, 29.11) ----
  printBay: {
    id: 'printBay', name: 'Print Bay', category: 'factory',
    costGrowth: 1.5, cost: { spool: 10, regolith: 150, glass: 30 }, powerKw: -2, workerSlots: 0, printSeconds: 30,
    unlock: { kind: 'research', tech: 'printerMk2' },
    description: 'One more 3D printer on this base: one more building printed at the same time.',
  },

  // ---- Landing (Marius, 03.12): arks from Earth wait in orbit until their people can come down ----
  landingPad: {
    id: 'landingPad', name: 'Landing Pad', category: 'landing',
    costGrowth: 1.2, cost: { spool: 8, regolith: 250, glass: 40 }, powerKw: -1, landingPerMinute: 15, workerSlots: 0, printSeconds: 30,
    upgradesTo: 'spaceport', unlock: { kind: 'research', tech: 'landingGuidance' },
    description: 'A sintered pad with guidance beacons: 15 colonists per minute can land from an ark in orbit.',
  },
  spaceport: {
    id: 'spaceport', name: 'Spaceport', category: 'landing',
    cost: { spool: 40, regolith: 900, glass: 200, iron: 150, aluminium: 100 }, powerKw: -4, landingPerMinute: 150, workerSlots: 0, printSeconds: 60,
    unlock: { kind: 'research', tech: 'orbitalLogistics' },
    description: 'Upgrade of Landing Pad. Shuttles, cranes and a terminal: 150 colonists per minute.',
  },

  // ---- New materials (Marius, 29.11) ----
  sifter: {
    id: 'sifter', name: 'Sifter', category: 'factory',
    costGrowth: 1.12, cost: { spool: 3, regolith: 50 }, powerKw: -1, inputs: { regolith: 0.6 }, outputs: { silica: 0.2 },
    workerSlots: 2, printSeconds: 15, unlock: { kind: 'built', building: 'solarPanel' },
    description: 'Sifts Silica out of Regolith (3 kg Regolith → 1 kg Silica).',
  },
  glassKiln: {
    id: 'glassKiln', name: 'Glass Kiln', category: 'factory',
    costGrowth: 1.12, cost: { spool: 4, regolith: 80 }, powerKw: -2, inputs: { silica: 0.2 }, outputs: { glass: 0.1 },
    workerSlots: 2, printSeconds: 20, unlock: { kind: 'built', building: 'sifter' },
    description: 'Melts Silica into Glass (0.1 kg/s) for Solar Panels, domes and Greenhouses.',
  },
  bauxiteDrill: {
    id: 'bauxiteDrill', name: 'Bauxite Drill', category: 'mine',
    costGrowth: 1.10, cost: { spool: 4, regolith: 60, glass: 10 }, powerKw: -2, outputs: { aluminiumOre: 0.4 }, workerSlots: 2,
    printSeconds: 20, deposit: 'bauxite', unlock: { kind: 'research', tech: 'smelting' },
    description: 'Drills aluminium ore from a Bauxite Deposit.',
  },
  aluminiumRefinery: {
    id: 'aluminiumRefinery', name: 'Aluminium Refinery', category: 'factory',
    costGrowth: 1.07, cost: { spool: 8, regolith: 120, glass: 20 }, powerKw: -4, inputs: { aluminiumOre: 0.4 }, outputs: { aluminium: 0.2 },
    workerSlots: 2, printSeconds: 25, unlock: { kind: 'research', tech: 'smelting' },
    description: 'Turns aluminium ore into Aluminium for Battery Bank II and Habitat Modules. Needs a lot of power.',
  },

  // Marius, 29.11: the upgrade costs 2 × a Battery Bank (the difference between the tiers).
  batteryBank2: {
    id: 'batteryBank2', name: 'Battery Bank II', category: 'battery',
    cost: { spool: 12, regolith: 240, aluminium: 25 }, powerKw: 0, batteryKj: 6000, workerSlots: 0, printSeconds: 20,
    unlock: { kind: 'built', building: 'batteryBank' }, description: 'Upgrade of Battery Bank. Stores 6 000 kJ.',
  },
};

export const BUILDING_IDS = Object.keys(BUILDINGS) as BuildingId[];

/** Buildings that are reached by upgrading another building, not by building from scratch. */
export const UPGRADE_ONLY: ReadonlySet<BuildingId> = new Set(
  BUILDING_IDS.flatMap((id) => (BUILDINGS[id].upgradesTo ? [BUILDINGS[id].upgradesTo!] : [])),
);
