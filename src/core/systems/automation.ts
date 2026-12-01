import { AUTOMATION, AUTOMATION_RULES, BALANCE, BUILDINGS, type AutomationRuleId, type BuildingCategory } from '../../data';
import { build, repairBuilding, sendSupplies, setWorkers } from '../actions';
import { buildBlocker, idleColonists, isTechDone } from '../queries';
import type { GameState } from '../state';
import type { PowerReport } from './power';

/** The rule's threshold (player-set, or the default). */
export function ruleValue(state: GameState, id: AutomationRuleId): number {
  const def = AUTOMATION_RULES.find((r) => r.id === id);
  return state.automation.rules[id]?.value ?? def?.value?.default ?? 0;
}

export function isRuleOn(state: GameState, id: AutomationRuleId): boolean {
  return isTechDone(state, AUTOMATION.tech) && !!state.automation.rules[id]?.on;
}

/** Who gets idle colonists first. */
const JOB_ORDER: BuildingCategory[] = ['oxygen', 'water', 'food', 'research', 'mine', 'factory'];

/**
 * Runs the rules the player switched on (Colony Automation). The rules use the same actions as
 * the player, but they are not player input, so they do not keep the AFK clock from running.
 */
export function runAutomation(state: GameState, dt: number, power: Record<string, PowerReport>, day: boolean, now: number): void {
  if (!isTechDone(state, AUTOMATION.tech)) return;
  state.automation.timer -= dt;
  if (state.automation.timer > 0) return;
  state.automation.timer = AUTOMATION.intervalSeconds;

  const afk = { ...state.afk };
  try {
    if (isRuleOn(state, 'autoRepair')) {
      for (const base of state.bases) for (const b of base.buildings) if (b.broken) repairBuilding(state, b.uid, now);
    }

    if (isRuleOn(state, 'labsOffInBrownout')) {
      for (const base of state.bases) {
        const trouble = !!base.brownoutEpisode || !!power[base.id]?.brownout;
        for (const b of base.buildings) {
          if (b.type !== 'researchLab' || b.status !== 'active') continue;
          if (trouble && b.enabled) {
            b.enabled = false;
            b.autoOff = true;
          } else if (!trouble && b.autoOff) {
            b.enabled = true;
            b.autoOff = false;
          }
        }
      }
    }

    if (isRuleOn(state, 'solarOnDeficit') && day) {
      const share = ruleValue(state, 'solarOnDeficit') / 100;
      for (const base of state.bases) {
        const p = power[base.id];
        if (!p || p.requestedKw <= 0) continue;
        const printing = base.buildings.some((b) => b.status === 'printing');
        const surplus = (p.generationKw - p.requestedKw) / p.requestedKw;
        if (!printing && surplus < share && buildBlocker(state, base, 'solarPanel') === null) build(state, base.id, 'solarPanel', now);
      }
    }

    if (isRuleOn(state, 'suppliesBelow') && state.stationMorale < ruleValue(state, 'suppliesBelow')) {
      // Never send the colony's own last reserves up.
      const { cost } = BALANCE.stations.supplies;
      if (state.resources.food > (cost.food ?? 0) * 2 && state.resources.water > (cost.water ?? 0) * 2) sendSupplies(state, now);
    }

    if (isRuleOn(state, 'idleToWork')) {
      for (const cat of JOB_ORDER) {
        for (const base of state.bases) {
          for (const b of base.buildings) {
            if (idleColonists(state) <= 0) return;
            const def = BUILDINGS[b.type];
            if (def.category !== cat || b.status !== 'active') continue;
            while (idleColonists(state) > 0 && b.workers < def.workerSlots && setWorkers(state, b.uid, b.workers + 1, now)) {
              /* fill this building */
            }
          }
        }
      }
    }
  } finally {
    state.afk = afk;
  }
}
