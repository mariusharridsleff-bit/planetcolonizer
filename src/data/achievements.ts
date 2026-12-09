/**
 * Each achievement gives a production bonus for the rest of the run: +0.5 % (easy), +1 % or +1.5 % (hard).
 * Source: "Planetcolonizer – Den første timen", chapter 9; 27 more added 08.12 (Marius).
 * Unearned achievements are hidden: History only shows an empty slot for them (Marius, 08.12).
 * The check functions live in core/systems/achievements.ts, keyed by id; the numbers are here.
 */
export type AchievementGroup = 'colony' | 'expansion' | 'industry' | 'science' | 'survival' | 'terraforming' | 'legacy';

/** Easy ones give less, hard ones more (Marius 08.12: easy +0.5 %, hard +1.5 %). */
export type AchievementTier = 'easy' | 'normal' | 'hard';

/** Production bonus for the rest of the run, per tier. */
export const ACHIEVEMENT_BONUS: Record<AchievementTier, number> = { easy: 0.005, normal: 0.01, hard: 0.015 };

export interface AchievementDef {
  id: AchievementId;
  tier: AchievementTier;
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
  | 'humanMetronome'
  | 'shootingStar'
  // Terraforming milestones (Marius, 08.12): a quarter, half, three quarters and all of the way.
  | 'firstQuarter'
  | 'halfwayHome'
  | 'almostEarth'
  | 'newWorld'
  // 08.12: only after a rebirth
  | 'bornAgain'
  | 'veteran'
  | 'beatYourRecord'
  | 'overTheRainbow';

export const ACHIEVEMENT_GROUPS: { id: AchievementGroup; name: string }[] = [
  { id: 'colony', name: 'Colony' },
  { id: 'expansion', name: 'Expansion' },
  { id: 'industry', name: 'Industry' },
  { id: 'science', name: 'Science' },
  { id: 'survival', name: 'Survival' },
  { id: 'terraforming', name: 'Terraforming' },
  { id: 'legacy', name: 'Legacy' },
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
  /** Clicks that counted within one second, with no autoclicker warning this run (Marius, 09.12). */
  humanMetronome: 10,
  /** Rebirths done (Over the Rainbow = the rainbow meteor, REBIRTH.rainbowAt). */
  rebirths: { bornAgain: 1, veteran: 3, overTheRainbow: 10 },
  /** Overall terraforming (mean of the planet meters), 0..1. */
  terraformed: { firstQuarter: 0.25, halfwayHome: 0.5, almostEarth: 0.75, newWorld: 1 },
} as const;

export const ACHIEVEMENTS: AchievementDef[] = [
  // Colony
  { id: 'notAlone', tier: 'easy', group: 'colony', name: 'Not Alone', description: 'Your first colonist arrives.' },
  { id: 'tenStrong', tier: 'easy', group: 'colony', name: 'Ten Strong', description: '10 colonists at the same time.' },
  { id: 'hundredSouls', tier: 'normal', group: 'colony', name: 'Hundred Souls', description: '100 colonists at the same time.' },
  { id: 'smallTown', tier: 'normal', group: 'colony', name: 'Small Town', description: '1 000 colonists at the same time.' },
  { id: 'cityLights', tier: 'normal', group: 'colony', name: 'City Lights', description: '10 000 colonists at the same time.' },
  { id: 'metropolis', tier: 'hard', group: 'colony', name: 'Metropolis', description: '100 000 colonists at the same time.' },
  { id: 'millionStrong', tier: 'hard', group: 'colony', name: 'Million Strong', description: '1 000 000 colonists at the same time.' },
  { id: 'secondEarth', tier: 'hard', group: 'colony', name: 'Second Earth', description: '1 000 000 000 colonists. The goal of the run.' },
  { id: 'noOneLeftBehind', tier: 'hard', group: 'colony', name: 'No One Left Behind', description: '1 000 colonists landed and none lost in orbit.' },
  // Expansion
  { id: 'underGlass', tier: 'easy', group: 'expansion', name: 'Under Glass', description: 'Finish your first Pressure Dome.' },
  { id: 'twoBases', tier: 'easy', group: 'expansion', name: 'Two Bases', description: 'Found Base Beta.' },
  { id: 'triangle', tier: 'normal', group: 'expansion', name: 'Triangle', description: 'Run 3 bases.' },
  { id: 'network', tier: 'normal', group: 'expansion', name: 'Network', description: 'Run 5 bases.' },
  { id: 'planetwide', tier: 'hard', group: 'expansion', name: 'Planetwide', description: 'Run 10 bases.' },
  { id: 'scout', tier: 'easy', group: 'expansion', name: 'Scout', description: 'The Rover explores its first region.' },
  { id: 'cartographer', tier: 'normal', group: 'expansion', name: 'Cartographer', description: 'The Rover explores 5 regions.' },
  { id: 'architect', tier: 'normal', group: 'expansion', name: 'Architect', description: 'Build 15 different kinds of building.' },
  { id: 'masterBuilder', tier: 'hard', group: 'expansion', name: 'Master Builder', description: 'Build 30 different kinds of building.' },
  // Industry
  { id: 'glassblower', tier: 'easy', group: 'industry', name: 'Glassblower', description: 'Make 200 kg of Glass in total.' },
  { id: 'ironAge', tier: 'easy', group: 'industry', name: 'Iron Age', description: 'Smelt your first kg of Iron.' },
  { id: 'steelSpine', tier: 'normal', group: 'industry', name: 'Steel Spine', description: 'Make 1 000 kg of Steel in total.' },
  { id: 'lightMetal', tier: 'normal', group: 'industry', name: 'Light Metal', description: 'Refine your first kg of Aluminium.' },
  { id: 'spoolHoarder', tier: 'normal', group: 'industry', name: 'Spool Hoarder', description: 'Make 500 Composite Spools in total.' },
  { id: 'strangeMatter', tier: 'hard', group: 'industry', name: 'Strange Matter', description: 'Make your first kg of Aserith.' },
  // Science
  { id: 'eureka', tier: 'easy', group: 'science', name: 'Eureka', description: 'Finish your first research.' },
  { id: 'thinkTank', tier: 'normal', group: 'science', name: 'Think Tank', description: 'Finish 10 research projects.' },
  { id: 'knowItAll', tier: 'hard', group: 'science', name: 'Know It All', description: 'Finish every research project.' },
  // Survival
  { id: 'firstBreath', tier: 'easy', group: 'survival', name: 'First Breath', description: 'Produce 10 kg of O₂ in total.' },
  { id: 'lightsOn', tier: 'easy', group: 'survival', name: 'Lights On', description: 'Survive a night without a brownout.' },
  { id: 'nightOwl', tier: 'hard', group: 'survival', name: 'Night Owl', description: '25 nights without a brownout.' },
  { id: 'stormChaser', tier: 'easy', group: 'survival', name: 'Storm Chaser', description: 'Survive a Solar Storm or a Dust Storm.' },
  { id: 'weathered', tier: 'normal', group: 'survival', name: 'Weathered', description: 'Survive 5 storms (Solar or Dust).' },
  { id: 'ductTape', tier: 'normal', group: 'survival', name: 'Duct Tape', description: 'Repair 10 faults.' },
  { id: 'clickHappy', tier: 'easy', group: 'survival', name: 'Click Happy', description: '1 000 clicks in total.' },
  { id: 'ironFinger', tier: 'hard', group: 'survival', name: 'Iron Finger', description: '10 000 clicks in total.' },
  { id: 'humanMetronome', tier: 'normal', group: 'survival', name: 'Human Metronome', description: '10 clicks in one second, all by hand.' },
  { id: 'shootingStar', tier: 'easy', group: 'survival', name: 'Shooting Star', description: 'See a meteor.' },
  // Terraforming
  { id: 'firstQuarter', tier: 'normal', group: 'terraforming', name: 'First Quarter', description: 'Terraform Mars 25 %.' },
  { id: 'halfwayHome', tier: 'normal', group: 'terraforming', name: 'Halfway Home', description: 'Terraform Mars 50 %.' },
  { id: 'almostEarth', tier: 'hard', group: 'terraforming', name: 'Almost Earth', description: 'Terraform Mars 75 %.' },
  { id: 'newWorld', tier: 'hard', group: 'terraforming', name: 'New World', description: 'Terraform Mars 100 %. Breathable air under a blue sky.' },
  // Legacy: only after a rebirth (Marius 08.12, 3–4 of them)
  { id: 'bornAgain', tier: 'easy', group: 'legacy', name: 'Born Again', description: 'Start a new run after the meteor.' },
  { id: 'veteran', tier: 'normal', group: 'legacy', name: 'Veteran', description: 'Live through 3 meteors.' },
  { id: 'beatYourRecord', tier: 'hard', group: 'legacy', name: 'Beat Your Record', description: 'Reach the goal faster than any run before.' },
  { id: 'overTheRainbow', tier: 'hard', group: 'legacy', name: 'Over the Rainbow', description: 'Live through the rainbow meteor.' },
];

/** The achievement popup ("pling") on screen. */
export const ACHIEVEMENT_POPUP = {
  /** How long one popup stays (paused while the pointer is on it). */
  seconds: 6,
  /** Pause between two queued popups. */
  gapSeconds: 0.4,
};
