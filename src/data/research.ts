import type { TechDef, TechId } from './types';
import { GEN_TECHS } from './generations';

/** Source: "Planetcolonizer – Den første timen", chapter 7. */
export const TECHS: Record<TechId, TechDef> = {
  // ---- Phase 1 (Marius, 08.12): the Research Lab comes early, and before the Pressure Dome it can only
  // research new buildings. This is how most of phase 1 unlocks, one building at a time. ----
  glassmaking: { id: 'glassmaking', name: 'Glassmaking', costRp: 20, requires: [], early: true, description: 'Sifter and Glass Kiln: Regolith → Silica → Glass, for Solar Panels and the dome.' },
  foodPreservation: { id: 'foodPreservation', name: 'Food Preservation', costRp: 30, requires: [], early: true, description: 'Ration Store: room for 60 kg more Emergency Rations.' },
  bulkStorage: { id: 'bulkStorage', name: 'Bulk Storage', costRp: 40, requires: ['glassmaking'], early: true, description: 'Storage Depot: +300 to every storage cap on a base. The dome needs more than one base can store.' },
  energyStorage: { id: 'energyStorage', name: 'Energy Storage', costRp: 50, requires: ['glassmaking'], early: true, description: 'Battery Bank: keeps the lights on through the night.' },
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
  domeEngineering: { id: 'domeEngineering', name: 'Dome Engineering', costRp: 300, requires: ['habitatModules'], description: 'Expand a Pressure Dome into a Grand Dome that houses 1 000 colonists (1 200 at Alpha).' },
  // Printer technology (Marius, 29.11).
  printerMk2: { id: 'printerMk2', name: 'Printer Mk II', costRp: 100, requires: [], description: 'Prints 50 % faster and two buildings at a time. Unlocks the Print Bay.' },
  // Marius, 08.12: a build queue for up to 4 different buildings, unlocked by research.
  printScheduler: { id: 'printScheduler', name: 'Print Scheduler', costRp: 150, requires: ['printerMk2'], description: 'A build queue on every base: line up to 4 different buildings you cannot pay for yet. The printer starts each one, in order, as soon as the materials are there.' },
  largeFormatPrinter: { id: 'largeFormatPrinter', name: 'Large-Format Printer', costRp: 250, requires: ['printerMk2'], description: 'Prints the big structures: the Grand Dome now, SMRs and SuperDomes later.' },
  // Data & AI branch (design doc ch. 9 and 12): simple automation rules.
  // Marius, 08.12: a simple controller, not an AI. Easy to switch on and off on every base.
  processControl: { id: 'processControl', name: 'Process Control', costRp: 120, requires: [], description: 'Simple controllers (no AI): a machine pauses for a minute when something it uses runs low and there is plenty of what it makes. A Hydro Box stops drinking the last water while the food store is full. Switch it on or off on any base.' },
  colonyAutomation: { id: 'colonyAutomation', name: 'Colony Automation', costRp: 150, requires: ['roverNavigation'], description: 'Data & AI: simple rules that run the colony for you (Priorities dashboard).' },
  // The exodus (Marius, 03.12): arks wait in orbit, and landing capacity is a bottleneck.
  landingGuidance: { id: 'landingGuidance', name: 'Landing Guidance', costRp: 120, requires: [], description: 'Landing Pad: guided landings for 15 colonists per minute instead of 3 in drop pods.' },
  orbitalLogistics: { id: 'orbitalLogistics', name: 'Orbital Logistics', costRp: 600, requires: ['landingGuidance', 'smelting'], description: 'Upgrade Landing Pads to Spaceports: 150 colonists per minute.' },
  // ---- Phase 3, the City (Marius, 03.12: content for many hours, Alpha to thousands) ----
  steelMetallurgy: { id: 'steelMetallurgy', name: 'Steel Metallurgy', costRp: 500, requires: ['toolMaking'], startsPhase: 3, description: 'Steel Mill: iron and regolith become Steel. Starts phase 3, the City.' },
  heavyIndustry: { id: 'heavyIndustry', name: 'Heavy Industry', costRp: 1500, requires: ['steelMetallurgy'], description: 'Tier 2 mines and factories: Regolith Excavator, Deep Ore Drill, Bauxite Excavator, Arc Furnace, Silica Plant, Float Glass Line, Aluminium Works and Spool Works.' },
  industrialLogistics: { id: 'industrialLogistics', name: 'Industrial Logistics', costRp: 1000, requires: ['steelMetallurgy'], description: 'Silo Complex: +3 000 to every storage cap on a base.' },
  advancedResearch: { id: 'advancedResearch', name: 'Advanced Research', costRp: 1200, requires: ['steelMetallurgy'], description: 'Upgrade Research Labs to Research Institutes (8 researchers, 3× faster each).' },
  advancedLifeSupport: { id: 'advancedLifeSupport', name: 'Advanced Life Support', costRp: 1500, requires: ['steelMetallurgy'], description: 'Electrolysis Plant and Deep Ice Mine: oxygen and water for hundreds.' },
  agriDomes: { id: 'agriDomes', name: 'Agricultural Domes', costRp: 1200, requires: ['steelMetallurgy', 'hydroponics2'], description: 'Farm Dome: food for over a hundred people each. Ration Silo: 1 000 kg more Emergency Rations.' },
  highDensityHousing: { id: 'highDensityHousing', name: 'High-Density Housing', costRp: 2000, requires: ['steelMetallurgy', 'habitatModules'], description: 'Habitat Block: 500 beds.' },
  fission: { id: 'fission', name: 'Fission Power', costRp: 3000, requires: ['steelMetallurgy', 'geothermal'], description: 'Small Modular Reactor: +150 kW day and night.' },
  groundRadar: { id: 'groundRadar', name: 'Ground-Penetrating Radar', costRp: 2500, requires: ['heavyIndustry'], surveyMultiplier: 4, description: 'The Rover sees deep under the surface: surveys find 4× bigger deposits.' },
  superDomes: { id: 'superDomes', name: 'SuperDomes', costRp: 5000, requires: ['highDensityHousing', 'domeEngineering', 'largeFormatPrinter'], description: 'Expand a Grand Dome into a SuperDome for 10 000 colonists.' },
  closedLoopAir: { id: 'closedLoopAir', name: 'Closed-Loop Air', costRp: 2500, requires: ['advancedLifeSupport'], consumption: { oxygen: 0.6 }, description: 'Scrubbers win back the oxygen in exhaled air: everyone uses 40 % less oxygen.' },
  waterReclamation: { id: 'waterReclamation', name: 'Water Reclamation', costRp: 2500, requires: ['advancedLifeSupport'], consumption: { water: 0.5 }, description: 'Grey water is cleaned and used again: everyone uses half as much water.' },
  // ---- Phase 4, the Metropolis (Aserith) ----
  aserithSynthesis: { id: 'aserithSynthesis', name: 'Aserith Synthesis', costRp: 10000, requires: ['heavyIndustry', 'fission'], startsPhase: 4, description: 'Aserith Foundry: a light, hard ceramic-metal lattice for the biggest structures. Starts phase 4, the Metropolis.' },
  planetaryLifeSupport: { id: 'planetaryLifeSupport', name: 'Planetary Life Support', costRp: 20000, requires: ['aserithSynthesis', 'closedLoopAir'], description: 'Atmosphere Processor, Aquifer Tap and Vertical Farm: life support for tens of thousands.' },
  fusion: { id: 'fusion', name: 'Fusion Power', costRp: 25000, requires: ['aserithSynthesis'], description: 'Fusion Reactor: +2 000 kW.' },
  arcologies: { id: 'arcologies', name: 'Arcologies', costRp: 30000, requires: ['aserithSynthesis', 'superDomes'], description: 'Arcology Tower (5 000 beds), and expanding a SuperDome into an Arcology Dome for 100 000.' },
  // Marius, 08.12: a landing tier for the City, so growth goes on past a few thousand.
  massDriverTech: { id: 'massDriverTech', name: 'Mass Driver', costRp: 4000, requires: ['orbitalLogistics', 'steelMetallurgy'], description: 'Mass Driver Terminal: resupplies the arks waiting in orbit and brings 1 250 colonists per minute down.' },
  // Marius, 08.12: housing steps at 4 000 and 100 000.
  habitatSpires: { id: 'habitatSpires', name: 'Habitat Spires', costRp: 8000, requires: ['superDomes'], description: 'Habitat Spire: 4 000 beds, and Habitat Blocks can be rebuilt into Spires.' },
  subsurfaceCities: { id: 'subsurfaceCities', name: 'Subsurface Cities', costRp: 100_000, requires: ['gen5Habitation'], description: 'Subsurface City: 100 000 beds in sealed lava tubes, and Hive Towers can be rebuilt into cities.' },
  skyhookTech: { id: 'skyhookTech', name: 'Skyhook', costRp: 30000, requires: ['aserithSynthesis', 'massDriverTech'], description: 'Skyhook Terminal: 2 500 colonists per minute come down from orbit.' },
  // Safety (Marius, 08.12): accidents stay mild, and research makes them rarer and smaller.
  hazardMonitoring: { id: 'hazardMonitoring', name: 'Hazard Monitoring', costRp: 1500, requires: ['steelMetallurgy'], safety: { gap: 1.5 }, description: 'Weather satellites and strain sensors catch trouble early: accidents happen a third less often.' },
  stormHardening: { id: 'stormHardening', name: 'Storm Hardening', costRp: 6000, requires: ['hazardMonitoring', 'heavyIndustry'], safety: { severity: 0.5 }, description: 'Self-cleaning panels, shored tunnels and double seals: every accident does half the harm.' },
  // Marius, 08.12: drones make some accidents harmless, but they still use Spools.
  repairDrones: { id: 'repairDrones', name: 'Repair Drones', costRp: 20000, requires: ['stormHardening', 'aserithSynthesis'], safety: { droneSpools: 2 }, description: 'Drone swarms fix faults, stalled machines and leaks the moment they happen, for 2 Spools each. With no Spools in store they wait, and the accident hits as usual. Storms and meteors are still too big for them.' },
  // ---- Phase 5, Terraforming (Marius, 08.12): three lines, atmosphere, water and life, plus ice comets. ----
  terraformingTheory: { id: 'terraformingTheory', name: 'Terraforming Theory', costRp: 50_000, requires: ['planetaryLifeSupport', 'gen5Computing'], startsPhase: 5, description: 'Models of a living Mars. Opens the three terraforming lines: atmosphere, water and life.' },
  greenhouseGases: { id: 'greenhouseGases', name: 'Greenhouse Gases', costRp: 80_000, requires: ['terraformingTheory'], description: 'Greenhouse Gas Factory: thickens and warms the air.' },
  magneticShield: { id: 'magneticShield', name: 'Magnetic Shield', costRp: 400_000, requires: ['greenhouseGases', 'gen6Energy'], description: 'L1 Shield Uplink and the first two sections of the L1 Magnetic Shield: a giant magnet between Mars and the Sun that keeps the solar wind from stripping the new air. Without it, half of all new air blows away.' },
  superconductingCoils: { id: 'superconductingCoils', name: 'Superconducting Coils', costRp: 2_000_000, requires: ['magneticShield', 'gen7Energy'], description: 'Stronger coils for the last two sections of the L1 Magnetic Shield.' },
  polarMelting: { id: 'polarMelting', name: 'Polar Melting', costRp: 100_000, requires: ['terraformingTheory'], description: 'Polar Melter: turns polar ice into lakes once the planet is warmer than −45 °C.' },
  cometCapture: { id: 'cometCapture', name: 'Comet Capture', costRp: 600_000, requires: ['polarMelting', 'gen6Industry'], description: 'Comet Guidance Array: nudge ice comets from the outer system onto Mars. Each one brings a lake of water and some air.' },
  ecopoiesis: { id: 'ecopoiesis', name: 'Ecopoiesis', costRp: 150_000, requires: ['polarMelting'], description: 'Algae Pond: hardy algae in the first meltwater. Life begins to make oxygen.' },
  mossGardens: { id: 'mossGardens', name: 'Moss Gardens', costRp: 500_000, requires: ['ecopoiesis', 'gen6LifeSupport'], description: 'Moss Garden: mosses and lichens spread over the lowlands.' },
  seedForests: { id: 'seedForests', name: 'Seed Forests', costRp: 3_000_000, requires: ['mossGardens', 'gen7LifeSupport'], description: 'Seed Forest: forests that breathe out oxygen. The last step to breathable air.' },
  // Generations 5–8 (Marius, 03.12: about ten times more colonists every hour, to 1 billion).
  ...GEN_TECHS,
};

export const TECH_IDS = Object.keys(TECHS) as TechId[];
