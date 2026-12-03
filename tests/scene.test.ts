import { describe, expect, it } from 'vitest';
import { BUILDING_IDS, BUILDING_SCENE, SCENE } from '../src/data';
import { layoutScene } from '../src/ui/art/sceneLayout';

describe('base scene layout', () => {
  it('puts the dome in the middle and every building inside the scene', () => {
    const l = layoutScene([
      { type: 'pressureDome', count: 1 }, { type: 'solarPanel', count: 14 }, { type: 'regolithScraper', count: 3 },
      { type: 'sifter', count: 2 }, { type: 'glassKiln', count: 5 }, { type: 'o2Generator', count: 2 }, { type: 'bunkPod', count: 2 },
    ]);
    const dome = l.items.find((i) => i.type === 'pressureDome')!;
    expect(dome.left + dome.width / 2).toBeCloseTo(50, 0);
    for (const i of l.items) {
      expect(i.left, i.type).toBeGreaterThanOrEqual(-10);
      expect(i.left + i.width, i.type).toBeLessThanOrEqual(110);
    }
  });

  it('draws at most the max copies and a ×N sign for more', () => {
    const l = layoutScene([{ type: 'solarPanel', count: 14 }]);
    expect(l.items.filter((i) => i.type === 'solarPanel')).toHaveLength(SCENE.maxCopies);
    expect(l.signs).toEqual([expect.objectContaining({ type: 'solarPanel', count: 14 })]);
    expect(layoutScene([{ type: 'solarPanel', count: 3 }]).signs).toHaveLength(0);
  });

  it('links neighbouring buildings in a chain with conveyors', () => {
    const l = layoutScene([{ type: 'regolithScraper', count: 1 }, { type: 'sifter', count: 1 }, { type: 'glassKiln', count: 1 }]);
    expect(l.conveyors.map((c) => [c.from, c.to].sort().join('-')).sort()).toEqual(['glassKiln-sifter', 'regolithScraper-sifter']);
    for (const c of l.conveyors) expect(c.width).toBeGreaterThan(0);
  });

  it('draws a wide base smaller, then lets it scroll, and keeps it inside its box', () => {
    const small = layoutScene([{ type: 'pressureDome', count: 1 }, { type: 'solarPanel', count: 2 }]);
    const all = layoutScene(BUILDING_IDS.filter((id) => BUILDING_SCENE[id].slot !== 'center').map((type) => ({ type, count: 5 })));
    expect(small.zoom).toBe(1);
    expect(small.span).toBe(1);
    expect(all.zoom).toBe(SCENE.minZoom);
    expect(all.span).toBeGreaterThan(1);
    for (const i of all.items) {
      expect(i.left).toBeGreaterThanOrEqual(-1);
      expect(i.left + i.width).toBeLessThanOrEqual(101);
    }
  });
});
