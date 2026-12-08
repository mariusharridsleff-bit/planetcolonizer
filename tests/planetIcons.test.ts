import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { BUILDING_ART, BUILDING_IDS, BUILDING_SCENE, PLANET_ICONS } from '../src/data';
import { iconTypes, layoutIcons } from '../src/planet/iconLayout';

const DIR = 'assets/icons/buildings';

describe('planet building icons', () => {
  it('every building outside the dome has a small line icon', () => {
    const files = readdirSync(DIR);
    for (const id of BUILDING_IDS) {
      if (BUILDING_SCENE[id].slot === 'center') continue;
      expect(files, id).toContain(`icon-${BUILDING_ART[id]}.svg`);
    }
    for (const f of files) {
      const svg = readFileSync(`${DIR}/${f}`, 'utf8');
      expect(svg.startsWith('<svg'), f).toBe(true);
      expect(svg, f).toContain('viewBox="0 0 24 24"');
      expect(svg, f).toContain('currentColor');
      expect(svg.length, f).toBeLessThan(800);
    }
  });

  it('leaves the dome out and keeps the scene sides: left of the dome first, right last', () => {
    const types = iconTypes(['pressureDome', 'o2Generator', 'solarPanel', 'bunkPod', 'regolithScraper', 'solarPanel']);
    expect(types).not.toContain('pressureDome');
    expect(types).toHaveLength(4);
    expect(types.indexOf('solarPanel')).toBeLessThan(types.indexOf('o2Generator'));
    expect(types.indexOf('regolithScraper')).toBeLessThan(types.indexOf('bunkPod'));
  });

  it('lays icons out under the base, west to east, without overlapping', () => {
    const types = iconTypes(BUILDING_IDS);
    const spots = layoutIcons(types);
    expect(spots).toHaveLength(types.length);
    // Never up by the base label.
    for (const s of spots) expect(s.north, s.type).toBeLessThan(-PLANET_ICONS.size);
    // The left-hand side of the scene stays on the left.
    expect(spots[0]!.east).toBeLessThan(0);
    expect(spots.at(-1)!.east).toBeGreaterThan(0);
    for (let i = 0; i < spots.length; i++)
      for (let j = i + 1; j < spots.length; j++) {
        const d = Math.hypot(spots[i]!.east - spots[j]!.east, spots[i]!.north - spots[j]!.north);
        expect(d, `${spots[i]!.type} / ${spots[j]!.type}`).toBeGreaterThan(PLANET_ICONS.size * 1.1);
      }
  });

  it('a single icon sits straight under the base', () => {
    const [s] = layoutIcons(['solarPanel']);
    expect(Math.abs(s!.east)).toBeLessThan(1e-9);
    expect(s!.north).toBeCloseTo(-PLANET_ICONS.top);
  });
});
