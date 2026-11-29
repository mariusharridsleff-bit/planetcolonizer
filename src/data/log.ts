import type { ResourceAmounts } from './types';

/**
 * Messages from the space stations. Source: "Planetcolonizer – Den første timen", chapter 8.
 * Messages with choices have a 2 minute deadline. An unanswered message counts as the
 * worst choice (`worst`) plus the absence penalty from BALANCE.morale / BALANCE.dropPods.
 */

export type LogTrigger =
  | { kind: 'runTime'; seconds: number }
  | { kind: 'domeBuilt' };

export type LogEffect =
  | { kind: 'resources'; amounts: ResourceAmounts }
  | { kind: 'morale'; delta: number }
  /** Next drop pod carries this many colonists (needs that many free beds). */
  | { kind: 'nextPodSize'; colonists: number };

export interface LogChoice {
  label: string;
  effects: LogEffect[];
  /** Shown under the button. */
  hint: string;
}

export interface LogMessageDef {
  id: string;
  from: string;
  text: string;
  trigger: LogTrigger;
  choices?: LogChoice[];
  /** Index of the choice applied when the deadline passes. */
  worst?: number;
  tone?: 'normal' | 'dark';
}

export const LOG_MESSAGES: LogMessageDef[] = [
  {
    id: 'firstPod', from: 'Station Hab-3', trigger: { kind: 'domeBuilt' },
    text: 'This is Station Hab-3. We see your dome. The first drop pod is on its way.',
  },
  {
    id: 'waterRequest', from: 'Station Hab-3', trigger: { kind: 'runTime', seconds: 20 * 60 },
    text: 'Hab-3 lost a water recycler. Can you send 30 L of water?',
    choices: [
      { label: 'Send', hint: '−30 L Water, +10 % morale', effects: [{ kind: 'resources', amounts: { water: -30 } }, { kind: 'morale', delta: 10 }] },
      { label: 'Keep', hint: '−5 % morale', effects: [{ kind: 'morale', delta: -5 }] },
    ],
    worst: 1,
  },
  {
    id: 'failedHarvest', from: 'Earth Relay', trigger: { kind: 'runTime', seconds: 28 * 60 },
    text: 'The wheat fields of southern Europe failed again this year. Food prices on Earth doubled overnight.', tone: 'dark',
  },
  {
    id: 'cargoPod', from: 'Station Hab-2', trigger: { kind: 'runTime', seconds: 35 * 60 },
    text: 'We can launch one cargo pod now. Spools or seeds?',
    choices: [
      { label: 'Spools', hint: '+10 Composite Spools', effects: [{ kind: 'resources', amounts: { spool: 10 } }] },
      { label: 'Seeds', hint: '+20 kg Food, +5 % morale', effects: [{ kind: 'resources', amounts: { food: 20 } }, { kind: 'morale', delta: 5 }] },
    ],
    worst: 0,
  },
  {
    id: 'familyOfFive', from: 'Station Hab-3', trigger: { kind: 'runTime', seconds: 42 * 60 },
    text: 'A family of five wants to come early. Do you have room?',
    choices: [
      { label: 'Accept', hint: 'Next drop pod brings 5 colonists (needs 5 free beds)', effects: [{ kind: 'nextPodSize', colonists: 5 }] },
      { label: 'Decline', hint: '−5 % morale', effects: [{ kind: 'morale', delta: -5 }] },
    ],
    worst: 1,
  },
  {
    id: 'hab1Failing', from: 'Station Hab-1', trigger: { kind: 'runTime', seconds: 55 * 60 },
    text: 'Hab-1 is failing. We are moving 200 people to the other stations.', tone: 'dark',
  },
];
