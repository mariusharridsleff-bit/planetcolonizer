import { describe, expect, it } from 'vitest';
import { afkMultiplierFor, createInitialState, tick } from '../src/core';

const MIN = 60;
const HOUR = 60 * MIN;

describe('AFK multiplier', () => {
  it('follows the design curve', () => {
    expect(afkMultiplierFor(0)).toBe(0.5);
    expect(afkMultiplierFor(59 * MIN)).toBe(0.5);
    expect(afkMultiplierFor(75 * MIN)).toBeCloseTo(0.35);
    expect(afkMultiplierFor(90 * MIN)).toBeCloseTo(0.2);
    expect(afkMultiplierFor(4 * HOUR)).toBeCloseTo(0.2);
    expect(afkMultiplierFor(5 * HOUR + 1)).toBe(0);
  });

  it('only kicks in after 10 minutes without input', () => {
    const t0 = 1_000_000;
    const s = createInitialState(t0);
    expect(tick(s, 0.1, t0 + 9 * MIN * 1000).afkMultiplier).toBe(1);
    expect(tick(s, 0.1, t0 + 11 * MIN * 1000).afkMultiplier).toBe(0.5);
  });
});
