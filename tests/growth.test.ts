import { describe, expect, it } from 'vitest';
import { ARRIVALS, BUILDINGS, TECHS, UPGRADE_ONLY } from '../src/data';
import {
  advance,
  build,
  buildableTypes,
  createInitialState,
  landingPerMinute,
  newBuilding,
  plannedBeds,
  upgradeCost,
  upgradeMany,
  type GameState,
} from '../src/core';

const NOW = 1_000_000;

/** Alpha with a finished dome of `level`, lots of power and life support, and every research done. */
function bigBase(level = 4): GameState {
  const s = createInitialState(NOW);
  const alpha = s.bases[0]!;
  alpha.buildings.push(newBuilding(s, 'pressureDome', false));
  alpha.domeLevel = level;
  for (let i = 0; i < 4; i++) alpha.buildings.push(newBuilding(s, 'fusionReactor', false));
  s.domeAt = s.simSeconds;
  // The ark schedule runs, but the next ark is far away.
  s.arrivals.nextAt = s.simSeconds + 1e6;
  s.arrivals.announced = true;
  // Everything but the generations (their ×10 boosts would make the numbers hard to read).
  s.research.done.push(...(Object.keys(TECHS) as (keyof typeof TECHS)[]).filter((t) => !t.startsWith('gen')));
  Object.assign(s.resources, { oxygen: 1e4, water: 1e4, food: 1e4 });
  return s;
}

describe('growth past a few thousand (08.12)', () => {
  it('the Mass Driver Terminal is landing tier 3, between the Spaceport and the Skyhook', () => {
    const { spaceport, massDriver, skyhook } = BUILDINGS;
    expect(massDriver.landingPerMinute).toBe(1250);
    expect(massDriver.landingPerMinute!).toBeGreaterThan(spaceport.landingPerMinute!);
    expect(massDriver.landingPerMinute!).toBeLessThan(skyhook.landingPerMinute!);
    expect(TECHS.skyhookTech.requires).toContain('massDriverTech');
  });

  it('Mass Driver Terminals land 1 250 a minute and keep the arks in orbit supplied', () => {
    const s = bigBase();
    const alpha = s.bases[0]!;
    alpha.buildings.push(newBuilding(s, 'massDriver', false));
    advance(s, 0.2, NOW);
    expect(landingPerMinute(s)).toBe(ARRIVALS.podLandingPerMinute + 1250);
    // An ark of 800 with no beds: one terminal keeps 1 000 people supplied, so nobody is lost.
    s.arrivals.orbit.push({ wave: 99, name: 'Ark Test', waiting: 800, supplies: 800 * 60 });
    for (let i = 0; i < 60; i++) {
      advance(s, 30, NOW);
      for (const b of alpha.buildings) b.broken = false; // no Equipment Faults in this test
    }
    expect(s.stats.colonistsLost).toBe(0);
    expect(s.arrivals.orbit[0]!.waiting).toBe(800);
    // Without it, the same ark runs out in about a minute.
    alpha.buildings = alpha.buildings.filter((b) => b.type !== 'massDriver');
    advance(s, 20 * 60, NOW);
    expect(s.stats.colonistsLost).toBe(800);
  });

  it('bigger housing can be printed new and also rebuilt in place from the tier below', () => {
    for (const id of ['habitatBlock', 'habitatSpire', 'arcologyTower', 'subsurfaceCity', 'hiveTower', 'canopyBlock', 'craterRing', 'shellSector'] as const) {
      expect(UPGRADE_ONLY.has(id), id).toBe(false);
    }
    expect(BUILDINGS.habitatModule.upgradesTo).toBe('habitatBlock');
    expect(BUILDINGS.habitatBlock.upgradesTo).toBe('habitatSpire');
    expect(BUILDINGS.habitatSpire.upgradesTo).toBe('arcologyTower');
    expect(BUILDINGS.arcologyTower.upgradesTo).toBe('hiveTower');
    expect(BUILDINGS.hiveTower.upgradesTo).toBe('subsurfaceCity');
    expect(BUILDINGS.subsurfaceCity.upgradesTo).toBe('canopyBlock');
    // Marius, 08.12: steps at 4 000 and 100 000.
    expect(BUILDINGS.habitatSpire.beds).toBe(4000);
    expect(BUILDINGS.subsurfaceCity.beds).toBe(100_000);
    expect(BUILDINGS.craterRing.upgradesTo).toBe('shellSector');
    // Rebuilding costs the full first price of the bigger building.
    expect(upgradeCost('habitatModule', 'habitatBlock')).toEqual(BUILDINGS.habitatBlock.cost);
    const s = bigBase();
    expect(buildableTypes(s)).toContain('habitatBlock');
    expect(buildableTypes(s)).not.toContain('habitatModule');
  });

  it('"Upgrade all" rebuilds a full dome of Habitat Modules into Habitat Blocks, as far as the dome allows', () => {
    const s = bigBase(3); // SuperDome: 12 000 at Alpha
    const alpha = s.bases[0]!;
    for (let i = 0; i < 200; i++) alpha.buildings.push(newBuilding(s, 'habitatModule', false)); // 10 000 beds
    Object.assign(s.resources, { spool: 1e5, steel: 1e5, glass: 1e5, regolith: 1e5 });
    // Each Block adds 450 beds: 2 000 free beds take 4.
    const n = upgradeMany(s, 'alpha', 'habitatModule', undefined, NOW);
    expect(n).toBe(4);
    expect(plannedBeds(alpha)).toBe(10_000 + 4 * 450);
    advance(s, 60, NOW);
    expect(alpha.buildings.filter((b) => b.type === 'habitatBlock')).toHaveLength(4);
    expect(build(s, 'alpha', 'habitatBlock', NOW)).toBe(false); // 200 beds free: no room for 500
  });
});
