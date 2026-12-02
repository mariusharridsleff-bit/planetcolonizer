/**
 * Alerts that point the way: each one says what is wrong and where to fix it.
 * Pure function of the state and the latest telemetry, so it can be tested and used headless.
 */
import { BALANCE, BUILDINGS, RESOURCES, TECHS, type BuildingCategory, type TechId } from '../data';
import { REPAIR_COST } from './actions';
import { hasBuilding, isTechAvailable, rationsSeconds, totalBeds } from './queries';
import type { GameState } from './state';
import type { Telemetry } from './tick';

export type AlertLevel = 'danger' | 'warn' | 'info';

export interface AlertTarget {
  /** Base to show (the Commander travels there). */
  baseId?: string;
  /** Highlight this building... */
  uid?: number;
  /** ...or every building of this category on the base. */
  category?: BuildingCategory;
  /** Open a global panel instead. */
  panel?: 'research' | 'regions' | 'log';
}

export interface Alert {
  id: string;
  level: AlertLevel;
  text: string;
  target: AlertTarget;
}

const LIFE = [
  { id: 'oxygen', category: 'oxygen', fix: 'an O₂ Generator', more: 'more O₂ Generators' },
  { id: 'water', category: 'water', fix: 'an Ice Extractor', more: 'more Ice Extractors' },
  { id: 'food', category: 'food', fix: 'a Hydro Box', more: 'more Hydro Boxes' },
] as const;

/** "12:30", or "2 h 24 min" for long spans. */
function span(seconds: number): string {
  if (seconds < 3600) return mmss(seconds);
  const m = Math.floor(seconds / 60);
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}

function mmss(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function getAlerts(state: GameState, t: Telemetry | null): Alert[] {
  const alerts: Alert[] = [];
  const current = state.currentBaseId;

  // Broken buildings (Equipment Fault).
  for (const base of state.bases) {
    for (const b of base.buildings) {
      if (!b.broken) continue;
      alerts.push({
        id: `broken-${b.uid}`,
        level: 'danger',
        text: `${BUILDINGS[b.type].name} stopped at ${base.name}. Repair (${REPAIR_COST.spool} Spool)`,
        target: { baseId: base.id, uid: b.uid },
      });
    }
  }

  // Power deficit.
  for (const base of state.bases) {
    if (!base.brownoutEpisode && !t?.power[base.id]?.brownout) continue;
    alerts.push({
      id: `brownout-${base.id}`,
      level: 'danger',
      text: `⚠ Power deficit at ${base.name}`,
      target: { baseId: base.id, category: 'power' },
    });
  }

  // Emergency Rations: the colony is hungry and slow until it grows more food.
  if (state.onRations) {
    alerts.push({
      id: 'rations',
      level: 'danger',
      text: `On Emergency Rations (${span(rationsSeconds(state))} left): half speed, manual work 50 %. Grow more food`,
      target: { baseId: current, category: 'food' },
    });
  }

  // Life support running out.
  const people = state.colonists + 1;
  for (const life of LIFE) {
    if (life.id === 'food' && state.onRations) continue;
    const amount = state.resources[life.id];
    const rate = t?.rates[life.id] ?? -BALANCE.consumptionPerColonist[life.id] * people;
    const name = RESOURCES[life.id].name;
    const warnAt = life.id === 'food' ? BALANCE.alerts.foodWarningSeconds : BALANCE.alerts.lifeWarningSeconds;
    if (amount <= 0 && state.colonists > 0) {
      alerts.push({ id: `life-${life.id}`, level: 'danger', text: `Out of ${name}! Colonists are dying. Build ${life.fix}`, target: { baseId: current, category: life.category } });
    } else if (rate < 0 && amount / -rate < warnAt) {
      const then = life.id === 'food' && state.rations > 0 ? ' (then Emergency Rations, half speed)' : '';
      alerts.push({ id: `life-${life.id}`, level: 'warn', text: `${name} runs out in ${mmss(amount / -rate)}${then}. Build ${life.more}`, target: { baseId: current, category: life.category } });
    }
  }

  // Colonists waiting for an answer from you.
  for (const msg of state.log) {
    if (msg.deadline === null || msg.answered !== null || msg.expired) continue;
    alerts.push({ id: `log-${msg.id}`, level: 'warn', text: `The stations need an answer (${mmss(msg.deadline)})`, target: { panel: 'log' } });
  }

  // Unhappy stations send nobody down.
  if (state.domeAt !== null && state.stationMorale < BALANCE.stations.noPodsBelow + 5) {
    alerts.push({
      id: 'stations',
      level: state.stationMorale < BALANCE.stations.noPodsBelow ? 'danger' : 'warn',
      text: state.stationMorale < BALANCE.stations.noPodsBelow
        ? 'The stations are too unhappy to send anyone. Send supplies'
        : `Station morale is low (${Math.round(state.stationMorale)} %). Send supplies`,
      target: { panel: 'log' },
    });
  }

  // Drop pods cannot land without beds.
  if (state.domeAt !== null && totalBeds(state) - state.colonists < BALANCE.dropPods.minFreeBeds) {
    alerts.push({ id: 'beds', level: 'info', text: 'No free beds: drop pods cannot land. Print a Bunk Pod', target: { baseId: current, category: 'housing' } });
  }

  // Idle hands.
  const assigned = state.bases.reduce((s, base) => s + base.buildings.reduce((n, b) => n + b.workers, 0), 0);
  const idle = state.colonists - assigned;
  if (idle > 0) {
    const withRoom = state.bases.find((base) =>
      base.buildings.some((b) => b.status === 'active' && b.workers < BUILDINGS[b.type].workerSlots),
    );
    if (withRoom) {
      alerts.push({ id: 'idle', level: 'info', text: `${idle} idle colonist${idle === 1 ? '' : 's'}: put them to work`, target: { baseId: withRoom.id } });
    }
  }

  // Research lab with nothing to do.
  const hasLab = state.bases.some((b) => hasBuilding(b, 'researchLab'));
  if (hasLab && !state.research.active && (Object.keys(TECHS) as TechId[]).some((id) => isTechAvailable(state, id))) {
    alerts.push({ id: 'research', level: 'info', text: 'Research Lab is idle. Pick a technology', target: { panel: 'research' } });
  }

  const order: Record<AlertLevel, number> = { danger: 0, warn: 1, info: 2 };
  return alerts.sort((a, b) => order[a.level] - order[b.level]);
}
