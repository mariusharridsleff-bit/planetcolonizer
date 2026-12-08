import { describe, expect, it } from 'vitest';
import { BUILDINGS } from '../src/data';
import { advance, build, createInitialState, marsFactsFor, rebirth, rebirthOffer, runFunFacts, runTimeChange, tick, updateMilestones } from '../src/core';
import { MARS_FACTS, MARS_FACTS_PER_RUN, RUN_FUN_FACTS } from '../src/data';

const NOW = 1_800_000_000_000;

describe('run summary in History (Marius, 08.12)', () => {
  it('notes the record-clock time of each milestone once', () => {
    const s = createInitialState(NOW);
    s.stats.everBuilt.push('solarPanel', 'o2Generator', 'iceExtractor', 'domeGlazing');
    Object.assign(s.resources, BUILDINGS.pressureDome.cost, { water: 200, oxygen: 200, food: 100 });
    expect(build(s, 'alpha', 'pressureDome', NOW)).toBe(true);
    advance(s, 31, NOW + 600_000);
    expect(s.stats.milestones?.dome).toBe(600);
    s.colonists = 1_200;
    updateMilestones(s, NOW + 900_000);
    expect(s.stats.milestones?.col1k).toBe(900);
    updateMilestones(s, NOW + 1_000_000);
    expect(s.stats.milestones?.col1k).toBe(900);
  });

  it('the meteor keeps splits, deaths, the run’s own achievements and some facts', () => {
    const s = createInitialState(NOW);
    s.achievements = ['firstSteps' as never];
    s.stats.achievementsAtStart = ['firstSteps'];
    s.achievements.push('underGlass' as never);
    s.stats.milestones = { dome: 700 };
    s.stats.colonistsDied = 12;
    s.stats.colonistsLost = 3;
    s.stats.produced.regolith = 5_000;
    s.legacy.meteorIn = 0;
    const next = rebirth(s, rebirthOffer(s)[0]!, 'green', NOW + 3_600_000)!;
    const run = next.legacy.runs.at(-1)!;
    expect(run.milestones).toEqual({ dome: 700 });
    expect(run.died).toBe(12);
    expect(run.lostInOrbit).toBe(3);
    expect(run.achievements).toEqual(['underGlass']);
    expect(run.facts?.regolithKg).toBe(5_000);
    expect(next.stats.achievementsAtStart).toEqual(next.achievements);
  });

  it('phase screens come again in the next run, the other scenes do not (Marius, 08.12)', () => {
    const s = createInitialState(NOW);
    s.scenes.seen = ['landing', 'dome', 'phase3', 'phase4'];
    s.legacy.meteorIn = 0;
    const next = rebirth(s, rebirthOffer(s)[0]!, 'green', NOW + 1000)!;
    expect(next.scenes.seen).toEqual(['landing', 'dome']);
    next.phase = 3;
    tick(next, 0.1, NOW + 2000);
    expect(next.scenes.queue).toContain('phase3');
  });

  it('has plenty of fun numbers and real Mars facts, and the facts change from run to run', () => {
    expect(RUN_FUN_FACTS.length).toBeGreaterThanOrEqual(12);
    expect(MARS_FACTS.length).toBeGreaterThanOrEqual(15);
    const lines = runFunFacts({ clicks: 4812, regolithKg: 912_000, died: 0 });
    expect(lines).toContain('You clicked 4,812 times by hand.');
    expect(lines).toContain('You dug up 912 t of Regolith.');
    expect(lines.some((l) => l.includes('did not make it'))).toBe(false);
    expect(marsFactsFor(0)).toHaveLength(MARS_FACTS_PER_RUN);
    expect(marsFactsFor(0)).not.toEqual(marsFactsFor(1));
  });

  it('compares each run with the one before (▲ faster, ▼ slower)', () => {
    const runs = [3000, 2500, 2800].map((seconds, rebirth) => ({ rebirth, seconds, peakColonists: 1, meteor: 'red' as const }));
    expect(runTimeChange(runs, 0)).toBeNull();
    expect(runTimeChange(runs, 1)).toBe(-500);
    expect(runTimeChange(runs, 2)).toBe(300);
  });
});
