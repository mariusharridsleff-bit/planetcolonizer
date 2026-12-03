import { describe, expect, it } from 'vitest';
import { BUILDINGS } from '../src/data';
import { advance, answerLog, build, createInitialState, currentBase, isDay, type GameState } from '../src/core';

const NOW = 1_000_000;

/** Fast-forward to a finished Pressure Dome with one Bunk Pod, without playing phase 1. */
function domeState(): GameState {
  const s = createInitialState(NOW);
  s.stats.everBuilt.push('solarPanel', 'o2Generator', 'iceExtractor', 'domeGlazing');
  Object.assign(s.resources, { water: 150, oxygen: 150, food: 90 }, BUILDINGS.pressureDome.cost, { water: 150, oxygen: 150 });
  expect(build(s, 'alpha', 'pressureDome', NOW)).toBe(true);
  advance(s, 31, NOW);
  return s;
}

describe('phase 2', () => {
  it('finishing the Pressure Dome starts phase 2 and sends the first log message', () => {
    const s = domeState();
    expect(s.phase).toBe(2);
    expect(s.log.map((m) => m.id)).toContain('firstArk');
  });

  it('colonists from the first ark only land into free beds', () => {
    const s = domeState();
    advance(s, 20, NOW);
    expect(s.colonists).toBe(0);
    Object.assign(s.resources, { spool: 10, regolith: 200 });
    expect(build(s, 'alpha', 'bunkPod', NOW)).toBe(true);
    // Ark 1 reaches orbit 90 s after the dome; drop pods bring 3 a minute down.
    advance(s, 120, NOW);
    expect(s.colonists).toBe(2);
    expect(s.achievements).toContain('notAlone');
  });

  it('night falls 4 minutes after the dome and lasts 2 minutes', () => {
    const s = domeState();
    expect(isDay(s)).toBe(true);
    advance(s, 241, NOW);
    expect(isDay(s)).toBe(false);
    advance(s, 120, NOW);
    expect(isDay(s)).toBe(true);
  });

  it('an unanswered log choice applies the worst option and the absence penalty', () => {
    const s = domeState();
    // The plan had it at 35 min with the dome at 15: now it comes 20 min after the dome.
    s.simSeconds = s.domeAt! + 20 * 60 - 1;
    advance(s, 2, NOW);
    expect(s.log.find((m) => m.id === 'cargoRoom')).toBeTruthy();
    const morale = s.morale;
    const spools = s.resources.spool;
    advance(s, 121, NOW);
    const msg = s.log.find((m) => m.id === 'cargoRoom')!;
    expect(msg.expired).toBe(true);
    expect(s.resources.spool).toBeGreaterThan(spools); // worst choice: Spools
    expect(s.morale).toBeLessThan(morale - 14);
  });

  it('answering a log choice applies its effects', () => {
    const s = domeState();
    s.simSeconds = s.domeAt! + 20 * 60;
    advance(s, 0.1, NOW);
    const spools = s.resources.spool;
    expect(answerLog(s, 'cargoRoom', 0, NOW)).toBe(true);
    expect(s.resources.spool).toBe(Math.min(spools + 10, 40));
    expect(currentBase(s).name).toBe('Base Alpha');
  });
});

import { dismissScene, migrate } from '../src/core';

describe('chapter scenes', () => {
  it('the landing scene waits at the start, and the dome and first colonist follow', () => {
    const s = createInitialState(NOW);
    advance(s, 0.1, NOW);
    expect(s.scenes.queue).toEqual(['landing']);
    expect(dismissScene(s)).toBe(true);
    expect(s.scenes.seen).toContain('landing');
    const d = domeState();
    expect(d.scenes.queue).toContain('dome');
  });

  it('a run saved before scenes existed does not replay the moments it has passed', () => {
    const d = domeState();
    const old = JSON.parse(JSON.stringify({ ...d, version: 5 }));
    delete old.scenes;
    const m = migrate(old);
    expect(m.scenes.queue).toEqual([]);
    expect(m.scenes.seen).toEqual(expect.arrayContaining(['landing', 'dome']));
  });
});
