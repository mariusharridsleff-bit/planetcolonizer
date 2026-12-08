import {
  ACCIDENT_NOTICE_SECONDS,
  ACCIDENTS,
  BALANCE,
  BUILDINGS,
  LOG_MESSAGES,
  RESOURCE_IDS,
  RESOURCES,
  SPOOL_MAKER,
  TECHS,
  WEATHER_BOONS,
  type AccidentCondition,
  type AccidentDef,
  type LogEffect,
  type LogMessageDef,
} from '../../data';
import { isDay, stockOf, storageCap } from '../queries';
import { deferArk, earthHabitability, limitArk } from './arrivals';
import { nextRandom, pickRandom } from '../rng';
import type { ActiveAccident, Base, GameState, PlacedBuilding } from '../state';
import { clampMorale } from './life';

export type GameEvent = 'domeBuilt';

// ---------- Log messages from Earth and the arks ----------

export function logDef(id: string): LogMessageDef | undefined {
  return LOG_MESSAGES.find((m) => m.id === id);
}

/** The text and choices of a message in the log: made by the engine (arks), or from LOG_MESSAGES. */
export function messageDef(msg: { id: string; custom?: LogMessageDef }): LogMessageDef | undefined {
  return msg.custom ?? logDef(msg.id);
}

/** Puts an engine-made message in the log (ark announcements, lost arks). */
export function pushCustomLog(state: GameState, def: LogMessageDef): void {
  state.log.push({
    id: def.id,
    arrivedAt: state.simSeconds,
    deadline: def.choices?.length ? BALANCE.logChoiceDeadlineSeconds : null,
    answered: null,
    expired: false,
    custom: def,
  });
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
          // Cargo from Earth lands at the first base.
          if (!d) continue;
          const home = state.bases[0];
          const store = stockOf(state, home, id);
          store[id] = Math.max(0, Math.min(storageCap(state, id, home), store[id] + d));
        }
        break;
      case 'morale':
        state.morale = clampMorale(state.morale + e.delta);
        break;
      case 'arkExtra':
        state.arrivals.size += e.colonists;
        break;
      case 'arkLimit':
        limitArk(state, e.wave, e.size);
        break;
      case 'arkDefer':
        deferArk(state, e.wave);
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
  return state.domeAt + Math.max(seconds - BALANCE.planDomeSeconds, BALANCE.eventsAfterDomeSeconds);
}

export function updateLog(state: GameState, dt: number): void {
  for (const def of LOG_MESSAGES) {
    if (state.firedLog.includes(def.id)) continue;
    if (def.trigger.kind === 'runTime') {
      const at = eventTime(state, def.trigger.seconds);
      if (at !== null && state.simSeconds >= at) pushLog(state, def);
    } else if (def.trigger.kind === 'earthBelow') {
      // News from Earth waits for the dome too: before it you are alone.
      if (state.domeAt !== null && state.simSeconds >= state.domeAt + BALANCE.eventsAfterDomeSeconds && earthHabitability(state) < def.trigger.percent) pushLog(state, def);
    }
  }
  for (const msg of state.log) {
    if (msg.deadline === null || msg.answered !== null || msg.expired) continue;
    msg.deadline -= dt;
    if (msg.deadline <= 0) {
      // Absence is punished: the worst choice is made for you, and morale drops.
      const def = messageDef(msg);
      msg.expired = true;
      msg.deadline = 0;
      if (def?.choices && def.worst !== undefined) applyLogEffects(state, def.choices[def.worst]!.effects);
      state.morale = clampMorale(state.morale + BALANCE.morale.onIgnoredMessage);
    }
  }
}

// ---------- Accidents ----------

/**
 * Safety research (Marius, 08.12): `gap` stretches the time between random accidents, `severity`
 * scales their harm. Both stack over every researched tech.
 */
export function accidentSafety(state: GameState): { gap: number; severity: number; droneSpools: number | null } {
  let gap = 1;
  let severity = 1;
  let droneSpools: number | null = null;
  for (const id of state.research.done) {
    const sf = TECHS[id]?.safety;
    if (!sf) continue;
    gap *= sf.gap ?? 1;
    severity *= sf.severity ?? 1;
    if (sf.droneSpools !== undefined) droneSpools = Math.min(droneSpools ?? Infinity, sf.droneSpools);
  }
  return { gap, severity, droneSpools };
}

/**
 * Repair Drones (Marius, 08.12): fix a fault, stall or leak at once, paid in Spools from the base it
 * happens at. Returns true when they did (the accident does no harm).
 */
function dronesFix(state: GameState, base: Base | undefined): boolean {
  const { droneSpools } = accidentSafety(state);
  if (droneSpools === null) return false;
  const store = stockOf(state, base ?? state.bases[0], 'spool');
  if (store.spool < droneSpools) return false;
  store.spool -= droneSpools;
  state.stats.droneRepairs = (state.stats.droneRepairs ?? 0) + 1;
  return true;
}

const droneText = (cost: number) => `Repair Drones fixed it at once (${cost} Spools). No harm done.`;

/** The solar multiplier of a storm after safety research (half the loss at severity 0.5). */
export function softenedSolar(value: number, severity: number): number {
  return 1 - (1 - value) * severity;
}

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
  // A regional storm stays over the base you were at when it began, so its cloud does not follow you.
  const baseId = def.area === 'region' ? state.currentBaseId : undefined;
  state.accidents.push({ id: def.id, warning: def.warningSeconds, remaining: def.durationSeconds, ...(baseId ? { baseId } : {}) });
}

/** The instant part of an accident, applied once when the warning runs out. */
function applyHit(state: GameState, a: ActiveAccident, def: AccidentDef) {
  a.hit = true;
  const effect = def.effect;
  const { severity } = accidentSafety(state);
  if (effect.kind === 'equipmentFault') {
    const target = pickRandom(state, faultCandidates(state));
    if (target && dronesFix(state, target.base)) {
      Object.assign(a, { baseId: target.base.id, uid: target.b.uid });
      a.outcome = `${BUILDINGS[target.b.type].name} at ${target.base.name} faulted. ${droneText(accidentSafety(state).droneSpools!)}`;
    } else if (target) {
      target.b.broken = true;
      Object.assign(a, { baseId: target.base.id, uid: target.b.uid });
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
      a.baseId = target.base.id;
      target.base.buildings = target.base.buildings.filter((b) => b.uid !== target.b.uid);
      a.outcome = `It hit a Solar Panel at ${target.base.name}. Print a new one.`;
    } else {
      const home = state.bases[0];
      a.baseId = home?.id;
      const store = stockOf(state, home, 'ironOre');
      const before = store.ironOre;
      store.ironOre = Math.min(storageCap(state, 'ironOre', home), before + effect.ironOre);
      a.outcome = `It hit the ground near ${home?.name ?? 'your base'} and left ${Math.round(store.ironOre - before)} kg Iron Ore.`;
    }
  } else if (effect.kind === 'stall') {
    const targets = state.bases.flatMap((base) =>
      base.buildings
        .filter((b) => {
          const d = BUILDINGS[b.type];
          const match = effect.categories.includes(d.category) || (effect.types ?? []).includes(b.type);
          // Only running machines: an accident never hits an empty or switched-off building.
          return match && b.status === 'active' && b.enabled && b.powered && !b.broken && !(b.stalled && b.stalled > 0);
        })
        .map((b) => ({ base, b })),
    );
    const target = pickRandom(state, targets);
    if (target && dronesFix(state, target.base)) {
      Object.assign(a, { baseId: target.base.id, uid: target.b.uid });
      a.outcome = `${BUILDINGS[target.b.type].name} at ${target.base.name}: ${droneText(accidentSafety(state).droneSpools!)}`;
    } else if (target) {
      const seconds = Math.round(effect.seconds * severity);
      target.b.stalled = seconds;
      Object.assign(a, { baseId: target.base.id, uid: target.b.uid });
      a.outcome = `${BUILDINGS[target.b.type].name} at ${target.base.name} stopped for ${seconds} s.`;
    } else a.outcome = 'Nothing was running there. No harm done.';
  } else if (effect.kind === 'leak') {
    a.baseId = state.bases.find((b) => b.buildings.some((x) => x.type === 'pressureDome'))?.id;
    const have = state.resources[effect.resource];
    const lost = Math.min(have, Math.max(effect.min, have * effect.share) * severity);
    if (dronesFix(state, state.bases.find((b) => b.id === a.baseId))) {
      a.outcome = droneText(accidentSafety(state).droneSpools!);
    } else {
      state.resources[effect.resource] -= lost;
      a.outcome = `Lost ${lost.toFixed(1)} ${effect.resource === 'water' ? 'L' : 'kg'} ${RESOURCES[effect.resource].name}.`;
    }
  } else if (effect.kind === 'roverDelay') {
    const seconds = Math.round(effect.seconds * severity);
    state.rover.remaining += seconds;
    a.regionId = state.rover.targetRegion ?? undefined;
    a.outcome = `The Rover needs ${seconds} s more.`;
  } else if (effect.kind === 'spoolJam') {
    a.baseId = state.bases.find((b) => b.buildings.some((x) => x.type === 'escapeCapsule'))?.id;
    if (state.spoolJob !== null) {
      state.spoolJob = null;
      const home = state.bases.find((b) => b.buildings.some((x) => x.type === 'escapeCapsule')) ?? state.bases[0];
      stockOf(state, home, 'regolith').regolith += SPOOL_MAKER.regolith;
    }
    a.outcome = 'Start a new Spool when you are ready.';
  } else if (effect.kind === 'solarMultiplier' && severity < 1) {
    const loss = Math.round((1 - softenedSolar(effect.value, severity)) * 100);
    a.outcome = `Hardened panels: solar output is down ${loss} % instead of ${Math.round((1 - effect.value) * 100)} %.`;
  }
  if (def.durationSeconds === 0) a.remaining = ACCIDENT_NOTICE_SECONDS;
}

function conditionHolds(state: GameState, c: AccidentCondition): boolean {
  switch (c) {
    case 'night':
      return !isDay(state);
    case 'colonists':
      return state.colonists > 0;
    case 'roverOut':
      return state.rover.targetRegion !== null && state.rover.remaining > 10;
    case 'spoolJob':
      return state.spoolJob !== null;
  }
}

/** Fixed accidents fire once at their time; random ones are rescheduled after each hit. */
function scheduleAccidents(state: GameState) {
  const { gap } = accidentSafety(state);
  for (const def of ACCIDENTS) {
    // Late accidents wait for their phase, and then start a fresh clock.
    if (def.minPhase && state.phase < def.minPhase) continue;
    if (def.random) {
      const r = def.random;
      const from = eventTime(state, r.fromSeconds);
      if (from === null || state.simSeconds < from) continue;
      const at = state.accidentSchedule[def.id];
      if (at === undefined) {
        const start = def.minPhase ? state.simSeconds : from;
        state.accidentSchedule[def.id] = start + nextRandom(state) * r.minGapSeconds * gap;
        continue;
      }
      if (state.simSeconds < at) continue;
      // Nothing to hit right now (no night, no colonists, no Rover out...): try again in 30 s.
      if (def.condition && !conditionHolds(state, def.condition)) {
        state.accidentSchedule[def.id] = state.simSeconds + 30;
        continue;
      }
      state.accidentSchedule[def.id] = state.simSeconds + r.minGapSeconds * gap * (1 + nextRandom(state));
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
  const { severity } = accidentSafety(state);

  let solar = 1;
  for (const a of state.accidents) {
    const def = ACCIDENTS.find((d) => d.id === a.id);
    if (!def) continue;
    if (a.warning > 0) {
      a.warning = Math.max(0, a.warning - dt);
      if (a.warning > 0) continue;
    }
    if (!a.hit) applyHit(state, a, def);
    if (def.effect.kind === 'solarMultiplier') solar = Math.min(solar, softenedSolar(def.effect.value, severity));
    a.remaining -= dt;
    if (a.remaining <= 0 && (a.id === 'solarStorm' || a.id === 'dustStorm' || a.id === 'globalDustStorm')) state.stats.stormsSurvived += 1;
  }
  state.accidents = state.accidents.filter((a) => a.warning > 0 || a.remaining > 0);
  return solar * updateWeatherBoons(state, dt, solar < 1);
}

/**
 * Good weather now and then (Marius, 08.12). Never during a storm: a storm cuts a spell short.
 * Returns the solar bonus (1 = none).
 */
function updateWeatherBoons(state: GameState, dt: number, stormy: boolean): number {
  const w = (state.weather ??= { id: null, remaining: 0, nextAt: null });
  if (w.id) {
    w.remaining -= dt;
    if (w.remaining <= 0 || stormy) Object.assign(w, { id: null, remaining: 0 });
  }
  for (const def of WEATHER_BOONS) {
    if (state.phase < def.minPhase) continue;
    if (w.nextAt === null) w.nextAt = state.simSeconds + def.minGapSeconds * (0.5 + nextRandom(state));
    if (w.id || stormy || state.simSeconds < w.nextAt) continue;
    Object.assign(w, { id: def.id, remaining: def.durationSeconds, nextAt: state.simSeconds + def.minGapSeconds * (1 + nextRandom(state)) });
  }
  const now = WEATHER_BOONS.find((d) => d.id === w.id);
  return now ? now.solar : 1;
}

/**
 * The Weather field (Marius, 08.12): storms that cut solar power, shown from their warning (1–2 min
 * for the big ones) until they pass. The worst one first; empty means clear skies.
 */
export interface WeatherItem {
  id: string;
  name: string;
  /** Coming (seconds until it hits) or here (seconds left). */
  stage: 'coming' | 'here';
  seconds: number;
  /** Solar output while it lasts, 0–1 (after Storm Hardening), or above 1 for good weather. */
  solar: number;
  /** Good weather (Clear Skies) rather than a storm. */
  good?: boolean;
}

export function weatherReport(state: GameState): WeatherItem[] {
  const { severity } = accidentSafety(state);
  const out: WeatherItem[] = [];
  for (const a of state.accidents) {
    const def = ACCIDENTS.find((d) => d.id === a.id);
    if (!def || def.effect.kind !== 'solarMultiplier') continue;
    const solar = softenedSolar(def.effect.value, severity);
    out.push(a.warning > 0 ? { id: def.id, name: def.name, stage: 'coming', seconds: a.warning, solar } : { id: def.id, name: def.name, stage: 'here', seconds: a.remaining, solar });
  }
  out.sort((x, y) => x.solar - y.solar);
  const boon = WEATHER_BOONS.find((d) => d.id === state.weather?.id);
  if (boon) out.push({ id: boon.id, name: boon.name, stage: 'here', seconds: state.weather!.remaining, solar: boon.solar, good: true });
  return out;
}
