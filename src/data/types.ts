import type { DepositKind } from './arrivals';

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
  | 'aluminium';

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
  | 'project';

export type UnlockCondition =
  | { kind: 'start' }
  | { kind: 'research'; tech: TechId }
  | { kind: 'built'; building: BuildingId }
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
  /** Seconds the 3D printer needs to print it. */
  printSeconds: number;
  unlock: UnlockCondition;
  /** In-place upgrade target (e.g. Hydro Box -> Greenhouse). */
  upgradesTo?: BuildingId;
  /** A mine: only buildable on a base with this deposit, and slows down as the deposit runs thin. */
  deposit?: DepositKind;
  /** Colonists per minute this building can bring down from an ark in orbit (Landing Pad). */
  landingPerMinute?: number;
  /** At most one per base. */
  unique?: boolean;
  description: string;
}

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
  | 'spaceport';

export type TechId =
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
  | 'colonyAutomation'
  | 'landingGuidance'
  | 'orbitalLogistics';

export interface TechDef {
  id: TechId;
  name: string;
  costRp: number;
  requires: TechId[];
  description: string;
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
  /** Deposits (kg) a base founded here starts with. */
  deposits: Partial<Record<DepositKind, number>>;
}
