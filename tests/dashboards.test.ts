import { describe, expect, it } from 'vitest';
import {
  advance,
  build,
  createInitialState,
  currentBase,
  isDashboardUnlocked,
  movePowerPriority,
  setAutomationRule,
  setPowerPriority,
  tick,
  type GameState,
} from '../src/core';
import { BUILDINGS, HISTORY } from '../src/data';

const NOW = 1_000_000;

function withDome(): GameState {
  const s = createInitialState(NOW);
  s.stats.everBuilt.push('solarPanel', 'o2Generator', 'iceExtractor', 'domeGlazing');
  Object.assign(s.resources, BUILDINGS.pressureDome.cost, { water: 150, oxygen: 150 });
  build(s, 'alpha', 'pressureDome', NOW);
  advance(s, 31, NOW);
  return s;
}

describe('global dashboards', () => {
  it('open with their phase: resources and statistics now, the rest in phase 2, later ones never yet', () => {
    const s = createInitialState(NOW);
    expect(isDashboardUnlocked(s, 'resources')).toBe(true);
    expect(isDashboardUnlocked(s, 'statistics')).toBe(true);
    expect(isDashboardUnlocked(s, 'energy')).toBe(false);
    const d = withDome();
    expect(isDashboardUnlocked(d, 'energy')).toBe(true);
    expect(isDashboardUnlocked(d, 'factories')).toBe(false);
    d.phase = 5;
    expect(isDashboardUnlocked(d, 'terraforming')).toBe(true);
    // Nothing about space before the Launch Pad (Marius, 29.11).
    expect(isDashboardUnlocked(d, 'space')).toBe(false);
  });

  it('telemetry splits made and used, so the Resources dashboard can show both', () => {
    const s = createInitialState(NOW);
    const t = tick(s, 0.1, NOW);
    expect(t.flows.used.oxygen).toBeCloseTo(0.03, 5);
    expect(t.flows.made.oxygen ?? 0).toBe(0);
  });

  it('reports what each building makes, and marks a factory short of input as starved', () => {
    const s = createInitialState(NOW);
    Object.assign(s.resources, { regolith: 300, spool: 20, glass: 100 });
    s.stats.everBuilt.push('solarPanel', 'glassKiln');
    build(s, 'alpha', 'solarPanel', NOW);
    advance(s, 11, NOW);
    expect(build(s, 'alpha', 'regolithScraper', NOW)).toBe(true);
    advance(s, 16, NOW);
    s.stats.everBuilt.push('sifter');
    s.resources.silica = 0;
    expect(build(s, 'alpha', 'glassKiln', NOW)).toBe(true);
    advance(s, 40, NOW);
    const t = tick(s, 0.1, NOW);
    const scraper = currentBase(s).buildings.find((b) => b.type === 'regolithScraper')!;
    const kiln = currentBase(s).buildings.find((b) => b.type === 'glassKiln')!;
    expect(t.output[scraper.uid]?.regolith).toBeGreaterThan(0);
    expect(t.runs[kiln.uid]).toBe('starved');
  });

  it('history samples every 30 s and thins itself when full', () => {
    const s = createInitialState(NOW);
    advance(s, 61, NOW);
    expect(s.history.t.length).toBe(3);
    expect(s.history.series.oxygen!.length).toBe(3);
    advance(s, HISTORY.everySeconds * HISTORY.maxPoints, NOW);
    expect(s.history.t.length).toBeLessThan(HISTORY.maxPoints);
    expect(s.history.every).toBe(HISTORY.everySeconds * 2);
  });
});

describe('priorities', () => {
  it('reorders the brownout list, but only as a reordering', () => {
    const s = createInitialState(NOW);
    const base = currentBase(s);
    expect(movePowerPriority(s, base.id, 'research', 0, NOW)).toBe(true);
    expect(base.powerPriority[0]).toBe('research');
    expect(setPowerPriority(s, base.id, ['core'], NOW)).toBe(false);
  });

  it('automation rules need Colony Automation, then repair and staff by themselves without resetting AFK', () => {
    const s = withDome();
    const base = currentBase(s);
    expect(setAutomationRule(s, 'autoRepair', { on: true }, NOW)).toBe(false);
    s.research.done.push('colonyAutomation');
    expect(setAutomationRule(s, 'autoRepair', { on: true }, NOW)).toBe(true);
    expect(setAutomationRule(s, 'idleToWork', { on: true }, NOW)).toBe(true);
    Object.assign(s.resources, { spool: 20, regolith: 400 });
    s.stats.everBuilt.push('o2Generator');
    build(s, base.id, 'o2Generator', NOW);
    advance(s, 16, NOW);
    const gen = base.buildings.find((b) => b.type === 'o2Generator')!;
    gen.broken = true;
    s.colonists = 2;
    const before = s.afk.lastInputAt;
    advance(s, 3, NOW + 999_999);
    expect(gen.broken).toBe(false);
    expect(gen.workers).toBe(2);
    expect(s.afk.lastInputAt).toBe(before);
  });

  it('a threshold is kept inside its limits', () => {
    const s = createInitialState(NOW);
    s.research.done.push('colonyAutomation');
    setAutomationRule(s, 'solarOnDeficit', { value: 500 }, NOW);
    expect(s.automation.rules.solarOnDeficit?.value).toBe(50);
  });
});
