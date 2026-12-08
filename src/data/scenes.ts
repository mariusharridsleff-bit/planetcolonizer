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
  /** A new phase starts (Marius, 08.12: a small "Phase N reached" screen with words from Exodus Command). */
  | { kind: 'phase'; phase: 3 | 4 | 5 | 6 }
  /** The last of the billion has left Earth (EARTH_COLLAPSE). */
  | { kind: 'earthCollapsed' }
  /** Not reachable in this version (terraforming comes in phase 5). */
  | { kind: 'never' };

export type SceneImage = 'landing' | 'dome' | 'colonist' | 'secondBase' | 'rain' | 'bird' | 'earth';

export interface SceneDef {
  id: string;
  /** Small line above the title, e.g. "Chapter 1". */
  eyebrow: string;
  title: string;
  /** One paragraph per entry. Short, human, a little dry (style guide ch. 6). */
  text: string[];
  /** Big picture on top. Without one the card is small (phase screens). */
  image?: SceneImage;
  /** Signature under the text, e.g. "Exodus Command". */
  from?: string;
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
  // Phase screens (Marius, 08.12): small, no picture, a few words from Exodus Command. Phase 2 is the
  // Pressure Dome, which already has its chapter scene.
  {
    id: 'phase3', eyebrow: 'Phase 3 reached', title: 'The City', from: 'Exodus Command', trigger: { kind: 'phase', phase: 3 },
    text: ['Steel changes everything. Alpha can hold thousands now, and thousands is what we will send. Build up, not only out.'],
  },
  {
    id: 'phase4', eyebrow: 'Phase 4 reached', title: 'The Metropolis', from: 'Exodus Command', trigger: { kind: 'phase', phase: 4 },
    text: ['Aserith. Our engineers read your report twice. From now on a single ark will carry more people than most cities on Earth still hold.'],
  },
  {
    id: 'phase5', eyebrow: 'Phase 5 reached', title: 'Terraforming', from: 'Exodus Command', trigger: { kind: 'phase', phase: 5 },
    text: ['You are no longer building shelters on Mars. You are changing Mars. Nobody here has done this before, so nobody here can tell you it will not work.'],
  },
  {
    id: 'phase6', eyebrow: 'Phase 6 reached', title: 'Megacities', from: 'Exodus Command', trigger: { kind: 'phase', phase: 6 },
    text: ['We once sent you a capsule and a printer. Now we send you nations. Make room for all of them.'],
  },
  // The end of Earth (Marius, 08.12): when the last of the billion leaves.
  {
    id: 'earthFalls', eyebrow: 'Final transmission', title: 'Earth falls silent', image: 'earth', from: 'Exodus Command', trigger: { kind: 'earthCollapsed' },
    text: [
      'The last ark has cleared orbit. The plan was three billion people. We got one billion out.',
      'The launch sites are under water or ash, and this relay runs on batteries. It will repeat this message until they are empty.',
      'Everyone who is left of us is with you now. Look after them. There is nowhere else.',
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
