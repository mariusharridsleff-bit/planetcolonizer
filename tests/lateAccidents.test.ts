import { describe, expect, it } from 'vitest';
import { advance, build, createInitialState, currentBase, tick, type GameState } from '../src/core';
import { accidentSafety, softenedSolar } from '../src/core/systems/events';
import { ACCIDENTS, BUILDINGS, TECHS } from '../src/data';

const NOW = 1_000_000;

function withDome(): GameState {
  const s = createInitialState(NOW);
  const base = currentBase(s);
  s.resources.regolith = 1000;
  s.resources.water = 200;
  s.resources.oxygen = 200;
  s.resources.glass = 600;
  s.resources.spool = 45;
  s.stats.everBuilt.push('solarPanel', 'o2Generator', 'iceExtractor', 'domeGlazing');
  build(s, base.id, 'pressureDome', NOW);
  advance(s, BUILDINGS.pressureDome.printSeconds + 1, NOW);
  expect(s.domeAt).not.toBeNull();
  s.simSeconds = Math.max(s.simSeconds, 60 * 60);
  return s;
}

const late = ACCIDENTS.filter((a) => a.minPhase);

describe('late-game accidents (Marius, 08.12)', () => {
  it('there are late accidents for phase 3 and phase 4, all random and mild', () => {
    expect(late.filter((a) => a.minPhase === 3).length).toBeGreaterThanOrEqual(3);
    expect(late.filter((a) => a.minPhase === 4).length).toBeGreaterThanOrEqual(2);
    for (const a of late) {
      expect(a.random).toBeDefined();
      if (a.effect.kind === 'solarMultiplier') expect(a.effect.value).toBeGreaterThanOrEqual(0.4);
      if (a.effect.kind === 'leak') expect(a.effect.share).toBeLessThanOrEqual(0.05);
    }
  });

  it('they never come before their phase', () => {
    const s = withDome();
    for (const a of late) s.accidentSchedule[a.id] = 0;
    for (let i = 0; i < 20; i++) tick(s, 1, NOW);
    expect(s.accidents.some((a) => late.some((l) => l.id === a.id))).toBe(false);
  });

  it('a Dust Storm in the City takes 40 % of solar for 5 minutes, after a warning', () => {
    const s = withDome();
    s.phase = 3;
    s.accidentSchedule.dustStorm = s.simSeconds;
    tick(s, 0.1, NOW);
    const storm = s.accidents.find((a) => a.id === 'dustStorm')!;
    expect(storm.warning).toBeCloseTo(59.9);
    for (let i = 0; i < 61; i++) tick(s, 1, NOW);
    const t = tick(s, 0.1, NOW);
    expect(t.solarMultiplier === 0 || Math.abs(t.solarMultiplier - 0.6) < 1e-9).toBe(true); // 0 at night
    expect(s.accidents.find((a) => a.id === 'dustStorm')!.remaining).toBeGreaterThan(200);
  });

  it('a Tunnel Collapse stalls one running mine for a while', () => {
    const s = withDome();
    s.phase = 3;
    const base = currentBase(s);
    const scraper = base.buildings.find((b) => BUILDINGS[b.type].category === 'mine' && b.status === 'active');
    if (!scraper) {
      s.resources.spool = 20;
      build(s, base.id, 'regolithScraper', NOW);
      advance(s, 30, NOW);
    }
    s.accidentSchedule.mineCollapse = s.simSeconds;
    tick(s, 0.1, NOW);
    const a = s.accidents.find((x) => x.id === 'mineCollapse')!;
    expect(a).toBeDefined();
    expect(a.outcome).toMatch(/stopped for 90 s|Nothing was running/);
  });
});

describe('safety research', () => {
  it('Hazard Monitoring makes accidents rarer and Storm Hardening halves the harm', () => {
    const s = withDome();
    expect(accidentSafety(s)).toEqual({ gap: 1, severity: 1, droneSpools: null });
    s.research.done.push('hazardMonitoring');
    expect(accidentSafety(s).gap).toBe(1.5);
    s.research.done.push('stormHardening');
    expect(accidentSafety(s).severity).toBe(0.5);
    expect(softenedSolar(0.6, 0.5)).toBeCloseTo(0.8);
    expect(TECHS.stormHardening.requires).toContain('hazardMonitoring');
  });

  it('a hardened colony loses half as much in a Dome Breach', () => {
    const run = (hardened: boolean) => {
      const s = withDome();
      s.phase = 3;
      s.colonists = 100;
      s.resources.oxygen = 1000;
      if (hardened) s.research.done.push('stormHardening');
      s.accidentSchedule.domeBreach = s.simSeconds;
      const before = s.resources.oxygen;
      tick(s, 0.1, NOW);
      expect(s.accidents.some((a) => a.id === 'domeBreach')).toBe(true);
      return before - s.resources.oxygen;
    };
    const normal = run(false);
    const hardened = run(true);
    expect(hardened).toBeLessThan(normal * 0.6);
  });

  it('Hazard Monitoring pushes the next accident further away', () => {
    const next = (monitored: boolean) => {
      const s = withDome();
      s.phase = 3;
      if (monitored) s.research.done.push('hazardMonitoring');
      s.accidentSchedule.dustStorm = s.simSeconds;
      tick(s, 0.1, NOW);
      return s.accidentSchedule.dustStorm! - s.simSeconds;
    };
    expect(next(true)).toBeGreaterThanOrEqual(25 * 60 * 1.5 - 1);
    expect(next(false)).toBeLessThan(25 * 60 * 2 + 1);
  });
});

describe('Repair Drones (Marius, 08.12)', () => {
  it('stop a Dome Breach for 2 Spools, and only while there are Spools', () => {
    const s = withDome();
    s.phase = 4;
    s.colonists = 100;
    s.resources.oxygen = 1000;
    s.research.done.push('repairDrones');
    s.resources.spool = 3;
    s.accidentSchedule.domeBreach = s.simSeconds;
    tick(s, 0.1, NOW);
    expect(s.resources.spool).toBeLessThanOrEqual(1);
    expect(s.resources.oxygen).toBeGreaterThan(995);
    expect(s.stats.droneRepairs).toBe(1);
    expect(s.accidents.find((a) => a.id === 'domeBreach')!.outcome).toMatch(/Repair Drones/);
    // No Spools left: the next breach hits as usual.
    s.resources.spool = 0;
    s.accidents = [];
    s.accidentSchedule.domeBreach = s.simSeconds;
    tick(s, 0.1, NOW);
    expect(s.resources.oxygen).toBeLessThan(990);
  });

  it('need Storm Hardening and Aserith first', () => {
    expect(TECHS.repairDrones.requires).toEqual(expect.arrayContaining(['stormHardening', 'aserithSynthesis']));
  });
});
