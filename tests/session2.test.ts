import { describe, expect, it } from 'vitest';
import {
  advance,
  build,
  buildMany,
  click,
  createInitialState,
  currentBase,
  getAlerts,
  maxBuildable,
  missingResources,
  repairBuilding,
  tick,
  upgradeBuilding,
  type GameState,
} from '../src/core';
import { ACCIDENTS, BALANCE, BUILDINGS } from '../src/data';
import { notEnoughText } from '../src/ui/format';

const NOW = 1_000_000;

function withDome(): GameState {
  const s = createInitialState(NOW);
  const base = currentBase(s);
  s.resources.spool = 30;
  s.resources.regolith = 1000;
  s.resources.water = 200;
  s.resources.oxygen = 200;
  s.resources.glass = 600;
  s.resources.spool = 45;
  s.stats.everBuilt.push('solarPanel', 'o2Generator', 'iceExtractor', 'domeGlazing');
  build(s, base.id, 'pressureDome', NOW);
  advance(s, BUILDINGS.pressureDome.printSeconds + 1, NOW);
  expect(s.domeAt).not.toBeNull();
  return s;
}

describe('not enough resources', () => {
  it('names what is missing', () => {
    const s = createInitialState(NOW);
    expect(missingResources(s, { regolith: 25 })).toEqual(['regolith']);
    expect(notEnoughText(['regolith', 'spool'])).toBe('Not enough Regolith and Spools');
  });

  it('Make Spool without Regolith does nothing', () => {
    const s = createInitialState(NOW);
    expect(click(s, 'makeSpool', NOW)).toBe(false);
    expect(s.spoolJob).toBeNull();
  });
});

describe('buy more', () => {
  it('queues several prints, limited by resources (prices grow)', () => {
    const s = createInitialState(NOW);
    s.resources.spool = 20;
    s.resources.regolith = 1000;
    s.resources.glass = 200;
    const base = currentBase(s);
    const max = maxBuildable(s, base, 'solarPanel');
    expect(max).toBeGreaterThan(5);
    expect(buildMany(s, base.id, 'solarPanel', 5, NOW)).toBe(5);
    expect(s.resources.spool).toBe(20 - 1 - 2 - 2 - 2 - 2); // 1, 1.15, 1.32, 1.52, 1.75 rounded up
    expect(buildMany(s, base.id, 'solarPanel', Infinity, NOW)).toBe(max - 5);
  });

  it('prints them one at a time', () => {
    const s = createInitialState(NOW);
    s.resources.spool = 10;
    s.resources.regolith = 100;
    const base = currentBase(s);
    expect(buildMany(s, base.id, 'solarPanel', 3, NOW)).toBe(3);
    advance(s, BUILDINGS.solarPanel.printSeconds + 0.5, NOW);
    expect(base.buildings.filter((b) => b.type === 'solarPanel' && b.status === 'active')).toHaveLength(1);
  });
});

describe('housing is the only limit on a base', () => {
  it('the dome holds a fixed number of beds; other buildings have no limit', () => {
    const s = withDome();
    const base = currentBase(s);
    s.resources.spool = 999;
    s.resources.regolith = 99999;
    s.stats.everBuilt.push('pressureDome');
    const pods = buildMany(s, base.id, 'bunkPod', 100, NOW);
    expect(pods * BUILDINGS.bunkPod.beds!).toBeLessThanOrEqual(BALANCE.domeCapacityStartBase);
    expect(pods).toBe(Math.floor(BALANCE.domeCapacityStartBase / BUILDINGS.bunkPod.beds!));
    s.resources.spool = 99999;
    s.resources.regolith = 999999;
    s.resources.glass = 99999;
    expect(buildMany(s, base.id, 'solarPanel', 40, NOW)).toBe(40);
  });
});

describe('events wait for the first Pressure Dome', () => {
  it('no accidents or station messages before the dome, even after an hour', () => {
    const s = createInitialState(NOW);
    s.resources.oxygen = 1e6;
    s.resources.water = 1e6;
    s.resources.food = 1e6;
    advance(s, 60 * 60, NOW);
    expect(s.log).toHaveLength(0);
    expect(s.firedAccidents).toHaveLength(0);
  });

  it('an overdue accident waits until a minute after the dome', () => {
    const s = withDome();
    // Pretend the dome took 10 minutes: Dust Gust (8 min) is overdue.
    s.simSeconds = 600;
    s.domeAt = 600;
    s.firedAccidents = [];
    advance(s, BALANCE.eventsAfterDomeSeconds - 15, NOW);
    expect(s.firedAccidents).not.toContain('dustGust');
    advance(s, 20, NOW);
    expect(s.firedAccidents).toContain('dustGust');
  });
});

describe('Equipment Fault', () => {
  it('stops a building until it is repaired for 1 Spool', () => {
    const s = withDome();
    const base = currentBase(s);
    s.stats.everBuilt.push('regolithScraper');
    s.resources.spool = 10;
    expect(build(s, base.id, 'regolithScraper', NOW)).toBe(true);
    advance(s, 20, NOW);
    s.simSeconds = Math.max(s.simSeconds, 10 * 60);
    s.accidentSchedule.equipmentFault = s.simSeconds;
    tick(s, 0.1, NOW);
    const broken = base.buildings.find((b) => b.broken);
    expect(broken).toBeDefined();
    expect(getAlerts(s, null).some((a) => a.id === `broken-${broken!.uid}`)).toBe(true);
    s.resources.spool = 0;
    expect(repairBuilding(s, broken!.uid, NOW)).toBe(false);
    s.resources.spool = 1;
    expect(repairBuilding(s, broken!.uid, NOW)).toBe(true);
    expect(broken!.broken).toBe(false);
    expect(s.resources.spool).toBe(0);
  });
});

describe('Micro Meteor', () => {
  it('the first one always misses and leaves 40 kg Iron Ore', () => {
    const s = withDome();
    s.simSeconds = 40 * 60;
    for (let i = 0; i < 200; i++) tick(s, 0.1, NOW);
    expect(s.firedAccidents).toContain('microMeteor');
    expect(s.resources.ironOre).toBe(40);
    expect(currentBase(s).buildings.some((b) => b.type === 'solarPanel')).toBe(false);
  });
});

describe('alerts point the way', () => {
  it('warns before oxygen runs out and points at the oxygen buildings', () => {
    const s = createInitialState(NOW);
    s.resources.oxygen = 1;
    const t = tick(s, 0.1, NOW);
    const a = getAlerts(s, t).find((x) => x.id === 'life-oxygen');
    expect(a?.level).toBe('warn');
    expect(a?.target.category).toBe('oxygen');
  });
});

describe('brownout morale', () => {
  it('a grid flickering at an empty battery costs morale once, not every tick', () => {
    const s = withDome();
    const base = currentBase(s);
    // Lots of demand, nothing in the battery, at night.
    s.stats.everBuilt.push('regolithScraper');
    s.resources.spool = 20;
    expect(buildMany(s, base.id, 'regolithScraper', 3, NOW)).toBe(3);
    advance(s, 60, NOW);
    s.domeAt = s.simSeconds - BALANCE.daylight.firstNightAfterDomeSeconds - 1; // night
    const before = s.morale;
    advance(s, 30, NOW);
    expect(before - s.morale).toBeLessThanOrEqual(-BALANCE.morale.onBrownout + 0.01);
  });
});

import { buyExtruder, extruderCost, isExtruderUnlocked, toggleExtruder } from '../src/core';

describe('Spool Extruder on the Regolith Scraper', () => {
  function twoScrapers() {
    const s = createInitialState(NOW);
    const base = currentBase(s);
    s.resources.spool = 20;
    s.resources.regolith = 500;
    s.stats.everBuilt.push('solarPanel');
    buildMany(s, base.id, 'regolithScraper', 1, NOW);
    advance(s, 20, NOW);
    return { s, base };
  }

  it('shows up with the second Scraper and costs 50 % more than a Scraper', () => {
    const { s, base } = twoScrapers();
    expect(isExtruderUnlocked(s)).toBe(false);
    buildMany(s, base.id, 'regolithScraper', 1, NOW);
    advance(s, 20, NOW);
    expect(isExtruderUnlocked(s)).toBe(true);
    expect(extruderCost()).toEqual({ spool: 5, regolith: 60 });
  });

  it('turns the Scraper output into Spools, and can be switched off', () => {
    const { s, base } = twoScrapers();
    buildMany(s, base.id, 'regolithScraper', 1, NOW);
    advance(s, 20, NOW);
    const scraper = base.buildings.find((b) => b.type === 'regolithScraper')!;
    expect(buyExtruder(s, scraper.uid, NOW)).toBe(true);
    s.bases[0]!.buildings.filter((b) => b.type === 'regolithScraper' && b !== scraper).forEach((b) => (b.enabled = false));
    const spools = s.resources.spool;
    const regolith = s.resources.regolith;
    advance(s, 84, NOW); // 0.6 kg/s with the Commander there -> ~52 kg -> 2 Spools
    expect(s.resources.spool).toBe(spools + 2);
    expect(s.resources.regolith).toBeCloseTo(regolith, 5);
    toggleExtruder(s, scraper.uid, NOW);
    advance(s, 25, NOW);
    expect(s.resources.spool).toBe(spools + 2);
    expect(s.resources.regolith).toBeGreaterThan(regolith + 9);
  });
});

import { domeCapacity, foundBase } from '../src/core';

describe('dome capacity', () => {
  it('the start base dome holds more colonists than other domes', () => {
    const s = createInitialState(NOW);
    expect(domeCapacity(s, currentBase(s))).toBe(0);
    const d = withDome();
    expect(domeCapacity(d, currentBase(d))).toBe(BALANCE.domeCapacityStartBase);
  });

  it('other bases land with a dome of normal size', () => {
    const d = withDome();
    d.exploredRegions.push('chryse');
    d.resources.spool = 20;
    d.resources.regolith = 1000;
    d.resources.water = 100;
    d.resources.oxygen = 100;
    expect(foundBase(d, 'chryse', NOW)).toBe(true);
    expect(domeCapacity(d, d.bases[1]!)).toBe(BALANCE.domeCapacity);
  });
});

import { buyUpgrade, isUpgradeUnlocked, migrate } from '../src/core';

describe('Fine Nozzle (replaces Auto-Spooler)', () => {
  it('unlocks with the first Spool Extruder and makes Spools from 15 kg', () => {
    const s = createInitialState(NOW);
    const base = currentBase(s);
    s.resources.spool = 20;
    s.resources.regolith = 1000;
    s.stats.everBuilt.push('solarPanel');
    buildMany(s, base.id, 'regolithScraper', 2, NOW);
    advance(s, 40, NOW);
    expect(isUpgradeUnlocked(s, 'fineNozzle')).toBe(false);
    const [a, b] = base.buildings.filter((x) => x.type === 'regolithScraper');
    buyExtruder(s, a!.uid, NOW);
    b!.enabled = false;
    expect(isUpgradeUnlocked(s, 'fineNozzle')).toBe(true);
    expect(buyUpgrade(s, 'fineNozzle', NOW)).toBe(true);
    const spools = s.resources.spool;
    advance(s, 50, NOW); // 0.6 kg/s -> ~31 kg -> 2 Spools at 15 kg each
    expect(s.resources.spool).toBe(spools + 2);
  });

  it('old saves with the Auto-Spooler get the Fine Nozzle instead', () => {
    const old = { ...createInitialState(NOW), version: 2, upgrades: ['autoSpooler'] };
    expect(migrate(old).upgrades).toEqual(['fineNozzle']);
  });
});

describe('brownout does not flicker', () => {
  it('switched-off buildings stay off while the battery recharges', () => {
    const s = withDome();
    const base = currentBase(s);
    s.stats.everBuilt.push('regolithScraper');
    s.resources.spool = 20;
    buildMany(s, base.id, 'regolithScraper', 3, NOW);
    advance(s, 60, NOW);
    s.domeAt = s.simSeconds - BALANCE.daylight.firstNightAfterDomeSeconds - 1; // night
    let flips = 0;
    let last: boolean[] | null = null;
    for (let i = 0; i < 300; i++) {
      tick(s, 0.1, NOW);
      const now = base.buildings.map((b) => b.powered);
      if (last && now.some((p, k) => p !== last![k])) flips++;
      last = now;
    }
    expect(flips).toBeLessThanOrEqual(2);
  });
});

import { setGroupEnabled, turnOnAll, upgradeCost } from '../src/core';

describe('stacks, Turn on all and Battery Bank II', () => {
  it('switches a whole stack, and Turn on all switches everything back on', () => {
    const s = createInitialState(NOW);
    const base = currentBase(s);
    s.resources.spool = 20;
    s.resources.regolith = 1000;
    s.stats.everBuilt.push('solarPanel');
    buildMany(s, base.id, 'regolithScraper', 3, NOW);
    advance(s, 60, NOW);
    expect(setGroupEnabled(s, base.id, 'regolithScraper', false, NOW)).toBe(3);
    expect(base.buildings.filter((b) => b.type === 'regolithScraper').every((b) => !b.enabled)).toBe(true);
    expect(turnOnAll(s, base.id, NOW)).toBe(3);
    expect(base.buildings.every((b) => b.enabled)).toBe(true);
  });

  it('Battery Bank II costs 2 × a Battery Bank (plus Aluminium) and stores more', () => {
    expect(upgradeCost('batteryBank', 'batteryBank2')).toEqual({ spool: 8, regolith: 160, aluminium: 25 });
    expect(BUILDINGS.batteryBank2.batteryKj!).toBeGreaterThan(BUILDINGS.batteryBank.batteryKj!);
  });
});

import { amountAt, isPooled, travelTo } from '../src/core';

describe('each base keeps its own materials until Inter-Base Transport', () => {
  function twoBases() {
    const s = withDome();
    s.exploredRegions.push('chryse');
    s.resources.spool = 30;
    s.resources.regolith = 1000;
    s.resources.water = 100;
    s.resources.oxygen = 100;
    expect(foundBase(s, 'chryse', NOW)).toBe(true);
    return { s, alpha: s.bases[0]!, beta: s.bases[1]! };
  }

  it('a new base lands with its kit cargo and cannot use the first base’s materials', () => {
    const { s, alpha, beta } = twoBases();
    expect(isPooled(s)).toBe(false);
    expect(amountAt(s, 'spool', beta)).toBe(BALANCE.newBaseKit.cargo.spool);
    expect(amountAt(s, 'regolith', beta)).toBe(BALANCE.newBaseKit.cargo.regolith);
    expect(amountAt(s, 'spool', alpha)).toBe(15); // 30 minus the 15 the kit cost
    // Beta prints Solar Panels from its own cargo only; Alpha's store is untouched.
    const n = buildMany(s, beta.id, 'solarPanel', 20, NOW);
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(8);
    expect(amountAt(s, 'spool', alpha)).toBe(15);
  });

  it('life support is shared from the start', () => {
    const { s, alpha, beta } = twoBases();
    expect(amountAt(s, 'oxygen', beta)).toBe(amountAt(s, 'oxygen', alpha));
  });

  it('manual work goes into the store of the base you stand on', () => {
    const { s, alpha, beta } = twoBases();
    travelTo(s, beta.id, NOW);
    const a = amountAt(s, 'regolith', alpha);
    const b = amountAt(s, 'regolith', beta);
    click(s, 'mineRegolith', NOW);
    expect(amountAt(s, 'regolith', alpha)).toBe(a);
    expect(amountAt(s, 'regolith', beta)).toBe(b + 1);
  });

  it('researching Inter-Base Transport pools every base’s materials', () => {
    const { s, alpha, beta } = twoBases();
    const total = amountAt(s, 'spool', alpha) + amountAt(s, 'spool', beta);
    s.research.active = 'interBaseTransport';
    s.research.progressRp = 1e6;
    tick(s, 0.1, NOW);
    expect(isPooled(s)).toBe(true);
    expect(beta.stock).toBeUndefined();
    expect(amountAt(s, 'spool', beta)).toBe(total);
    expect(amountAt(s, 'spool', alpha)).toBe(total);
  });

  it('old saves that already have two bases keep sharing', () => {
    const { s } = twoBases();
    const old = { ...JSON.parse(JSON.stringify(s)), version: 3 };
    delete old.bases[1].stock;
    expect(migrate(old).research.done).toContain('interBaseTransport');
  });
});

describe('new mild accidents', () => {
  function force(s: GameState, id: string) {
    s.simSeconds = Math.max(s.simSeconds, 30 * 60);
    s.accidentSchedule[id] = s.simSeconds;
    tick(s, 0.1, NOW);
  }

  it('Seal Leak needs colonists and takes some Oxygen', () => {
    const s = withDome();
    force(s, 'sealLeak');
    expect(s.accidents.some((a) => a.id === 'sealLeak')).toBe(false); // nobody lives here yet
    s.colonists = 2;
    const before = s.resources.oxygen;
    force(s, 'sealLeak');
    expect(s.resources.oxygen).toBeLessThan(before - 2.9);
  });

  it('Frozen Pipe only hits a running water or oxygen building, at night, and it thaws by itself', () => {
    const s = withDome();
    const base = currentBase(s);
    s.resources.spool = 20;
    s.resources.regolith = 500;
    build(s, base.id, 'iceExtractor', NOW);
    advance(s, 20, NOW);
    s.simSeconds = 30 * 60;
    s.domeAt = s.simSeconds - BALANCE.daylight.firstNightAfterDomeSeconds - 1; // night
    s.resources.water = 0;
    force(s, 'frozenPipe');
    const ice = base.buildings.find((b) => b.type === 'iceExtractor')!;
    expect(ice.stalled ?? 0).toBeGreaterThan(0);
    advance(s, 45, NOW);
    expect(ice.stalled ?? 0).toBe(0);
  });

  it('Spool Jam gives the Regolith back', () => {
    const s = withDome();
    s.resources.regolith = 25;
    click(s, 'makeSpool', NOW);
    expect(s.resources.regolith).toBe(0);
    force(s, 'spoolJam');
    expect(s.spoolJob).toBeNull();
    expect(s.resources.regolith).toBe(25);
  });
});

import { expandDome } from '../src/core';

describe('energy and dome tiers (Marius, 29.11)', () => {
  it('a Geothermal Tap gives power at night', () => {
    const s = withDome();
    const base = currentBase(s);
    s.research.done.push('geothermal');
    s.resources.spool = 20;
    s.resources.iron = 50;
    s.resources.glass = 50;
    expect(build(s, base.id, 'geothermalTap', NOW)).toBe(true);
    advance(s, 40, NOW);
    s.domeAt = s.simSeconds - BALANCE.daylight.firstNightAfterDomeSeconds - 1; // night
    const t = tick(s, 0.1, NOW);
    expect(t.day).toBe(false);
    expect(t.power[base.id]!.generationKw).toBe(3 + 4); // capsule + geothermal
  });

  it('Dome Engineering expands a Pressure Dome into a Grand Dome', () => {
    const s = withDome();
    const base = currentBase(s);
    expect(expandDome(s, base.id, NOW)).toBe(false); // needs the research
    s.research.done.push('domeEngineering', 'largeFormatPrinter');
    Object.assign(s.resources, { spool: 40, regolith: 400, glass: 200, iron: 80, aluminium: 60 });
    expect(expandDome(s, base.id, NOW)).toBe(true);
    advance(s, 61, NOW);
    expect(domeCapacity(s, base)).toBe(250);
  });
});

import { podInterval, printSlots, sendSupplies } from '../src/core';

describe('station morale, starting load and printers (Marius, 29.11)', () => {
  it('the capsule lands with 90 kg Oxygen, 60 L Water and 50 kg Food', () => {
    const s = createInitialState(NOW);
    expect([s.resources.oxygen, s.resources.water, s.resources.food]).toEqual([90, 60, 50]);
  });

  it('unhappy stations send nobody; happy stations send pods faster and fuller', () => {
    const s = withDome();
    s.stationMorale = 20;
    const base = currentBase(s);
    s.resources.spool = 40;
    s.resources.regolith = 1000;
    buildMany(s, base.id, 'bunkPod', 3, NOW);
    advance(s, 400, NOW);
    expect(s.colonists).toBe(0);
    s.stationMorale = 90;
    expect(podInterval(s)).toBeLessThan(BALANCE.dropPods.intervalSeconds);
    s.dropPods.timer = 0.05;
    tick(s, 0.1, NOW);
    expect(s.colonists).toBe(BALANCE.dropPods.colonistsPerPod + 1);
  });

  it('Send supplies costs food and water and raises station morale, with a cooldown', () => {
    const s = withDome();
    s.resources.food = 100;
    s.stationMorale = 50;
    expect(sendSupplies(s, NOW)).toBe(true);
    expect(s.stationMorale).toBe(50 + BALANCE.stations.supplies.morale);
    expect(sendSupplies(s, NOW)).toBe(false);
  });

  it('Printer Mk II prints two buildings at once, and a Print Bay adds one more', () => {
    const s = withDome();
    const base = currentBase(s);
    expect(printSlots(s, base)).toBe(1);
    s.research.done.push('printerMk2');
    expect(printSlots(s, base)).toBe(2);
    s.resources.spool = 40;
    s.resources.regolith = 1000;
    s.resources.glass = 100;
    expect(build(s, base.id, 'printBay', NOW)).toBe(true);
    advance(s, 25, NOW); // 30 s at 1.5x speed
    expect(printSlots(s, base)).toBe(3);
  });
});

describe('machines that work harder draw more power (Marius, 29.11)', () => {
  it('more workers on a Regolith Scraper means more output and more kW', () => {
    const s = withDome();
    const base = currentBase(s);
    s.resources.spool = 20;
    expect(build(s, base.id, 'regolithScraper', NOW)).toBe(true);
    advance(s, 20, NOW);
    const scraper = base.buildings.find((b) => b.type === 'regolithScraper')!;
    const before = tick(s, 0.1, NOW).power[base.id]!.requestedKw;
    s.colonists = 2;
    scraper.workers = 2;
    const after = tick(s, 0.1, NOW).power[base.id]!.requestedKw;
    // 100 % with the Commander -> 200 % with two workers (untooled +25 % each): 1 kW -> 1.5 kW.
    expect(after).toBeCloseTo(before + 0.5, 5);
  });

  it('switching a machine off removes its draw', () => {
    const s = withDome();
    const base = currentBase(s);
    s.resources.spool = 20;
    build(s, base.id, 'regolithScraper', NOW);
    advance(s, 20, NOW);
    const on = tick(s, 0.1, NOW).power[base.id]!.requestedKw;
    base.buildings.find((b) => b.type === 'regolithScraper')!.enabled = false;
    const off = tick(s, 0.1, NOW).power[base.id]!.requestedKw;
    expect(on - off).toBeCloseTo(1, 5);
  });
});

describe('accidents know where they happen (planet markers)', () => {
  it('an Equipment Fault remembers its base and building', () => {
    const s = withDome();
    const base = currentBase(s);
    s.resources.spool = 20;
    s.resources.regolith = 200;
    build(s, base.id, 'regolithScraper', NOW);
    advance(s, 20, NOW);
    s.firedAccidents = ACCIDENTS.map((a) => a.id);
    s.accidentSchedule = Object.fromEntries(ACCIDENTS.map((a) => [a.id, 1e9]));
    s.accidents.push({ id: 'equipmentFault', warning: 0, remaining: 0 });
    tick(s, 0.1, NOW);
    const a = s.accidents.find((x) => x.id === 'equipmentFault');
    expect(a?.baseId).toBe(base.id);
    expect(a?.uid).toBeDefined();
  });
});
