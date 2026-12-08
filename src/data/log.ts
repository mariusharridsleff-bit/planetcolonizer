import type { ResourceAmounts } from './types';

/**
 * Messages from Earth and the arks (Marius, 03.12: there are no space stations any more; Earth is
 * collapsing after an asteroid impact and people flee to Mars). Messages with choices have a
 * 2 minute deadline. An unanswered message counts as the worst choice (`worst`) plus the absence
 * penalty (BALANCE.morale.onIgnoredMessage). Ark announcements are made by the engine
 * (core/systems/arrivals.ts) because they carry live numbers.
 */

export type LogTrigger =
  | { kind: 'runTime'; seconds: number }
  | { kind: 'domeBuilt' }
  /** Earth's habitability (EARTH_HABITABILITY) fell below this %. */
  | { kind: 'earthBelow'; percent: number };

export type LogEffect =
  | { kind: 'resources'; amounts: ResourceAmounts }
  | { kind: 'morale'; delta: number }
  /** The next ark carries this many more colonists. */
  | { kind: 'arkExtra'; colonists: number }
  /** Ark `wave` only brings `size` colonists; the rest stay on Earth. */
  | { kind: 'arkLimit'; wave: number; size: number }
  /** Ark `wave` does not launch; its people come with the ark after it. */
  | { kind: 'arkDefer'; wave: number };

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
    id: 'firstArk', from: 'Exodus Command', trigger: { kind: 'domeBuilt' },
    text: 'Exodus Command to Mars. We see your dome. The first ark is already on its way: two people. More will follow, and the ships will get bigger. Have beds, air and food ready before they land.',
  },
  {
    id: 'impactWinter', from: 'Earth Relay', trigger: { kind: 'runTime', seconds: 22 * 60 }, tone: 'dark',
    text: 'Third year of the impact winter. The dust still blocks a tenth of the sunlight, and the wheat fields of southern Europe failed again.',
  },
  {
    id: 'cargoRoom', from: 'Exodus Command', trigger: { kind: 'runTime', seconds: 35 * 60 },
    text: 'We have spare mass on the next launch. Spools or seeds?',
    choices: [
      { label: 'Spools', hint: '+10 Composite Spools', effects: [{ kind: 'resources', amounts: { spool: 10 } }] },
      { label: 'Seeds', hint: '+20 kg Food, +5 % morale', effects: [{ kind: 'resources', amounts: { food: 20 } }, { kind: 'morale', delta: 5 }] },
    ],
    worst: 0,
  },
  {
    id: 'engineers', from: 'Exodus Command', trigger: { kind: 'runTime', seconds: 45 * 60 },
    text: 'Five engineers from the Quito launch site ask to come on the next ark. Do you have beds for them?',
    choices: [
      { label: 'Yes', hint: 'Next ark brings 5 more colonists (they need beds), +5 % morale', effects: [{ kind: 'arkExtra', colonists: 5 }, { kind: 'morale', delta: 5 }] },
      { label: 'Not yet', hint: '−5 % morale', effects: [{ kind: 'morale', delta: -5 }] },
    ],
    worst: 1,
  },
  {
    id: 'lisbonLost', from: 'Earth Relay', trigger: { kind: 'runTime', seconds: 60 * 60 }, tone: 'dark',
    text: 'The Lisbon launch site is lost to the floods. All departures move to Quito and Baikonur.',
  },
  {
    id: 'waterCompact', from: 'Exodus Command', trigger: { kind: 'runTime', seconds: 100 * 60 },
    text: 'The next ark can carry either 200 L of water tanks or extra medical staff. Your call.',
    choices: [
      { label: 'Water', hint: '+200 L Water', effects: [{ kind: 'resources', amounts: { water: 200 } }] },
      { label: 'Medics', hint: 'Next ark brings 4 more colonists, +10 % morale', effects: [{ kind: 'arkExtra', colonists: 4 }, { kind: 'morale', delta: 10 }] },
    ],
    worst: 0,
  },
  // The unidentified object (Marius, 08.12): a few unsettling notes, one shortly before it strikes
  // Earth, and the impact. It is the meteor that comes for Mars at the end (EARTH_COLLAPSE).
  {
    id: 'object1', from: 'Exodus Command', trigger: { kind: 'earthBelow', percent: 56 },
    text: 'Deep-space radar logged an object we cannot identify. Dark, slow, on no chart we have. Probably nothing. Noting it for the record.',
  },
  {
    id: 'object2', from: 'Earth Relay', trigger: { kind: 'earthBelow', percent: 46 }, tone: 'dark',
    text: 'The unidentified object is still there, and closer. It reflects almost no light. Three observatories give three different sizes for it.',
  },
  {
    id: 'object3', from: 'Exodus Command', trigger: { kind: 'earthBelow', percent: 36 }, tone: 'dark',
    text: 'We have a track on the object now. It crosses Earth’s orbit. The launch schedule does not change. Keep building.',
  },
  {
    id: 'objectSoon', from: 'Exodus Command', trigger: { kind: 'earthBelow', percent: 26 }, tone: 'dark',
    text: 'The object will strike Earth in about nine hours. It is bigger than the first one. Every ark that can fly is flying today.',
  },
  {
    id: 'objectImpact', from: 'Earth Relay', trigger: { kind: 'earthBelow', percent: 23 }, tone: 'dark',
    text: 'Impact in the southern ocean. The sky went white over half the planet. The object did not break apart. It went on, out into the dark.',
  },
  {
    id: 'earth50', from: 'Earth Relay', trigger: { kind: 'earthBelow', percent: 50 }, tone: 'dark',
    text: 'Half of Earth is no longer safe to live on. The equator is too hot, the north too dark. Every launch site is booked for years.',
  },
  {
    id: 'earth40', from: 'Exodus Command', trigger: { kind: 'earthBelow', percent: 40 }, tone: 'dark',
    text: 'We are building the arks bigger. Expect thousands per ship soon. Mars is the plan now, not the backup.',
  },
  {
    id: 'earth30', from: 'Earth Relay', trigger: { kind: 'earthBelow', percent: 30 }, tone: 'dark',
    text: 'The last commercial flights stopped today. Everything that still flies flies to Mars.',
  },
  {
    id: 'earth20', from: 'Exodus Command', trigger: { kind: 'earthBelow', percent: 20 }, tone: 'dark',
    text: 'Fewer launch sites, more people per launch. We are sorry for the size of what is coming.',
  },
  {
    id: 'earth10', from: 'Earth Relay', trigger: { kind: 'earthBelow', percent: 10 }, tone: 'dark',
    text: 'Earth habitability under ten percent. Whoever is not on a ship by next year will not be.',
  },
];
