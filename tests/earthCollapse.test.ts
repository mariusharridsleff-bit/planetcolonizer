import { describe, expect, it } from 'vitest';
import { ARRIVALS, BUILDINGS, TERRAFORMING_METERS, METEOR_COLOR_IDS, METEOR_COLORS, REBIRTH, SCENES } from '../src/data';
import { advance, build, collapseScreenDue, createInitialState, meteorApproach, pickMeteorColor, earthCollapsed, earthHabitability, tick, type GameState } from '../src/core';

const NOW = 1_000_000;

function domeState(): GameState {
  const s = createInitialState(NOW);
  s.stats.everBuilt.push('solarPanel', 'o2Generator', 'iceExtractor', 'domeGlazing');
  Object.assign(s.resources, BUILDINGS.pressureDome.cost, { water: 200, oxygen: 200, food: 100 });
  expect(build(s, 'alpha', 'pressureDome', NOW)).toBe(true);
  advance(s, 31, NOW);
  return s;
}

function terraformed(s: GameState): GameState {
  for (const m of TERRAFORMING_METERS) s.terraform[m.id] = m.target;
  return s;
}

// Shortfalls stay under ARRIVALS.minAdaptiveSize, so the arks are not shrunk to the free beds.
/** Makes the next ark announce itself on the next tick. */
function dueArk(s: GameState) {
  s.arrivals.nextAt = s.simSeconds + 60;
  s.arrivals.announced = false;
  s.arrivals.size = 1_000_000;
}

describe("Earth's collapse (Marius, 08.12)", () => {
  it('Earth gets worse as people leave, not only with time', () => {
    const s = domeState();
    const before = earthHabitability(s);
    s.arrivals.sent = 100_000_000;
    expect(earthHabitability(s)).toBeLessThan(before - 30);
    expect(earthHabitability(s)).toBeGreaterThan(0);
  });

  it('the ark with the last of the billion is the last one, and Earth falls silent', () => {
    const s = terraformed(domeState());
    s.colonists = REBIRTH.goalColonists - 8;
    dueArk(s);
    tick(s, 1, NOW);
    expect(s.arrivals.size).toBe(8);
    expect(s.log.some((m) => m.custom?.text.includes('This is the last ark'))).toBe(true);
    expect(earthCollapsed(s)).toBe(true);
    expect(earthHabitability(s)).toBe(0);
    expect(s.log.some((m) => m.id === 'earth-collapse')).toBe(true);
    // The big screen waits for the meteor countdown (the goal: a billion on Mars).
    expect(collapseScreenDue(s)).toBe(false);
  });

  it('after the collapse no more arks come while the colony has its billion', () => {
    const s = terraformed(domeState());
    s.colonists = REBIRTH.goalColonists - 8;
    dueArk(s);
    tick(s, 1, NOW);
    tick(s, 60, NOW); // it arrives
    s.colonists = REBIRTH.goalColonists;
    s.arrivals.orbit = [];
    const logs = s.log.length;
    dueArk(s);
    tick(s, 1, NOW);
    expect(s.arrivals.size).toBe(0);
    expect(s.log.slice(logs).some((m) => m.id.startsWith('ark-') || m.id.startsWith('straggler-'))).toBe(false);
  });

  it('a straggler ship brings the shortfall if people were lost after the collapse (no dead end)', () => {
    const s = terraformed(domeState());
    s.colonists = REBIRTH.goalColonists - 8;
    dueArk(s);
    tick(s, 1, NOW);
    s.arrivals.orbit = [];
    s.colonists = REBIRTH.goalColonists - 6; // 2 lost in orbit, as it were
    dueArk(s);
    tick(s, 1, NOW);
    expect(s.arrivals.size).toBe(6);
    expect(s.log.some((m) => m.id.startsWith('straggler-'))).toBe(true);
  });
});

describe('the final transmission asks for the favourite colour (Marius, 08.12)', () => {
  it('the screen comes with the meteor countdown; picking a colour closes it and keeps the colour', () => {
    const s = terraformed(domeState());
    expect(pickMeteorColor(s, 'blue')).toBe(false); // not before the collapse
    s.colonists = REBIRTH.goalColonists - 8;
    dueArk(s);
    tick(s, 1, NOW);
    s.colonists = REBIRTH.goalColonists; // the last ark has landed
    s.arrivals.orbit = [];
    tick(s, 1, NOW);
    expect(s.legacy.meteorIn).not.toBeNull();
    expect(collapseScreenDue(s)).toBe(true);
    expect(meteorApproach(s)).toBeGreaterThanOrEqual(0);
    expect(pickMeteorColor(s, 'blue')).toBe(true);
    expect(collapseScreenDue(s)).toBe(false);
    expect(s.legacy.favoriteColor).toBe('blue');
  });

  it('no colour is white or black, and every meteor is a different colour from the pick', () => {
    for (const id of METEOR_COLOR_IDS) {
      expect(['#ffffff', '#000000']).not.toContain(METEOR_COLORS[id].hex.toLowerCase());
      expect(METEOR_COLORS[id].opposite).not.toBe(id);
    }
  });
});

describe('at most 500 million before Mars is terraformed (Marius, 08.12)', () => {
  it('Earth holds the arks at the limit and says so once', () => {
    const s = domeState();
    s.colonists = ARRIVALS.limitBeforeTerraformed;
    dueArk(s);
    tick(s, 1, NOW);
    expect(s.arrivals.size).toBe(0);
    expect(earthCollapsed(s)).toBe(false);
    expect(s.log.filter((m) => m.id === 'arks-held')).toHaveLength(1);
    dueArk(s);
    tick(s, 1, NOW);
    expect(s.log.filter((m) => m.id === 'arks-held')).toHaveLength(1);
  });

  it('once Mars is terraformed the arks fly again', () => {
    const s = terraformed(domeState());
    s.colonists = ARRIVALS.limitBeforeTerraformed;
    dueArk(s);
    tick(s, 1, NOW);
    expect(s.arrivals.size).toBeGreaterThan(0);
  });
});

describe('the unidentified object (Marius, 08.12)', () => {
  it('Exodus Command notes it a few times, then warns before it strikes Earth', () => {
    const s = domeState();
    s.simSeconds += 3600;
    s.arrivals.sent = 50_000_000; // most of the way out
    tick(s, 1, NOW);
    const ids = s.log.map((m) => m.id);
    for (const id of ['object1', 'object2', 'object3', 'objectSoon', 'objectImpact']) expect(ids).toContain(id);
    expect(ids.indexOf('objectSoon')).toBeLessThan(ids.indexOf('objectImpact'));
  });
});

describe('phase screens (Marius, 08.12)', () => {
  it('a new phase shows a small screen with words from Exodus Command', () => {
    const s = domeState();
    s.scenes.queue = [];
    s.phase = 3;
    tick(s, 0.1, NOW);
    expect(s.scenes.queue).toContain('phase3');
    const def = SCENES.find((d) => d.id === 'phase3')!;
    expect(def.from).toBe('Exodus Command');
    expect(def.image).toBeUndefined();
  });

  it('phases skipped past are not shown late, only the newest', () => {
    const s = domeState();
    s.scenes.queue = [];
    s.phase = 4;
    tick(s, 0.1, NOW);
    expect(s.scenes.queue).toContain('phase4');
    expect(s.scenes.queue).not.toContain('phase3');
    expect(s.scenes.seen).toContain('phase3');
  });
});
