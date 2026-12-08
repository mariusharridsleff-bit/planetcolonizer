import { describe, expect, it } from 'vitest';
import { ACCIDENTS } from '../src/data';
import { batteryOutlook, createInitialState, weatherReport } from '../src/core';

const report = (gen: number, need: number, kj: number, cap: number) => ({
  generationKw: gen, demandKw: need, requestedKw: need, batteryKj: kj, batteryCapKj: cap, brownout: false, spoolMakerPowered: true,
});

describe('battery countdown (Marius, 08.12)', () => {
  it('counts down while the battery drains', () => {
    const b = batteryOutlook(report(0, 2, 480, 1000), 600);
    expect(b).toEqual({ kind: 'draining', secondsLeft: 240, lastsNight: false });
  });
  it('says it lasts the night when it outlives the dark', () => {
    expect(batteryOutlook(report(0, 1, 900, 1000), 300)).toMatchObject({ kind: 'draining', lastsNight: true });
  });
  it('charging, full, empty and no battery', () => {
    expect(batteryOutlook(report(5, 2, 500, 1000), null)).toEqual({ kind: 'charging', share: 0.5 });
    expect(batteryOutlook(report(5, 2, 1000, 1000), null)).toEqual({ kind: 'full' });
    expect(batteryOutlook(report(0, 2, 0, 1000), 100)).toEqual({ kind: 'empty' });
    expect(batteryOutlook(report(0, 2, 0, 0), 100)).toEqual({ kind: 'none' });
  });
});

describe('weather field (Marius, 08.12)', () => {
  it('shows a coming storm with its countdown, then how long it lasts', () => {
    const s = createInitialState(1);
    expect(weatherReport(s)).toEqual([]);
    const storm = ACCIDENTS.find((a) => a.id === 'dustStorm')!;
    expect(storm.warningSeconds).toBeGreaterThanOrEqual(60);
    s.accidents.push({ id: 'dustStorm', warning: 75, remaining: storm.durationSeconds });
    expect(weatherReport(s)[0]).toMatchObject({ name: 'Dust Storm', stage: 'coming', seconds: 75 });
    s.accidents[0]!.warning = 0;
    expect(weatherReport(s)[0]).toMatchObject({ stage: 'here', seconds: storm.durationSeconds, solar: 0.6 });
  });
  it('ignores accidents that are not weather', () => {
    const s = createInitialState(1);
    s.accidents.push({ id: 'equipmentFault', warning: 0, remaining: 20 });
    expect(weatherReport(s)).toEqual([]);
  });
});

describe('good weather (Marius, 08.12)', () => {
  it('Clear Skies comes now and then from phase 2 and gives +10 % solar', async () => {
    const { WEATHER_BOONS } = await import('../src/data');
    const { advance } = await import('../src/core');
    const s = createInitialState(1);
    advance(s, 3600, 1);
    expect(s.weather?.id ?? null).toBeNull();
    s.phase = 2;
    const def = WEATHER_BOONS[0]!;
    let seen = false;
    for (let i = 0; i < 2 * 3600 && !seen; i += 10) {
      advance(s, 10, 1);
      if (s.weather?.id === def.id) seen = true;
    }
    expect(seen).toBe(true);
    const w = weatherReport(s).find((x) => x.good)!;
    expect(w).toMatchObject({ name: 'Clear Skies', solar: 1.1, stage: 'here' });
  });
  it('a storm ends good weather', async () => {
    const { advance } = await import('../src/core');
    const s = createInitialState(1);
    s.phase = 2;
    s.weather = { id: 'clearSkies', remaining: 200, nextAt: 1e9 };
    s.accidents.push({ id: 'dustStorm', warning: 0, remaining: 100 });
    advance(s, 1, 1);
    expect(s.weather.id).toBeNull();
  });
});
