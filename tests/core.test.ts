import { describe, expect, it } from 'vitest';
import {
  advance,
  build,
  click,
  createInitialState,
  currentBase,
  deserialize,
  buildingCost,
  clearSave,
  loadFromStorage,
  saveToStorage,
  serialize,
  setWorkers,
} from '../src/core';

const NOW = 1_000_000;

describe('start of a run', () => {
  it('starts with the capsule and a little glass', () => {
    const s = createInitialState(NOW);
    expect(currentBase(s).buildings.map((b) => b.type)).toEqual(['escapeCapsule']);
    expect(s.resources.glass).toBe(20);
    expect(s.resources.oxygen).toBe(90);
    expect(s.resources.spool).toBe(3);
  });

  it('mining by hand gives regolith', () => {
    const s = createInitialState(NOW);
    for (let i = 0; i < 5; i++) click(s, 'mineRegolith', NOW);
    expect(s.resources.regolith).toBe(5);
    expect(s.stats.clicks).toBe(5);
  });

  it('oxygen drains at 0.03 kg/s for the Commander alone', () => {
    const s = createInitialState(NOW);
    advance(s, 100, NOW);
    expect(s.resources.oxygen).toBeCloseTo(87, 5);
  });
});

describe('buildings', () => {
  it('prints a Solar Panel, then a Regolith Scraper produces 0.8 kg/s with the Commander there', () => {
    const s = createInitialState(NOW);
    s.resources.regolith = 100;
    expect(build(s, 'alpha', 'solarPanel', NOW)).toBe(true);
    advance(s, 11, NOW);
    expect(s.stats.everBuilt).toContain('solarPanel');

    s.resources.spool = 10;
    s.resources.regolith = 100;
    expect(build(s, 'alpha', 'regolithScraper', NOW)).toBe(true);
    advance(s, 16, NOW);
    const before = s.resources.regolith;
    advance(s, 10, NOW);
    // 50 % base + 50 % Commander = 100 %, times morale 70 % (~1.04).
    expect(s.resources.regolith - before).toBeGreaterThan(7.6);
    expect(s.resources.regolith - before).toBeLessThan(8.8);
  });

  it('has no plot limit, but every extra Solar Panel costs 12 % more', () => {
    const s = createInitialState(NOW);
    const base = currentBase(s);
    let built = 0;
    for (let i = 0; i < 30; i++) {
      s.resources.spool = 9999;
      s.resources.regolith = 99999;
      s.resources.glass = 9999;
      if (build(s, 'alpha', 'solarPanel', NOW)) built++;
    }
    expect(built).toBe(30);
    expect(buildingCost(s, base, 'solarPanel').regolith).toBe(Math.ceil(20 * Math.pow(1.12, 30)));
  });

  it('cannot assign workers you do not have', () => {
    const s = createInitialState(NOW);
    s.resources.regolith = 100;
    build(s, 'alpha', 'solarPanel', NOW);
    advance(s, 11, NOW);
    s.resources.spool = 10;
    build(s, 'alpha', 'regolithScraper', NOW);
    advance(s, 16, NOW);
    const scraper = currentBase(s).buildings.find((b) => b.type === 'regolithScraper')!;
    expect(setWorkers(s, scraper.uid, 2, NOW)).toBe(false);
    s.colonists = 1;
    expect(setWorkers(s, scraper.uid, 2, NOW)).toBe(true);
    expect(scraper.workers).toBe(1);
  });
});

describe('save', () => {
  it('round-trips through JSON', () => {
    const s = createInitialState(NOW);
    click(s, 'mineRegolith', NOW);
    advance(s, 5, NOW);
    const back = deserialize(serialize(s));
    expect(back).toEqual(s);
  });

  it('Reset game wipes the saved run so the next load starts fresh', () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    } as unknown as Storage;
    const s = createInitialState(NOW);
    click(s, 'mineRegolith', NOW);
    saveToStorage(s, storage);
    expect(loadFromStorage(storage)).not.toBeNull();
    clearSave(storage);
    expect(loadFromStorage(storage)).toBeNull();
  });
});

import { BUILDING_IDS, BUILDINGS, RESOURCES, BALANCE, UPGRADE_ONLY } from '../src/data';
import { upgradeCost, upgradeBuilding } from '../src/core';

describe('the Pressure Dome in four stages (balance 01.12)', () => {
  it('needs a Storage Depot: one stage costs more Glass than one base can hold', () => {
    const over = (['domeFoundation', 'domeFrame', 'domeGlazing'] as const).some((from) => {
      const to = BUILDINGS[from].upgradesTo!;
      return (upgradeCost(from, to).glass ?? 0) > RESOURCES.glass.baseCap;
    });
    expect(over).toBe(true);
  });

  it('is upgraded stage by stage, and the last stage starts phase 2', () => {
    const s = createInitialState(NOW);
    s.stats.everBuilt.push('solarPanel', 'o2Generator');
    Object.assign(s.resources, { spool: 100, regolith: 1000, glass: 700, water: 150, oxygen: 150 });
    expect(build(s, 'alpha', 'domeFoundation', NOW)).toBe(true);
    advance(s, 21, NOW);
    const dome = s.bases[0]!.buildings.find((b) => b.type === 'domeFoundation')!;
    for (const next of ['domeFrame', 'domeGlazing', 'pressureDome']) {
      Object.assign(s.resources, { spool: 100, regolith: 1000, glass: 700, water: 150, oxygen: 150 });
      expect(upgradeBuilding(s, dome.uid, NOW)).toBe(true);
      advance(s, 21, NOW);
      expect(dome.type).toBe(next);
    }
    expect(s.phase).toBe(2);
  });
});

describe('no impossible prices', () => {
  it('every building’s first price fits in one base’s storage (upgrades: with one Storage Depot)', () => {
    for (const id of BUILDING_IDS) {
      if (UPGRADE_ONLY.has(id)) continue;
      for (const [res, n] of Object.entries(BUILDINGS[id].cost)) {
        expect(n, `${id} needs ${n} ${res}`).toBeLessThanOrEqual(RESOURCES[res as keyof typeof RESOURCES].baseCap);
      }
    }
    for (const from of BUILDING_IDS) {
      const to = BUILDINGS[from].upgradesTo;
      if (!to) continue;
      for (const [res, n] of Object.entries(upgradeCost(from, to))) {
        const cap = RESOURCES[res as keyof typeof RESOURCES].baseCap + (BUILDINGS.storageDepot.storageBonus ?? 0);
        expect(n, `${from} -> ${to} needs ${n} ${res}`).toBeLessThanOrEqual(cap);
      }
    }
    for (const [res, n] of Object.entries(BALANCE.newBaseKit.cost)) {
      expect(n).toBeLessThanOrEqual(RESOURCES[res as keyof typeof RESOURCES].baseCap);
    }
  });
});
