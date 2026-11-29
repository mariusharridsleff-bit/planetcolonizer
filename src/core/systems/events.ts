import { ACCIDENTS, BALANCE, LOG_MESSAGES, RESOURCE_IDS, type LogEffect, type LogMessageDef } from '../../data';
import { storageCap } from '../queries';
import type { GameState } from '../state';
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
          if (d) state.resources[id] = Math.max(0, Math.min(storageCap(state, id), state.resources[id] + d));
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

export function updateLog(state: GameState, dt: number): void {
  for (const def of LOG_MESSAGES) {
    if (def.trigger.kind === 'runTime' && !state.firedLog.includes(def.id) && state.simSeconds >= def.trigger.seconds) {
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

/** Returns the solar multiplier from active accidents (1 = normal). */
export function updateAccidents(state: GameState, dt: number): number {
  for (const def of ACCIDENTS) {
    if (def.firstAtSeconds === null || state.firedAccidents.includes(def.id)) continue;
    if (def.effect.kind !== 'solarMultiplier') continue; // TODO: equipmentFault and microMeteor
    if (state.simSeconds >= def.firstAtSeconds - def.warningSeconds) {
      state.firedAccidents.push(def.id);
      state.accidents.push({ id: def.id, warning: def.warningSeconds, remaining: def.durationSeconds });
    }
  }

  let solar = 1;
  for (const a of state.accidents) {
    const def = ACCIDENTS.find((d) => d.id === a.id);
    if (!def) continue;
    if (a.warning > 0) {
      a.warning = Math.max(0, a.warning - dt);
      continue;
    }
    if (def.effect.kind === 'solarMultiplier') solar = Math.min(solar, def.effect.value);
    a.remaining -= dt;
    if (a.remaining <= 0 && a.id === 'solarStorm') state.stats.stormsSurvived += 1;
  }
  state.accidents = state.accidents.filter((a) => a.remaining > 0);
  return solar;
}
