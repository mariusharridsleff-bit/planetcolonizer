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

  it('an active player finishes phase 1 (Pressure Dome) within 25 minutes', () => {
    expect(at('dome')).not.toBeNull();
    expect(at('dome')!).toBeLessThan(25 * 60);
  });

  it('colonists arrive and the colony grows during phase 2', () => {
    expect(at('firstColonist')).not.toBeNull();
    expect(result.final.peakColonists).toBeGreaterThanOrEqual(6);
  });

  it('is deterministic for the same seed', () => {
    const again = simulateFirstHour();
    expect(again.milestones.map((m) => m.at)).toEqual(result.milestones.map((m) => m.at));
  });
});
