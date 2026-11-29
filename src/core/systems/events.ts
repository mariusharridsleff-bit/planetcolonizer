import {
  ACCIDENT_NOTICE_SECONDS,
  ACCIDENTS,
  BALANCE,
  BUILDINGS,
  LOG_MESSAGES,
  RESOURCE_IDS,
  type AccidentDef,
  type LogEffect,
  type LogMessageDef,
} from '../../data';
import { stockOf, storageCap } from '../queries';
import { nextRandom, pickRandom } from '../rng';
import type { ActiveAccident, Base, GameState, PlacedBuilding } from '../state';
import { clampMorale } from './life';

export type GameEvent = 'domeBuilt';

// ---------- Log messages from the space stations ----------

export function logDef(id: string): LogMessageDef | undefined {
  return LOG_MESSAGES.find((m) => m.id === id);
}

function pushLog(state: GameState, def: LogMessageDef) {
  state.firedLog.push(def.id);
  state.log.push({
    id: def.id,
    arrivedAt: state.simSeconds,
    deadline: def.choices?.length ? BALANCE.logChoiceDeadlineSeconds : null,
    answered: null,
    expired: false,
  });
}

/** Fires event-triggered messages (e.g. when the Pressure Dome is done). */
export function emitEvent(state: GameState, event: GameEvent): void {
  for (const def of LOG_MESSAGES) {
    if (state.firedLog.includes(def.id)) continue;
    if (def.trigger.kind === event) pushLog(state, def);
  }
}

export function applyLogEffects(state: GameState, effects: LogEffect[]): void {
  for (const e of effects) {
    switch (e.kind) {
      case 'resources':
        for (const id of RESOURCE_IDS) {
          const d = e.amounts[id];
          // Cargo from the stations lands at the first base.
          if (!d) continue;
          const home = state.bases[0];
          const store = stockOf(state, home, id);
          store[id] = Math.max(0, Math.min(storageCap(state, id, home), store[id] + d));
        }
        break;
      case 'morale':
        state.morale = clampMorale(state.morale + e.delta);
        break;
      case 'nextPodSize':
        state.dropPods.nextPodSize = e.colonists;
        break;
    }
  }
}

/**
 * Events wait for the first Pressure Dome: before it you are alone and nobody asks anything
 * of you. Returns the earliest run time an event planned for `seconds` may happen, or null.
 */
export function eventTime(state: GameState, seconds: number): number | null {
  if (state.domeAt === null) return null;
  return Math.max(seconds, state.domeAt + BALANCE.eventsAfterDomeSeconds);
}

export function updateLog(state: GameState, dt: number): void {
  for (const def of LOG_MESSAGES) {
    if (def.trigger.kind !== 'runTime' || state.firedLog.includes(def.id)) continue;
    const at = eventTime(state, def.trigger.seconds);
    if (at !== null && state.simSeconds >= at) {
      pushLog(state, def);
    }
  }
  for (const msg of state.log) {
    if (msg.deadline === null || msg.answered !== null || msg.expired) continue;
    msg.deadline -= dt;
    if (msg.deadline <= 0) {
      // Absence is punished: the worst choice, plus lower morale and smaller drop pods.
      const def = logDef(msg.id);
      msg.expired = true;
      msg.deadline = 0;
      if (def?.choices && def.worst !== undefined) applyLogEffects(state, def.choices[def.worst]!.effects);
      state.morale = clampMorale(state.morale + BALANCE.morale.onIgnoredMessage);
      state.dropPods.penaltyPods += BALANCE.dropPods.penaltyPods;
    }
  }
}

// ---------- Accidents ----------

/** Buildings an Equipment Fault can hit: running machines (not the capsule, not projects). */
function faultCandidates(state: GameState): { base: Base; b: PlacedBuilding }[] {
  const out: { base: Base; b: PlacedBuilding }[] = [];
  for (const base of state.bases) {
    for (const b of base.buildings) {
      const def = BUILDINGS[b.type];
      if (b.status !== 'active' || b.broken || def.category === 'core' || def.category === 'project') continue;
      if (def.powerKw < 0 || def.outputs || def.rpPerWorker) out.push({ base, b });
    }
  }
  return out;
}

function startAccident(state: GameState, def: AccidentDef) {
  state.accidents.push({ id: def.id, warning: def.warningSeconds, remaining: def.durationSeconds });
}

/** The instant part of an accident, applied once when the warning runs out. */
function applyHit(state: GameState, a: ActiveAccident, def: AccidentDef) {
  a.hit = true;
  const effect = def.effect;
  if (effect.kind === 'equipmentFault') {
    const target = pickRandom(state, faultCandidates(state));
    if (target) {
      target.b.broken = true;
      a.outcome = `${BUILDINGS[target.b.type].name} stopped at ${target.base.name}. Repair it (${effect.repairCost.spool} Spool).`;
    } else {
      a.outcome = 'A fault in the capsule wiring. Nothing important broke.';
    }
  } else if (effect.kind === 'microMeteor') {
    // The first meteor of a run always misses (the first of each accident type is mild).
    const first = state.stats.meteorsSeen === 0;
    state.stats.meteorsSeen += 1;
    const panels = state.bases.flatMap((base) =>
      base.buildings.filter((b) => b.type === 'solarPanel' && b.status === 'active').map((b) => ({ base, b })),
    );
    const hitsPanel = !first && panels.length > 0 && nextRandom(state) < effect.hitPanelChance;
    const target = hitsPanel ? pickRandom(state, panels) : undefined;
    if (target) {
      target.base.buildings = target.base.buildings.filter((b) => b.uid !== target.b.uid);
      a.outcome = `It hit a Solar Panel at ${target.base.name}. Print a new one.`;
    } else {
      const home = state.bases[0];
      const store = stockOf(state, home, 'ironOre');
      const before = store.ironOre;
      store.ironOre = Math.min(storageCap(state, 'ironOre', home), before + effect.ironOre);
      a.outcome = `It hit the ground near ${home?.name ?? 'your base'} and left ${Math.round(store.ironOre - before)} kg Iron Ore.`;
    }
  }
  if (def.durationSeconds === 0) a.remaining = ACCIDENT_NOTICE_SECONDS;
}

/** Fixed accidents fire once at their time; random ones are rescheduled after each hit. */
function scheduleAccidents(state: GameState) {
  for (const def of ACCIDENTS) {
    if (def.random) {
      const r = def.random;
      const from = eventTime(state, r.fromSeconds);
      if (from === null || state.simSeconds < from) continue;
      const at = state.accidentSchedule[def.id];
      if (at === undefined) {
        state.accidentSchedule[def.id] = from + nextRandom(state) * r.minGapSeconds;
        continue;
      }
      if (state.simSeconds < at) continue;
      state.accidentSchedule[def.id] = state.simSeconds + r.minGapSeconds * (1 + nextRandom(state));
      if (!state.firedAccidents.includes(def.id)) state.firedAccidents.push(def.id);
      startAccident(state, def);
    } else if (def.firstAtSeconds !== null && !state.firedAccidents.includes(def.id)) {
      const at = eventTime(state, def.firstAtSeconds - def.warningSeconds);
      if (at !== null && state.simSeconds >= at) {
        state.firedAccidents.push(def.id);
        startAccident(state, def);
      }
    }
  }
}

/** Returns the solar multiplier from active accidents (1 = normal). */
export function updateAccidents(state: GameState, dt: number): number {
  scheduleAccidents(state);

  let solar = 1;
  for (const a of state.accidents) {
    const def = ACCIDENTS.find((d) => d.id === a.id);
    if (!def) continue;
    if (a.warning > 0) {
      a.warning = Math.max(0, a.warning - dt);
      if (a.warning > 0) continue;
    }
    if (!a.hit) applyHit(state, a, def);
    if (def.effect.kind === 'solarMultiplier') solar = Math.min(solar, def.effect.value);
    a.remaining -= dt;
    if (a.remaining <= 0 && a.id === 'solarStorm') state.stats.stormsSurvived += 1;
  }
  state.accidents = state.accidents.filter((a) => a.warning > 0 || a.remaining > 0);
  return solar;
}
