/**
 * Grows a saved run into the late-game stress case (STRESS in src/data): every base site on Mars
 * taken, each base a copy of a real simulator base with more of every building, and a billion
 * colonists with beds. Pure engine code, used by `npm run perf` and by `?stress` in the browser.
 */
import { BALANCE, BASE_SITES, BUILDINGS, REGIONS, STRESS } from '../data';
import { bedsAt, createBase, markScenesSeen, migrate, newBuilding, type Base, type GameState, type PlacedBuilding } from '../core';

export function makeStressState(template: unknown, opts: Partial<typeof STRESS> = {}): GameState {
  const cfg = { ...STRESS, ...opts };
  const state = migrate(structuredClone(template));
  const models = [...state.bases].sort((a, b) => b.buildings.length - a.buildings.length);
  const taken = new Set(state.bases.map((b) => `${b.regionId}:${b.site ?? 0}`));
  const free: { regionId: string; site: number }[] = [];
  for (let site = 0; site < BASE_SITES.perRegion; site++) {
    for (const r of REGIONS) if (!taken.has(`${r.id}:${site}`)) free.push({ regionId: r.id, site });
  }
  for (const r of REGIONS) state.sitesFound[r.id] = BASE_SITES.perRegion;
  state.exploredRegions = REGIONS.map((r) => r.id);

  // Existing bases grow too, then new ones are copies of the biggest bases.
  for (const base of state.bases) base.buildings = scaled(state, base.buildings, cfg.buildingScale);
  let i = 0;
  while (state.bases.length < cfg.bases && free.length) {
    const spot = free.shift()!;
    const model = models[i++ % models.length]!;
    const base: Base = createBase(`stress-${state.bases.length + 1}`, `Base ${state.bases.length + 1}`, spot.regionId, spot.site);
    base.domeLevel = model.domeLevel;
    base.batteryKj = model.batteryKj;
    base.buildings = model.buildings.map((b) => copy(state, b));
    state.bases.push(base);
  }

  // Every base gets the biggest dome there is, then beds for everyone, so nobody dies and the run behaves like a healthy late game.
  const perBase = Math.ceil(cfg.colonists / state.bases.length);
  const topDome = Math.max(...BALANCE.domeLevels.map((d) => d.level));
  for (const base of state.bases) {
    base.domeLevel = topDome;
    while (bedsAt(state, base) < perBase) {
      const before = bedsAt(state, base);
      base.buildings.push(newBuilding(state, cfg.housing, false));
      if (bedsAt(state, base) === before) break; // dome is full
    }
  }
  state.colonists = cfg.colonists;
  // No story or phase screen in the way: those pause the game.
  markScenesSeen(state);
  const life = ['oxygen', 'water', 'food'] as const;
  for (const id of life) state.resources[id] = Math.max(state.resources[id] ?? 0, cfg.colonists * 10);
  return state;
}

function scaled(state: GameState, list: PlacedBuilding[], n: number): PlacedBuilding[] {
  const out: PlacedBuilding[] = [];
  for (const b of list) {
    out.push(b);
    if (BUILDINGS[b.type].unique) continue;
    for (let k = 1; k < n; k++) out.push(copy(state, b));
  }
  return out;
}

function copy(state: GameState, b: PlacedBuilding): PlacedBuilding {
  return { ...structuredClone(b), uid: state.nextUid++ };
}
