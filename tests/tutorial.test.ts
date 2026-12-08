import { describe, expect, it } from 'vitest';
import { BALANCE, BUILDINGS, TUTORIAL, TUTORIAL_HINTS } from '../src/data';
import {
  advance,
  build,
  canRenameBase,
  cleanBaseName,
  createInitialState,
  exportSave,
  importSave,
  renameBase,
  tutorialHint,
  type GameState,
} from '../src/core';

const NOW = 1_000_000;

function domeState(): GameState {
  const s = createInitialState(NOW);
  s.stats.everBuilt.push('solarPanel', 'o2Generator', 'iceExtractor', 'domeFrame', 'domeGlazing');
  Object.assign(s.resources, BUILDINGS.pressureDome.cost, { water: 200, oxygen: 200, food: 100 });
  expect(build(s, 'alpha', 'pressureDome', NOW)).toBe(true);
  advance(s, 31, NOW);
  return s;
}

describe('renaming a base (Marius, 08.12)', () => {
  it('is only possible once the Pressure Dome stands', () => {
    const s = createInitialState(NOW);
    expect(canRenameBase(s, 'alpha')).toBe(false);
    expect(renameBase(s, 'alpha', 'Hope', NOW)).toBeNull();
    expect(s.bases[0]!.name).toBe('Base Alpha');
    const d = domeState();
    expect(canRenameBase(d, 'alpha')).toBe(true);
    expect(renameBase(d, 'alpha', 'Hope', NOW)).toBe('Hope');
    expect(d.bases[0]!.name).toBe('Hope');
  });

  it('tidies spaces, caps the length and refuses empty names', () => {
    expect(cleanBaseName('  New   Bergen \n')).toBe('New Bergen');
    expect(cleanBaseName('x'.repeat(60))).toHaveLength(BALANCE.baseName.maxLength);
    const s = domeState();
    expect(renameBase(s, 'alpha', '   ', NOW)).toBeNull();
    expect(s.bases[0]!.name).toBe('Base Alpha');
  });

  it('refuses a name another base already has, and the name survives a save', () => {
    const s = domeState();
    s.bases.push({ ...s.bases[0]!, id: 'beta', name: 'Base Beta', buildings: [] });
    expect(renameBase(s, 'alpha', 'base beta', NOW)).toBeNull();
    expect(renameBase(s, 'alpha', 'Red Harbour', NOW)).toBe('Red Harbour');
    expect(importSave(exportSave(s)).bases[0]!.name).toBe('Red Harbour');
  });
});

describe('tutorial hints (Marius, 08.12)', () => {
  it('starts with mining by hand and moves on as the player learns', () => {
    const s = createInitialState(NOW);
    expect(tutorialHint(s, [])?.id).toBe('mine');
    s.stats.clicks = 5;
    expect(tutorialHint(s, [])?.id).toBe('goal');
    s.stats.clicks = 12;
    expect(tutorialHint(s, ['goal'])?.id).toBe('spools');
    s.stats.everBuilt.push('solarPanel');
    expect(tutorialHint(s, ['goal'])?.id).toBe('stock');
  });

  it('shows ordinary hints only in the first minutes and not after a rebirth', () => {
    const s = createInitialState(NOW);
    s.simSeconds = TUTORIAL.windowSeconds + 1;
    expect(tutorialHint(s, [])).toBeNull();
    const r = createInitialState(NOW);
    r.rebirths = 1;
    expect(tutorialHint(r, [])).toBeNull();
  });

  it('points at renaming once the dome stands, even late in the run', () => {
    const s = domeState();
    s.simSeconds = 3 * 3600;
    expect(tutorialHint(s, [])?.id).toBe('battery');
    s.stats.everBuilt.push('batteryBank');
    expect(tutorialHint(s, [])?.id).toBe('rename');
    expect(tutorialHint(s, ['rename'])?.id).toBe('log');
    expect(tutorialHint(s, ['rename', 'log'])).toBeNull();
  });

  it('tells you to print a Battery Bank before the first night (Marius, 08.12)', () => {
    const s = createInitialState(NOW);
    s.simSeconds = 2 * 3600;
    s.stats.everBuilt.push('domeFrame');
    expect(tutorialHint(s, [])?.id).toBe('battery');
    s.stats.everBuilt.push('batteryBank');
    expect(tutorialHint(s, [])).toBeNull();
  });

  it('keeps every hint short', () => {
    const ids = new Set<string>();
    for (const h of TUTORIAL_HINTS) {
      expect(h.text.length, h.id).toBeLessThanOrEqual(130);
      expect(ids.has(h.id), h.id).toBe(false);
      ids.add(h.id);
    }
  });
});
