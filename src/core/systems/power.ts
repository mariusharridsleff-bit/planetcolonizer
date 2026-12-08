import { BALANCE, BUILDINGS, SPOOL_MAKER } from '../../data';
import { batteryCapacity, categoryBoost, hasBuilding, upgradeBoost } from '../queries';
import { efficiencyOf, toolShare } from './production';
import type { Base, GameState, PlacedBuilding } from '../state';

export interface PowerReport {
  generationKw: number;
  /** Power actually delivered (after a brownout has switched buildings off). */
  demandKw: number;
  /** Power all running buildings ask for, before any are switched off. */
  requestedKw: number;
  batteryKj: number;
  batteryCapKj: number;
  brownout: boolean;
  spoolMakerPowered: boolean;
}

/**
 * kW a running consumer draws. A machine that works harder draws more: the listed kW is at 100 %,
 * and workers, the Commander and Overdrive scale it like they scale production (Marius, 29.11).
 */
export function powerDraw(state: GameState, base: Base, b: PlacedBuilding, tools?: number, upgrade?: number): number {
  const def = BUILDINGS[b.type];
  if (def.powerKw >= 0) return 0;
  return -def.powerKw * efficiencyOf(b, tools ?? toolShare(state, base), state.currentBaseId === base.id, upgrade ?? upgradeBoost(state, b.type));
}

function isRunning(b: PlacedBuilding): boolean {
  return b.status === 'active' && b.enabled && !b.broken && !(b.stalled && b.stalled > 0);
}

/**
 * Each base has its own grid. Generation covers demand, surplus charges the Battery Banks,
 * deficits drain them, and when they are empty buildings are switched off in reverse
 * priority order (brownout). Sets `powered` on every building.
 */
export function updatePower(state: GameState, base: Base, dt: number, solarMultiplier: number): PowerReport {
  let generation = 0;
  const consumers: { b: PlacedBuilding | 'spoolMaker'; kw: number; priority: number }[] = [];
  const prio = (category: string) => {
    const i = base.powerPriority.indexOf(category);
    return i === -1 ? base.powerPriority.length : i;
  };

  // Worked out once per base: late game has hundreds of buildings on each (Marius, 08.12).
  const tools = toolShare(state, base);
  const powerBoost = categoryBoost(state, 'power');
  const boosts = new Map<string, number>();
  for (const b of base.buildings) {
    const def = BUILDINGS[b.type];
    b.powered = false;
    if (!isRunning(b)) continue;
    if (def.powerKw > 0) {
      generation += def.powerKw * (def.solar ? solarMultiplier : 1) * powerBoost;
      b.powered = true;
    } else if (def.powerKw < 0) {
      let upgrade = boosts.get(b.type);
      if (upgrade === undefined) boosts.set(b.type, (upgrade = upgradeBoost(state, b.type)));
      consumers.push({ b, kw: powerDraw(state, base, b, tools, upgrade), priority: prio(def.category) });
    } else {
      b.powered = true;
    }
  }

  const spoolMakerHere = hasBuilding(base, 'escapeCapsule') && state.spoolJob !== null;
  if (spoolMakerHere) consumers.push({ b: 'spoolMaker', kw: SPOOL_MAKER.powerKw, priority: prio('core') });

  let demand = consumers.reduce((s, c) => s + c.kw, 0);
  const requested = demand;
  const cap = batteryCapacity(base);
  base.batteryKj = Math.min(base.batteryKj, cap);

  // Lowest priority (highest index) is switched off first. Grouped by priority instead of sorted
  // (same order as a stable sort, much cheaper with hundreds of buildings).
  const groups: (typeof consumers)[] = [];
  for (const c of consumers) (groups[c.priority] ??= []).push(c);
  consumers.length = 0;
  for (const g of groups) if (g) for (const c of g) consumers.push(c);
  let brownout = false;
  // In a brownout episode the battery recharges first, so buildings do not flicker on and off.
  const recharging = !!base.brownoutEpisode && base.batteryKj < cap * BALANCE.morale.brownoutRestartBatteryShare;
  const available = generation + (recharging ? 0 : base.batteryKj / dt);
  while (demand > available + 1e-9 && consumers.length > 0) {
    const dropped = consumers.pop()!;
    demand -= dropped.kw;
    brownout = true;
  }
  let spoolMakerPowered = false;
  for (const c of consumers) {
    if (c.b === 'spoolMaker') spoolMakerPowered = true;
    else c.b.powered = true;
  }

  const net = generation - demand;
  base.batteryKj = Math.max(0, Math.min(cap, base.batteryKj + net * dt));
  base.brownout = brownout;

  return { generationKw: generation, demandKw: demand, requestedKw: requested, batteryKj: base.batteryKj, batteryCapKj: cap, brownout, spoolMakerPowered };
}

/**
 * What the battery will do (Marius, 08.12: "so you don't have to do the maths yourself"). Draining
 * gives the seconds until it is empty; if that is past sunrise it "lasts the night".
 */
export type BatteryOutlook =
  | { kind: 'none' }
  | { kind: 'full' }
  | { kind: 'charging'; share: number }
  | { kind: 'draining'; secondsLeft: number; lastsNight: boolean }
  | { kind: 'empty' };

export function batteryOutlook(report: PowerReport | undefined, secondsToSunrise: number | null): BatteryOutlook {
  if (!report || report.batteryCapKj <= 0) return { kind: 'none' };
  const drainKw = report.requestedKw - report.generationKw;
  if (drainKw <= 1e-9) return report.batteryKj >= report.batteryCapKj - 1e-6 ? { kind: 'full' } : { kind: 'charging', share: report.batteryKj / report.batteryCapKj };
  if (report.batteryKj <= 1e-6) return { kind: 'empty' };
  const secondsLeft = report.batteryKj / drainKw;
  return { kind: 'draining', secondsLeft, lastsNight: secondsToSunrise !== null && secondsLeft >= secondsToSunrise };
}
