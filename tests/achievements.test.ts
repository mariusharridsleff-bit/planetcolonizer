import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, ACHIEVEMENT_GROUPS, TECH_IDS } from '../src/data';
import { createInitialState } from '../src/core';
import { updateAchievements } from '../src/core/systems/achievements';

describe('achievements', () => {
  it('has 40 with unique ids, each in a known group', () => {
    expect(ACHIEVEMENTS.length).toBe(40);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    const groups = ACHIEVEMENT_GROUPS.map((x) => x.id);
    for (const a of ACHIEVEMENTS) expect(groups).toContain(a.group);
  });

  it('a fresh run has none', () => {
    const s = createInitialState();
    expect(updateAchievements(s)).toEqual([]);
  });

  it('colony milestones unlock in order and only once', () => {
    const s = createInitialState();
    s.colonists = 1_000;
    s.stats.colonistsArrived = 1_000;
    const got = updateAchievements(s);
    expect(got).toEqual(expect.arrayContaining(['notAlone', 'tenStrong', 'hundredSouls', 'smallTown', 'noOneLeftBehind']));
    expect(got).not.toContain('cityLights');
    expect(updateAchievements(s)).toEqual([]);
  });

  it('no one left behind fails once colonists were lost in orbit', () => {
    const s = createInitialState();
    s.stats.colonistsArrived = 5_000;
    s.stats.colonistsLost = 3;
    expect(updateAchievements(s)).not.toContain('noOneLeftBehind');
  });

  it('science, expansion, industry and survival checks', () => {
    const s = createInitialState();
    s.research.done = [...TECH_IDS];
    s.domeAt = 10;
    s.exploredRegions.push('a', 'b', 'c', 'd', 'e');
    s.stats.produced.aserith = 1;
    s.stats.produced.steel = 1_000;
    s.stats.stormsSurvived = 5;
    s.stats.meteorsSeen = 1;
    const got = updateAchievements(s);
    expect(got).toEqual(expect.arrayContaining(['eureka', 'thinkTank', 'knowItAll', 'underGlass', 'scout', 'cartographer', 'strangeMatter', 'steelSpine', 'stormChaser', 'weathered', 'shootingStar']));
  });
});

describe('achievement bonus by tier (Marius 08.12)', () => {
  it('easy +0.5 %, normal +1 %, hard +1.5 %', async () => {
    const { achievementBonus } = await import('../src/core');
    expect(achievementBonus(['notAlone'])).toBeCloseTo(0.005);
    expect(achievementBonus(['hundredSouls'])).toBeCloseTo(0.01);
    expect(achievementBonus(['secondEarth'])).toBeCloseTo(0.015);
    const all = achievementBonus(ACHIEVEMENTS.map((a) => a.id));
    expect(all).toBeGreaterThan(0.3);
    expect(all).toBeLessThan(0.4);
  });
});
