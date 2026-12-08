import { describe, expect, it } from 'vitest';
import { ARRIVALS, BUILDINGS, DEPOSIT_RULES, REGIONS } from '../src/data';
import {
  advance,
  answerLog,
  arkGapSeconds,
  arkSize,
  build,
  buildBlocker,
  createInitialState,
  currentBase,
  depositFactor,
  earthHabitability,
  expeditionSeconds,
  foundBase,
  getAlerts,
  landingPerMinute,
  launchSurvey,
  migrate,
  orbitSecondsLeft,
  tick,
  type GameState,
} from '../src/core';

const NOW = 1_000_000;

/** A finished Pressure Dome at Alpha, plenty of life support, and `beds` Bunk Pods' worth of beds. */
function domeState(bunkPods = 0): GameState {
  const s = createInitialState(NOW);
  s.stats.everBuilt.push('solarPanel', 'o2Generator', 'iceExtractor', 'domeGlazing');
  Object.assign(s.resources, BUILDINGS.pressureDome.cost, { water: 200, oxygen: 200, food: 100 });
  expect(build(s, 'alpha', 'pressureDome', NOW)).toBe(true);
  advance(s, 31, NOW);
  for (let i = 0; i < bunkPods; i++) {
    Object.assign(s.resources, { spool: 40, regolith: 400 });
    expect(build(s, 'alpha', 'bunkPod', NOW)).toBe(true);
    advance(s, 10.1, NOW);
  }
  s.resources.oxygen = 1e3;
  s.resources.water = 1e3;
  s.resources.food = 1e3;
  return s;
}

describe('arks from Earth (Marius, 03.12)', () => {
  it('best case: about 1 000 two hours into the run, then about ten times more every hour (Marius, 03.12)', () => {
    // Hours after the dome, which a good player finishes after about 45 minutes.
    let t = ARRIVALS.firstAfterDomeSeconds;
    let total = 0;
    let wave = 1;
    const at = (hours: number) => {
      while (t < hours * 3600) {
        total += arkSize(wave);
        wave++;
        t += arkGapSeconds(wave);
      }
      return total;
    };
    expect(at(1.25)).toBeGreaterThan(800);
    expect(at(1.25)).toBeLessThan(2000);
    const h3 = at(2.25);
    expect(h3).toBeGreaterThan(5_000);
    expect(at(3.25) / h3).toBeGreaterThan(7);
    expect(at(3.25) / h3).toBeLessThan(13);
    expect(at(7.25)).toBeGreaterThan(500_000_000);
  });

  it('a player who is behind gets a smaller ark, not one that is lost', () => {
    const s = domeState(1); // 4 beds
    s.arrivals.wave = 30;
    s.arrivals.size = arkSize(30);
    s.arrivals.announced = false;
    s.arrivals.nextAt = s.simSeconds + 60;
    tick(s, 0.1, NOW);
    expect(s.arrivals.size).toBe(ARRIVALS.minAdaptiveSize);
  });

  it('the first ark is announced with the dome and lands into free beds', () => {
    const s = domeState(1);
    expect(s.arrivals.nextAt).not.toBeNull();
    expect(s.log.some((m) => m.id === 'ark-1')).toBe(true);
    advance(s, ARRIVALS.firstAfterDomeSeconds + 60, NOW);
    expect(s.colonists).toBe(ARRIVALS.firstSize);
    expect(s.stats.colonistsArrived).toBe(ARRIVALS.firstSize);
  });

  it('people with no bed wait in orbit and are lost when the ark runs out of supplies', () => {
    const s = domeState(0);
    advance(s, ARRIVALS.firstAfterDomeSeconds + 5, NOW);
    expect(s.colonists).toBe(0);
    expect(s.arrivals.orbit[0]?.waiting).toBe(ARRIVALS.firstSize);
    expect(getAlerts(s, null).some((a) => a.id.startsWith('orbit-'))).toBe(true);
    const morale = s.morale;
    advance(s, ARRIVALS.orbitSupplySeconds, NOW);
    expect(s.arrivals.orbit.some((a) => a.wave === 1)).toBe(false);
    expect(s.stats.colonistsLost).toBe(ARRIVALS.firstSize);
    expect(s.morale).toBeLessThan(morale);
    expect(s.log.some((m) => m.custom?.tone === 'dark' && m.custom.text.includes('never made it down'))).toBe(true);
    // The ark sent one last call 2 minutes before (Marius, 08.12).
    const lastCall = s.log.filter((m) => m.id.startsWith('last-call-1-'));
    expect(lastCall).toHaveLength(1);
  });

  it('the supplies on board last longer when some of the people have landed (Marius, 03.12)', () => {
    const s = domeState(1); // 4 beds
    s.arrivals.nextAt = s.simSeconds + 1e6;
    s.arrivals.announced = true;
    s.arrivals.orbit.push({ wave: 99, name: 'Ark Test', waiting: 8, supplies: 8 * ARRIVALS.orbitSupplySeconds });
    expect(orbitSecondsLeft(s.arrivals.orbit[0]!)).toBeCloseTo(ARRIVALS.orbitSupplySeconds);
    advance(s, 120, NOW); // 4 land into the beds, 4 stay on board
    const ark = s.arrivals.orbit[0]!;
    expect(ark.waiting).toBe(4);
    expect(orbitSecondsLeft(ark)).toBeGreaterThan(ARRIVALS.orbitSupplySeconds);
    advance(s, orbitSecondsLeft(ark) + 1, NOW);
    expect(s.arrivals.orbit).toHaveLength(0);
    expect(s.stats.colonistsLost).toBe(4);
  });

  it('landing is limited by drop pods until Landing Pads are built', () => {
    const s = domeState(4);
    expect(landingPerMinute(s)).toBe(ARRIVALS.podLandingPerMinute);
    s.arrivals.orbit.push({ wave: 99, name: 'Ark Test', waiting: 12, supplies: 12 * 600 });
    advance(s, 60, NOW);
    expect(s.colonists).toBe(ARRIVALS.podLandingPerMinute);
    s.research.done.push('landingGuidance');
    Object.assign(s.resources, { spool: 40, regolith: 400, glass: 100 });
    expect(build(s, 'alpha', 'landingPad', NOW)).toBe(true);
    advance(s, 30.1, NOW);
    expect(landingPerMinute(s)).toBe(ARRIVALS.podLandingPerMinute + BUILDINGS.landingPad.landingPerMinute!);
  });

  it('an ark you are not ready for asks what to do; "Only N" leaves the rest on Earth', () => {
    const s = domeState(1); // 4 beds
    // Skip to ark 6, which is bigger than the free beds.
    s.arrivals.wave = 6;
    s.arrivals.size = 9;
    s.arrivals.announced = false;
    s.arrivals.nextAt = s.simSeconds + 60;
    tick(s, 0.1, NOW);
    const msg = s.log.find((m) => m.id === 'ark-6')!;
    expect(msg.custom?.choices?.map((c) => c.label)).toEqual(['Send all 9', 'Only 4', 'Next ark']);
    expect(answerLog(s, 'ark-6', 1, NOW)).toBe(true);
    expect(s.arrivals.size).toBe(4);
    expect(s.stats.leftBehind).toBe(5);
  });

  it('"Next ark" moves the people to the ark after', () => {
    const s = domeState(1);
    s.arrivals.wave = 6;
    s.arrivals.size = 9;
    s.arrivals.announced = false;
    s.arrivals.nextAt = s.simSeconds + 60;
    tick(s, 0.1, NOW);
    expect(answerLog(s, 'ark-6', 2, NOW)).toBe(true);
    advance(s, 61, NOW);
    expect(s.arrivals.orbit).toHaveLength(0);
    expect(s.arrivals.wave).toBe(7);
    expect(s.arrivals.size).toBe(arkSize(7) + 9);
  });

  it("Earth's habitability falls over the run", () => {
    const s = createInitialState(NOW);
    const start = earthHabitability(s);
    s.simSeconds = 12 * 3600;
    expect(earthHabitability(s)).toBeLessThan(start - 20);
  });
});

describe('deposits (Marius, 03.12)', () => {
  it('every base starts with its region’s deposits', () => {
    const s = createInitialState(NOW);
    expect(currentBase(s).deposits.regolith?.size).toBe(REGIONS[0]!.deposits.regolith);
    expect(currentBase(s).deposits.iron).toBeUndefined();
  });

  it('mines keep full speed while the deposit is rich, then slow down to the floor', () => {
    const base = createInitialState(NOW).bases[0]!;
    const d = base.deposits.regolith!;
    expect(depositFactor(base, 'regolith')).toBe(1);
    d.mined = d.size * DEPOSIT_RULES.richShare;
    expect(depositFactor(base, 'regolith')).toBe(1);
    d.mined = d.size * 0.7;
    expect(depositFactor(base, 'regolith')).toBeGreaterThan(DEPOSIT_RULES.floor);
    expect(depositFactor(base, 'regolith')).toBeLessThan(1);
    d.mined = d.size * 3;
    expect(depositFactor(base, 'regolith')).toBe(DEPOSIT_RULES.floor);
  });

  it('a thin deposit makes its mines slower, and mining uses it up', () => {
    const s = createInitialState(NOW);
    const base = currentBase(s);
    s.resources.spool = 10;
    s.resources.regolith = 100;
    s.stats.everBuilt.push('solarPanel');
    expect(build(s, base.id, 'regolithScraper', NOW)).toBe(true);
    advance(s, 16, NOW);
    s.resources.regolith = 0;
    advance(s, 10, NOW);
    const rich = s.resources.regolith;
    expect(base.deposits.regolith!.mined).toBeGreaterThan(0);
    base.deposits.regolith!.mined = base.deposits.regolith!.size * 10;
    s.resources.regolith = 0;
    advance(s, 10, NOW);
    expect(s.resources.regolith).toBeCloseTo(rich * DEPOSIT_RULES.floor, 1);
  });

  it('mines need a deposit of their kind on the base', () => {
    const s = createInitialState(NOW);
    s.research.done.push('smelting');
    s.resources.spool = 40;
    s.resources.regolith = 400;
    expect(buildBlocker(s, currentBase(s), 'oreDrill')).toBe('deposit');
  });

  it('a survey near a base finds a small deposit of the kind that is most worn down', () => {
    const s = createInitialState(NOW);
    const base = currentBase(s);
    s.research.done.push('roverNavigation');
    Object.assign(s.resources, { spool: 10, regolith: 100 });
    base.deposits.ice!.mined = base.deposits.ice!.size * 0.9;
    const before = base.deposits.ice!.size;
    expect(launchSurvey(s, base.id, NOW)).toBe(true);
    s.resources.oxygen = 1e3;
    advance(s, DEPOSIT_RULES.survey.tripSeconds + 1, NOW);
    expect(base.deposits.ice!.size).toBe(before + DEPOSIT_RULES.survey.size.ice);
    expect(base.surveys).toBe(1);
  });

  it('far regions take longer to reach and have bigger deposits', () => {
    const s = createInitialState(NOW);
    const total = (id: string) => Object.values(REGIONS.find((r) => r.id === id)!.deposits).reduce((a, b) => a + (b ?? 0), 0);
    expect(expeditionSeconds(s, 'hellas')).toBeGreaterThan(expeditionSeconds(s, 'chryse'));
    expect(total('hellas')).toBeGreaterThan(total('chryse'));
  });

  it('a new base gets the deposits of its region', () => {
    const s = domeState();
    s.exploredRegions.push('meridiani');
    Object.assign(s.resources, { spool: 40, regolith: 400, water: 100, oxygen: 100 });
    expect(foundBase(s, 'meridiani', NOW)).toBe(true);
    expect(s.bases[1]!.deposits.iron?.size).toBe(REGIONS.find((r) => r.id === 'meridiani')!.deposits.iron);
  });
});

describe('saves from before the exodus', () => {
  it('a v6 save loses the stations and gets deposits and the first ark', () => {
    const s = domeState();
    const old = JSON.parse(JSON.stringify({ ...s, version: 6, stationMorale: 50, suppliesCooldown: 0, dropPods: { timer: 3, penaltyPods: 0, nextPodSize: null } }));
    delete old.arrivals;
    for (const b of old.bases) delete b.deposits;
    old.bases[0].powerPriority = old.bases[0].powerPriority.filter((c: string) => c !== 'landing');
    const m = migrate(old);
    expect('stationMorale' in m).toBe(false);
    expect('dropPods' in m).toBe(false);
    expect(m.bases[0]!.deposits.regolith?.size).toBe(REGIONS[0]!.deposits.regolith);
    expect(m.bases[0]!.powerPriority).toContain('landing');
    expect(m.arrivals.nextAt).not.toBeNull();
  });

  it('a v7 save turns the time an ark can wait into supplies on board', () => {
    const s = domeState();
    const old = JSON.parse(JSON.stringify({ ...s, version: 7 }));
    old.arrivals.orbit = [{ wave: 3, name: 'Ark Meridian', waiting: 5, hold: 200 }];
    const m = migrate(old);
    expect(m.arrivals.orbit[0]!.supplies).toBe(1000);
    expect('hold' in m.arrivals.orbit[0]!).toBe(false);
  });
});
