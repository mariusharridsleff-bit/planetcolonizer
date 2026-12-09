import { describe, expect, it } from 'vitest';
import { cleanName, createInitialState, nameAllowed, setLeaderName, suggestName } from '../src/core';

describe('player names (Marius, 09.12)', () => {
  it('lets ordinary and Mars names through', () => {
    for (const n of ['New Bergen', 'Base Alpha', 'Arsia Mons', 'Hellas Haven', 'Cockburn Crater', 'Scunthorpe', 'Essex', 'Torpedo Bay', 'Legacy', 'Maryanne', 'Base 88', 'Classic', 'Assisi', 'Gale', 'Ares Prime', 'Tromsø', 'Ålesund', "O'Neill Point", 'Utopia Planitia', 'Isidis Planitia', 'Analytics Lab']) {
      expect(nameAllowed(n), n).toBe(true);
    }
  });

  it('refuses swear words, also in leetspeak or spaced out', () => {
    for (const n of ['fuck', 'Sh1t Town', 'f u c k', 'F.U.C.K', 'b1tch', 'ShitHole', 'Cunt Crater']) {
      expect(nameAllowed(n), n).toBe(false);
    }
  });

  it('refuses notorious crimes and people, also written around', () => {
    for (const n of ['Little Saint James', 'little st. james', 'L1ttle S4int J4mes', 'Epstein Island', '3pst3in', 'E p s t e i n', 'Hitler', 'Auschwitz', 'Utøya', 'Breivik Base', 'KKK', 'Base 1488', '9/11', 'Nazi Dome', 'Jeffrey Dahmer']) {
      expect(nameAllowed(n), n).toBe(false);
    }
  });

  it('strips markup, control and invisible characters and caps the length', () => {
    expect(cleanName('<script>alert(1)</script>', 24)).toBe('scriptalert1script');
    expect(cleanName('A' + String.fromCharCode(0x202e) + 'B' + String.fromCharCode(0x200b) + 'C\n', 24)).toBe('ABC');
    expect(cleanName('x'.repeat(60), 24)).toHaveLength(24);
    expect(cleanName('  New   Bergen ', 24)).toBe('New Bergen');
  });

  it('suggests a clean Mars name that is not taken', () => {
    const a = suggestName(42);
    expect(nameAllowed(a)).toBe(true);
    expect(a).toMatch(/^\S+( \S+)+$/);
    expect(suggestName(42, [a])).not.toBe(a);
  });

  it('the leader name is optional, filtered and kept in the legacy', () => {
    const s = createInitialState(0);
    expect(s.legacy.leaderName).toBeNull();
    expect(setLeaderName(s, 'Marius the Bold')).toBe('Marius the Bold');
    expect(s.legacy.leaderName).toBe('Marius the Bold');
    expect(setLeaderName(s, 'Hitler')).toBeNull();
    expect(s.legacy.leaderName).toBe('Marius the Bold');
    expect(setLeaderName(s, '  ')).toBe('');
    expect(s.legacy.leaderName).toBeNull();
  });
});
