import { createInitialState, regionDeposits, SAVE_VERSION, type ArkInOrbit, type GameState } from './state';
import { markScenesSeen } from './systems/scenes';
import { BUILDINGS, TECHS, type BuildingId, type TechId } from '../data';
import { techForBuilding } from './queries';
import { arkName } from './systems/arrivals';

export const SAVE_KEY = 'planetcolonizer.save';

/** Upgrades older saves step by step. Add a case for every SAVE_VERSION bump. */
export function migrate(raw: unknown): GameState {
  const data = raw as Partial<GameState> & { version?: number };
  if (typeof data !== 'object' || data === null || typeof data.version !== 'number') {
    throw new Error('Not a Planetcolonizer save');
  }
  if (data.version > SAVE_VERSION) throw new Error('Save is from a newer version of the game');
  // v3: the Auto-Spooler upgrade became the Fine Nozzle (same price), keep what was paid for.
  if (data.version < 3 && Array.isArray(data.upgrades)) {
    data.upgrades = data.upgrades.map((u) => ((u as string) === 'autoSpooler' ? 'fineNozzle' : u));
  }
  // v4: materials are kept per base until Inter-Base Transport. Older runs that already have
  // several bases keep sharing (they get the research for free) so nothing goes missing.
  if (data.version < 4 && Array.isArray(data.bases) && data.bases.length > 1 && data.research) {
    if (!data.research.done.includes('interBaseTransport')) data.research.done.push('interBaseTransport');
  }
  // v5: the capsule (Spool Maker) keeps power longest in a brownout.
  if (data.version < 5 && Array.isArray(data.bases)) {
    for (const base of data.bases) {
      if (Array.isArray(base.powerPriority)) base.powerPriority = ['core', ...base.powerPriority.filter((c) => c !== 'core')];
    }
  }
  // v7 (Marius, 03.12): no more space stations. Drop pods became arks from Earth, every base got
  // deposits from its region, and Landing Pads got their own place in the brownout order.
  if (data.version < 7) {
    const old = data as Record<string, unknown>;
    delete old.stationMorale;
    delete old.suppliesCooldown;
    delete old.dropPods;
    if (Array.isArray(data.bases)) {
      for (const base of data.bases) {
        base.deposits ??= regionDeposits(base.regionId);
        if (Array.isArray(base.powerPriority) && !base.powerPriority.includes('landing')) {
          const at = base.powerPriority.indexOf('housing');
          base.powerPriority.splice(at === -1 ? base.powerPriority.length : at + 1, 0, 'landing');
        }
      }
    }
    if (data.automation?.rules) delete (data.automation.rules as Record<string, unknown>).suppliesBelow;
    if (Array.isArray(data.log)) data.log = data.log.filter((m) => !['firstPod', 'waterRequest', 'failedHarvest', 'cargoPod', 'familyOfFive', 'hab1Failing'].includes(m.id));
    // A run that already has its dome gets its first ark right away.
    if (typeof data.domeAt === 'number') {
      data.arrivals = { wave: 1, nextAt: (data.simSeconds ?? 0) + 90, size: 2, announced: false, carry: 0, orbit: [], landingCredit: 0 };
    }
  }
  // v8 (Marius, 03.12): arks in orbit wait on their supplies instead of a fixed time.
  if (data.version < 8 && data.arrivals && Array.isArray(data.arrivals.orbit)) {
    for (const ark of data.arrivals.orbit as (ArkInOrbit & { hold?: number })[]) {
      ark.supplies ??= Math.max(0, ark.hold ?? 0) * ark.waiting;
      delete ark.hold;
    }
  }
  // v9 (Marius, 08.12): several base sites per region. Existing bases stand on Site A.
  if (data.version < 9 && Array.isArray(data.bases)) {
    for (const base of data.bases) base.site ??= 0;
  }
  const from = data.version;
  data.version = SAVE_VERSION;
  // Fill any fields that were added after the save was written.
  const fresh = createInitialState(data.runStartedAt ?? Date.now());
  const merged = deepMerge(fresh, data) as GameState;
  // v6: chapter scenes. A run that is already under way does not replay the moments it has passed.
  if (from < 6) markScenesSeen(merged);
  grantEarlyResearch(merged);
  // Arks go by their number now (Marius, 08.12): rename arks that were already in orbit.
  for (const ark of merged.arrivals?.orbit ?? []) ark.name = arkName(ark.wave);
  fillMadeHistory(merged);
  // Terraforming (08.12) got its own place in the brownout order, after research.
  for (const base of merged.bases) {
    if (Array.isArray(base.powerPriority) && !base.powerPriority.includes('terraform')) {
      const at = base.powerPriority.indexOf('research');
      base.powerPriority.splice(at === -1 ? base.powerPriority.length : at + 1, 0, 'terraform');
    }
  }
  addDecorationPriority(merged);
  return merged;
}

/**
 * Phase 1 buildings that now unlock by research (Marius, 08.12): a run that already printed them,
 * or already has its Pressure Dome, gets that research for free so nothing it had locks again.
 * Runs on every load (no save version), so it does not clash with other changes to the save.
 */
function grantEarlyResearch(state: GameState): void {
  for (const id of Object.keys(TECHS) as TechId[]) {
    if (!TECHS[id].early || state.research.done.includes(id)) continue;
    const opens = (Object.keys(BUILDINGS) as BuildingId[]).filter((b) => techForBuilding(b) === id);
    if (state.domeAt !== null || opens.some((b) => state.stats.everBuilt.includes(b))) {
      state.research.done.push(id);
      if (state.research.active === id) {
        state.research.active = null;
        state.research.progressRp = 0;
      }
    }
  }
}

/**
 * The production graph (08.12) reads `made:<id>` from the history. A run saved before it has none:
 * fill the old points with today's totals so the graph starts flat instead of with one huge spike.
 */
function fillMadeHistory(state: GameState): void {
  const h = state.history;
  if (!h || h.t.length === 0 || Object.keys(h.series).some((k) => k.startsWith('made:'))) return;
  for (const [id, n] of Object.entries(state.stats.produced)) {
    if (n) h.series[`made:${id}`] = new Array<number>(h.t.length).fill(Math.round(n * 100) / 100);
  }
}

/** Decorations (08.12) get a place in every base's brownout order, after research (and terraforming). No save version, like above. */
function addDecorationPriority(state: GameState): void {
  for (const base of state.bases) {
    if (!Array.isArray(base.powerPriority) || base.powerPriority.includes('decoration')) continue;
    const after = base.powerPriority.includes('terraform') ? 'terraform' : 'research';
    const at = base.powerPriority.indexOf(after);
    base.powerPriority.splice(at === -1 ? base.powerPriority.length : at + 1, 0, 'decoration');
  }
}

function deepMerge(base: unknown, over: unknown): unknown {
  if (Array.isArray(over)) return over;
  if (over && typeof over === 'object' && base && typeof base === 'object' && !Array.isArray(base)) {
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    for (const [k, v] of Object.entries(over)) out[k] = deepMerge((base as Record<string, unknown>)[k], v);
    return out;
  }
  return over === undefined ? base : over;
}

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

export function deserialize(text: string): GameState {
  return migrate(JSON.parse(text));
}

/** Export string for the Settings menu (base64 so it is easy to copy). */
export function exportSave(state: GameState): string {
  return btoa(unescape(encodeURIComponent(serialize(state))));
}

/** Reads an exported save: the base64 text, or the plain JSON. */
export function importSave(text: string): GameState {
  const t = text.trim();
  if (t.startsWith('{')) return deserialize(t);
  return deserialize(decodeURIComponent(escape(atob(t))));
}

/** File name for a downloaded save, e.g. planetcolonizer-2026-12-08-1930.pcsave. */
export function saveFileName(at: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `planetcolonizer-${at.getFullYear()}-${p(at.getMonth() + 1)}-${p(at.getDate())}-${p(at.getHours())}${p(at.getMinutes())}.pcsave`;
}

export function saveToStorage(state: GameState, storage: Storage = localStorage): void {
  storage.setItem(SAVE_KEY, serialize(state));
}

/** Removes the saved run from this browser (Settings → Reset game). */
export function clearSave(storage: Storage = localStorage): void {
  storage.removeItem(SAVE_KEY);
}

export function loadFromStorage(storage: Storage = localStorage): GameState | null {
  const text = storage.getItem(SAVE_KEY);
  if (!text) return null;
  try {
    return deserialize(text);
  } catch (err) {
    console.warn('[save] could not load save, starting fresh', err);
    return null;
  }
}
