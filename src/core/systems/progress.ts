import { BALANCE, BUILDINGS, TECHS } from '../../data';
import { rationsFactor, stockOf } from '../queries';
import type { Base, GameState } from '../state';
import { emitEvent } from './events';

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
    const speed = (mk2 ? BALANCE.printerMk2.speed : 1) * rationsFactor(state);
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
    if (r.active === 'interBaseTransport') poolStocks(state);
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
