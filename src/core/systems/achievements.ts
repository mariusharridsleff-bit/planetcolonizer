import { ACHIEVEMENT_GOALS as G, TECH_IDS, type AchievementId } from '../../data';
import type { GameState } from '../state';
import { recordSeconds } from '../queries';
import { recordCounts } from '../clickGuard';
import { runGoalReached } from './rebirth';
import { terraformProgress } from './terraform';

const made = (s: GameState, id: keyof GameState['resources']) => s.stats.produced[id] ?? 0;
const pop = (s: GameState, n: number) => s.colonists >= n;

/**
 * Reached the goal faster than every earlier run (needs at least one earlier run). Runs whose
 * record does not count (autoclicker warned 5 times, Marius 09.12) can neither earn it nor be
 * the time to beat.
 */
function beatRecord(s: GameState, now: number): boolean {
  const earlier = s.legacy.runs.filter((r) => !r.recordVoid).map((r) => r.seconds).filter((x) => x > 0);
  return recordCounts(s) && earlier.length > 0 && runGoalReached(s) && recordSeconds(s, now) < Math.min(...earlier);
}

const CHECKS: Record<AchievementId, (s: GameState, now: number) => boolean> = {
  // Colony
  notAlone: (s) => s.stats.colonistsArrived > 0,
  tenStrong: (s) => pop(s, G.colonists.tenStrong),
  hundredSouls: (s) => pop(s, G.colonists.hundredSouls),
  smallTown: (s) => pop(s, G.colonists.smallTown),
  cityLights: (s) => pop(s, G.colonists.cityLights),
  metropolis: (s) => pop(s, G.colonists.metropolis),
  millionStrong: (s) => pop(s, G.colonists.millionStrong),
  secondEarth: (s) => pop(s, G.colonists.secondEarth),
  noOneLeftBehind: (s) => s.stats.colonistsArrived >= G.noOneLeftBehindArrived && s.stats.colonistsLost === 0,
  // Expansion
  underGlass: (s) => s.domeAt !== null,
  twoBases: (s) => s.bases.length >= G.bases.twoBases,
  triangle: (s) => s.bases.length >= G.bases.triangle,
  network: (s) => s.bases.length >= G.bases.network,
  planetwide: (s) => s.bases.length >= G.bases.planetwide,
  scout: (s) => s.exploredRegions.length > 1,
  cartographer: (s) => s.exploredRegions.length - 1 >= G.cartographerRegions,
  architect: (s) => s.stats.everBuilt.length >= G.buildingKinds.architect,
  masterBuilder: (s) => s.stats.everBuilt.length >= G.buildingKinds.masterBuilder,
  // Industry
  glassblower: (s) => made(s, 'glass') >= G.produced.glassblower,
  ironAge: (s) => made(s, 'iron') >= G.produced.ironAge,
  steelSpine: (s) => made(s, 'steel') >= G.produced.steelSpine,
  lightMetal: (s) => made(s, 'aluminium') >= G.produced.lightMetal,
  spoolHoarder: (s) => made(s, 'spool') >= G.produced.spoolHoarder,
  strangeMatter: (s) => made(s, 'aserith') >= G.produced.strangeMatter,
  // Science
  eureka: (s) => s.research.done.length >= G.research.eureka,
  thinkTank: (s) => s.research.done.length >= G.research.thinkTank,
  knowItAll: (s) => TECH_IDS.every((id) => s.research.done.includes(id)),
  // Survival
  firstBreath: (s) => made(s, 'oxygen') >= G.produced.firstBreath,
  lightsOn: (s) => s.stats.nightsWithoutBrownout >= G.nights.lightsOn,
  nightOwl: (s) => s.stats.nightsWithoutBrownout >= G.nights.nightOwl,
  stormChaser: (s) => s.stats.stormsSurvived >= G.storms.stormChaser,
  weathered: (s) => s.stats.stormsSurvived >= G.storms.weathered,
  ductTape: (s) => s.stats.faultsRepaired >= G.faultsRepaired,
  clickHappy: (s) => s.stats.clicks >= G.clicks.clickHappy,
  ironFinger: (s) => s.stats.clicks >= G.clicks.ironFinger,
  humanMetronome: (s) => (s.stats.peakCps ?? 0) >= G.humanMetronome && (s.stats.autoclicker ?? 0) === 0,
  shootingStar: (s) => s.stats.meteorsSeen > 0,
  // Terraforming (a hair under the line counts, so rounding never hides 100 %)
  firstQuarter: (s) => terraformProgress(s) >= G.terraformed.firstQuarter - 1e-9,
  halfwayHome: (s) => terraformProgress(s) >= G.terraformed.halfwayHome - 1e-9,
  almostEarth: (s) => terraformProgress(s) >= G.terraformed.almostEarth - 1e-9,
  newWorld: (s) => terraformProgress(s) >= G.terraformed.newWorld - 1e-9,
  // Legacy: only after a rebirth (Marius, 08.12)
  bornAgain: (s) => s.rebirths >= G.rebirths.bornAgain,
  veteran: (s) => s.rebirths >= G.rebirths.veteran,
  beatYourRecord: beatRecord,
  overTheRainbow: (s) => s.rebirths >= G.rebirths.overTheRainbow,
};

/** Returns newly earned achievements this tick. */
export function updateAchievements(state: GameState, now = Date.now()): AchievementId[] {
  const earned: AchievementId[] = [];
  for (const id of Object.keys(CHECKS) as AchievementId[]) {
    if (!state.achievements.includes(id) && CHECKS[id](state, now)) {
      state.achievements.push(id);
      earned.push(id);
    }
  }
  return earned;
}
