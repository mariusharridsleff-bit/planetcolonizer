import { HISTORY, RESOURCE_IDS, RUN_MILESTONES, type MilestoneCheck } from '../../data';
import { amountTotal, recordSeconds } from '../queries';
import { terraformProgress } from './terraform';
import type { GameState } from '../state';
import type { PowerReport } from './power';
import { earthHabitability } from './arrivals';

/**
 * The series the Statistics dashboard can draw. Resource series use the resource id, and
 * `made:<id>` holds how much of it was made so far this run.
 */
export const HISTORY_EXTRA = ['colonists', 'morale', 'earth', 'powerGen', 'powerUse', 'died', 'rp'] as const;

/** Records one sample every `history.every` seconds (pure, runs headless too). */
export function updateHistory(state: GameState, power: Record<string, PowerReport>): void {
  const h = state.history;
  if (state.simSeconds < h.next) return;
  h.next = state.simSeconds + h.every;

  const row: Record<string, number> = {};
  for (const id of RESOURCE_IDS) row[id] = amountTotal(state, id);
  const reports = Object.values(power);
  row.colonists = state.colonists;
  row.morale = state.morale;
  row.earth = earthHabitability(state);
  row.powerGen = reports.reduce((s, p) => s + p.generationKw, 0);
  row.powerUse = reports.reduce((s, p) => s + p.requestedKw, 0);
  row.died = state.stats.colonistsDied;
  row.rp = state.research.done.length;
  // Everything made so far (Marius, 08.12: a production graph). The dashboard turns it into a rate.
  for (const [id, n] of Object.entries(state.stats.produced)) if (n) row[`made:${id}`] = n;

  const n = h.t.length;
  h.t.push(Math.round(state.simSeconds));
  for (const [key, v] of Object.entries(row)) {
    // A series that starts late (e.g. a new resource) is padded with zeros so all arrays line up.
    const arr = (h.series[key] ??= new Array<number>(n).fill(0));
    while (arr.length < n) arr.push(0);
    arr.push(Math.round(v * 100) / 100);
  }

  // Full: keep every second point and sample half as often from now on.
  if (h.t.length >= HISTORY.maxPoints) {
    const keep = (_: number, i: number) => i % 2 === 0;
    h.t = h.t.filter(keep);
    for (const key of Object.keys(h.series)) h.series[key] = h.series[key]!.filter(keep);
    h.every *= 2;
  }
}

function milestoneReached(state: GameState, check: MilestoneCheck): boolean {
  switch (check.kind) {
    case 'dome':
      return state.domeAt !== null;
    case 'phase':
      return state.phase >= check.phase;
    case 'colonists':
      return state.colonists >= check.count;
    case 'terraformed':
      return terraformProgress(state) >= 1;
    case 'earthCollapsed':
      return state.arrivals.collapsedAt !== undefined;
  }
}

/** Notes the record-clock time of each run milestone the first time it is reached (run summary). */
export function updateMilestones(state: GameState, now: number): void {
  const m = (state.stats.milestones ??= {});
  for (const def of RUN_MILESTONES) {
    if (m[def.id] !== undefined || !milestoneReached(state, def.check)) continue;
    m[def.id] = Math.round(recordSeconds(state, now));
  }
}
