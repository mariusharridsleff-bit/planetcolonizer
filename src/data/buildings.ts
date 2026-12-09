import type { BuildingCategory, BuildingDef, BuildingId } from './types';
import { GEN_HOUSING } from './generations';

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
    costGrowth: 1.12, cost: { spool: 1, regolith: 20, glass: 4 }, powerKw: 3, solar: true, workerSlots: 0, printSeconds: 10,
    unlock: { kind: 'start' }, description: '+3 kW in daylight.',
  },
  regolithScraper: {
    id: 'regolithScraper', name: 'Regolith Scraper', category: 'mine',
    costGrowth: 1.12, cost: { spool: 3, regolith: 40 }, powerKw: -1, outputs: { regolith: 0.8 }, workerSlots: 2,
    printSeconds: 15, deposit: 'regolith', unlock: { kind: 'built', building: 'solarPanel' },
    description: 'Scrapes regolith from the surface (0.8 kg/s). Mine T1.',
  },
  iceExtractor: {
    id: 'iceExtractor', name: 'Ice Extractor', category: 'water',
    costGrowth: 1.12, cost: { spool: 3, regolith: 60 }, powerKw: -2, outputs: { water: 0.3 }, workerSlots: 2,
    printSeconds: 15, deposit: 'ice', unlock: { kind: 'start' },
    description: 'Digs and melts ice into drinking water. Water T1.',
  },
  o2Generator: {
    id: 'o2Generator', name: 'O₂ Generator', category: 'oxygen',
    costGrowth: 1.12, cost: { spool: 2, regolith: 40 }, powerKw: -2, inputs: { water: 0.12 }, outputs: { oxygen: 0.18 },
    workerSlots: 2, printSeconds: 15, unlock: { kind: 'start' },
    description: 'Splits water into oxygen. Oxygen T1.',
  },
  hydroBox: {
    id: 'hydroBox', name: 'Hydro Box', category: 'food',
    costGrowth: 1.12, cost: { spool: 2, regolith: 30, water: 20 }, powerKw: -1, inputs: { water: 0.03 },
    // Balance 02.12: 0.02 kg/s fed under 3 people with two workers, so food ran out right after the dome.
    outputs: { food: 0.04 }, workerSlots: 2, printSeconds: 15, upgradesTo: 'greenhouse',
    unlock: { kind: 'start' }, description: 'Grows food from water. Food T1.',
  },
  // Balance 01.12: the dome is built in four stages, so the long wait for Glass has goals in between.
  // Each stage is upgraded in place; the price of a stage is the difference to the one before.
  // Glazing costs more Glass than one base can store (260 kg in one go), so a Storage Depot comes first.
  domeFoundation: {
    id: 'domeFoundation', name: 'Dome Foundation', category: 'project',
    cost: { spool: 10, regolith: 200 }, powerKw: 0, workerSlots: 0,
    printSeconds: 20, unique: true, upgradesTo: 'domeFrame', unlock: { kind: 'start' },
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
    // Marius, 08.12: unlocked by research (Energy Storage) in phase 1.
    unlock: { kind: 'research', tech: 'energyStorage' }, description: 'Stores 2 400 kJ (10 kW for 4 minutes).',
  },
  researchLab: {
    id: 'researchLab', name: 'Research Lab', category: 'research',
    costGrowth: 1.07, cost: { spool: 5, regolith: 100 }, powerKw: -3, rpPerWorker: 0.5, workerSlots: 4, printSeconds: 20, upgradesTo: 'researchInstitute',
    unlock: { kind: 'built', building: 'regolithScraper' }, description: '0.5 RP/s per researcher, up to 4.',
  },
  storageDepot: {
    id: 'storageDepot', name: 'Storage Depot', category: 'storage',
    costGrowth: 1.25, cost: { spool: 3, regolith: 120, glass: 10 }, powerKw: 0, storageBonus: 300, workerSlots: 0, printSeconds: 10,
    // Balance 01.12: needed in phase 1, the Pressure Dome costs more than one base can store.
    unlock: { kind: 'research', tech: 'bulkStorage' }, description: '+300 to every storage cap on this base.',
  },
  // Marius, 08.12: a way to keep more Emergency Rations. Cheap at first, but each one costs 35 % more.
  rationStore: {
    id: 'rationStore', name: 'Ration Store', category: 'storage',
    costGrowth: 1.35, cost: { spool: 2, regolith: 80, glass: 8 }, powerKw: 0, rationsBonus: 60, workerSlots: 0, printSeconds: 10,
    unlock: { kind: 'research', tech: 'foodPreservation' },
    description: 'Sealed racks for 60 kg more Emergency Rations. Packed from spare Food like the rest.',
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
    cost: { spool: 6, iron: 40, aluminium: 30, regolith: 100 }, powerKw: -2, beds: 50, workerSlots: 0, printSeconds: 20,
    upgradesTo: 'habitatBlock', unlock: { kind: 'research', tech: 'habitatModules' }, description: 'Upgrade of Bunk Pod. 50 beds. Housing T2.',
  },
  // ---- Energy beyond the sun (Marius, 29.11): Solar -> Geothermal -> SMR -> fusion (later phases) ----
  geothermalTap: {
    id: 'geothermalTap', name: 'Geothermal Tap', category: 'power',
    // Balance 03.12 (long run): at +15 % each, power was the wall at about 50 colonists.
    costGrowth: 1.08, cost: { spool: 6, regolith: 150 }, powerKw: 4, workerSlots: 0, printSeconds: 30,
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

  // ---- Phase 3, the City (Marius, 03.12: Alpha grows to thousands before new bases) ----
  // Steel opens the big buildings. Each tier makes 5-10× more than the one before, so a base of
  // thousands needs tens of buildings, not hundreds (cost growth stays bearable).
  steelMill: {
    id: 'steelMill', name: 'Steel Mill', category: 'factory',
    costGrowth: 1.08, cost: { spool: 10, iron: 60, regolith: 200, glass: 20 }, powerKw: -6,
    inputs: { iron: 0.5, regolith: 0.3 }, outputs: { steel: 0.25 }, workerSlots: 3, printSeconds: 30,
    unlock: { kind: 'research', tech: 'steelMetallurgy' },
    description: 'Iron and carbon from the regolith become Steel (0.25 kg/s). The start of the City.',
  },
  regolithExcavator: {
    id: 'regolithExcavator', name: 'Regolith Excavator', category: 'mine',
    costGrowth: 1.08, cost: { spool: 10, steel: 30, regolith: 150 }, powerKw: -6, outputs: { regolith: 5 }, workerSlots: 3,
    printSeconds: 30, deposit: 'regolith', unlock: { kind: 'research', tech: 'heavyIndustry' },
    description: 'A bucket-wheel excavator: 5 kg/s of regolith. Mine T2.',
  },
  deepOreDrill: {
    id: 'deepOreDrill', name: 'Deep Ore Drill', category: 'mine',
    costGrowth: 1.08, cost: { spool: 10, steel: 40, regolith: 150 }, powerKw: -8, outputs: { ironOre: 4 }, workerSlots: 3,
    printSeconds: 30, deposit: 'iron', unlock: { kind: 'research', tech: 'heavyIndustry' },
    description: 'Drills deep into an Iron Deposit: 4 kg/s of iron ore. Mine T2.',
  },
  bauxiteExcavator: {
    id: 'bauxiteExcavator', name: 'Bauxite Excavator', category: 'mine',
    costGrowth: 1.08, cost: { spool: 10, steel: 40, regolith: 150 }, powerKw: -8, outputs: { aluminiumOre: 3 }, workerSlots: 3,
    printSeconds: 30, deposit: 'bauxite', unlock: { kind: 'research', tech: 'heavyIndustry' },
    description: 'Strip-mines a Bauxite Deposit: 3 kg/s of aluminium ore. Mine T2.',
  },
  arcFurnace: {
    id: 'arcFurnace', name: 'Arc Furnace', category: 'factory',
    costGrowth: 1.08, cost: { spool: 12, steel: 50, glass: 20 }, powerKw: -15, inputs: { ironOre: 4 }, outputs: { iron: 2 },
    workerSlots: 3, printSeconds: 30, unlock: { kind: 'research', tech: 'heavyIndustry' },
    description: 'Melts iron ore with an electric arc: 2 kg/s of iron. Factory T2.',
  },
  silicaPlant: {
    id: 'silicaPlant', name: 'Silica Plant', category: 'factory',
    costGrowth: 1.08, cost: { spool: 10, steel: 30, regolith: 150 }, powerKw: -6, inputs: { regolith: 6 }, outputs: { silica: 2 },
    workerSlots: 3, printSeconds: 30, unlock: { kind: 'research', tech: 'heavyIndustry' },
    description: 'Washes and sorts regolith: 2 kg/s of Silica. Factory T2.',
  },
  floatGlassLine: {
    id: 'floatGlassLine', name: 'Float Glass Line', category: 'factory',
    costGrowth: 1.08, cost: { spool: 12, steel: 40, regolith: 200 }, powerKw: -12, inputs: { silica: 2 }, outputs: { glass: 1 },
    workerSlots: 3, printSeconds: 30, unlock: { kind: 'research', tech: 'heavyIndustry' },
    description: 'Molten glass floated on a tin bath: 1 kg/s of Glass. Factory T2.',
  },
  aluminiumWorks: {
    id: 'aluminiumWorks', name: 'Aluminium Works', category: 'factory',
    costGrowth: 1.08, cost: { spool: 12, steel: 50, glass: 30 }, powerKw: -25, inputs: { aluminiumOre: 3 }, outputs: { aluminium: 1.5 },
    workerSlots: 3, printSeconds: 30, unlock: { kind: 'research', tech: 'heavyIndustry' },
    description: 'A line of electrolysis cells: 1.5 kg/s of Aluminium. Needs a lot of power. Factory T2.',
  },
  spoolWorks: {
    id: 'spoolWorks', name: 'Spool Works', category: 'factory',
    costGrowth: 1.08, cost: { spool: 10, steel: 40, regolith: 200 }, powerKw: -8, inputs: { regolith: 5 }, outputs: { spool: 0.4 },
    workerSlots: 3, printSeconds: 30, unlock: { kind: 'research', tech: 'heavyIndustry' },
    description: 'A row of extruders fed straight from the regolith piles: 0.4 Composite Spools per second.',
  },
  electrolysisPlant: {
    id: 'electrolysisPlant', name: 'Electrolysis Plant', category: 'oxygen',
    costGrowth: 1.08, cost: { spool: 10, steel: 40, aluminium: 20, glass: 20 }, powerKw: -15, inputs: { water: 2.2 }, outputs: { oxygen: 2 },
    workerSlots: 3, printSeconds: 30, unlock: { kind: 'research', tech: 'advancedLifeSupport' },
    description: 'Splits water into oxygen at scale: 2 kg/s, enough for about 65 people. Oxygen T2.',
  },
  deepIceMine: {
    id: 'deepIceMine', name: 'Deep Ice Mine', category: 'water',
    costGrowth: 1.08, cost: { spool: 10, steel: 40, regolith: 200 }, powerKw: -10, outputs: { water: 3 }, workerSlots: 3,
    printSeconds: 30, deposit: 'ice', unlock: { kind: 'research', tech: 'advancedLifeSupport' },
    description: 'Mines and melts buried ice: 3 L/s of water. Water T2.',
  },
  farmDome: {
    id: 'farmDome', name: 'Farm Dome', category: 'food',
    costGrowth: 1.08, cost: { spool: 10, steel: 30, glass: 100, water: 100 }, powerKw: -6, inputs: { water: 0.5 }, outputs: { food: 0.8 },
    workerSlots: 4, printSeconds: 30, unlock: { kind: 'research', tech: 'agriDomes' },
    description: 'A glass dome of fields under grow lights: 0.8 kg/s of food, enough for about 110 people. Food T3.',
  },
  habitatBlock: {
    id: 'habitatBlock', name: 'Habitat Block', category: 'housing',
    costGrowth: 1.06, cost: { spool: 15, steel: 60, glass: 80, regolith: 200 }, powerKw: -4, beds: 500, workerSlots: 0, printSeconds: 40,
    buildable: true, upgradesTo: 'habitatSpire', unlock: { kind: 'research', tech: 'highDensityHousing' },
    description: '500 beds in a steel-framed block, built under the dome. Housing T3. A full dome can rebuild its Habitat Modules into Blocks.',
  },
  // Marius, 08.12: a housing step at 4 000 for the SuperDome, between the Habitat Block and the Arcology Tower.
  habitatSpire: {
    id: 'habitatSpire', name: 'Habitat Spire', category: 'housing',
    costGrowth: 1.06, cost: { spool: 20, steel: 200, glass: 150, aluminium: 60, regolith: 300 }, powerKw: -15, beds: 4000, workerSlots: 0, printSeconds: 80,
    buildable: true, upgradesTo: 'arcologyTower', unlock: { kind: 'research', tech: 'habitatSpires' },
    description: 'A slender steel spire of stacked apartments under the dome: 4 000 beds. Habitat Blocks can be rebuilt into Spires.',
  },
  siloComplex: {
    id: 'siloComplex', name: 'Silo Complex', category: 'storage',
    costGrowth: 1.2, cost: { spool: 10, steel: 80, regolith: 300 }, powerKw: -1, storageBonus: 3000, workerSlots: 0, printSeconds: 40,
    unlock: { kind: 'research', tech: 'industrialLogistics' },
    description: '+3 000 to every storage cap on this base.',
  },
  // Marius, 08.12: Emergency Rations for a big colony.
  rationSilo: {
    id: 'rationSilo', name: 'Ration Silo', category: 'storage',
    costGrowth: 1.3, cost: { spool: 8, steel: 60, regolith: 300 }, powerKw: -1, rationsBonus: 1000, workerSlots: 0, printSeconds: 30,
    unlock: { kind: 'research', tech: 'agriDomes' },
    description: 'A chilled silo for 1 000 kg more Emergency Rations. Packed from spare Food.',
  },
  researchInstitute: {
    id: 'researchInstitute', name: 'Research Institute', category: 'research',
    cost: { spool: 20, steel: 60, glass: 60, regolith: 200 }, powerKw: -8, rpPerWorker: 1.5, workerSlots: 8, printSeconds: 40,
    unlock: { kind: 'research', tech: 'advancedResearch' },
    description: 'Upgrade of Research Lab. 1.5 RP/s per researcher, up to 8.',
  },
  smr: {
    id: 'smr', name: 'Small Modular Reactor', category: 'power',
    costGrowth: 1.15, cost: { spool: 20, steel: 120, aluminium: 60, glass: 40 }, powerKw: 150, workerSlots: 0, printSeconds: 60,
    unlock: { kind: 'research', tech: 'fission' },
    description: '+150 kW day and night from a sealed fission core.',
  },

  // ---- Phase 4, the Metropolis (Aserith): tens of thousands per base ----
  aserithFoundry: {
    id: 'aserithFoundry', name: 'Aserith Foundry', category: 'factory',
    costGrowth: 1.1, cost: { spool: 20, steel: 150, aluminium: 100, glass: 100 }, powerKw: -40, inputs: { aluminium: 0.4, silica: 0.6 }, outputs: { aserith: 0.1 },
    workerSlots: 4, printSeconds: 60, unlock: { kind: 'research', tech: 'aserithSynthesis' },
    description: 'Grows Aserith, a light ceramic-metal lattice, from aluminium and silica (0.1 kg/s). The start of the Metropolis.',
  },
  atmosphereProcessor: {
    id: 'atmosphereProcessor', name: 'Atmosphere Processor', category: 'oxygen',
    costGrowth: 1.08, cost: { spool: 20, steel: 150, aserith: 20, glass: 60 }, powerKw: -80, outputs: { oxygen: 20 }, workerSlots: 4,
    printSeconds: 60, unlock: { kind: 'research', tech: 'planetaryLifeSupport' },
    description: 'Pulls oxygen out of the CO₂ air of Mars: 20 kg/s, no water needed. Oxygen T3.',
  },
  aquiferTap: {
    id: 'aquiferTap', name: 'Aquifer Tap', category: 'water',
    costGrowth: 1.08, cost: { spool: 20, steel: 150, aserith: 20, regolith: 300 }, powerKw: -50, outputs: { water: 25 }, workerSlots: 4,
    printSeconds: 60, unlock: { kind: 'research', tech: 'planetaryLifeSupport' },
    description: 'Drills kilometres down to a brine aquifer and cleans it: 25 L/s. Water T3.',
  },
  verticalFarm: {
    id: 'verticalFarm', name: 'Vertical Farm', category: 'food',
    costGrowth: 1.08, cost: { spool: 20, steel: 120, aserith: 15, glass: 150 }, powerKw: -50, inputs: { water: 4 }, outputs: { food: 8 },
    workerSlots: 6, printSeconds: 60, unlock: { kind: 'research', tech: 'planetaryLifeSupport' },
    description: 'Thirty floors of crops: 8 kg/s of food, enough for over a thousand people. Food T4.',
  },
  arcologyTower: {
    id: 'arcologyTower', name: 'Arcology Tower', category: 'housing',
    costGrowth: 1.06, cost: { spool: 30, steel: 400, aserith: 40, glass: 200 }, powerKw: -25, beds: 5000, workerSlots: 0, printSeconds: 120,
    buildable: true, upgradesTo: 'hiveTower', unlock: { kind: 'research', tech: 'arcologies' },
    description: 'A city in one tower: 5 000 beds, shops, schools and parks. Housing T4. Habitat Spires can be rebuilt into towers.',
  },
  // Marius, 08.12: a housing step at 100 000, between the Hive Tower and the Canopy Block.
  subsurfaceCity: {
    id: 'subsurfaceCity', name: 'Subsurface City', category: 'housing',
    costGrowth: 1.06, cost: { spool: 30, steel: 400, aserith: 100, glass: 200 }, powerKw: -300, beds: 100_000, workerSlots: 0, printSeconds: 240,
    buildable: true, upgradesTo: 'canopyBlock', unlock: { kind: 'research', tech: 'subsurfaceCities' },
    description: 'Lava tubes under the base sealed and lit as one city, safe from radiation: 100 000 beds. Hive Towers can be rebuilt into cities.',
  },
  fusionReactor: {
    id: 'fusionReactor', name: 'Fusion Reactor', category: 'power',
    costGrowth: 1.2, cost: { spool: 40, steel: 400, aserith: 60, aluminium: 200 }, powerKw: 2000, workerSlots: 0, printSeconds: 180,
    unlock: { kind: 'research', tech: 'fusion' },
    description: '+2 000 kW from a compact fusion torus, enough for a whole city.',
  },
  // Marius, 08.12: landing tier 3, between the Spaceport and the Skyhook, so arks of thousands can come down.
  massDriver: {
    id: 'massDriver', name: 'Mass Driver Terminal', category: 'landing',
    costGrowth: 1.25, cost: { spool: 30, steel: 300, aluminium: 150, glass: 100, regolith: 400 }, powerKw: -30, landingPerMinute: 1250, orbitResupply: 1000, workerSlots: 0, printSeconds: 120,
    unlock: { kind: 'research', tech: 'massDriverTech' },
    description: 'A magnetic launch track kilometres long. It fires fuel, food and air up to the arks in orbit (keeps 1 000 people on board supplied, so they can wait much longer), and its sleds catch the landers coming down: 1 250 colonists per minute. Landing T3.',
  },
  skyhook: {
    id: 'skyhook', name: 'Skyhook Terminal', category: 'landing',
    costGrowth: 1.3, cost: { spool: 40, steel: 400, aserith: 80, aluminium: 200 }, powerKw: -60, landingPerMinute: 2500, workerSlots: 0, printSeconds: 180,
    unlock: { kind: 'research', tech: 'skyhookTech' },
    description: 'A rotating tether catches shuttles from orbit: 2 500 colonists per minute.',
  },

  // ---- Phase 5, Terraforming (Marius, 08.12). Rates are per hour at full speed; see TERRAFORM. ----
  greenhouseGasFactory: {
    id: 'greenhouseGasFactory', name: 'Greenhouse Gas Factory', category: 'terraform',
    costGrowth: 1.25, cost: { spool: 40, steel: 500, aserith: 100, aluminium: 200 }, powerKw: -2_000, inputs: { regolith: 200 },
    terraform: { pressure: 2.5, temperature: 2.5 }, workerSlots: 0, printSeconds: 240, unlock: { kind: 'research', tech: 'greenhouseGases' },
    description: 'Bakes fluorine gases out of Regolith and vents them: thicker, warmer air. +2.5 kPa and +2.5 °C per hour.',
  },
  shieldUplink: {
    id: 'shieldUplink', name: 'L1 Shield Uplink', category: 'terraform', unique: true,
    cost: { spool: 40, steel: 500, aserith: 100, aluminium: 200 }, powerKw: -20_000, shieldUplink: true,
    workerSlots: 0, printSeconds: 600, unlock: { kind: 'research', tech: 'magneticShield' },
    description: 'Ground control and power beaming for the L1 Magnetic Shield: from here you launch and assemble the shield in orbit, one section at a time. One per base.',
  },
  polarMelter: {
    id: 'polarMelter', name: 'Polar Melter', category: 'terraform',
    costGrowth: 1.25, cost: { spool: 40, steel: 500, aserith: 100, glass: 200 }, powerKw: -5_000,
    terraform: { water: 0.6, pressure: 0.5 }, terraformNeeds: { temperature: -45 }, workerSlots: 0, printSeconds: 240, unlock: { kind: 'research', tech: 'polarMelting' },
    description: 'Mirrors and heaters on the polar caps: the ice melts into lakes and frees trapped CO₂. +0.6 % water and +0.5 kPa per hour. Needs the planet warmer than −45 °C.',
  },
  cometArray: {
    id: 'cometArray', name: 'Comet Guidance Array', category: 'terraform', unique: true,
    cost: { spool: 40, steel: 500, aserith: 100, aluminium: 200 }, powerKw: -10_000, cometLauncher: true,
    workerSlots: 0, printSeconds: 600, unlock: { kind: 'research', tech: 'cometCapture' },
    description: 'Lasers and tugs steer ice comets from the outer system onto Mars. Launch one at a time from here; each brings a lake of water, some air and warmth. One per base.',
  },
  algaePond: {
    id: 'algaePond', name: 'Algae Pond', category: 'terraform',
    costGrowth: 1.2, cost: { spool: 30, steel: 300, aserith: 60, glass: 200 }, powerKw: -500, inputs: { water: 100 },
    terraform: { biosphere: 2, oxygen: 0.1 }, terraformNeeds: { water: 1, temperature: -45 }, workerSlots: 0, printSeconds: 180, unlock: { kind: 'research', tech: 'ecopoiesis' },
    description: 'Seeds the first meltwater with hardy algae. +2 % biosphere and +0.1 % oxygen per hour. Needs 1 % surface water and −45 °C.',
  },
  mossGarden: {
    id: 'mossGarden', name: 'Moss Garden', category: 'terraform',
    costGrowth: 1.25, cost: { spool: 40, steel: 400, aserith: 80, glass: 200 }, powerKw: -1_500, inputs: { water: 300 },
    terraform: { biosphere: 6, oxygen: 0.8 }, terraformNeeds: { pressure: 12, temperature: -30, water: 3 }, workerSlots: 0, printSeconds: 240, unlock: { kind: 'research', tech: 'mossGardens' },
    description: 'Spreads mosses and lichens over the lowlands. +6 % biosphere and +0.8 % oxygen per hour. Needs 12 kPa, −30 °C and 3 % surface water.',
  },
  seedForest: {
    id: 'seedForest', name: 'Seed Forest', category: 'terraform',
    costGrowth: 1.3, cost: { spool: 40, steel: 500, aserith: 100, glass: 200 }, powerKw: -5_000, inputs: { water: 1_000 },
    terraform: { biosphere: 10, oxygen: 3 }, terraformNeeds: { pressure: 25, oxygen: 1, temperature: -15, water: 6 }, workerSlots: 0, printSeconds: 300, unlock: { kind: 'research', tech: 'seedForests' },
    description: 'Plants whole forests from orbit-dropped seed pods. +10 % biosphere and +3 % oxygen per hour. Needs 25 kPa, 1 % oxygen, −15 °C and 6 % surface water.',
  },

  // ---- New materials (Marius, 29.11) ----
  sifter: {
    id: 'sifter', name: 'Sifter', category: 'factory',
    costGrowth: 1.12, cost: { spool: 3, regolith: 50 }, powerKw: -1, inputs: { regolith: 0.4 }, outputs: { silica: 0.2 },
    workerSlots: 2, printSeconds: 15, unlock: { kind: 'research', tech: 'glassmaking' },
    description: 'Sifts Silica out of Regolith (2 kg Regolith → 1 kg Silica).',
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
  // ---- Decorations (Marius, 08.12): morale like SimCity, but paid in work instead of money. ----
  // Printed from the Decorations menu (side menu, under Research) once the colony has had 15 000
  // colonists; none of them is needed before. They need colonists on staff to do anything, and every
  // one there is a worker not making Oxygen or Steel. Serves = colonists covered at 100 % (two
  // workers with tools). Habitation research of each generation makes them serve ×5 (Marius, 09.12).
  canteen: {
    id: 'canteen', name: 'Canteen', category: 'decoration', amenity: 'canteen', serves: 5000,
    costGrowth: 1.06, cost: { spool: 12, steel: 150, glass: 100, regolith: 300 }, powerKw: -15, workerSlots: 2, printSeconds: 40,
    unlock: { kind: 'colonists', count: 15_000 },
    description: 'Dozens of kitchens around one bright hall. Serves 5 000 colonists when staffed.',
  },
  park: {
    id: 'park', name: 'Park', category: 'decoration', amenity: 'park', serves: 5000,
    costGrowth: 1.06, cost: { spool: 12, steel: 100, glass: 200, water: 200 }, powerKw: -10, workerSlots: 2, printSeconds: 40,
    unlock: { kind: 'colonists', count: 15_000 },
    description: 'Trees, paths and a pond under the dome. Serves 5 000 colonists when tended.',
  },
  clinic: {
    id: 'clinic', name: 'Clinic', category: 'decoration', amenity: 'clinic', serves: 5000,
    costGrowth: 1.06, cost: { spool: 15, steel: 200, glass: 150, aluminium: 60 }, powerKw: -20, workerSlots: 2, printSeconds: 45,
    unlock: { kind: 'colonists', count: 15_000 },
    description: 'Doctors, scanners and a quiet ward. Serves 5 000 colonists when staffed.',
  },
  recHall: {
    id: 'recHall', name: 'Rec Hall', category: 'decoration', amenity: 'recHall', serves: 5000,
    costGrowth: 1.06, cost: { spool: 15, steel: 150, glass: 100, regolith: 300 }, powerKw: -15, workerSlots: 2, printSeconds: 45,
    unlock: { kind: 'colonists', count: 15_000 },
    description: 'Low-gravity courts, a gym and a climbing wall. Serves 5 000 colonists when staffed.',
  },
  holoTheatre: {
    id: 'holoTheatre', name: 'Holo Theatre', category: 'decoration', amenity: 'theatre', serves: 5000,
    costGrowth: 1.06, cost: { spool: 15, steel: 150, glass: 150, aserith: 20 }, powerKw: -25, workerSlots: 2, printSeconds: 45,
    unlock: { kind: 'colonists', count: 15_000 },
    description: 'Films from Earth, concerts and plays, live or as holograms. Serves 5 000 colonists when staffed.',
  },
  batteryBank2: {
    id: 'batteryBank2', name: 'Battery Bank II', category: 'battery',
    cost: { spool: 12, regolith: 240, aluminium: 25 }, powerKw: 0, batteryKj: 6000, workerSlots: 0, printSeconds: 20,
    unlock: { kind: 'built', building: 'batteryBank' }, description: 'Upgrade of Battery Bank. Stores 6 000 kJ.',
  },
  // Generations 5–8: housing with ten times the beds each (src/data/generations.ts).
  ...GEN_HOUSING,
  // The 100 000 step sits between generation 5 and 6 housing.
  hiveTower: { ...GEN_HOUSING.hiveTower, upgradesTo: 'subsurfaceCity' },
};

export const BUILDING_IDS = Object.keys(BUILDINGS) as BuildingId[];

/** Buildings that are reached by upgrading another building, not by building from scratch. */
export const UPGRADE_ONLY: ReadonlySet<BuildingId> = new Set(
  BUILDING_IDS.flatMap((id) => (BUILDINGS[id].upgradesTo && !BUILDINGS[BUILDINGS[id].upgradesTo!].buildable ? [BUILDINGS[id].upgradesTo!] : [])),
);

/**
 * Groups in the build menu (Marius, 08.12: the print options sorted into categories, like the
 * buildings on the base). In this order; several categories can share one group.
 */
/** Printed from the Decorations menu (side menu, under Research), not the base's build menu. */
export const DECORATION_IDS = BUILDING_IDS.filter((id) => BUILDINGS[id].category === 'decoration');
export const DECORATIONS_UNLOCK_COLONISTS = 15_000;

export const BUILD_GROUPS: { name: string; categories: BuildingCategory[] }[] = [
  { name: 'Dome & Housing', categories: ['project', 'housing'] },
  { name: 'Power', categories: ['power', 'battery'] },
  { name: 'Life Support', categories: ['oxygen', 'water', 'food'] },
  { name: 'Mining', categories: ['mine'] },
  { name: 'Factories', categories: ['factory'] },
  { name: 'Landing', categories: ['landing'] },
  { name: 'Storage', categories: ['storage'] },
  { name: 'Research', categories: ['research'] },
  { name: 'Terraforming', categories: ['terraform'] },
];
