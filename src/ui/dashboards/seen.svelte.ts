/**
 * Which global dashboards the player has opened (per browser, not part of the save). A dashboard
 * that has unlocked but was never opened gets a "new" badge in the side menu and the tab list.
 */
import { DASHBOARDS, type DashboardId } from '../../data';
import { isDashboardUnlocked, type GameState } from '../../core';

const KEY = 'planetcolonizer.dashboardsSeen';

function load(): DashboardId[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as DashboardId[];
  } catch {
    return [];
  }
}

export const dashSeen = $state<{ ids: DashboardId[] }>({ ids: load() });

export function markDashboardSeen(id: DashboardId): void {
  if (dashSeen.ids.includes(id)) return;
  dashSeen.ids = [...dashSeen.ids, id];
  try {
    localStorage.setItem(KEY, JSON.stringify(dashSeen.ids));
  } catch {
    /* private mode: remember for this session only */
  }
}

/** Forget which dashboards were opened (Reset game). */
export function clearDashboardsSeen(): void {
  dashSeen.ids = [];
  localStorage.removeItem(KEY);
}

/** Unlocked dashboards that were never opened. */
export function newDashboards(s: GameState): DashboardId[] {
  return DASHBOARDS.filter((d) => isDashboardUnlocked(s, d.id) && !dashSeen.ids.includes(d.id)).map((d) => d.id);
}
