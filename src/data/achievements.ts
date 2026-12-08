/**
 * Each achievement gives +1 % production for the rest of the run.
 * Source: "Planetcolonizer – Den første timen", chapter 9; 27 more added 08.12 (Marius).
 * Unearned achievements are hidden: History only shows an empty slot for them (Marius, 08.12).
 * The check functions live in core/systems/achievements.ts, keyed by id; the numbers are here.
 */
export type AchievementGroup = 'colony' | 'expansion' | 'industry' | 'science' | 'survival';

export interface AchievementDef {
  id: AchievementId;
  name: string;
  description: string;
  group: AchievementGroup;
}

export type AchievementId =
  | 'firstBreath'
  | 'notAlone'
  | 'clickHappy'
  | 'lightsOn'
  | 'stormChaser'
  | 'twoBases'
  | 'ironAge'
  | 'tenStrong'
  | 'glassblower'
  // 08.12
  | 'hundredSouls'
  | 'smallTown'
  | 'cityLights'
  | 'metropolis'
  | 'millionStrong'
  | 'secondEarth'
  | 'noOneLeftBehind'
  | 'underGlass'
  | 'triangle'
  | 'network'
  | 'planetwide'
  | 'scout'
  | 'cartographer'
  | 'architect'
  | 'masterBuilder'
  | 'steelSpine'
  | 'lightMetal'
  | 'spoolHoarder'
  | 'strangeMatter'
  | 'eureka'
  | 'thinkTank'
  | 'knowItAll'
  | 'nightOwl'
  | 'weathered'
  | 'ductTape'
  | 'ironFinger'
  | 'shootingStar';

export const ACHIEVEMENT_GROUPS: { id: AchievementGroup; name: string }[] = [
  { id: 'colony', name: 'Colony' },
  { id: 'expansion', name: 'Expansion' },
  { id: 'industry', name: 'Industry' },
  { id: 'science', name: 'Science' },
  { id: 'survival', name: 'Survival' },
];

/** Thresholds for the checks in core/systems/achievements.ts. */
export const ACHIEVEMENT_GOALS = {
  colonists: { tenStrong: 10, hundredSouls: 100, smallTown: 1_000, cityLights: 10_000, metropolis: 100_000, millionStrong: 1_000_000, secondEarth: 1_000_000_000 },
  noOneLeftBehindArrived: 1_000,
  bases: { twoBases: 2, triangle: 3, network: 5, planetwide: 10 },
  /** Regions explored by the Rover (the starting region does not count). */
  cartographerRegions: 5,
  buildingKinds: { architect: 15, masterBuilder: 30 },
  produced: { firstBreath: 10, ironAge: 1, glassblower: 200, steelSpine: 1_000, lightMetal: 1, spoolHoarder: 500, strangeMatter: 1 },
  research: { eureka: 1, thinkTank: 10 },
  nights: { lightsOn: 1, nightOwl: 25 },
  storms: { stormChaser: 1, weathered: 5 },
  faultsRepaired: 10,
  clicks: { clickHappy: 1_000, ironFinger: 10_000 },
} as const;

export const ACHIEVEMENTS: AchievementDef[] = [
  // Colony
  { id: 'notAlone', group: 'colony', name: 'Not Alone', description: 'Your first colonist arrives.' },
  { id: 'tenStrong', group: 'colony', name: 'Ten Strong', description: '10 colonists at the same time.' },
  { id: 'hundredSouls', group: 'colony', name: 'Hundred Souls', description: '100 colonists at the same time.' },
  { id: 'smallTown', group: 'colony', name: 'Small Town', description: '1 000 colonists at the same time.' },
  { id: 'cityLights', group: 'colony', name: 'City Lights', description: '10 000 colonists at the same time.' },
  { id: 'metropolis', group: 'colony', name: 'Metropolis', description: '100 000 colonists at the same time.' },
  { id: 'millionStrong', group: 'colony', name: 'Million Strong', description: '1 000 000 colonists at the same time.' },
  { id: 'secondEarth', group: 'colony', name: 'Second Earth', description: '1 000 000 000 colonists. The goal of the run.' },
  { id: 'noOneLeftBehind', group: 'colony', name: 'No One Left Behind', description: '1 000 colonists landed and none lost in orbit.' },
  // Expansion
  { id: 'underGlass', group: 'expansion', name: 'Under Glass', description: 'Finish your first Pressure Dome.' },
  { id: 'twoBases', group: 'expansion', name: 'Two Bases', description: 'Found Base Beta.' },
  { id: 'triangle', group: 'expansion', name: 'Triangle', description: 'Run 3 bases.' },
  { id: 'network', group: 'expansion', name: 'Network', description: 'Run 5 bases.' },
  { id: 'planetwide', group: 'expansion', name: 'Planetwide', description: 'Run 10 bases.' },
  { id: 'scout', group: 'expansion', name: 'Scout', description: 'The Rover explores its first region.' },
  { id: 'cartographer', group: 'expansion', name: 'Cartographer', description: 'The Rover explores 5 regions.' },
  { id: 'architect', group: 'expansion', name: 'Architect', description: 'Build 15 different kinds of building.' },
  { id: 'masterBuilder', group: 'expansion', name: 'Master Builder', description: 'Build 30 different kinds of building.' },
  // Industry
  { id: 'glassblower', group: 'industry', name: 'Glassblower', description: 'Make 200 kg of Glass in total.' },
  { id: 'ironAge', group: 'industry', name: 'Iron Age', description: 'Smelt your first kg of Iron.' },
  { id: 'steelSpine', group: 'industry', name: 'Steel Spine', description: 'Make 1 000 kg of Steel in total.' },
  { id: 'lightMetal', group: 'industry', name: 'Light Metal', description: 'Refine your first kg of Aluminium.' },
  { id: 'spoolHoarder', group: 'industry', name: 'Spool Hoarder', description: 'Make 500 Composite Spools in total.' },
  { id: 'strangeMatter', group: 'industry', name: 'Strange Matter', description: 'Make your first kg of Aserith.' },
  // Science
  { id: 'eureka', group: 'science', name: 'Eureka', description: 'Finish your first research.' },
  { id: 'thinkTank', group: 'science', name: 'Think Tank', description: 'Finish 10 research projects.' },
  { id: 'knowItAll', group: 'science', name: 'Know It All', description: 'Finish every research project.' },
  // Survival
  { id: 'firstBreath', group: 'survival', name: 'First Breath', description: 'Produce 10 kg of O₂ in total.' },
  { id: 'lightsOn', group: 'survival', name: 'Lights On', description: 'Survive a night without a brownout.' },
  { id: 'nightOwl', group: 'survival', name: 'Night Owl', description: '25 nights without a brownout.' },
  { id: 'stormChaser', group: 'survival', name: 'Storm Chaser', description: 'Survive a Solar Storm.' },
  { id: 'weathered', group: 'survival', name: 'Weathered', description: 'Survive 5 Solar Storms.' },
  { id: 'ductTape', group: 'survival', name: 'Duct Tape', description: 'Repair 10 faults.' },
  { id: 'clickHappy', group: 'survival', name: 'Click Happy', description: '1 000 clicks in total.' },
  { id: 'ironFinger', group: 'survival', name: 'Iron Finger', description: '10 000 clicks in total.' },
  { id: 'shootingStar', group: 'survival', name: 'Shooting Star', description: 'See a meteor.' },
];

/** The achievement popup ("pling") on screen. */
export const ACHIEVEMENT_POPUP = {
  /** How long one popup stays (paused while the pointer is on it). */
  seconds: 6,
  /** Pause between two queued popups. */
  gapSeconds: 0.4,
};
