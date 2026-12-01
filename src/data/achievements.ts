/**
 * Each achievement gives +1 % production for the rest of the run.
 * Source: "Planetcolonizer – Den første timen", chapter 9.
 * The check functions live in core/systems/achievements.ts, keyed by id.
 */
export interface AchievementDef {
  id: AchievementId;
  name: string;
  description: string;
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
  | 'glassblower';

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'firstBreath', name: 'First Breath', description: 'Produce 10 kg of O₂ in total.' },
  { id: 'notAlone', name: 'Not Alone', description: 'Your first colonist arrives.' },
  { id: 'clickHappy', name: 'Click Happy', description: '1 000 clicks in total.' },
  { id: 'lightsOn', name: 'Lights On', description: 'Survive a night without a brownout.' },
  { id: 'stormChaser', name: 'Storm Chaser', description: 'Survive a Solar Storm.' },
  { id: 'twoBases', name: 'Two Bases', description: 'Found Base Beta.' },
  { id: 'ironAge', name: 'Iron Age', description: 'Smelt your first kg of iron.' },
  { id: 'tenStrong', name: 'Ten Strong', description: '10 colonists at the same time.' },
  // Balance 01.12: a small reward on the long way to the dome.
  { id: 'glassblower', name: 'Glassblower', description: 'Make 200 kg of Glass in total.' },
];
