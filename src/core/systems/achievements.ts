import type { AchievementId } from '../../data';
import type { GameState } from '../state';

const CHECKS: Record<AchievementId, (s: GameState) => boolean> = {
  firstBreath: (s) => (s.stats.produced.oxygen ?? 0) >= 10,
  notAlone: (s) => s.stats.colonistsArrived > 0,
  clickHappy: (s) => s.stats.clicks >= 1000,
  lightsOn: (s) => s.stats.nightsWithoutBrownout > 0,
  stormChaser: (s) => s.stats.stormsSurvived > 0,
  twoBases: (s) => s.bases.length >= 2,
  ironAge: (s) => (s.stats.produced.iron ?? 0) >= 1,
  tenStrong: (s) => s.colonists >= 10,
  glassblower: (s) => (s.stats.produced.glass ?? 0) >= 200,
};

/** Returns newly earned achievements this tick. */
export function updateAchievements(state: GameState): AchievementId[] {
  const earned: AchievementId[] = [];
  for (const id of Object.keys(CHECKS) as AchievementId[]) {
    if (!state.achievements.includes(id) && CHECKS[id](state)) {
      state.achievements.push(id);
      earned.push(id);
    }
  }
  return earned;
}
