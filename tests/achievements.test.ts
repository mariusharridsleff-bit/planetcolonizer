import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, ACHIEVEMENT_GROUPS, TECH_IDS } from '../src/data';
import { createInitialState } from '../src/core';
import { updateAchievements } from '../src/core/systems/achievements';

describe('achievements', () => {
  it('has 44 with unique ids, each in a known group', () => {
    expect(ACHIEVEMENTS.length).toBe(45);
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
    expect(all).toBeLessThan(0.5);
  });
});

describe('legacy achievements: only after a rebirth (Marius 08.12)', () => {
  it('none in the first run, Born Again after the first meteor, Veteran after 3, rainbow after 10', () => {
    const s = createInitialState();
    expect(updateAchievements(s)).not.toContain('bornAgain');
    s.rebirths = 1;
    expect(updateAchievements(s)).toContain('bornAgain');
    s.rebirths = 3;
    expect(updateAchievements(s)).toContain('veteran');
    s.rebirths = 10;
    expect(updateAchievements(s)).toContain('overTheRainbow');
  });

  it('Beat Your Record: goal reached faster than every earlier run', async () => {
    const { REBIRTH } = await import('../src/data');
    const { TERRAFORMING_METERS } = await import('../src/data');
    const now = 1_000_000_000;
    const make = (seconds: number) => {
      const s = createInitialState(now - seconds * 1000);
      s.rebirths = 2;
      s.legacy.runs = [{ rebirth: 0, seconds: 30_000, peakColonists: 1, meteor: 'rainbow' }, { rebirth: 1, seconds: 28_000, peakColonists: 1, meteor: 'rainbow' }];
      s.colonists = REBIRTH.goalColonists;
      s.terraform = Object.fromEntries(TERRAFORMING_METERS.map((m) => [m.id, m.target])) as typeof s.terraform;
      return s;
    };
    const fast = make(20_000);
    expect(updateAchievements(fast, now)).toContain('beatYourRecord');
    // Not before the goal: a fast clock alone is not enough.
    const early = make(20_000);
    early.colonists = 10;
    expect(updateAchievements(early, now)).not.toContain('beatYourRecord');
    const slow = make(29_000);
    expect(updateAchievements(slow, now)).not.toContain('beatYourRecord');
    // Autoclicker caught 10 times (Marius, 08.12): the run's record does not count.
    const cheat = make(20_000);
    cheat.stats.autoclicker = 10;
    expect(updateAchievements(cheat, now)).not.toContain('beatYourRecord');
    // A voided earlier run is not the time to beat either.
    const afterVoid = make(29_000);
    afterVoid.legacy.runs[1]!.recordVoid = true;
    expect(updateAchievements(afterVoid, now)).toContain('beatYourRecord');
  });
});
