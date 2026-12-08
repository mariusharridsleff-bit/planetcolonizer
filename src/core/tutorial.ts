import { TUTORIAL, TUTORIAL_HINTS, type TutorialCondition, type TutorialHintDef } from '../data';
import type { GameState } from './state';

/** Whether one tutorial condition holds (pure, so tests and the simulator can use it). */
export function tutorialConditionMet(state: GameState, c: TutorialCondition): boolean {
  switch (c.kind) {
    case 'start':
      return true;
    case 'built':
      return state.stats.everBuilt.includes(c.building);
    case 'clicks':
      return state.stats.clicks >= c.count;
    case 'produced':
      return (state.stats.produced[c.resource] ?? 0) >= c.amount;
    case 'research':
      return state.research.done.includes(c.tech);
    case 'phase':
      return state.phase >= c.phase;
    case 'colonists':
      return state.colonists >= c.count;
    case 'bases':
      return state.bases.length >= c.count;
    case 'explored':
      return state.exploredRegions.length >= c.count;
    case 'achievements':
      return state.achievements.length >= c.count;
    case 'accident':
      return c.ids.some((id) => state.firedAccidents.includes(id));
    case 'brownout':
      return state.bases.some((b) => b.brownout);
    case 'researchStarted':
      return state.research.active !== null || state.research.done.length > 0;
    case 'seconds':
      return state.simSeconds >= c.seconds;
  }
}

/** True once a hint has nothing left to teach (its `done` condition holds). */
export function tutorialHintDone(state: GameState, hint: TutorialHintDef): boolean {
  return (hint.done ?? []).some((c) => tutorialConditionMet(state, c));
}

/**
 * The tutorial hint to show now, or null (Marius, 08.12). `seen` is the list of hints the player
 * closed or that already showed; it lives in the browser, not in the save. Ordinary hints only
 * come in the first minutes of a run, milestone hints whenever their step happens. Rebirth runs
 * get no ordinary hints: the player knows the game by then.
 */
export function tutorialHint(state: GameState, seen: readonly string[]): TutorialHintDef | null {
  const early = state.simSeconds < TUTORIAL.windowSeconds && state.rebirths === 0;
  for (const hint of TUTORIAL_HINTS) {
    if (seen.includes(hint.id)) continue;
    if (!hint.milestone && !early) continue;
    if (!hint.show.every((c) => tutorialConditionMet(state, c))) continue;
    if (tutorialHintDone(state, hint)) continue;
    return hint;
  }
  return null;
}
