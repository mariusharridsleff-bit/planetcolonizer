import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { formatLongReport, simulateLong } from '../src/sim/longRun';

/**
 * The long run (Marius, 03.12: many hours, not 30–40 minutes). Too slow for every test run, so it
 * only runs with `npm run sim:long` (HOURS=12 by default) and writes docs/SIM_LONG_REPORT.md.
 */
describe.runIf(import.meta.env.MODE === 'simlong')('balance simulator: the long run', () => {
  it('writes the long report', { timeout: 3_600_000 }, () => {
    const hours = Number(process.env.HOURS ?? 12);
    const r = simulateLong(hours);
    writeFileSync(process.env.OUT ?? 'docs/SIM_LONG_REPORT.md', formatLongReport(hours, r));
    expect(r.rows.length).toBeGreaterThan(0);
  });
});
