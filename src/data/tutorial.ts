import type { BuildingId } from './types';

/**
 * Tutorial hints (Marius, 08.12): short, small tips for new players in the first minutes, easy to
 * turn off (a "Hide hints" link on the hint, and a switch in Settings). One hint shows at a time,
 * in list order. They teach where things are; the "Next goal" box still says what to do next.
 *
 * A hint shows once its `show` condition holds and goes away by itself once `done` holds, or when
 * the player clicks "Got it". `anchor` names the part of the screen it points at: the UI marks
 * that element with `data-tip="<anchor>"` and gives it a soft glow while the hint is up.
 */
export type TutorialCondition =
  | { kind: 'start' }
  | { kind: 'built'; building: BuildingId }
  | { kind: 'clicks'; count: number }
  | { kind: 'researchStarted' }
  | { kind: 'seconds'; seconds: number };

export type TutorialAnchor = 'manual' | 'goal' | 'build' | 'topbar' | 'research' | 'planet' | 'log' | 'rename';

export interface TutorialHintDef {
  id: string;
  text: string;
  anchor: TutorialAnchor;
  /** All must hold before the hint shows. */
  show: TutorialCondition[];
  /** Any of these makes the hint pointless, so it is skipped or closes by itself. */
  done?: TutorialCondition[];
  /** Milestone hints may come after the first minutes (they are tied to a big step, not to time). */
  milestone?: boolean;
}

export const TUTORIAL = {
  /** Ordinary hints only show this many seconds into a run (Marius: "the first 10 minutes"). */
  windowSeconds: 600,
  /** A short pause between two hints so they don't feel like a wall of text. */
  gapSeconds: 4,
} as const;

export const TUTORIAL_HINTS: TutorialHintDef[] = [
  {
    id: 'mine',
    text: 'Everything starts with Regolith. Click Mine Regolith a few times.',
    anchor: 'manual',
    show: [{ kind: 'start' }],
    done: [{ kind: 'clicks', count: 5 }, { kind: 'built', building: 'solarPanel' }],
  },
  {
    id: 'goal',
    text: 'Not sure what to do? Next goal always names the next step.',
    anchor: 'goal',
    show: [{ kind: 'clicks', count: 5 }],
    done: [{ kind: 'built', building: 'regolithScraper' }],
  },
  {
    id: 'spools',
    text: 'The printer builds with Spools. Make Spool turns Regolith into one.',
    anchor: 'manual',
    show: [{ kind: 'clicks', count: 8 }],
    done: [{ kind: 'built', building: 'solarPanel' }],
  },
  {
    id: 'print',
    text: 'Print buildings here, under + Print a building on the base.',
    anchor: 'build',
    show: [{ kind: 'clicks', count: 10 }],
    done: [{ kind: 'built', building: 'solarPanel' }],
  },
  {
    id: 'stock',
    text: 'The top bar shows your stock and its rate per second. Red means it is running low: click it to see how to make more.',
    anchor: 'topbar',
    show: [{ kind: 'built', building: 'solarPanel' }],
  },
  {
    id: 'planet',
    text: 'Drag to turn Mars and scroll to zoom. The panel on the right follows what you look at.',
    anchor: 'planet',
    show: [{ kind: 'built', building: 'regolithScraper' }],
  },
  {
    id: 'research',
    text: 'Research is open. Pick something in the Research menu on the left to unlock new buildings.',
    anchor: 'research',
    show: [{ kind: 'built', building: 'researchLab' }],
    done: [{ kind: 'researchStarted' }],
  },
  {
    // Marius, 08.12: say plainly that batteries keep the power on at night.
    id: 'battery',
    text: 'Night falls once the dome stands, and Solar Panels stop. Print a Battery Bank so you keep power at night.',
    anchor: 'build',
    show: [{ kind: 'built', building: 'domeFrame' }],
    done: [{ kind: 'built', building: 'batteryBank' }],
    milestone: true,
  },
  {
    id: 'rename',
    text: 'The Pressure Dome stands. Click ✎ by the base name to give your base a name of its own.',
    anchor: 'rename',
    show: [{ kind: 'built', building: 'pressureDome' }],
    milestone: true,
  },
  {
    id: 'log',
    text: 'Exodus Command writes in the log. Some messages ask you to choose: answer within 2 minutes.',
    anchor: 'log',
    show: [{ kind: 'built', building: 'pressureDome' }],
    milestone: true,
  },
];
