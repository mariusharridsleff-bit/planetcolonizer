import { describe, expect, it } from 'vitest';
import { BALANCE, BUILD_GROUPS, BUILDINGS, DECORATION_IDS, genTechId } from '../src/data';
import { advance, amenityServed, build, createInitialState, deserialize, isBuildingUnlocked, moraleTarget, serialize, setWorkers, type GameState } from '../src/core';

const NOW = 1_000_000;

/** A finished Pressure Dome, a colony past 15 000 (Decorations open), without playing it. */
function bigColony(colonists = 4000): GameState {
  const s = createInitialState(NOW);
  s.stats.everBuilt.push('solarPanel', 'o2Generator', 'iceExtractor', 'domeGlazing');
  Object.assign(s.resources, { water: 150, oxygen: 150, food: 90 }, BUILDINGS.pressureDome.cost, { water: 150, oxygen: 150 });
  expect(build(s, 'alpha', 'pressureDome', NOW)).toBe(true);
  advance(s, 31, NOW);
  s.stats.peakColonists = 15_000;
  s.colonists = colonists;
  return s;
}

function addCanteen(s: GameState) {
  Object.assign(s.resources, { spool: 50, regolith: 500, glass: 500, steel: 500 });
  // Daylight power for it (−15 kW at full staff).
  for (let i = 0; i < 8; i++) {
    Object.assign(s.resources, { spool: 50, regolith: 500, glass: 100 });
    build(s, 'alpha', 'solarPanel', NOW);
    advance(s, 11, NOW);
  }
  Object.assign(s.resources, { spool: 50, regolith: 500, glass: 500, steel: 500 });
  expect(build(s, 'alpha', 'canteen', NOW)).toBe(true);
  advance(s, 41, NOW);
  return s.bases[0]!.buildings.find((b) => b.type === 'canteen')!;
}

describe('morale (Decorations cost work, not money)', () => {
  it('without Decorations it heads to the base target, at a steady pace', () => {
    const s = createInitialState(NOW);
    expect(moraleTarget(s).target).toBe(BALANCE.morale.targetBase);
    s.morale = 90;
    advance(s, 60, NOW);
    expect(s.morale).toBeCloseTo(90 - BALANCE.morale.driftPerMinute, 0);
  });

  it('Decorations open at 15 000 colonists, stay open, and are not in the build menu (Marius 08.12)', () => {
    const s = createInitialState(NOW);
    expect(DECORATION_IDS).toEqual(['canteen', 'park', 'clinic', 'recHall', 'holoTheatre']);
    expect(isBuildingUnlocked(s, 'canteen')).toBe(false);
    s.stats.peakColonists = 15_000;
    expect(isBuildingUnlocked(s, 'canteen')).toBe(true);
    expect(BUILD_GROUPS.flatMap((g) => g.categories)).not.toContain('decoration');
  });

  it('a Canteen only serves people when someone works there', () => {
    const s = bigColony();
    const c = addCanteen(s);
    s.currentBaseId = 'nowhere';
    expect(amenityServed(s).canteen).toBe(0);
    s.currentBaseId = 'alpha';
    // The Commander alone counts for half; two workers with tools bring it to 150 %.
    expect(amenityServed(s).canteen).toBeCloseTo(BUILDINGS.canteen.serves! * 0.5);
    s.resources.ironTools = 10;
    expect(setWorkers(s, c.uid, 2, NOW)).toBe(true);
    expect(amenityServed(s).canteen).toBeCloseTo(BUILDINGS.canteen.serves! * 1.5);
    const t = moraleTarget(s);
    expect(t.target).toBeCloseTo(BALANCE.morale.targetBase + BALANCE.morale.perAmenity.canteen);
  });

  it('coverage is shared: too many colonists for one Canteen give part of the bonus', () => {
    const s = bigColony(30_000);
    const c = addCanteen(s);
    s.resources.ironTools = 10;
    setWorkers(s, c.uid, 2, NOW);
    const served = amenityServed(s).canteen;
    expect(moraleTarget(s).target).toBeCloseTo(BALANCE.morale.targetBase + BALANCE.morale.perAmenity.canteen * (served / 30_000));
  });

  it('Habitation research makes Decorations serve ×5 (Marius, 09.12)', () => {
    const s = bigColony();
    addCanteen(s);
    const before = amenityServed(s).canteen;
    s.research.done = [...s.research.done, genTechId(5, 'habitation')];
    expect(amenityServed(s).canteen).toBeCloseTo(before * 5);
  });

  it('Emergency Rations pull the target down', () => {
    const s = bigColony();
    s.onRations = true;
    expect(moraleTarget(s).target).toBe(BALANCE.morale.targetBase + BALANCE.morale.rationsTarget);
  });

  it('old saves get Decorations in the brownout order, after research and terraforming', () => {
    const s = bigColony();
    s.bases[0]!.powerPriority = s.bases[0]!.powerPriority.filter((c) => c !== 'decoration');
    const order = deserialize(serialize(s)).bases[0]!.powerPriority;
    expect(order.indexOf('decoration')).toBe(order.indexOf('terraform') + 1);
  });

  it('all five Decorations together lift the target to 100', () => {
    const total = BALANCE.morale.targetBase + Object.values(BALANCE.morale.perAmenity).reduce((a, b) => a + b, 0);
    expect(total).toBe(100);
  });

  it('more morale means more work, low morale is never a penalty (Marius 08.12)', () => {
    expect(BALANCE.morale.curve.at(-1)).toEqual([100, 1.2]);
    expect(Math.min(...BALANCE.morale.curve.map(([, m]) => m))).toBe(1);
  });
});
