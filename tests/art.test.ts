import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { BUILDING_ART, BUILDING_IDS, EXTRA_ART } from '../src/data';
import { createInitialState, type PlacedBuilding } from '../src/core';
import { artStateOf, printProgress, stackArtState } from '../src/ui/art/artState';

const DIR = 'assets/buildings';
const files = readdirSync(DIR);
const css = readFileSync('src/ui/art/buildingArt.css', 'utf8');

function building(over: Partial<PlacedBuilding> = {}): PlacedBuilding {
  return { uid: 1, type: 'regolithScraper', status: 'active', timer: 0, enabled: true, powered: true, workers: 1, boost: 0, boostCooldown: 0, ...over };
}

describe('building art files', () => {
  it('every building and extra has a drawing', () => {
    for (const id of BUILDING_IDS) expect(files, id).toContain(`building-${BUILDING_ART[id]}.svg`);
    for (const name of Object.values(EXTRA_ART)) expect(files).toContain(`building-${name}.svg`);
  });

  it('drawings are small and only use classes the stylesheet knows', () => {
    for (const f of files) {
      const text = readFileSync(`${DIR}/${f}`, 'utf8');
      expect(text.length, f).toBeLessThan(4000);
      expect(text.startsWith('<svg'), f).toBe(true);
      const classes = [...text.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1]!.split(/\s+/));
      for (const c of classes) expect(css, `${f}: .${c}`).toContain(`.${c}`);
    }
  });
});

describe('art state follows the game', () => {
  const base = createInitialState(0).bases[0]!;

  it('maps building status to a drawing state', () => {
    expect(artStateOf(building(), base, true, 1)).toBe('running');
    expect(artStateOf(building({ status: 'printing', timer: 5 }), base, true, 1)).toBe('printing');
    expect(artStateOf(building({ broken: true }), base, true, 1)).toBe('broken');
    expect(artStateOf(building({ enabled: false }), base, true, 1)).toBe('off');
    expect(artStateOf(building({ powered: false }), base, true, 1)).toBe('off');
    expect(artStateOf(building({ powered: false }), { ...base, brownoutEpisode: true }, true, 1)).toBe('brownout');
    expect(artStateOf(building(), base, true, 0)).toBe('idle');
    expect(artStateOf(building({ boost: 4 }), base, true, 2)).toBe('boost');
    expect(artStateOf(building({ type: 'solarPanel' }), base, false, 1)).toBe('idle');
  });

  it('printing grows from 0 to 1', () => {
    expect(printProgress(building({ status: 'printing', timer: 15 }))).toBe(0);
    expect(printProgress(building({ status: 'printing', timer: 7.5 }))).toBeCloseTo(0.5);
    expect(printProgress(building())).toBe(1);
  });

  it('a stack shows a broken building first, then the liveliest', () => {
    expect(stackArtState(['off', 'running', 'broken'])).toBe('broken');
    expect(stackArtState(['off', 'idle', 'running'])).toBe('running');
    expect(stackArtState(['off', 'off'])).toBe('off');
  });
});

describe('upgrades', () => {
  it('print as the building they become', async () => {
    const { artTypeOf } = await import('../src/ui/art/artState');
    expect(artTypeOf(building({ type: 'hydroBox', status: 'upgrading', upgradeTo: 'greenhouse', timer: 5 }))).toBe('greenhouse');
    expect(artTypeOf(building({ type: 'hydroBox' }))).toBe('hydroBox');
  });
});
