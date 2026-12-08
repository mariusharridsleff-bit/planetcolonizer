import { describe, expect, it } from 'vitest';
import { CLICK_GUARD } from '../src/data';
import { ClickGuard } from '../src/core';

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

describe('autoclicker shield (Marius, 08.12)', () => {
  it('ignores clicks past 15 per second', () => {
    const g = new ClickGuard();
    const counted = run(g, [20, 23, 26, 21, 29], 40).filter(Boolean).length;
    expect(counted).toBeLessThanOrEqual(CLICK_GUARD.maxPerSecond);
  });

  it('lets a person (uneven gaps) click as long as they like', () => {
    const g = new ClickGuard();
    expect(run(g, HUMAN, 200).every(Boolean)).toBe(true);
  });

  it('15 evenly spaced clicks stop all clicks until the mouse moves', () => {
    const g = new ClickGuard();
    const out = run(g, [100, 103, 98, 101], 30);
    expect(out.slice(0, 14).every(Boolean)).toBe(true);
    expect(out[14]).toBe(false);
    expect(out.slice(15).some(Boolean)).toBe(false);
    // Waiting or human-like timing does not help, only the mouse does.
    expect(run(g, HUMAN, 10, 60_000).some(Boolean)).toBe(false);
    g.pointerMoved(15);
    expect(g.allows(70_000)).toBe(false);
    g.pointerMoved(30);
    expect(g.allows(71_000)).toBe(true);
  });

  it('20 clicks in a repeating rhythm (200, 400, ...) stop clicks too', () => {
    for (const rhythm of [[200, 400], [150, 300, 450], [120, 250, 180, 330]]) {
      const g = new ClickGuard();
      const out = run(g, rhythm, 30);
      expect(out.slice(0, 19).every(Boolean)).toBe(true);
      expect(out[19]).toBe(false);
      expect(g.blocked).toBe(true);
    }
  });

  it('20 clicks in other normal patterns stop clicks too: arithmetic, doubling, cycles of steps', () => {
    const seqs = [
      Array.from({ length: 25 }, (_, i) => 100 + i * 20), // 100, 120, 140 ...
      Array.from({ length: 25 }, (_, i) => Math.round(50 * 1.15 ** i)), // grows by the same factor
      Array.from({ length: 25 }, (_, i) => 200 + (i % 2 ? 30 : -30) * (i % 4 < 2 ? 1 : 2)), // steps in a cycle
    ];
    for (const gaps of seqs) {
      const g = new ClickGuard();
      let t = 0;
      const out = gaps.slice(0, 20).map((gap) => { t += gap; return g.allows(t); });
      expect(out.slice(0, 19).every(Boolean)).toBe(true);
      expect(out[19]).toBe(false);
    }
  });

  it('a doubling rhythm (25, 50, 100, 200, 400, then again) is caught', () => {
    const g = new ClickGuard();
    const out = run(g, [25, 50, 100, 200, 400], 30);
    expect(out.slice(0, 19).every(Boolean)).toBe(true);
    expect(out[19]).toBe(false);
  });
});

describe('autoclicker caught 10 times (Marius, 08.12)', () => {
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
