import { describe, expect, it } from 'vitest';
import { MUSIC, SFX, SOUND_EVENTS } from '../src/data';
import { createInitialState } from '../src/core';
import { detectSoundEvents, SoundEventGate, soundCounters } from '../src/ui/soundEvents';

describe('audio data', () => {
  it('every sound effect has quiet, finite notes', () => {
    for (const notes of Object.values(SFX)) {
      expect(notes.length).toBeGreaterThan(0);
      for (const n of notes) {
        expect(n.freq).toBeGreaterThan(20);
        expect(n.seconds).toBeGreaterThan(0);
        expect(n.volume).toBeGreaterThan(0);
        expect(n.volume).toBeLessThanOrEqual(0.1);
      }
    }
  });

  it('every sound event has a sound effect', () => {
    for (const id of Object.keys(SOUND_EVENTS)) expect(SFX).toHaveProperty(id);
  });

  it('the music is calm: quiet and slow', () => {
    expect(MUSIC.padVolume).toBeLessThanOrEqual(0.08);
    expect(MUSIC.chordSeconds).toBeGreaterThanOrEqual(8);
    expect(MUSIC.chords.every((c) => c.length > 0)).toBe(true);
  });
});

describe('sound events', () => {
  it('nothing changes, nothing plays', () => {
    const s = createInitialState();
    expect(detectSoundEvents(soundCounters(s), soundCounters(s))).toEqual([]);
  });

  it('finds arks, research, messages, losses, accidents and new bases', () => {
    const s = createInitialState();
    const a = soundCounters(s);
    const b = { ...a, wave: a.wave + 1, researched: a.researched + 1, log: a.log + 1, lost: a.lost + 3, accidents: a.accidents + 1, arrived: a.arrived + 2 };
    expect(detectSoundEvents(a, b)).toEqual(['lost', 'arkArrived', 'research', 'accident', 'message', 'landing']);
    // The very first base is the start of the run, not a new base.
    expect(detectSoundEvents({ ...a, bases: 0 }, { ...a, bases: 1 })).toEqual([]);
    expect(detectSoundEvents({ ...a, bases: 1 }, { ...a, bases: 2 })).toEqual(['newBase']);
  });

  it('plays one sound per step and spaces out repeats', () => {
    const gate = new SoundEventGate();
    expect(gate.pick(['research', 'message'], 0)).toBe('research');
    expect(gate.pick(['message'], 0.1)).toBe('message');
    expect(gate.pick(['message'], 0.5)).toBeNull();
    expect(gate.pick(['message'], 10)).toBe('message');
  });

  it('a landing run sounds once, not every few seconds', () => {
    const gate = new SoundEventGate();
    expect(gate.pick(['landing'], 0)).toBe('landing');
    for (let t = 1; t < 120; t += 1) expect(gate.pick(['landing'], t)).toBeNull();
    // After a quiet spell, the next landing run sounds again.
    expect(gate.pick(['landing'], 200)).toBe('landing');
  });
});

describe('music by phase and the meteor', () => {
  it('gets brighter and fuller every phase', async () => {
    const { MUSIC_PHASES } = await import('../src/data');
    for (const p of [2, 3, 4, 5, 6] as const) {
      const a = MUSIC_PHASES[(p - 1) as 1 | 2 | 3 | 4 | 5];
      const b = MUSIC_PHASES[p];
      expect(b.cutoffBoost).toBeGreaterThan(a.cutoffBoost);
      expect(b.bellChance).toBeGreaterThanOrEqual(a.bellChance);
      expect(b.shimmer + b.bass).toBeGreaterThanOrEqual(a.shimmer + a.bass);
    }
  });

  it('the meteor sound finishes before the page reloads', async () => {
    const { REBIRTH } = await import('../src/data');
    for (const id of ['meteor', 'rainbowMeteor'] as const) {
      const end = Math.max(...SFX[id].map((n) => (n.delay ?? 0) + n.seconds));
      expect(end).toBeLessThanOrEqual(REBIRTH.meteorSeconds + 0.1);
    }
  });
});
