import { BALANCE, SPOOL_MAKER, type AchievementId } from '../data';
import { achievementMultiplier, isDay, setTickCache, moraleMultiplier, storageCap, storageCaps } from './queries';
import type { GameState } from './state';
import { rebirthMultiplier } from './boosts';
import { updateRebirth } from './systems/rebirth';
import { updateAchievements } from './systems/achievements';
import { updateScenes } from './systems/scenes';
import { updateAfk } from './systems/afk';
import { updateAccidents, updateLog } from './systems/events';
import { updateLife, clampMorale } from './systems/life';
import { updateMorale } from './systems/morale';
import { updateArrivals } from './systems/arrivals';
import { updatePower, type PowerReport } from './systems/power';
import { addFlowBy, runBuildings, updateTools, type BuildingRun, type Flows, type Rates } from './systems/production';
import { updateHistory, updateMilestones } from './systems/history';
import { applyTerraform, updateComets, updateShield, type TerraformRates } from './systems/terraform';
import { runAutomation } from './systems/automation';
import { updateBuildQueue } from './actions';
import { updateConstruction, updateResearch, updateRover, updateSpoolMaker } from './systems/progress';

/** Everything the UI needs that is derived per tick and not saved. */
export interface Telemetry {
  rates: Rates;
  /** Rates per base (materials stay at their base until Inter-Base Transport). */
  ratesByBase: Record<string, Rates>;
  power: Record<string, PowerReport>;
  day: boolean;
  afkMultiplier: number;
  productionMultiplier: number;
  solarMultiplier: number;
  newAchievements: AchievementId[];
  /** Gross made / used per second over the whole colony (dashboards). */
  flows: Flows;
  /** What each producing building did this tick (bottlenecks in the Factories dashboard). */
  runs: Record<number, BuildingRun>;
  /** Gross output per building (uid), per second. */
  output: Record<number, Rates>;
  /** Research points per second right now. */
  rpPerSecond: number;
  /** Colonists who landed from an ark this tick (the drop pod picture). */
  landed: number;
  /** How fast each planet meter is rising right now, per hour (terraforming buildings). */
  terraform: TerraformRates;
  /** Comets that came down this tick (the impact flash). */
  cometHits: number;
}

/**
 * Advances the simulation by `dt` seconds. Pure game logic, no DOM, so it can run in
 * tests and in a headless balance simulator.
 */
export function tick(state: GameState, dt: number, now: number = Date.now()): Telemetry {
  try {
    return runTick(state, dt, now);
  } finally {
    setTickCache(false);
  }
}

function runTick(state: GameState, dt: number, now: number): Telemetry {
  state.simSeconds += dt;
  const rates: Rates = {};

  const afkMultiplier = updateAfk(state, dt, now);
  const productionMultiplier = moraleMultiplier(state.morale) * achievementMultiplier(state) * rebirthMultiplier(state, 'production') * afkMultiplier;

  updateConstruction(state, dt);
  updateBuildQueue(state);
  // From here on buildings only switch on and off, so per-base sums can be remembered for the tick.
  setTickCache(true);
  updateLog(state, dt);
  const accidentSolar = updateAccidents(state, dt);
  const day = isDay(state);
  const solarMultiplier = (day ? 1 : 0) * accidentSolar;

  const ratesByBase: Record<string, Rates> = {};
  const flows: Flows = { made: {}, used: {}, by: { made: {}, used: {} } };
  const runs: Record<number, BuildingRun> = {};
  const output: Record<number, Rates> = {};
  const power: Record<string, PowerReport> = {};
  const terraRaw: TerraformRates = {};
  let rp = 0;

  for (const base of state.bases) {
    const report = updatePower(state, base, dt, solarMultiplier);
    power[base.id] = report;
    // One morale hit per brownout episode, not one per flicker at the edge of an empty battery.
    if (report.brownout) {
      if (!base.brownoutEpisode) state.morale = clampMorale(state.morale + BALANCE.morale.onBrownout);
      base.brownoutEpisode = true;
      base.powerOkFor = 0;
    } else if (base.brownoutEpisode) {
      base.powerOkFor = (base.powerOkFor ?? 0) + dt;
      if (base.powerOkFor >= BALANCE.morale.brownoutClearSeconds) base.brownoutEpisode = false;
    }
    if (report.brownout && !day) state.daylight.nightClean = false;
    if (base.buildings.some((b) => b.type === 'escapeCapsule')) {
      if (state.spoolJob !== null && report.spoolMakerPowered) {
        flows.made.spool = (flows.made.spool ?? 0) + 1 / SPOOL_MAKER.seconds;
        addFlowBy(flows, 'made', 'spool', 'spoolMaker', 1 / SPOOL_MAKER.seconds);
      }
      updateSpoolMaker(state, base, dt, report.spoolMakerPowered, storageCap(state, 'spool', base));
    }
    const toolFraction = updateTools(state, base, dt);
    const local: Rates = {};
    rp += runBuildings(state, base, dt, productionMultiplier, toolFraction, storageCaps(state, base), local, flows, runs, output, terraRaw);
    ratesByBase[base.id] = local;
    for (const [id, r] of Object.entries(local) as [keyof Rates, number][]) rates[id] = (rates[id] ?? 0) + r;
  }

  const terraform = applyTerraform(state, terraRaw, dt);
  updateResearch(state, rp);
  updateRover(state, dt);
  updateLife(state, dt, rates, flows);
  updateMorale(state, dt);
  const landed = updateArrivals(state, dt);
  const cometHits = updateComets(state, dt);
  updateShield(state, dt);
  updateDaylight(state, day);
  const newAchievements = updateAchievements(state, now);
  updateScenes(state);
  updateHistory(state, power);
  updateMilestones(state, now);
  runAutomation(state, dt, power, day, now);
  updateRebirth(state, dt);

  return { rates, ratesByBase, power, day, afkMultiplier, productionMultiplier, solarMultiplier, newAchievements, flows, runs, output, rpPerSecond: rp / dt, landed, terraform, cometHits };
}

/** Counts nights survived without any brownout (for "Lights On"). */
function updateDaylight(state: GameState, day: boolean) {
  const d = state.daylight;
  if (d.wasDay && !day) d.nightClean = true;
  if (!d.wasDay && day && d.nightClean) state.stats.nightsWithoutBrownout += 1;
  d.wasDay = day;
}

/**
 * Splits a long real-time gap into steps of `step` seconds (normally one tick). Used by the
 * browser loop and tests; the loop passes a longer step when it has to catch up.
 */
export function advance(state: GameState, seconds: number, now: number = Date.now(), step: number = BALANCE.tickSeconds): Telemetry | null {
  let last: Telemetry | null = null;
  let left = seconds;
  while (left > 1e-9) {
    const dt = Math.min(step, left);
    last = tick(state, dt, now);
    left -= dt;
  }
  return last;
}
