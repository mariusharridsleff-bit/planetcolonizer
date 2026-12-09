import { describe, expect, it } from 'vitest';
import { CLICK_GUARD } from '../src/data';
import { ClickGuard, ClickShield } from '../src/core';

/** Feeds the guard clicks with these gaps (ms), repeated; returns which counted. */
function run(g: ClickGuard, gaps: number[], clicks: number, start = 1000): boolean[] {
  let t = start;
  const out: boolean[] = [];
  for (let i = 0; i < clicks; i++) {
    out.push(g.allows(t));
    t += gaps[i % gaps.length]!;
  }
  return out;
}

const HUMAN = [110, 160, 95, 140, 180, 120, 90, 150, 170, 105, 130, 145, 100, 175, 125, 155, 115, 185, 98, 133, 162];

/** Clicks with these gaps until one counts; returns how many it took (or -1). */
function clicksUntilCounted(g: ClickGuard, gaps: number[], start: number, max = 100): number {
  let t = start;
  for (let i = 0; i < max; i++) {
    if (g.allows(t)) return i + 1;
    t += gaps[i % gaps.length]!;
  }
  return -1;
}

/** A seeded random person: gaps around `mean` ms that spread `cv` (standard deviation / mean). */
function person(mean: number, cv: number, seed = 1) {
  let x = seed;
  const rnd = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const sig = Math.sqrt(Math.log(1 + cv * cv));
  return () => {
    const u = rnd() || 1e-9;
    const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd());
    return mean * Math.exp(sig * z - (sig * sig) / 2);
  };
}

describe('autoclicker shield (Marius, 08.12, tightened 09.12)', () => {
  it('ignores clicks past 12 per second', () => {
    const g = new ClickGuard();
    const counted = run(g, [20, 23, 26, 21, 29], 40).filter(Boolean).length;
    expect(CLICK_GUARD.maxPerSecond).toBe(12);
    expect(counted).toBeLessThanOrEqual(CLICK_GUARD.maxPerSecond);
  });

  it('lets a person (uneven gaps) click as long as they like', () => {
    const g = new ClickGuard();
    expect(run(g, HUMAN, 200).every(Boolean)).toBe(true);
  });

  it('15 evenly spaced clicks are a warning and stop clicks; moving the mouse does not help', () => {
    expect(CLICK_GUARD.windowClicks).toBe(15);
    const g = new ClickGuard();
    const out = [] as { counts: boolean; warning: boolean }[];
    let t = 1000;
    for (let i = 0; i < 18; i++) out.push(g.check((t += 100 + ((i * 3) % 3) - 1)));
    expect(out.slice(0, 14).every((r) => r.counts && !r.warning)).toBe(true);
    expect(out[14]).toEqual({ counts: false, warning: true });
    expect(out.slice(15).some((r) => r.counts)).toBe(false);
    expect(g.blocked).toBe(true);
    expect('pointerMoved' in g).toBe(false);
  });

  it('a running autoclicker gets a new warning every 15 clicks, so 5 warnings come in under 75 clicks', () => {
    for (const gap of [50, 100, 333, 1000]) {
      const g = new ClickGuard();
      let t = 0, warnings = 0, i = 0;
      // Timers wobble a millisecond or two.
      for (; i < 90 && warnings < CLICK_GUARD.voidRecordAfter; i++) if (g.check((t += gap + ((i * 7) % 5) - 2)).warning) warnings++;
      expect(warnings).toBe(CLICK_GUARD.voidRecordAfter);
      expect(i).toBeLessThanOrEqual(75);
    }
  });

  it('"1, 2, 3, 4, 5" and other patterns in 15 clicks are a warning too', () => {
    const seqs = [
      Array.from({ length: 14 }, (_, i) => 100 * (i + 1)), // 1, 2, 3, 4, 5 ...
      Array.from({ length: 14 }, (_, i) => 1400 - 100 * i), // and backwards
      Array.from({ length: 14 }, (_, i) => 100 + i * 20),
      Array.from({ length: 14 }, (_, i) => Math.round(50 * 1.2 ** i)), // grows by the same factor
      Array.from({ length: 14 }, (_, i) => (i % 2 ? 400 : 200)), // two-beat rhythm
    ];
    for (const gaps of seqs) {
      const g = new ClickGuard();
      let t = 0;
      const out = [g.check(t), ...gaps.map((gap) => g.check((t += gap)))];
      expect(out.slice(0, 14).every((r) => r.counts)).toBe(true);
      expect(out[14]).toEqual({ counts: false, warning: true });
    }
  });

  it('longer cycles (up to 6) are caught within 20 clicks', () => {
    for (const rhythm of [[150, 300, 450], [120, 250, 180, 330], [25, 50, 100, 200, 400], [100, 140, 260, 90, 300, 180]]) {
      const g = new ClickGuard();
      const out = run(g, rhythm, 20);
      expect(out.indexOf(false)).toBeGreaterThanOrEqual(14);
      expect(out.indexOf(false)).toBeLessThanOrEqual(19);
    }
  });

  it('clicks work again once 10 clicks in a row have a human rhythm (fewer than the 15 for a warning), not before', () => {
    const g = new ClickGuard();
    run(g, [100], 15);
    expect(g.blocked).toBe(true);
    // Waiting does not help, and a steady rhythm keeps them stopped.
    expect(clicksUntilCounted(g, [250], 60_000, 30)).toBe(-1);
    const g2 = new ClickGuard();
    run(g2, [100], 15);
    const took = clicksUntilCounted(g2, HUMAN, 60_000);
    expect(took).toBeGreaterThanOrEqual(CLICK_GUARD.recoverClicks);
    expect(took).toBeLessThanOrEqual(CLICK_GUARD.recoverClicks + 2);
    expect(g2.blocked).toBe(false);
  });

  it('random people rarely get a warning (fewer than 1 per 5 000 clicks at a normal spread)', () => {
    for (const mean of [90, 120, 180, 300, 600]) {
      for (const cv of [0.1, 0.15, 0.25]) {
        const g = new ClickGuard();
        const next = person(mean, cv, mean * 31 + Math.round(cv * 100));
        let t = 0, warnings = 0;
        for (let i = 0; i < 20_000; i++) if (g.check((t += next())).warning) warnings++;
        expect(warnings, `${mean} ms, spread ${cv}`).toBeLessThanOrEqual(2);
      }
    }
  });
});

describe('all buttons together and each on its own (Marius, 09.12)', () => {
  it('catches a machine on one button while a person clicks another', () => {
    const sh = new ClickShield();
    const next = person(300, 0.25, 7);
    let tBot = 0, tMe = 50, warning = false;
    for (let i = 0; i < 40 && !warning; i++) {
      // Interleave: the bot clicks every 400 ms, the person in between at random.
      warning = sh.check('mineRegolith', (tBot += 400)).warning;
      while (tMe < tBot && !warning) warning = sh.check('digIce', (tMe += next())).warning;
    }
    expect(warning).toBe(true);
  });

  it('catches an even rhythm spread over several buttons', () => {
    const sh = new ClickShield();
    const ids = ['mineRegolith', 'digIce', 'meltIce'];
    const out = Array.from({ length: 15 }, (_, i) => sh.check(ids[i % 3]!, 1000 + i * 150));
    expect(out[14]).toEqual({ counts: false, warning: true });
  });
});

describe('autoclicker warned 5 times (Marius, 09.12)', () => {
  it('voids the run record and keeps that in History', async () => {
    const { createInitialState, noteAutoclicker, recordCounts, runSummary } = await import('../src/core');
    const s = createInitialState(0);
    for (let i = 1; i < CLICK_GUARD.voidRecordAfter; i++) expect(noteAutoclicker(s)).toBe(i);
    expect(recordCounts(s)).toBe(true);
    expect(runSummary(s, 'red', 1000).recordVoid).toBeUndefined();
    noteAutoclicker(s);
    expect(recordCounts(s)).toBe(false);
    expect(runSummary(s, 'red', 1000).recordVoid).toBe(true);
  });

  it('starts at 0 again in the next run', async () => {
    const { createInitialState, noteAutoclicker, rebirth, rebirthOffer, recordCounts } = await import('../src/core');
    const s = createInitialState(0);
    s.stats.peakColonists = 1_000;
    s.legacy.meteorIn = 0;
    for (let i = 0; i < CLICK_GUARD.voidRecordAfter; i++) noteAutoclicker(s);
    expect(recordCounts(s)).toBe(false);
    const next = rebirth(s, rebirthOffer(s)[0]!, 'red', 1000)!;
    expect(next.legacy.runs.at(-1)?.recordVoid).toBe(true);
    expect(next.stats.autoclicker ?? 0).toBe(0);
    expect(recordCounts(next)).toBe(true);
  });
});

describe('clicks per minute and fastest clicking (Marius, 09.12)', () => {
  it('keeps the peak clicks per second and the best of all counting runs', async () => {
    const { createInitialState, notePeakCps, bestPeakCps, clicksPerMinute, noteAutoclicker } = await import('../src/core');
    const s = createInitialState(0);
    const sh = new ClickShield();
    for (let i = 0; i < 9; i++) sh.check('mineRegolith', 1000 + i * 90 + (i % 3) * 17);
    notePeakCps(s, sh.perSecond);
    notePeakCps(s, 3);
    expect(s.stats.peakCps).toBe(9);
    s.legacy.runs.push({ facts: { peakCps: 11 } } as never, { recordVoid: true, facts: { peakCps: 12 } } as never);
    expect(bestPeakCps(s)).toBe(11);
    s.stats.clicks = 300;
    expect(clicksPerMinute(s, 120)).toBe(150);
    for (let i = 0; i < CLICK_GUARD.voidRecordAfter; i++) noteAutoclicker(s);
    s.stats.peakCps = 12;
    expect(bestPeakCps(s)).toBe(11);
  });
});

describe('Human Metronome (Marius, 09.12)', () => {
  it('10 clicks that count in one second, with no autoclicker warning this run', async () => {
    const { createInitialState, notePeakCps, noteAutoclicker } = await import('../src/core');
    const { updateAchievements } = await import('../src/core/systems/achievements');
    const s = createInitialState(0);
    notePeakCps(s, 9);
    expect(updateAchievements(s, 0)).not.toContain('humanMetronome');
    notePeakCps(s, 10);
    expect(updateAchievements(s, 0)).toContain('humanMetronome');
    const t = createInitialState(0);
    noteAutoclicker(t);
    notePeakCps(t, 12);
    expect(updateAchievements(t, 0)).not.toContain('humanMetronome');
  });
});
