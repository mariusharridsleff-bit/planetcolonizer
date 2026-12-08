import { describe, expect, it } from 'vitest';
import { BALANCE, BUILDINGS } from '../src/data';
import { createInitialState, queueBuild, tick, unqueueBuild, type GameState } from '../src/core';

const NOW = 1_000_000;

function ready(): GameState {
  const s = createInitialState(NOW);
  s.stats.everBuilt.push('solarPanel', 'regolithScraper');
  s.research.done.push('printScheduler');
  Object.assign(s.resources, { spool: 0, regolith: 0 });
  return s;
}
const printing = (s: GameState, type: string) => s.bases[0]!.buildings.filter((b) => b.type === type && b.status === 'printing').length;

describe('build queue (Print Scheduler, Marius 08.12)', () => {
  it('needs the research', () => {
    const s = ready();
    s.research.done = s.research.done.filter((t) => t !== 'printScheduler');
    expect(queueBuild(s, 'alpha', 'solarPanel', 1, NOW)).toBe(0);
  });

  it('holds at most 4 different buildings, the same one again adds to its line', () => {
    const s = ready();
    for (const t of ['solarPanel', 'o2Generator', 'hydroBox', 'iceExtractor'] as const) expect(queueBuild(s, 'alpha', t, 2, NOW)).toBe(2);
    expect(queueBuild(s, 'alpha', 'regolithScraper', 1, NOW)).toBe(0);
    expect(queueBuild(s, 'alpha', 'solarPanel', 3, NOW)).toBe(3);
    expect(s.bases[0]!.queue).toHaveLength(BALANCE.buildQueue.maxTypes);
    expect(s.bases[0]!.queue![0]).toEqual({ type: 'solarPanel', count: 5 });
    expect(unqueueBuild(s, 'alpha', 'hydroBox', NOW)).toBe(true);
    expect(s.bases[0]!.queue!.map((e) => e.type)).toEqual(['solarPanel', 'o2Generator', 'iceExtractor']);
  });

  it('pays and prints in order once the materials are there, one free printer slot at a time', () => {
    const s = ready();
    queueBuild(s, 'alpha', 'solarPanel', 2, NOW);
    tick(s, 0.1, NOW);
    expect(printing(s, 'solarPanel')).toBe(0); // nothing to pay with yet, nothing paid
    const cost = BUILDINGS.solarPanel.cost;
    for (const [id, n] of Object.entries(cost)) (s.resources as Record<string, number>)[id] = n * 10;
    tick(s, 0.1, NOW);
    expect(printing(s, 'solarPanel')).toBe(1);
    expect(s.bases[0]!.queue![0]!.count).toBe(1);
    tick(s, BUILDINGS.solarPanel.printSeconds + 1, NOW);
    tick(s, 0.1, NOW);
    expect(s.bases[0]!.queue ?? []).toHaveLength(0);
    expect(s.bases[0]!.buildings.filter((b) => b.type === 'solarPanel').length).toBeGreaterThanOrEqual(2);
  });
});

describe('where resources come from (Marius, 08.12)', () => {
  it('splits flows by building and colonists', () => {
    const s = createInitialState(NOW);
    s.colonists = 3;
    const t = tick(s, 0.1, NOW);
    expect(t.flows.by?.used.oxygen?.colonists).toBeGreaterThan(0);
    const sum = Object.values(t.flows.by?.used.oxygen ?? {}).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(t.flows.used.oxygen ?? 0);
  });
});
