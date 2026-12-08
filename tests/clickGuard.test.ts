import { describe, expect, it } from 'vitest';
import { CLICK_GUARD } from '../src/data';
import { ClickGuard, click, createInitialState } from '../src/core';

describe('autoclicker shield (Marius, 08.12)', () => {
  it('ignores clicks past 15 per second', () => {
    const g = new ClickGuard();
    const counted = Array.from({ length: 40 }, (_, i) => g.weigh(1000 + i * 20 + (i % 3) * 3)).filter((w) => w > 0).length;
    expect(counted).toBeLessThanOrEqual(CLICK_GUARD.maxPerSecond);
  });

  it('lets a fast human (uneven gaps) count fully', () => {
    const g = new ClickGuard();
    let t = 0;
    const gaps = [110, 160, 95, 140, 180, 120, 90, 150, 170, 105, 130, 145, 100, 175, 125, 155];
    for (let r = 0; r < 4; r++) for (const gap of gaps) {
      t += gap;
      expect(g.weigh(t)).toBe(1);
    }
  });

  it('fades machine-even clicks to nothing, and an uneven click resets it', () => {
    const g = new ClickGuard();
    const w: number[] = [];
    for (let i = 0; i < 60; i++) w.push(g.weigh(i * 100));
    expect(w[10]).toBe(1);
    expect(w[20]).toBeLessThan(1);
    expect(w[20]!).toBeGreaterThan(0);
    expect(w.at(-1)).toBe(0);
    expect(g.weigh(59 * 100 + 400)).toBe(1);
  });

  it('a click with weight 0 does nothing, half weight gives half', () => {
    const s = createInitialState(0);
    const before = s.resources.regolith;
    expect(click(s, 'mineRegolith', 0, 0)).toBe(false);
    expect(s.resources.regolith).toBe(before);
    click(s, 'mineRegolith', 0, 0.5);
    expect(s.resources.regolith).toBeCloseTo(before + 0.5);
  });
});
