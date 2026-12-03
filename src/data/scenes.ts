import type { BuildingId } from './types';

/**
 * Chapter scenes: a short text and a picture at the big moments of a run (design doc ch. 2 and 12,
 * backlog "Første inntrykk og kapittelscener"). Pictures live in assets/images and are picked by
 * the UI from `image`. Rain and birds come with terraforming in phase 5, so they never fire yet.
 */
export type SceneTrigger =
  | { kind: 'start' }
  | { kind: 'built'; building: BuildingId }
  | { kind: 'colonists'; count: number }
  | { kind: 'bases'; count: number }
  /** Not reachable in this version (terraforming comes in phase 5). */
  | { kind: 'never' };

export type SceneImage = 'landing' | 'dome' | 'colonist' | 'secondBase' | 'rain' | 'bird';

export interface SceneDef {
  id: string;
  /** Small line above the title, e.g. "Chapter 1". */
  eyebrow: string;
  title: string;
  /** One paragraph per entry. Short, human, a little dry (style guide ch. 6). */
  text: string[];
  image: SceneImage;
  trigger: SceneTrigger;
}

export const SCENES: SceneDef[] = [
  {
    id: 'landing', eyebrow: 'Chapter 1 · Acidalia Planitia', title: 'Alone on Mars', image: 'landing', trigger: { kind: 'start' },
    text: [
      'The capsule is down. The parachutes lie in the red dust like spilled paint, and the radio hisses with the voices of people very far away.',
      'Three years after the impact, Earth is still there, for now. The skies are grey and the harvests fail. Somebody has to make this place livable before the arks come, and today that somebody is you.',
      'Start small: dig, print, breathe.',
    ],
  },
  {
    id: 'dome', eyebrow: 'Chapter 2 · Outpost', title: 'A roof over the sky', image: 'dome', trigger: { kind: 'built', building: 'pressureDome' },
    text: [
      'The last pane clicks into place and the pumps fill the dome with air you made yourself.',
      'On Earth, people crowd around a grainy picture of a glowing bubble on a red plain. The first ark is already on its way.',
      'From now on the sun sets. Keep the lights on.',
    ],
  },
  {
    id: 'firstColonist', eyebrow: 'Chapter 2 · Outpost', title: 'Not alone', image: 'colonist', trigger: { kind: 'colonists', count: 1 },
    text: [
      'The drop pod hits hard, bounces once and stops. The hatch opens. Someone waves.',
      'They brought a duffel bag, a photo of a coastline that no longer exists, and two hands that want work.',
    ],
  },
  {
    id: 'secondBase', eyebrow: 'Chapter 3 · Network', title: 'Two lights on the map', image: 'secondBase', trigger: { kind: 'bases', count: 2 },
    text: [
      'From orbit you can now see two small lights on Mars instead of one.',
      'It is still nothing. But it is twice as much nothing as yesterday, and Earth has started calling it a colony.',
    ],
  },
  // Terraforming (phase 5). Structure only, so the moments are ready when the planet can change.
  {
    id: 'firstRain', eyebrow: 'Chapter 5 · Terraforming', title: 'First rain', image: 'rain', trigger: { kind: 'never' },
    text: ['For the first time in three billion years, water falls on Mars. Nobody inside the domes says anything for a long while.'],
  },
  {
    id: 'firstBird', eyebrow: 'Chapter 5 · Terraforming', title: 'First bird', image: 'bird', trigger: { kind: 'never' },
    text: ['A sparrow, bred in a greenhouse, flies out through an open airlock and does not come back. It does not need to.'],
  },
];
