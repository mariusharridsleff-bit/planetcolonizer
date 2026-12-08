import { describe, expect, it } from 'vitest';
import { createInitialState, deserialize, lookAt, meterProgress, serialize, terraformLook, terraformProgress } from '../src/core';
import { TERRAFORMING_METERS } from '../src/data';

const NOW = 1_000_000;

describe('terraforming progress (drives the planet look)', () => {
  it('starts at Mars today: every meter and look channel at 0', () => {
    const s = createInitialState(NOW);
    for (const m of TERRAFORMING_METERS) expect(s.terraform[m.id]).toBe(m.now);
    expect(terraformProgress(s)).toBe(0);
    expect(terraformLook(s)).toEqual({ sky: 0, water: 0, green: 0, warmth: 0 });
  });

  it('maps meters to look channels: sky from pressure and oxygen, water, green from biosphere, warmth', () => {
    const s = createInitialState(NOW);
    s.terraform.pressure = 70;
    s.terraform.water = 7.5;
    s.terraform.biosphere = 25;
    s.terraform.temperature = -29;
    const look = terraformLook(s);
    expect(look.sky).toBeCloseTo(0.5);
    expect(look.water).toBeCloseTo(0.5);
    expect(look.green).toBeCloseTo(0.25);
    expect(look.warmth).toBeCloseTo(0.5);
    expect(meterProgress(s, 'pressure')).toBe(1);
  });

  it('clamps to 0..1 and the preview look is the same value everywhere', () => {
    const s = createInitialState(NOW);
    s.terraform.biosphere = 500;
    s.terraform.temperature = -100;
    expect(meterProgress(s, 'biosphere')).toBe(1);
    expect(meterProgress(s, 'temperature')).toBe(0);
    expect(lookAt(0.4)).toEqual({ sky: 0.4, water: 0.4, green: 0.4, warmth: 0.4 });
  });

  it('old saves without meters load at Mars today; meters survive a save', () => {
    const s = createInitialState(NOW);
    const raw = JSON.parse(serialize(s));
    delete raw.terraform;
    expect(terraformProgress(deserialize(JSON.stringify(raw)))).toBe(0);
    s.terraform.water = 3;
    expect(deserialize(serialize(s)).terraform.water).toBe(3);
  });
});

describe('terraforming achievements', () => {
  it('a quarter, half, three quarters and all of the way', async () => {
    const { updateAchievements } = await import('../src/core/systems/achievements');
    const s = createInitialState(NOW);
    const setAll = (p: number) => {
      for (const m of TERRAFORMING_METERS) s.terraform[m.id] = m.now + (m.target - m.now) * p;
    };
    setAll(0.3);
    expect(updateAchievements(s).filter((id) => ['firstQuarter', 'halfwayHome'].includes(id))).toEqual(['firstQuarter']);
    setAll(1);
    expect(updateAchievements(s)).toEqual(expect.arrayContaining(['halfwayHome', 'almostEarth', 'newWorld']));
  });
});
