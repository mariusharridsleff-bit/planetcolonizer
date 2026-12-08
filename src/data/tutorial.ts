import type { BuildingId, ResourceId, TechId } from './types';

/**
 * Tutorial hints (Marius, 08.12): short, small tips for new players in the first minutes, easy to
 * turn off (a "Hide hints" link on the hint, and a switch in Settings). One hint shows at a time,
 * in list order. They teach where things are; the "Next goal" box still says what to do next.
 *
 * A hint shows once its `show` condition holds and goes away by itself once `done` holds, or when
 * the player clicks "Got it". `anchor` names the part of the screen it points at: the UI marks
 * that element with `data-tip="<anchor>"` and gives it a soft glow while the hint is up.
 *
 * Rules (Marius, 08.12): a small Exodus Command icon, many hints over the whole game, but nothing
 * game-breaking or spoilery, and never a hint before the thing it mentions can be used. So every
 * hint's `show` waits for the research, building or phase that makes its feature appear.
 */
export type TutorialCondition =
  | { kind: 'start' }
  | { kind: 'built'; building: BuildingId }
  | { kind: 'clicks'; count: number }
  | { kind: 'produced'; resource: ResourceId; amount: number }
  | { kind: 'researchStarted' }
  | { kind: 'research'; tech: TechId }
  | { kind: 'phase'; phase: number }
  | { kind: 'colonists'; count: number }
  | { kind: 'bases'; count: number }
  | { kind: 'explored'; count: number }
  | { kind: 'achievements'; count: number }
  /** One of these accidents has happened in this run. */
  | { kind: 'accident'; ids: string[] }
  | { kind: 'brownout' }
  | { kind: 'seconds'; seconds: number };

export type TutorialAnchor =
  | 'manual' | 'goal' | 'build' | 'topbar' | 'research' | 'planet' | 'log' | 'rename' | 'upgrades' | 'workers' | 'earth'
  | 'power' | 'overdrive' | 'regions' | 'dashboards' | 'history' | 'upgrade' | 'auto' | 'expand' | 'weather' | 'none';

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
    id: 'ice',
    text: 'Dig Ice by hand, then Melt Ice for Water. Water also makes Oxygen.',
    anchor: 'manual',
    show: [{ kind: 'produced', resource: 'regolith', amount: 20 }],
    done: [{ kind: 'built', building: 'iceExtractor' }],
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
    id: 'upgrades',
    text: 'Upgrades make manual work give more per click. They show up in the right column.',
    anchor: 'upgrades',
    show: [{ kind: 'built', building: 'solarPanel' }],
  },
  {
    id: 'pause',
    text: 'Need a break? Press Space to pause. The run clock stops too.',
    anchor: 'none',
    show: [{ kind: 'seconds', seconds: 240 }],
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
  {
    id: 'beds',
    text: 'Every colonist needs a bed. Print housing before an ark lands, or they wait in orbit.',
    anchor: 'earth',
    show: [{ kind: 'built', building: 'pressureDome' }],
    milestone: true,
  },
  {
    id: 'workers',
    text: 'Colonists work in buildings. Use − and + on a building card to move them where you need them.',
    anchor: 'workers',
    show: [{ kind: 'colonists', count: 1 }],
    milestone: true,
  },
  {
    id: 'batteryTime',
    text: 'The Power box in the top bar shows how long your battery lasts tonight.',
    anchor: 'power',
    show: [{ kind: 'built', building: 'batteryBank' }],
    milestone: true,
  },
  {
    id: 'dashboards',
    text: 'New dashboards are open. Dashboards on the left show graphs for food, power, colonists and more.',
    anchor: 'dashboards',
    show: [{ kind: 'phase', phase: 2 }],
    milestone: true,
  },
  {
    id: 'brownout',
    text: 'Brownout: not enough power. The Priorities dashboard sets what keeps power first.',
    anchor: 'power',
    show: [{ kind: 'phase', phase: 2 }, { kind: 'brownout' }],
    milestone: true,
  },
  {
    id: 'weather',
    text: 'The Weather box in the top bar warns of storms before they hit.',
    anchor: 'weather',
    show: [{ kind: 'built', building: 'pressureDome' }, { kind: 'accident', ids: ['dustGust', 'solarStorm', 'dustStorm', 'globalDustStorm'] }],
    milestone: true,
  },
  {
    id: 'achievements',
    text: 'Achievements add a little production. See them all under History on the left.',
    anchor: 'history',
    show: [{ kind: 'achievements', count: 1 }],
    milestone: true,
  },
  {
    id: 'overdrive',
    text: 'Overdrive is ready: click it on a busy building for double speed for a few seconds.',
    anchor: 'overdrive',
    show: [{ kind: 'research', tech: 'overdrive' }],
    milestone: true,
  },
  {
    id: 'rover',
    text: 'The Rover is ready. Explore from Regions on the left, or Survey nearby on a base.',
    anchor: 'regions',
    show: [{ kind: 'research', tech: 'roverNavigation' }],
    done: [{ kind: 'explored', count: 2 }],
    milestone: true,
  },
  {
    id: 'newBase',
    text: 'A new region is explored. You can found a base there from the Regions menu.',
    anchor: 'regions',
    show: [{ kind: 'built', building: 'pressureDome' }, { kind: 'explored', count: 2 }],
    done: [{ kind: 'bases', count: 2 }],
    milestone: true,
  },
  {
    id: 'travel',
    text: 'Click a base on the planet, or its name on the base panel, to travel there.',
    anchor: 'planet',
    show: [{ kind: 'bases', count: 2 }],
    milestone: true,
  },
  {
    id: 'upgradeInPlace',
    text: 'Some buildings upgrade in place. Look for Upgrade → on the building card.',
    anchor: 'upgrade',
    show: [{ kind: 'research', tech: 'hydroponics2' }],
    milestone: true,
  },
  {
    id: 'autoPause',
    text: 'Auto-pause on the base panel lets machines rest when what they use runs low.',
    anchor: 'auto',
    show: [{ kind: 'research', tech: 'processControl' }],
    milestone: true,
  },
  {
    id: 'automation',
    text: 'Automation rules are open in the Priorities dashboard. Switch on the ones you like.',
    anchor: 'dashboards',
    show: [{ kind: 'research', tech: 'colonyAutomation' }],
    milestone: true,
  },
  {
    id: 'expandDome',
    text: 'A dome can grow now. Expand it from the housing bar on the base panel.',
    anchor: 'expand',
    show: [{ kind: 'research', tech: 'domeEngineering' }],
    milestone: true,
  },
];
