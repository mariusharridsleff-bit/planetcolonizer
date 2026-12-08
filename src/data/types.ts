import type { DepositKind } from './arrivals';
import type { GenHousingId, GenTechId } from './generations';
import type { TerraformMeterId } from './dashboards';

/**
 * Content types. All game content (resources, buildings, research, events…) lives in
 * plain data files in this folder, so balancing never requires touching engine code.
 */

export type ResourceId =
  | 'oxygen'
  | 'water'
  | 'food'
  | 'regolith'
  | 'ice'
  | 'spool'
  | 'ironOre'
  | 'iron'
  | 'ironTools'
  | 'silica'
  | 'glass'
  | 'aluminiumOre'
  | 'aluminium'
  | 'steel'
  | 'aserith';

export type ResourceAmounts = Partial<Record<ResourceId, number>>;

export interface ResourceDef {
  id: ResourceId;
  name: string;
  unit: 'kg' | 'L' | '';
  /** Grouping for the UI. */
  kind: 'life' | 'raw' | 'refined' | 'filament' | 'tool';
  /** Base storage cap contributed by every base (Storage Depot adds more). */
  baseCap: number;
  /** Amount at the very start of a run. */
  start: number;
}

/** Category decides brownout priority and which dashboards a building appears in. */
export type BuildingCategory =
  | 'core'
  | 'power'
  | 'mine'
  | 'water'
  | 'oxygen'
  | 'food'
  | 'housing'
  | 'research'
  | 'storage'
  | 'factory'
  | 'battery'
  | 'landing'
  | 'project'
  | 'terraform'
  | 'decoration';

export type UnlockCondition =
  | { kind: 'start' }
  | { kind: 'research'; tech: TechId }
  | { kind: 'built'; building: BuildingId }
  /** Once the colony has ever had this many colonists (Decorations, Marius 08.12: 15 000). */
  | { kind: 'colonists'; count: number }
  | { kind: 'never' };

export interface BuildingDef {
  id: BuildingId;
  name: string;
  category: BuildingCategory;
  /** Price of the first one on a base. */
  cost: ResourceAmounts;
  /** Each extra one of this type on the same base costs this much more (1.10 = +10 %). */
  costGrowth?: number;
  /** Positive = produces power, negative = consumes power (kW). */
  powerKw: number;
  /** Power production only works in daylight (solar). */
  solar?: boolean;
  /** Per second at 100 % efficiency. */
  inputs?: ResourceAmounts;
  outputs?: ResourceAmounts;
  beds?: number;
  workerSlots: number;
  /** RP per second per worker (Research Lab). */
  rpPerWorker?: number;
  /** kJ capacity (Battery Bank). */
  batteryKj?: number;
  /** Added to every storage cap on this base (Storage Depot). */
  storageBonus?: number;
  /** kg of Emergency Rations it adds to the colony's ration reserve (Ration Store). */
  rationsBonus?: number;
  /** Seconds the 3D printer needs to print it. */
  printSeconds: number;
  unlock: UnlockCondition;
  /** In-place upgrade target (e.g. Hydro Box -> Greenhouse). */
  upgradesTo?: BuildingId;
  /**
   * Can also be printed new, although another building upgrades into it (bigger housing, 08.12).
   * Upgrading into it costs its full first price, since the old building is rebuilt from the ground.
   */
  buildable?: boolean;
  /** A mine: only buildable on a base with this deposit, and slows down as the deposit runs thin. */
  deposit?: DepositKind;
  /** Colonists per minute this building can bring down from an ark in orbit (Landing Pad). */
  landingPerMinute?: number;
  /**
   * People in orbit it keeps supplied (Mass Driver Terminal, 08.12): it fires fuel, food and air up
   * to the arks, so they wait longer. Person-seconds of supplies per second, oldest ark first.
   */
  orbitResupply?: number;
  /**
   * Decorations (Marius, 08.12: morale like SimCity, but paid in work instead of money): the kind of
   * comfort it gives and how many colonists it serves when fully staffed. Unstaffed it serves no one.
   */
  amenity?: AmenityKind;
  serves?: number;
  /** At most one per base. */
  unique?: boolean;
  /**
   * Terraforming (Marius, 08.12): how much it raises each planet meter, per hour, at full speed
   * (meter units: kPa, °C, %). See TERRAFORM in data/terraforming.ts for how the meters work together.
   */
  terraform?: Partial<Record<TerraformMeterId, number>>;
  /** It only works once the planet has come this far (meter values), e.g. moss needs air and water. */
  terraformNeeds?: Partial<Record<TerraformMeterId, number>>;
  /** Can send ice comets toward Mars (Comet Guidance Array). */
  cometLauncher?: boolean;
  /** Builds the L1 Magnetic Shield in orbit, one section at a time (L1 Shield Uplink). */
  shieldUplink?: boolean;
  description: string;
}

/** Each kind covers its own share of morale (BALANCE.morale.perAmenity). */
export type AmenityKind = 'canteen' | 'park' | 'clinic' | 'recHall' | 'theatre';

export type BuildingId =
  | 'escapeCapsule'
  | 'solarPanel'
  | 'regolithScraper'
  | 'iceExtractor'
  | 'o2Generator'
  | 'hydroBox'
  | 'pressureDome'
  | 'domeFoundation'
  | 'domeFrame'
  | 'domeGlazing'
  | 'bunkPod'
  | 'batteryBank'
  | 'researchLab'
  | 'storageDepot'
  | 'rationStore'
  | 'rationSilo'
  | 'oreDrill'
  | 'smelter'
  | 'workshop'
  | 'greenhouse'
  | 'habitatModule'
  | 'batteryBank2'
  | 'sifter'
  | 'glassKiln'
  | 'bauxiteDrill'
  | 'aluminiumRefinery'
  | 'geothermalTap'
  | 'printBay'
  | 'landingPad'
  | 'spaceport'
  // Phase 3, the City (Steel)
  | 'steelMill'
  | 'regolithExcavator'
  | 'deepOreDrill'
  | 'bauxiteExcavator'
  | 'arcFurnace'
  | 'silicaPlant'
  | 'floatGlassLine'
  | 'aluminiumWorks'
  | 'spoolWorks'
  | 'electrolysisPlant'
  | 'deepIceMine'
  | 'farmDome'
  | 'habitatBlock'
  | 'habitatSpire'
  | 'subsurfaceCity'
  | 'siloComplex'
  | 'researchInstitute'
  | 'smr'
  // Phase 4, the Metropolis (Aserith)
  | 'aserithFoundry'
  | 'atmosphereProcessor'
  | 'aquiferTap'
  | 'verticalFarm'
  | 'arcologyTower'
  | 'fusionReactor'
  | 'massDriver'
  | 'skyhook'
  // Phase 5, Terraforming (Marius, 08.12)
  | 'greenhouseGasFactory'
  | 'shieldUplink'
  | 'polarMelter'
  | 'cometArray'
  | 'algaePond'
  | 'mossGarden'
  | 'seedForest'
  // Decorations (08.12), from the side menu after 15 000 colonists
  | 'canteen'
  | 'park'
  | 'clinic'
  | 'recHall'
  | 'holoTheatre'
  | GenHousingId;

export type TechId =
  | 'glassmaking'
  | 'foodPreservation'
  | 'bulkStorage'
  | 'energyStorage'
  | 'roverNavigation'
  | 'overdrive'
  | 'smelting'
  | 'toolMaking'
  | 'hydroponics2'
  | 'habitatModules'
  | 'steelMetallurgy'
  | 'interBaseTransport'
  | 'geothermal'
  | 'domeEngineering'
  | 'printerMk2'
  | 'largeFormatPrinter'
  | 'printScheduler'
  | 'colonyAutomation'
  | 'processControl'
  | 'landingGuidance'
  | 'orbitalLogistics'
  | 'heavyIndustry'
  | 'advancedLifeSupport'
  | 'agriDomes'
  | 'highDensityHousing'
  | 'industrialLogistics'
  | 'advancedResearch'
  | 'fission'
  | 'superDomes'
  | 'closedLoopAir'
  | 'waterReclamation'
  | 'groundRadar'
  | 'aserithSynthesis'
  | 'planetaryLifeSupport'
  | 'fusion'
  | 'arcologies'
  | 'habitatSpires'
  | 'subsurfaceCities'
  | 'massDriverTech'
  | 'skyhookTech'
  | 'hazardMonitoring'
  | 'stormHardening'
  | 'repairDrones'
  | 'terraformingTheory'
  | 'greenhouseGases'
  | 'magneticShield'
  | 'superconductingCoils'
  | 'polarMelting'
  | 'cometCapture'
  | 'ecopoiesis'
  | 'mossGardens'
  | 'seedForests'
  | GenTechId;

export interface TechDef {
  id: TechId;
  name: string;
  costRp: number;
  requires: TechId[];
  description: string;
  /** Life support use per colonist is multiplied by this once researched (recycling). */
  consumption?: Partial<Record<'oxygen' | 'water' | 'food', number>>;
  /** Rover surveys find this many times more once researched. */
  surveyMultiplier?: number;
  /** Every building of these kinds works this many times harder once researched (generations). */
  boost?: Partial<Record<BuildingCategory, number>>;
  /**
   * Phase 1 research (Marius, 08.12): can be researched before the Pressure Dome stands. Everything
   * else waits for the dome, so the early Lab only unlocks new buildings.
   */
  early?: boolean;
  /** Researching this starts a new phase. */
  startsPhase?: 3 | 4 | 5;
  /**
   * Safety research (Marius, 08.12): `gap` stretches the time between random accidents (1.5 = a third
   * fewer), `severity` scales what they do (0.5 = half the solar loss, half as long stalls, half the leaks).
   */
  safety?: {
    gap?: number;
    severity?: number;
    /** Repair Drones (Marius, 08.12): a fault, stall or leak is fixed at once for this many Spools. */
    droneSpools?: number;
  };
}

export type RegionTag = 'ironRich' | 'iceRich' | 'aluminiumRich' | 'flat' | 'dusty';

export interface RegionDef {
  id: string;
  name: string;
  /** Degrees, used to place the region on the 3D planet. */
  lat: number;
  lon: number;
  tags: RegionTag[];
  description: string;
  /** Real places in the region, one per base site (BASE_SITES.perRegion). */
  sites: [string, string, string];
  /** A short, true fact about the real place. */
  fact: string;
  /** Deposits (kg) a base founded here starts with. */
  deposits: Partial<Record<DepositKind, number>>;
}
