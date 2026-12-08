import { describe, expect, it } from 'vitest';
import { BALANCE, REGIONS } from '../src/data';
import { holdClocks, recordSeconds, arkName, createInitialState, exportSave, importSave, saveFileName, serialize, siteName, deserialize, advance } from '../src/core';

describe('real Mars places (Marius, 08.12)', () => {
  it('every region has three named sites and a fact', () => {
    for (const r of REGIONS) {
      expect(r.sites).toHaveLength(3);
      expect(r.fact.length).toBeGreaterThan(30);
    }
    expect(siteName('meridiani', 0)).toBe('Eagle Crater');
    expect(siteName('tharsis', 2)).toBe('Olympus Mons');
    expect(siteName('nowhere', 1)).toBe('Site 2');
  });
});

describe('arks go by number (Marius, 08.12)', () => {
  it('uses ordinals', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 111].map(arkName)).toEqual([
      '1st ark', '2nd ark', '3rd ark', '4th ark', '11th ark', '12th ark', '13th ark', '21st ark', '22nd ark', '23rd ark', '101st ark', '111th ark',
    ]);
  });

  it('renames arks already in orbit in old saves', () => {
    const s = createInitialState(0);
    s.arrivals.orbit.push({ wave: 3, name: 'Ark Meridian', waiting: 4, supplies: 100 });
    expect(deserialize(serialize(s)).arrivals.orbit[0]!.name).toBe('3rd ark');
  });
});

describe('saving (Marius, 08.12)', () => {
  it('autosaves every 30 s', () => {
    expect(BALANCE.autosaveSeconds).toBe(30);
  });

  it('round-trips through the export text and plain JSON', () => {
    const s = createInitialState(0);
    s.colonists = 42;
    expect(importSave(exportSave(s)).colonists).toBe(42);
    expect(importSave(serialize(s)).colonists).toBe(42);
  });

  it('names save files by date', () => {
    expect(saveFileName(new Date(2026, 11, 8, 19, 5))).toBe('planetcolonizer-2026-12-08-1905.pcsave');
  });
});

describe('production history (Marius, 08.12)', () => {
  it('records what has been made so far', () => {
    const s = createInitialState(0);
    s.stats.produced.regolith = 12;
    advance(s, 1, 0);
    expect(s.history.series['made:regolith']?.at(-1)).toBeGreaterThanOrEqual(12);
  });

  it('fills old runs flat so the graph does not spike', () => {
    const s = createInitialState(0);
    s.history.t = [0, 30, 60];
    s.history.series = { colonists: [0, 1, 2] };
    s.stats.produced.regolith = 500;
    const loaded = deserialize(serialize(s));
    expect(loaded.history.series['made:regolith']).toEqual([500, 500, 500]);
  });
});

describe('pause (Marius, 08.12)', () => {
  it('stops the record clock and the AFK timer', () => {
    const s = createInitialState(1000);
    holdClocks(s, 60_000);
    expect(recordSeconds(s, 61_000)).toBe(0);
    expect(s.afk.lastInputAt).toBe(61_000);
  });
});
