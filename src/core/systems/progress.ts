import { BALANCE, BUILDINGS, DEPOSIT_KINDS, DEPOSIT_RULES, DEPOSITS, TECHS, REGIONS, BASE_SITES, type DepositKind } from '../../data';
import { rationsFactor, siteName, sitesFound, stockOf } from '../queries';
import type { Base, GameState } from '../state';
import { emitEvent, pushCustomLog } from './events';
import { startArrivals } from './arrivals';
import { rebirthMultiplier } from '../boosts';

/** Printing, in-place upgrades, Overdrive timers. One print job at a time per base. */
export function updateConstruction(state: GameState, dt: number): void {
  for (const base of state.bases) {
    if (base.domeExpanding) {
      base.domeExpanding = Math.max(0, base.domeExpanding - dt);
      if (base.domeExpanding === 0) {
        base.domeLevel = (base.domeLevel ?? 1) + 1;
        delete base.domeExpanding;
      }
    }
    // One print job at a time, more with Printer Mk II and every Print Bay on the base.
    const mk2 = state.research.done.includes('printerMk2');
    let slots = printSlots(state, base);
    const speed = (mk2 ? BALANCE.printerMk2.speed : 1) * rationsFactor(state) * rebirthMultiplier(state, 'printSpeed');
    for (const b of base.buildings) {
      if (b.boost > 0) b.boost = Math.max(0, b.boost - dt);
      if (b.stalled) b.stalled = b.stalled > dt ? b.stalled - dt : 0;
      if (b.boostCooldown > 0) b.boostCooldown = Math.max(0, b.boostCooldown - dt);

      if (b.status === 'printing') {
        if (slots <= 0) continue;
        slots--;
        b.timer -= dt * speed;
        if (b.timer <= 0) finishBuilding(state, b.type);
        if (b.timer <= 0) b.status = 'active';
      } else if (b.status === 'upgrading') {
        b.timer -= dt * rationsFactor(state);
        if (b.timer <= 0 && b.upgradeTo) {
          b.type = b.upgradeTo;
          b.upgradeTo = undefined;
          b.status = 'active';
          b.workers = Math.min(b.workers, BUILDINGS[b.type].workerSlots);
          finishBuilding(state, b.type);
        }
      }
    }
  }
}

function finishBuilding(state: GameState, type: keyof typeof BUILDINGS) {
  if (!state.stats.everBuilt.includes(type)) state.stats.everBuilt.push(type);
  if (type === 'pressureDome' && state.domeAt === null) {
    state.domeAt = state.simSeconds;
    state.phase = 2;
    startArrivals(state); // the first ark is already on its way
    emitEvent(state, 'domeBuilt');
  }
}

export function updateResearch(state: GameState, rp: number): void {
  const r = state.research;
  if (!r.active) return;
  r.progressRp += rp;
  const cost = TECHS[r.active].costRp;
  if (r.progressRp >= cost) {
    r.done.push(r.active);
    if (r.active === 'interBaseTransport') poolStocks(state);
    const phase = TECHS[r.active].startsPhase;
    if (phase && state.phase < phase) state.phase = phase;
    r.active = null;
    r.progressRp = 0;
  }
}

/**
 * The Rover (Marius, 03.12): an expedition explores a region (its big deposits become known), a
 * survey finds a small deposit near a base and adds it to that base.
 */
export function updateRover(state: GameState, dt: number): void {
  const rover = state.rover;
  if (!rover.targetRegion && !rover.surveyBaseId) return;
  rover.remaining -= dt;
  if (rover.remaining > 0) return;
  const target = rover.targetRegion;
  if (target && !state.exploredRegions.includes(target)) state.exploredRegions.push(target);
  else if (target) scoutSite(state, target);
  if (rover.surveyBaseId) {
    const base = state.bases.find((b) => b.id === rover.surveyBaseId);
    if (base) finishSurvey(state, base);
  }
  state.rover = { targetRegion: null, remaining: 0 };
}

/** An expedition to an explored region finds the next base site there (Marius, 08.12). */
function scoutSite(state: GameState, regionId: string) {
  const found = Math.min(BASE_SITES.perRegion, sitesFound(state, regionId) + 1);
  state.sitesFound[regionId] = found;
  const region = REGIONS.find((r) => r.id === regionId);
  pushCustomLog(state, {
    id: `site-${regionId}-${found}`,
    from: 'Rover',
    text: `Found ${siteName(regionId, found - 1)} in ${region?.name ?? regionId}: room for another base, with fresh deposits.`,
    trigger: { kind: 'domeBuilt' },
  });
}

/** What a survey near this base will find: more of the deposit kind that is most worn down. */
export function surveyTarget(base: Base, state?: GameState): { kind: DepositKind; size: number } | null {
  let best: DepositKind | null = null;
  let worst = -1;
  for (const kind of DEPOSIT_KINDS) {
    const d = base.deposits?.[kind];
    if (!d || d.size <= 0) continue;
    const used = d.mined / d.size;
    if (used > worst) {
      worst = used;
      best = kind;
    }
  }
  if (!best) return null;
  const n = base.surveys ?? 0;
  // Ground-Penetrating Radar and later techs see deeper: surveys find more.
  let mult = 1;
  for (const id of state?.research.done ?? []) mult *= TECHS[id].surveyMultiplier ?? 1;
  return { kind: best, size: Math.round(DEPOSIT_RULES.survey.size[best] * Math.pow(DEPOSIT_RULES.survey.sizeDecay, n) * mult) };
}

function finishSurvey(state: GameState, base: Base) {
  const found = surveyTarget(base, state);
  base.surveys = (base.surveys ?? 0) + 1;
  if (!found) return;
  const d = (base.deposits[found.kind] ??= { size: 0, mined: 0 });
  d.size += found.size;
  pushCustomLog(state, {
    id: `survey-${base.id}-${base.surveys}`,
    from: 'Rover',
    text: `Found a small ${DEPOSITS[found.kind].name} near ${base.name}: ${Math.round(found.size / 1000)} t more to mine there.`,
    trigger: { kind: 'domeBuilt' },
  });
}

export function updateSpoolMaker(state: GameState, base: Base, dt: number, powered: boolean, spoolCap: number): void {
  if (state.spoolJob === null || !powered) return;
  state.spoolJob -= dt * rationsFactor(state);
  if (state.spoolJob > 0) return;
  const store = stockOf(state, base, 'spool');
  store.spool = Math.min(spoolCap, store.spool + 1);
  state.stats.produced.spool = (state.stats.produced.spool ?? 0) + 1;
  state.spoolJob = null;
}


/** Inter-Base Transport: every base's own materials move into the shared store. */
export function poolStocks(state: GameState): void {
  for (const base of state.bases) {
    if (!base.stock) continue;
    for (const [id, n] of Object.entries(base.stock) as [keyof GameState['resources'], number][]) state.resources[id] += n;
    delete base.stock;
  }
}

/** How many buildings a base can print at the same time. */
export function printSlots(state: GameState, base: Base): number {
  const mk2 = state.research.done.includes('printerMk2') ? BALANCE.printerMk2.extraSlots : 0;
  const bays = base.buildings.filter((b) => b.type === 'printBay' && b.status === 'active' && b.enabled && b.powered).length;
  return 1 + mk2 + bays;
}
