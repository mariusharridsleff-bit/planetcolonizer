import { BALANCE, type AchievementId } from '../data';
import { achievementMultiplier, isDay, moraleMultiplier, storageCaps } from './queries';
import type { GameState } from './state';
import { updateAchievements } from './systems/achievements';
import { updateAfk } from './systems/afk';
import { updateAccidents, updateLog } from './systems/events';
import { updateDropPods, updateLife, updateMorale, clampMorale } from './systems/life';
import { updatePower, type PowerReport } from './systems/power';
import { runBuildings, updateTools, type Rates } from './systems/production';
import { updateConstruction, updateResearch, updateRover, updateSpoolMaker } from './systems/progress';

/** Everything the UI needs that is derived per tick and not saved. */
export interface Telemetry {
  rates: Rates;
  power: Record<string, PowerReport>;
  day: boolean;
  afkMultiplier: number;
  productionMultiplier: number;
  solarMultiplier: number;
  newAchievements: AchievementId[];
}

/**
 * Advances the simulation by `dt` seconds. Pure game logic, no DOM, so it can run in
 * tests and in a headless balance simulator.
 */
export function tick(state: GameState, dt: number, now: number = Date.now()): Telemetry {
  state.simSeconds += dt;
  const rates: Rates = {};

  const afkMultiplier = updateAfk(state, dt, now);
  const productionMultiplier = moraleMultiplier(state.morale) * achievementMultiplier(state) * afkMultiplier;

  updateConstruction(state, dt);
  updateLog(state, dt);
  const accidentSolar = updateAccidents(state, dt);
  const day = isDay(state);
  const solarMultiplier = (day ? 1 : 0) * accidentSolar;

  const caps = storageCaps(state);
  const toolFraction = updateTools(state, dt);
  const power: Record<string, PowerReport> = {};
  let rp = 0;

  for (const base of state.bases) {
    const wasBrownout = base.brownout;
    const report = updatePower(state, base, dt, solarMultiplier);
    power[base.id] = report;
    if (report.brownout && !wasBrownout) state.morale = clampMorale(state.morale + BALANCE.morale.onBrownout);
    if (report.brownout && !day) state.daylight.nightClean = false;
    if (base.buildings.some((b) => b.type === 'escapeCapsule')) {
      updateSpoolMaker(state, dt, report.spoolMakerPowered, caps.spool);
    }
    rp += runBuildings(state, base, dt, productionMultiplier, toolFraction, caps, rates);
  }

  updateResearch(state, rp);
  updateRover(state, dt);
  updateLife(state, dt, rates);
  updateMorale(state, dt, rates);
  updateDropPods(state, dt, rates);
  updateDaylight(state, day);
  const newAchievements = updateAchievements(state);

  return { rates, power, day, afkMultiplier, productionMultiplier, solarMultiplier, newAchievements };
}

/** Counts nights survived without any brownout (for "Lights On"). */
function updateDaylight(state: GameState, day: boolean) {
  const d = state.daylight;
  if (d.wasDay && !day) d.nightClean = true;
  if (!d.wasDay && day && d.nightClean) state.stats.nightsWithoutBrownout += 1;
  d.wasDay = day;
}

/** Splits a long real-time gap into fixed steps. Used by the browser loop and tests. */
export function advance(state: GameState, seconds: number, now: number = Date.now()): Telemetry | null {
  let last: Telemetry | null = null;
  const step = BALANCE.tickSeconds;
  let left = seconds;
  while (left > 1e-9) {
    const dt = Math.min(step, left);
    last = tick(state, dt, now);
    left -= dt;
  }
  return last;
}
