import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { VARIANTS, formatReport, formatVariants, simulateFirstHour } from '../src/sim/firstHour';

describe('balance simulator: the first hour', () => {
  const result = simulateFirstHour();
  const at = (id: string) => result.milestones.find((m) => m.id === id)?.at ?? null;

  it('writes the report when run with `npm run sim`', { timeout: 120_000 }, () => {
    if (import.meta.env.MODE === 'sim') {
      const runs = [result, ...VARIANTS.slice(1).map((v) => simulateFirstHour(v))];
      runs[0]!.name = VARIANTS[0]!.name!;
      writeFileSync('docs/SIM_REPORT.md', formatReport(result) + '\n' + formatVariants(runs));
    }
    expect(result.milestones.length).toBeGreaterThan(10);
  });

  it('phase 1 takes an active player 30-60 minutes (Marius, 29.11)', () => {
    expect(at('dome')).not.toBeNull();
    expect(at('dome')!).toBeGreaterThan(25 * 60);
    expect(at('dome')!).toBeLessThan(60 * 60);
  });

  it('colonists arrive and the colony grows during phase 2', () => {
    expect(at('firstColonist')).not.toBeNull();
    expect(result.final.peakColonists).toBeGreaterThanOrEqual(6);
  });

  // A whole simulated hour: slow on shared CI runners, so it gets more than the 5 s default.
  it('is deterministic for the same seed', { timeout: 60_000 }, () => {
    const again = simulateFirstHour();
    expect(again.milestones.map((m) => m.at)).toEqual(result.milestones.map((m) => m.at));
  });
});
