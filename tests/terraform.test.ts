import { describe, expect, it } from 'vitest';
import { createInitialState, deserialize, lookAt, meterProgress, serialize, terraformLook, terraformProgress } from '../src/core';
import { TERRAFORMING_METERS } from '../src/data';

const NOW = 1_000_000;

describe('terraforming progress (drives the planet look)', () => {
  it('starts at Mars today: every meter and look channel at 0', () => {
    const s = createInitialState(NOW);
    for (const m of TERRAFORMING_METERS) expect(s.terraform[m.id]).toBe(m.now);
    expect(terraformProgress(s)).toBe(0);
    expect(terraformLook(s)).toEqual({ sky: 0, water: 0, green: 0, warmth: 0 });
  });

  it('maps meters to look channels: sky from pressure and oxygen, water, green from biosphere, warmth', () => {
    const s = createInitialState(NOW);
    s.terraform.pressure = 70;
    s.terraform.water = 7.5;
    s.terraform.biosphere = 25;
    s.terraform.temperature = -29;
    const look = terraformLook(s);
    expect(look.sky).toBeCloseTo(0.5);
    expect(look.water).toBeCloseTo(0.5);
    expect(look.green).toBeCloseTo(0.25);
    expect(look.warmth).toBeCloseTo(0.5);
    expect(meterProgress(s, 'pressure')).toBe(1);
  });

  it('clamps to 0..1 and the preview look is the same value everywhere', () => {
    const s = createInitialState(NOW);
    s.terraform.biosphere = 500;
    s.terraform.temperature = -100;
    expect(meterProgress(s, 'biosphere')).toBe(1);
    expect(meterProgress(s, 'temperature')).toBe(0);
    expect(lookAt(0.4)).toEqual({ sky: 0.4, water: 0.4, green: 0.4, warmth: 0.4 });
  });

  it('old saves without meters load at Mars today; meters survive a save', () => {
    const s = createInitialState(NOW);
    const raw = JSON.parse(serialize(s));
    delete raw.terraform;
    expect(terraformProgress(deserialize(JSON.stringify(raw)))).toBe(0);
    s.terraform.water = 3;
    expect(deserialize(serialize(s)).terraform.water).toBe(3);
  });
});

describe('terraforming achievements', () => {
  it('a quarter, half, three quarters and all of the way', async () => {
    const { updateAchievements } = await import('../src/core/systems/achievements');
    const s = createInitialState(NOW);
    const setAll = (p: number) => {
      for (const m of TERRAFORMING_METERS) s.terraform[m.id] = m.now + (m.target - m.now) * p;
    };
    setAll(0.3);
    expect(updateAchievements(s).filter((id) => ['firstQuarter', 'halfwayHome'].includes(id))).toEqual(['firstQuarter']);
    setAll(1);
    expect(updateAchievements(s)).toEqual(expect.arrayContaining(['halfwayHome', 'almostEarth', 'newWorld']));
  });
});

describe('terraforming methods', () => {
  const at = async () => {
    const core = await import('../src/core');
    const { BUILDINGS, TERRAFORM } = await import('../src/data');
    const s = core.createInitialState(NOW);
    // No Pressure Dome: no accidents, so only the terraforming rules matter.
    s.phase = 5;
    const base = s.bases[0]!;
    const add = (type: keyof typeof BUILDINGS, n = 1) => {
      for (let i = 0; i < n; i++) base.buildings.push(core.newBuilding(s, type, false));
    };
    // Plenty of power and stores so only the terraforming rules matter.
    add('fusionReactor', 40);
    s.research.done.push('fusion', 'gen5Energy', 'gen6Energy', 'gen7Energy', 'gen8Energy');
    return { core, s, base, add, BUILDINGS, TERRAFORM };
  };

  it('a Greenhouse Gas Factory warms and thickens the air; half of new air is lost without the shield', async () => {
    const { core, s, add } = await at();
    add('greenhouseGasFactory');
    s.resources.regolith = 1e9;
    const p0 = s.terraform.pressure;
    const t0 = s.terraform.temperature;
    core.advance(s, 3600, NOW);
    const dp = s.terraform.pressure - p0;
    const dt = s.terraform.temperature - t0;
    expect(dt).toBeGreaterThan(2);
    // Morale 70 % works at ×1.08 since the morale change (08.12).
    expect(dt).toBeLessThan(2.7);
    // Pressure gets the same soft cap, then loses half to the solar wind.
    expect(dp / dt).toBeCloseTo(0.5, 1);
  });

  it('life waits for water and warmth; the meters stop at the goal', async () => {
    const { core, s, add } = await at();
    add('algaePond');
    s.resources.water = 1e6;
    core.advance(s, 600, NOW);
    expect(s.terraform.biosphere).toBe(0);
    s.terraform.water = 2;
    s.terraform.temperature = -40;
    core.advance(s, 600, NOW);
    expect(s.terraform.biosphere).toBeGreaterThan(0);
    s.terraform.biosphere = 99.999;
    core.advance(s, 3600, NOW);
    expect(s.terraform.biosphere).toBe(100);
  });

  it('many machines add less each (the planet takes up at most maxPerHour)', async () => {
    const { core, s, add, TERRAFORM } = await at();
    add('greenhouseGasFactory', 60);
    add('fusionReactor', 60);
    s.resources.regolith = 1e12;
    core.advance(s, 600, NOW);
    const perHour = ((s.terraform.temperature + 63) / 600) * 3600;
    expect(perHour).toBeLessThan(TERRAFORM.maxPerHour.temperature);
    expect(perHour).toBeGreaterThan(TERRAFORM.maxPerHour.temperature * 0.6);
  });

  it('the L1 shield is built in four sections of 25 %, each needing its research', async () => {
    const { core, s, base, add, TERRAFORM } = await at();
    expect(core.shieldBlocker(s, base.id)).toBe('noUplink');
    add('shieldUplink');
    expect(core.shieldBlocker(s, base.id)).toBe('research');
    s.research.done.push('magneticShield');
    expect(core.shieldBlocker(s, base.id)).toBe('cost');
    const fill = () => Object.assign(s.resources, TERRAFORM.shield.cost);
    fill();
    expect(core.buildShieldSection(s, base.id, NOW)).toBe(true);
    expect(core.shieldBlocker(s, base.id)).toBe('building');
    core.advance(s, TERRAFORM.shield.seconds + 1, NOW);
    expect(s.shield.sections).toBe(1);
    expect(s.terraform.magnetic).toBe(25);
    expect(core.airKept(s)).toBeCloseTo(0.625);
    fill();
    core.buildShieldSection(s, base.id, NOW);
    core.advance(s, TERRAFORM.shield.seconds + 1, NOW);
    expect(s.shield.sections).toBe(2);
    expect(core.shieldBlocker(s, base.id)).toBe('research');
    s.research.done.push('superconductingCoils');
    for (let i = 0; i < 2; i++) {
      fill();
      expect(core.buildShieldSection(s, base.id, NOW)).toBe(true);
      core.advance(s, TERRAFORM.shield.seconds + 1, NOW);
    }
    expect(s.terraform.magnetic).toBe(100);
    expect(core.shieldBlocker(s, base.id)).toBe('done');
  });

  it('a comet flies, lands far from every base and raises water, air and warmth', async () => {
    const { core, s, base, add, TERRAFORM } = await at();
    add('cometArray');
    expect(core.cometBlocker(s, base.id)).toBe('cost');
    Object.assign(s.resources, { spool: 1e6, steel: 1e7, aserith: 1e7, aluminium: 1e7 });
    s.bases[0]!.buildings.push(core.newBuilding(s, 'siloComplex', false));
    for (let i = 0; i < 30; i++) s.bases[0]!.buildings.push(core.newBuilding(s, 'storageDepot', false));
    // Storage caps are small here: fill straight after the caps were checked.
    const caps = () => Object.assign(s.resources, TERRAFORM.comet.cost);
    caps();
    expect(core.launchComet(s, base.id, NOW)).toBe(true);
    expect(core.cometBlocker(s, base.id)).toBe('inFlight');
    const c = s.comets[0]!;
    expect(Math.abs(c.lat - 46) + Math.abs(c.lon + 22)).toBeGreaterThan(20);
    const water = s.terraform.water;
    core.advance(s, TERRAFORM.comet.flightSeconds + 1, NOW);
    expect(s.comets).toHaveLength(0);
    expect(s.terraform.water - water).toBeCloseTo(TERRAFORM.comet.impact.water, 3);
    expect(s.stats.cometsLanded).toBe(1);
    expect(s.log.some((m) => m.id.startsWith('comet-'))).toBe(true);
  });
});

