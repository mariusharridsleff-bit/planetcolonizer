import { BUILDINGS, SPOOL_MAKER, TECHS } from '../../data';
import type { GameState } from '../state';
import { emitEvent } from './events';

/** Printing, in-place upgrades, Overdrive timers. One print job at a time per base. */
export function updateConstruction(state: GameState, dt: number): void {
  for (const base of state.bases) {
    let printerBusy = false;
    for (const b of base.buildings) {
      if (b.boost > 0) b.boost = Math.max(0, b.boost - dt);
      if (b.boostCooldown > 0) b.boostCooldown = Math.max(0, b.boostCooldown - dt);

      if (b.status === 'printing') {
        if (printerBusy) continue;
        printerBusy = true;
        b.timer -= dt;
        if (b.timer <= 0) finishBuilding(state, b.type);
        if (b.timer <= 0) b.status = 'active';
      } else if (b.status === 'upgrading') {
        b.timer -= dt;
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
    state.dropPods.timer = 10; // first pod arrives shortly after the dome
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
    r.active = null;
    r.progressRp = 0;
  }
}

export function updateRover(state: GameState, dt: number): void {
  const rover = state.rover;
  if (!rover.targetRegion) return;
  rover.remaining -= dt;
  if (rover.remaining <= 0) {
    if (!state.exploredRegions.includes(rover.targetRegion)) state.exploredRegions.push(rover.targetRegion);
    rover.targetRegion = null;
    rover.remaining = 0;
  }
}

export function updateSpoolMaker(state: GameState, dt: number, powered: boolean, spoolCap: number): void {
  if (state.spoolJob === null || !powered) return;
  state.spoolJob -= dt;
  if (state.spoolJob > 0) return;
  state.resources.spool = Math.min(spoolCap, state.resources.spool + 1);
  state.stats.produced.spool = (state.stats.produced.spool ?? 0) + 1;
  state.spoolJob = null;
  if (state.upgrades.includes('autoSpooler') && state.resources.regolith >= SPOOL_MAKER.regolith && state.resources.spool < spoolCap) {
    state.resources.regolith -= SPOOL_MAKER.regolith;
    state.spoolJob = SPOOL_MAKER.seconds;
  }
}

