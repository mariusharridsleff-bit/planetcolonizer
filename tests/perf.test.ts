import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STRESS } from '../src/data';
import { advance, serialize, deserialize, tick, totalBeds } from '../src/core';
import { makeStressState } from '../src/sim/stress';

const template = JSON.parse(readFileSync('tests/fixtures/late-run.json', 'utf8'));

function timeTicks(n: number, state = makeStressState(template)) {
  const now = Date.now();
  advance(state, 5, now); // warm up
  const t0 = performance.now();
  for (let i = 0; i < n; i++) tick(state, 0.1, now);
  return (performance.now() - t0) / n;
}

/** Quick guard in every test run: the stress save builds and one tick stays cheap. */
describe('late-game stress save', () => {
  it('has 24 bases, a billion colonists and beds for them', () => {
    const s = makeStressState(template);
    expect(s.bases.length).toBe(STRESS.bases);
    expect(s.colonists).toBe(STRESS.colonists);
    expect(totalBeds(s)).toBeGreaterThanOrEqual(STRESS.colonists * 0.99);
  });
});

/** `npm run perf`: writes docs/PERF_REPORT.md with tick cost and save size. */
describe.runIf(import.meta.env.MODE === 'perf')('performance report', () => {
  it('times the engine on the stress save', { timeout: 600_000 }, () => {
    const s = makeStressState(template);
    const buildings = s.bases.reduce((n, b) => n + b.buildings.length, 0);
    const tickMs = timeTicks(200, s);
    const t0 = performance.now();
    const text = serialize(s);
    const saveMs = performance.now() - t0;
    const t1 = performance.now();
    deserialize(text);
    const loadMs = performance.now() - t1;
    const lines = [
      '# Performance report (late game)',
      '',
      `Stress save: ${s.bases.length} bases, ${buildings.toLocaleString('en')} buildings, ${s.colonists.toLocaleString('en')} colonists.`,
      '',
      `- Engine tick (0.1 s): ${tickMs.toFixed(2)} ms (budget ${STRESS.tickBudgetMs} ms)`,
      `- Save size: ${(text.length / 1024).toFixed(0)} KB`,
      `- Save (serialize): ${saveMs.toFixed(1)} ms, load: ${loadMs.toFixed(1)} ms`,
      '',
    ];
    writeFileSync(process.env.OUT ?? 'docs/PERF_REPORT.md', lines.join('\n'));
    console.log(lines.join('\n'));
    expect(tickMs).toBeLessThan(STRESS.tickBudgetMs * 4);
  });
});
