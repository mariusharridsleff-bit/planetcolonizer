import { describe, expect, it } from 'vitest';
import { ACCIDENTS, MOONS, MOON_LOOK } from '../src/data';
import { arcDegrees, roadNetwork } from '../src/planet/roads';

describe('roads between bases (Marius, 08.12)', () => {
  it('none for zero or one base', () => {
    expect(roadNetwork([])).toEqual([]);
    expect(roadNetwork([{ lat: 0, lon: 0 }])).toEqual([]);
  });

  it('joins every base with n-1 roads along the shortest network', () => {
    const sites = [
      { lat: 0, lon: 0 },
      { lat: 0, lon: 10 },
      { lat: 0, lon: 50 },
      { lat: 5, lon: 12 },
    ];
    const roads = roadNetwork(sites);
    expect(roads).toHaveLength(3);
    // Everything is connected.
    const seen = new Set([0]);
    for (let k = 0; k < 4; k++) for (const [a, b] of roads) if (seen.has(a) || seen.has(b)) seen.add(a).add(b);
    expect(seen.size).toBe(4);
    // The far base links to its nearest neighbour (index 3 or 1), not straight back to 0.
    const far = roads.find(([a, b]) => a === 2 || b === 2)!;
    expect(far).not.toContain(0);
  });

  it('measures arcs in degrees', () => {
    expect(arcDegrees({ lat: 0, lon: 0 }, { lat: 0, lon: 90 })).toBeCloseTo(90);
    expect(arcDegrees({ lat: 90, lon: 0 }, { lat: -90, lon: 0 })).toBeCloseTo(180);
  });
});

describe('moons of Mars', () => {
  it('Phobos is inside, faster than a Mars day; Deimos outside, slower', () => {
    const phobos = MOONS.find((m) => m.id === 'phobos')!;
    const deimos = MOONS.find((m) => m.id === 'deimos')!;
    expect(phobos.orbit).toBeLessThan(deimos.orbit);
    expect(phobos.periodHours).toBeLessThan(MOON_LOOK.marsDayHours);
    expect(deimos.periodHours).toBeGreaterThan(MOON_LOOK.marsDayHours);
    for (const m of MOONS) {
      expect(m.subtitle).toMatch(/moon of Mars/);
      expect(m.facts.length).toBeGreaterThan(2);
    }
  });
});

describe('dust storms on the globe', () => {
  it('the regional and the global storm say where they show', () => {
    expect(ACCIDENTS.find((a) => a.id === 'dustStorm')?.area).toBe('region');
    expect(ACCIDENTS.find((a) => a.id === 'globalDustStorm')?.area).toBe('planet');
  });
});

describe('the sun on the globe follows the game clock (Marius, 08.12)', () => {
  it('is up while the game says day and down while it says night', async () => {
    const { createInitialState, isDay, sunHourAngle } = await import('../src/core');
    const s = createInitialState(0);
    expect(sunHourAngle(s)).toBeLessThan(0);
    s.domeAt = 0;
    for (let t = 0; t < 2000; t += 7) {
      s.simSeconds = t;
      const h = sunHourAngle(s);
      const up = h > -90 && h < 90;
      // At the exact edges the two may disagree by a step; elsewhere they match.
      if (Math.abs(Math.abs(h) - 90) > 2 && Math.abs(h - 270) > 2) expect(up, `t=${t} h=${h}`).toBe(isDay(s));
    }
  });
});
