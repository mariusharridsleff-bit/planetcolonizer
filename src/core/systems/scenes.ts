import { SCENES, type SceneTrigger } from '../../data';
import type { GameState } from '../state';

export function sceneTriggered(state: GameState, trigger: SceneTrigger): boolean {
  switch (trigger.kind) {
    case 'start':
      return true;
    case 'built':
      return state.stats.everBuilt.includes(trigger.building);
    case 'colonists':
      return state.stats.colonistsArrived >= trigger.count;
    case 'bases':
      return state.bases.length >= trigger.count;
    case 'phase':
      return state.phase >= trigger.phase;
    case 'earthCollapsed':
      return state.arrivals.collapsedAt !== undefined;
    case 'never':
      return false;
  }
}

/** Queues chapter scenes whose moment has come. The UI shows `scenes.queue[0]` and calls `dismissScene`. */
export function updateScenes(state: GameState): void {
  for (const def of SCENES) {
    if (state.scenes.seen.includes(def.id) || state.scenes.queue.includes(def.id)) continue;
    if (!sceneTriggered(state, def.trigger)) continue;
    // A phase that was skipped past (or passed in an old save) is not shown late: only the newest.
    if (def.trigger.kind === 'phase' && state.phase > def.trigger.phase) state.scenes.seen.push(def.id);
    else state.scenes.queue.push(def.id);
  }
}

/** Marks every scene whose moment has already passed as seen (old saves, settings "off"). */
export function markScenesSeen(state: GameState): void {
  for (const def of SCENES) {
    if (sceneTriggered(state, def.trigger) && !state.scenes.seen.includes(def.id)) state.scenes.seen.push(def.id);
  }
  state.scenes.queue = [];
}
