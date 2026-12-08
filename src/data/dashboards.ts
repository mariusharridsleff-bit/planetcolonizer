import type { TechId } from './types';

/**
 * Global dashboards (design doc ch. 12, "Egne dashbord"). Each one opens when its system becomes
 * relevant: dashboards for later phases exist as structure and unlock in their phase.
 */
export type DashboardId =
  | 'resources'
  | 'statistics'
  | 'extraction'
  | 'life'
  | 'energy'
  | 'colonists'
  | 'safety'
  | 'priorities'
  | 'factories'
  | 'map'
  | 'terraforming'
  | 'space';

export interface DashboardDef {
  id: DashboardId;
  name: string;
  /** One line under the title. */
  description: string;
  unlock: {
    phase: number;
    tech?: TechId;
    /** A building that must have been built (string, so later buildings like the Launch Pad can be named). */
    building?: string;
  };
}

export const DASHBOARDS: DashboardDef[] = [
  { id: 'resources', name: 'Resources', description: 'Every material: stock, cap, made and used per second, trend and time to full or empty.', unlock: { phase: 1 } },
  { id: 'statistics', name: 'Statistics', description: 'Your run over time: graphs, totals and records.', unlock: { phase: 1 } },
  { id: 'extraction', name: 'Extraction', description: 'Deposits and mines per base: output, how rich each deposit still is, and what is left.', unlock: { phase: 2 } },
  { id: 'life', name: 'Food & Life', description: 'Oxygen, water and food: made against used per colonist, reserves in sols.', unlock: { phase: 2 } },
  { id: 'energy', name: 'Energy', description: 'Power per source and building, batteries, the day and night curve, brownout order.', unlock: { phase: 2 } },
  { id: 'colonists', name: 'Colonists', description: 'Jobs, idle hands, morale, housing, and the arks from Earth.', unlock: { phase: 2 } },
  { id: 'safety', name: 'Safety', description: 'Risk per base, active accidents, repairs and shields.', unlock: { phase: 2 } },
  { id: 'priorities', name: 'Priorities', description: 'Drag to choose what keeps power first; automation rules from the Data & AI branch.', unlock: { phase: 2 } },
  { id: 'factories', name: 'Factories', description: 'Every production chain, bottlenecks in red, and the print queue.', unlock: { phase: 3 } },
  { id: 'map', name: 'Map & Regions', description: 'The flat map of Mars: bases, deposits and transport routes.', unlock: { phase: 4 } },
  { id: 'terraforming', name: 'Terraforming', description: 'The planet meters, the methods you run and what they do.', unlock: { phase: 5 } },
  // Marius, 29.11: nothing about the asteroid belt shows before the Launch Pad is built.
  { id: 'space', name: 'Space', description: 'Ships, routes and cargo.', unlock: { phase: 5, building: 'launchPad' } },
];

/** Planet meters for the Terraforming dashboard (design doc ch. 7). Values are Mars today. */
export const TERRAFORMING_METERS = [
  { id: 'pressure', name: 'Air pressure', unit: 'kPa', now: 0.6, target: 70, description: 'Thicker air: no suits outside, liquid water.' },
  { id: 'temperature', name: 'Mean temperature', unit: '°C', now: -63, target: 5, description: 'Warmer ground and air.' },
  { id: 'oxygen', name: 'Oxygen in the air', unit: '%', now: 0.13, target: 19, description: 'Breathable air.' },
  { id: 'water', name: 'Surface water', unit: '%', now: 0, target: 15, description: 'Lakes and seas.' },
  { id: 'magnetic', name: 'Magnetic shield', unit: '%', now: 0, target: 100, description: 'Protection from the solar wind.' },
  { id: 'biosphere', name: 'Biosphere', unit: '%', now: 0, target: 100, description: 'Plants, then animals.' },
] as const;

export type TerraformMeterId = (typeof TERRAFORMING_METERS)[number]['id'];

/**
 * Automation rules (design doc ch. 12, "Regler"). They open with the Colony Automation research
 * (the Data & AI branch). `value` is the player-set threshold, if the rule has one.
 */
export type AutomationRuleId = 'solarOnDeficit' | 'labsOffInBrownout' | 'autoRepair' | 'idleToWork' | 'spareInputs';

export interface AutomationRuleDef {
  id: AutomationRuleId;
  name: string;
  /** "{value}" is replaced by the threshold. */
  text: string;
  value?: { default: number; min: number; max: number; step: number; unit: string };
  /** The research that opens this rule (default: Colony Automation). */
  tech?: TechId;
  /** On by itself once researched, until the player switches it off. */
  defaultOn?: boolean;
}

export const AUTOMATION_RULES: AutomationRuleDef[] = [
  { id: 'solarOnDeficit', name: 'More sun', text: 'Print a Solar Panel when a base’s daytime surplus is under {value}', value: { default: 10, min: 0, max: 50, step: 5, unit: '%' } },
  { id: 'labsOffInBrownout', name: 'Save the grid', text: 'Switch Research Labs off during a brownout, and on again when it is over' },
  { id: 'autoRepair', name: 'Auto repair', text: 'Repair broken buildings right away (1 Spool each)' },
  { id: 'idleToWork', name: 'No idle hands', text: 'Put idle colonists to work: oxygen, water and food first' },
  // Marius, 08.12: a simple controller (not an AI) that pauses a machine for a short while when what it
  // uses runs low and there is plenty of what it makes, e.g. a Hydro Box when water is low and food plentiful.
  { id: 'spareInputs', name: 'Spare the inputs', tech: 'processControl', defaultOn: true, text: 'Pause a machine for a minute when something it uses is under {value} of its store and everything it makes is over 80 %', value: { default: 20, min: 5, max: 50, step: 5, unit: '%' } },
];

export const AUTOMATION = {
  /** Seconds between two automation checks. */
  intervalSeconds: 2,
  tech: 'colonyAutomation' as TechId,
  /** Spare the inputs: how long a pause lasts, and when what a machine makes counts as plenty. */
  pauseSeconds: 60,
  plentyShare: 0.8,
} as const;

/** History samples for the Statistics dashboard: one every `everySeconds`, at most `maxPoints`. */
export const HISTORY = { everySeconds: 30, maxPoints: 240 } as const;
