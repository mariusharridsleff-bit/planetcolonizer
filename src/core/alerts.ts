/**
 * Alerts that point the way: each one says what is wrong and where to fix it.
 * Pure function of the state and the latest telemetry, so it can be tested and used headless.
 */
import { BALANCE, BUILDINGS, DEPOSIT_KINDS, DEPOSITS, RESOURCES, TECHS, type BuildingCategory, type BuildingId, type TechId } from '../data';
import { REPAIR_COST } from './actions';
import { consumptionPerColonist, depositFactor, hasBuilding, hasResearchBuilding, howToMake, isBuildingUnlocked, isTechAvailable, rationsSeconds, totalBeds, type MakeHint } from './queries';
import { arkName, bedsForNextArk, orbitSecondsLeft } from './systems/arrivals';
import { moraleTarget } from './systems/morale';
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
  panel?: 'research' | 'regions' | 'log' | 'decorations';
  /** Open the build menu on this building (shortage hints, Marius 08.12). */
  build?: BuildingId;
}

/** Where a "how to make more" hint takes you: the building in the build menu, or the Research menu. */
export function makeTarget(hint: MakeHint, baseId: string): AlertTarget {
  return hint.build ? { baseId, build: hint.build } : { panel: 'research' };
}

export interface Alert {
  id: string;
  level: AlertLevel;
  text: string;
  target: AlertTarget;
}

const LIFE = [
  { id: 'oxygen', category: 'oxygen' },
  { id: 'water', category: 'water' },
  { id: 'food', category: 'food' },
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
      text: `On Emergency Rations (${span(rationsSeconds(state))} left): half speed, manual work 50 %. ${howToMake(state, 'food')?.text ?? 'Grow more food'}`,
      target: (() => { const h = howToMake(state, 'food'); return h ? makeTarget(h, current) : { baseId: current, category: 'food' as const }; })(),
    });
  }

  // Life support running out.
  const people = state.colonists + 1;
  for (const life of LIFE) {
    if (life.id === 'food' && state.onRations) continue;
    const amount = state.resources[life.id];
    const rate = t?.rates[life.id] ?? -consumptionPerColonist(state, life.id) * people;
    const name = RESOURCES[life.id].name;
    const warnAt = life.id === 'food' ? BALANCE.alerts.foodWarningSeconds : BALANCE.alerts.lifeWarningSeconds;
    // Marius, 08.12: say what to print for more, and take the player straight to it.
    const hint = howToMake(state, life.id);
    const fix = hint ? `. ${hint.text}` : '';
    const target = hint ? makeTarget(hint, current) : { baseId: current, category: life.category };
    if (amount <= 0 && state.colonists > 0) {
      alerts.push({ id: `life-${life.id}`, level: 'danger', text: `Out of ${name}! Colonists are dying${fix}`, target });
    } else if (rate < 0 && amount / -rate < warnAt) {
      const then = life.id === 'food' && state.rations > 0 ? ' (then Emergency Rations, half speed)' : '';
      alerts.push({ id: `life-${life.id}`, level: 'warn', text: `${name} runs out in ${mmss(amount / -rate)}${then}${fix}`, target });
    }
  }

  // Colonists waiting for an answer from you.
  for (const msg of state.log) {
    if (msg.deadline === null || msg.answered !== null || msg.expired) continue;
    alerts.push({ id: `log-${msg.id}`, level: 'warn', text: `Earth needs an answer (${mmss(msg.deadline)})`, target: { panel: 'log' } });
  }

  // Arks from Earth (Marius, 03.12): beds must be ready before the people land.
  const a = state.arrivals;
  const housingBase = state.bases.find((b) => b.id === current) ?? state.bases[0];
  for (const ark of a.orbit) {
    const noBeds = totalBeds(state) - state.colonists <= 0;
    const fix = noBeds
      ? isBuildingUnlocked(state, 'massDriver') ? 'Print housing (a Mass Driver Terminal keeps the ark supplied meanwhile)' : 'Print housing'
      : isBuildingUnlocked(state, 'massDriver') ? 'Build a Mass Driver Terminal' : isBuildingUnlocked(state, 'landingPad') ? 'Build a Landing Pad' : 'Research Landing Guidance';
    alerts.push({
      id: `orbit-${ark.wave}`,
      level: orbitSecondsLeft(ark) < 180 ? 'danger' : 'warn',
      text: `${ark.waiting} colonist${ark.waiting === 1 ? '' : 's'} waiting in orbit on the ${ark.name} (supplies for ${mmss(orbitSecondsLeft(ark))}). ${fix}`,
      target: noBeds || !isBuildingUnlocked(state, 'landingPad') ? { baseId: housingBase?.id, category: 'housing' } : { baseId: housingBase?.id, category: 'landing' },
    });
  }
  if (a.announced && a.nextAt !== null && a.size > 0) {
    const room = bedsForNextArk(state);
    if (a.size > room) {
      alerts.push({
        id: 'ark-beds',
        level: 'warn',
        text: `The ${arkName(a.wave)} arrives in ${mmss(a.nextAt - state.simSeconds)} with ${a.size}: beds for ${room}. Print housing`,
        target: { baseId: housingBase?.id, category: 'housing' },
      });
    }
  }

  // Morale (08.12): Decorations lift it once they open at 15 000 colonists, but only with staff.
  if (isBuildingUnlocked(state, 'canteen')) {
    const target = moraleTarget(state).target;
    const decorations = state.bases.flatMap((b) => b.buildings).filter((b) => BUILDINGS[b.type].amenity && b.status === 'active');
    const unstaffed = decorations.find((b) => b.workers === 0);
    if (!decorations.length) {
      alerts.push({ id: 'morale', level: 'info', text: 'Decorations are open: Canteens, Parks and more lift morale and production', target: { panel: 'decorations' } });
    } else if (unstaffed) {
      alerts.push({
        id: 'morale',
        level: 'info',
        text: `${BUILDINGS[unstaffed.type].name} has no staff and does nothing. Put colonists to work there (morale heading to ${Math.round(target)} %)`,
        target: { baseId: state.bases.find((b) => b.buildings.includes(unstaffed))?.id, uid: unstaffed.uid },
      });
    }
  }

  // Deposits running thin: survey nearby, or go where it is richer.
  for (const base of state.bases) {
    for (const kind of DEPOSIT_KINDS) {
      const f = depositFactor(base, kind);
      if (f <= 0 || f > 0.9) continue;
      const mine = base.buildings.find((b) => BUILDINGS[b.type].deposit === kind && b.status === 'active');
      if (!mine) continue;
      alerts.push({
        id: `deposit-${base.id}-${kind}`,
        level: 'info',
        text: `${DEPOSITS[kind].name} at ${base.name} is running thin (mines at ${Math.round(f * 100)} %). Survey nearby or found a richer base`,
        target: { baseId: base.id, uid: mine.uid },
      });
    }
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
  const hasLab = hasResearchBuilding(state);
  if (hasLab && !state.research.active && (Object.keys(TECHS) as TechId[]).some((id) => isTechAvailable(state, id))) {
    alerts.push({ id: 'research', level: 'info', text: 'Research Lab is idle. Pick a technology', target: { panel: 'research' } });
  }

  const order: Record<AlertLevel, number> = { danger: 0, warn: 1, info: 2 };
  return alerts.sort((a, b) => order[a.level] - order[b.level]);
}
