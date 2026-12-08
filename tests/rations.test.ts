import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data';
import { advance, click, createInitialState, getAlerts, rationsFactor, type GameState } from '../src/core';
import { nextGoal } from '../src/ui/goals';

const NOW = 1_000_000;

/** A colony of 10 with no food left. */
function hungry(): GameState {
  const s = createInitialState(NOW);
  s.bases[0]!.buildings.push({ uid: 999, type: 'hydroBox', status: 'active', timer: 0, enabled: true, powered: true, workers: 0, boost: 0, boostCooldown: 0 });
  s.stats.everBuilt.push('solarPanel', 'hydroBox');
  s.resources.food = 0;
  s.colonists = 10;
  return s;
}

describe('Emergency Rations (Marius, 02.12)', () => {
  it('feeds the colony when Food is empty, so nobody starves', () => {
    const s = createInitialState(NOW);
    s.resources.food = 0;
    s.resources.oxygen = s.resources.water = 200;
    s.colonists = 10;
    advance(s, 300, NOW);
    expect(s.onRations).toBe(true);
    expect(s.stats.colonistsDied).toBe(0);
    // 1 kg covers 4 kg of Food.
    const expected = BALANCE.rations.start - 300 * 11 * BALANCE.consumptionPerColonist.food * BALANCE.rations.useShare;
    expect(s.rations).toBeCloseTo(expected, 1);
  });

  it('last a long time for the Commander alone', () => {
    const s = createInitialState(NOW);
    s.resources.food = 0;
    s.resources.oxygen = s.resources.water = 200;
    s.bases[0]!.buildings = [];
    const perSec = BALANCE.consumptionPerColonist.food * BALANCE.rations.useShare;
    expect(BALANCE.rations.start / perSec).toBeGreaterThan(2 * 3600);
  });

  it('halves everything but food buildings, and manual work gives 50 %', () => {
    const s = hungry();
    s.onRations = true;
    expect(rationsFactor(s)).toBe(BALANCE.rations.slowdown);
    expect(rationsFactor(s, 'mine')).toBe(BALANCE.rations.slowdown);
    expect(rationsFactor(s, 'food')).toBe(1);
    const before = s.resources.regolith;
    click(s, 'mineRegolith', NOW);
    expect(s.resources.regolith - before).toBeCloseTo(BALANCE.rations.clickShare);
  });

  it('kicks in only when Food is gone, and ends when food is grown again', () => {
    const s = hungry();
    s.resources.oxygen = s.resources.water = 200;
    s.colonists = 0;
    advance(s, 1, NOW);
    // One Hydro Box with the Commander feeds the Commander: off rations again.
    advance(s, 10, NOW);
    expect(s.onRations).toBe(false);
    expect(s.resources.food).toBeGreaterThan(0);
  });

  it('when the rations are gone too, colonists starve as before', () => {
    const s = hungry();
    s.bases[0]!.buildings = s.bases[0]!.buildings.filter((b) => b.type !== 'hydroBox');
    s.resources.oxygen = s.resources.water = 200;
    s.rations = 0.001;
    advance(s, BALANCE.deathIntervalSeconds.food + 5, NOW);
    expect(s.onRations).toBe(false);
    expect(s.stats.colonistsDied).toBeGreaterThan(0);
  });

  it('are packed again from spare Food', () => {
    const s = createInitialState(NOW);
    s.rations = 10;
    s.resources.food = 100;
    advance(s, 60, NOW);
    expect(s.rations).toBeGreaterThan(10);
  });

  it('is clearly shown: a red alert and a food goal', () => {
    const s = hungry();
    s.resources.oxygen = s.resources.water = 200;
    s.bases[0]!.buildings = s.bases[0]!.buildings.filter((b) => b.type !== 'hydroBox');
    const t = advance(s, 2, NOW);
    expect(getAlerts(s, t).some((a) => a.id === 'rations' && a.level === 'danger')).toBe(true);
    expect(nextGoal(s, t?.rates).title).toBe('Grow more food');
  });

  it('warns early when Food is running low and says how to make more', () => {
    const s = createInitialState(NOW);
    s.stats.everBuilt.push('hydroBox');
    s.resources.food = 10;
    s.colonists = 10;
    const t = advance(s, 0.1, NOW);
    const food = getAlerts(s, t).find((a) => a.id === 'life-food');
    expect(food?.text).toMatch(/Print a Hydro Box/);
    expect(nextGoal(s, t?.rates).title).toBe('Grow more food');
  });
});

describe('Ration Store (Marius, 08.12)', () => {
  it('raises the ration cap and refills up to it from spare Food', async () => {
    const { rationsCap } = await import('../src/core');
    const s = createInitialState(NOW);
    expect(rationsCap(s)).toBe(BALANCE.rations.max);
    for (let i = 0; i < 2; i++) s.bases[0]!.buildings.push({ uid: 900 + i, type: 'rationStore', status: 'active', timer: 0, enabled: true, powered: true, workers: 0, boost: 0, boostCooldown: 0 });
    expect(rationsCap(s)).toBe(BALANCE.rations.max + 120);
    s.resources.oxygen = s.resources.water = 200;
    for (let i = 0; i < 40; i++) {
      s.resources.food = 1000;
      advance(s, 60, NOW);
    }
    expect(s.rations).toBeCloseTo(rationsCap(s), 5);
  });
});

describe('Ration Silo (Marius, 08.12)', () => {
  it('adds 1 000 kg to the ration cap', async () => {
    const { rationsCap } = await import('../src/core');
    const s = createInitialState(NOW);
    s.bases[0]!.buildings.push({ uid: 950, type: 'rationSilo', status: 'active', timer: 0, enabled: true, powered: true, workers: 0, boost: 0, boostCooldown: 0 });
    expect(rationsCap(s)).toBe(BALANCE.rations.max + 1000);
  });
});
