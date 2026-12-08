import { AUTOMATION, AUTOMATION_RULES, BUILDINGS, type AutomationRuleId, type BuildingCategory, type ResourceId } from '../../data';
import { build, repairBuilding } from '../actions';
import { amountAt, buildBlocker, idleColonists, isTechDone, storageCaps } from '../queries';
import type { GameState } from '../state';
import type { PowerReport } from './power';

/** The rule's threshold (player-set, or the default). */
export function ruleValue(state: GameState, id: AutomationRuleId): number {
  const def = AUTOMATION_RULES.find((r) => r.id === id);
  return state.automation.rules[id]?.value ?? def?.value?.default ?? 0;
}

/** The research that opens a rule. */
export function ruleTech(id: AutomationRuleId) {
  return AUTOMATION_RULES.find((r) => r.id === id)?.tech ?? AUTOMATION.tech;
}

export function isRuleUnlocked(state: GameState, id: AutomationRuleId): boolean {
  return isTechDone(state, ruleTech(id));
}

export function isRuleOn(state: GameState, id: AutomationRuleId): boolean {
  const def = AUTOMATION_RULES.find((r) => r.id === id);
  return isRuleUnlocked(state, id) && (state.automation.rules[id]?.on ?? !!def?.defaultOn);
}

/**
 * Spare the inputs (Marius, 08.12): pause a machine for a short while when something it uses is low
 * and there is plenty of everything it makes; switch it on again when the pause is over. Switching
 * the rule off, or the building on by hand, ends the pause.
 */
function spareInputs(state: GameState): void {
  const on = isRuleOn(state, 'spareInputs');
  const low = ruleValue(state, 'spareInputs') / 100;
  for (const base of state.bases) {
    let caps: Record<ResourceId, number> | null = null;
    for (const b of base.buildings) {
      if (b.pausedUntil !== undefined) {
        if (b.enabled) delete b.pausedUntil; // switched on by hand
        else if (!on || state.simSeconds >= b.pausedUntil || state.automation.spareOff?.includes(b.type)) {
          b.enabled = true;
          delete b.pausedUntil;
        }
        continue;
      }
      if (!on || !b.enabled || b.status !== 'active' || b.broken || state.automation.spareOff?.includes(b.type)) continue;
      const def = BUILDINGS[b.type];
      const inputs = Object.keys(def.inputs ?? {}) as ResourceId[];
      const outputs = Object.keys(def.outputs ?? {}) as ResourceId[];
      if (!inputs.length || !outputs.length) continue;
      caps ??= storageCaps(state, base);
      const c = caps;
      const share = (id: ResourceId) => amountAt(state, id, base) / Math.max(1, c[id]);
      if (inputs.some((id) => share(id) < low) && outputs.every((id) => share(id) > AUTOMATION.plentyShare)) {
        b.enabled = false;
        b.pausedUntil = state.simSeconds + AUTOMATION.pauseSeconds;
      }
    }
  }
}

/** Who gets idle colonists first. */
const JOB_ORDER: BuildingCategory[] = ['oxygen', 'water', 'food', 'research', 'decoration', 'mine', 'factory'];

/**
 * Runs the rules the player switched on (Colony Automation). The rules use the same actions as
 * the player, but they are not player input, so they do not keep the AFK clock from running.
 */
export function runAutomation(state: GameState, dt: number, power: Record<string, PowerReport>, day: boolean, now: number): void {
  if (!AUTOMATION_RULES.some((r) => isRuleUnlocked(state, r.id))) return;
  state.automation.timer -= dt;
  if (state.automation.timer > 0) return;
  state.automation.timer = AUTOMATION.intervalSeconds;

  const afk = { ...state.afk };
  try {
    spareInputs(state);

    if (isRuleOn(state, 'autoRepair')) {
      for (const base of state.bases) for (const b of base.buildings) if (b.broken) repairBuilding(state, b.uid, now);
    }

    if (isRuleOn(state, 'labsOffInBrownout')) {
      for (const base of state.bases) {
        const trouble = !!base.brownoutEpisode || !!power[base.id]?.brownout;
        for (const b of base.buildings) {
          if (BUILDINGS[b.type].category !== 'research' || b.status !== 'active') continue;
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

    if (isRuleOn(state, 'idleToWork')) {
      // Idle colonists are counted once and handed out here, not counted again for every
      // building (that was slow with a billion colonists on 24 bases, 08.12).
      let idle = idleColonists(state);
      for (const cat of JOB_ORDER) {
        for (const base of state.bases) {
          for (const b of base.buildings) {
            if (idle <= 0) return;
            const def = BUILDINGS[b.type];
            if (def.category !== cat || b.status !== 'active' || b.workers >= def.workerSlots) continue;
            const add = Math.min(idle, def.workerSlots - b.workers);
            b.workers += add;
            idle -= add;
          }
        }
      }
    }
  } finally {
    state.afk = afk;
  }
}
