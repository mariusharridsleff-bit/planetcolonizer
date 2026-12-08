import { describe, expect, it } from 'vitest';
import { BALANCE, BASE_SITES, BUILDINGS, REGIONS } from '../src/data';
import {
  advance,
  build,
  canFoundBase,
  canLaunchRover,
  createInitialState,
  expeditionSeconds,
  extraSitesUnlocked,
  foundBase,
  freeSite,
  launchRover,
  migrate,
  sitesFound,
  type GameState,
} from '../src/core';

const NOW = 1_000_000;

function domeState(): GameState {
  const s = createInitialState(NOW);
  s.stats.everBuilt.push('solarPanel', 'o2Generator', 'iceExtractor', 'domeGlazing');
  Object.assign(s.resources, BUILDINGS.pressureDome.cost, { water: 200, oxygen: 200, food: 100 });
  expect(build(s, 'alpha', 'pressureDome', NOW)).toBe(true);
  advance(s, 31, NOW);
  s.research.done.push('roverNavigation');
  return s;
}

function fund(s: GameState) {
  for (const cost of [BALANCE.newBaseKit.cost, BALANCE.rover.cost]) {
    for (const [id, n] of Object.entries(cost)) (s.resources as Record<string, number>)[id] = Math.max((s.resources as Record<string, number>)[id] ?? 0, n * 2);
  }
  Object.assign(s.resources, { water: 1e3, oxygen: 1e3, food: 1e3 });
}

describe('base sites per region (Marius, 08.12)', () => {
  it('each region has at least 3 sites', () => {
    expect(BASE_SITES.perRegion).toBeGreaterThanOrEqual(3);
    for (const r of REGIONS) expect(new Set(r.sites).size).toBe(BASE_SITES.perRegion);
    expect(BASE_SITES.depositScale.length).toBeGreaterThanOrEqual(BASE_SITES.perRegion);
  });

  it('only Site A until bases stand in 2 other regions, then the Rover scouts more', () => {
    const s = domeState();
    s.exploredRegions.push('chryse', 'meridiani');
    expect(sitesFound(s, 'acidalia')).toBe(1);
    expect(freeSite(s, 'acidalia')).toBeNull();
    expect(canLaunchRover(s, 'acidalia')).toBe(false);

    fund(s);
    expect(foundBase(s, 'chryse', NOW)).toBe(true);
    fund(s);
    expect(canFoundBase(s, 'chryse')).toBe(false); // Site B not found yet
    expect(extraSitesUnlocked(s)).toBe(false);
    expect(canLaunchRover(s, 'chryse')).toBe(false);

    expect(foundBase(s, 'meridiani', NOW)).toBe(true);
    expect(extraSitesUnlocked(s)).toBe(true);
    fund(s);
    expect(canLaunchRover(s, 'acidalia')).toBe(true);
    expect(launchRover(s, 'acidalia', NOW)).toBe(true);
    advance(s, expeditionSeconds(s, 'acidalia') + 1, NOW);
    expect(sitesFound(s, 'acidalia')).toBe(2);
    expect(freeSite(s, 'acidalia')).toBe(1);

    fund(s);
    expect(foundBase(s, 'acidalia', NOW)).toBe(true);
    const b = s.bases.at(-1)!;
    expect(b.regionId).toBe('acidalia');
    expect(b.site).toBe(1);
    expect(new Set(s.bases.map((x) => x.id)).size).toBe(s.bases.length);
    // Later sites have bigger deposits.
    const region = REGIONS.find((r) => r.id === 'acidalia')!;
    expect(b.deposits.ice!.size).toBe(Math.round(region.deposits.ice! * BASE_SITES.depositScale[1]!));
    expect(b.deposits.ice!.size).toBeGreaterThan(s.bases[0]!.deposits.ice!.size);
  });

  it('a region never has more than the site limit', () => {
    const s = domeState();
    s.exploredRegions.push('chryse', 'meridiani');
    fund(s);
    foundBase(s, 'chryse', NOW);
    fund(s);
    foundBase(s, 'meridiani', NOW);
    for (let i = 0; i < BASE_SITES.perRegion + 2; i++) {
      fund(s);
      if (launchRover(s, 'utopia', NOW) || launchRover(s, 'chryse', NOW)) advance(s, 2000, NOW);
      s.resources.oxygen = s.resources.water = s.resources.food = 1e3;
    }
    expect(sitesFound(s, 'chryse')).toBe(BASE_SITES.perRegion);
    expect(canLaunchRover(s, 'chryse')).toBe(false);
  });

  it('old saves put every base on Site A', () => {
    const s = domeState();
    const old = JSON.parse(JSON.stringify({ ...s, version: 8 }));
    for (const b of old.bases) delete b.site;
    delete old.sitesFound;
    const m = migrate(old);
    expect(m.bases[0]!.site).toBe(0);
    expect(m.sitesFound).toEqual({});
  });
});
