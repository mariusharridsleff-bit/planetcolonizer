/**
 * Sound and music (Marius, 08.12: calm background music and sound effects, on/off in Settings).
 * Everything is synthesized with Web Audio at runtime, so there are no audio files to download
 * and no licences to worry about. The numbers here are the whole "score"; src/ui/audio.ts plays it.
 */

/** One synthesized note of a sound effect. */
export interface SfxNote {
  /** Hz. */
  /** Hz. For noise: the lowpass cutoff (and `slideTo` sweeps the cutoff). */
  freq: number;
  seconds: number;
  /** 'noise' is filtered white noise (whooshes, rumble, impacts). */
  wave: OscillatorType | 'noise';
  /** Peak gain before the sound-effects volume (keep it around 0.03–0.08). */
  volume: number;
  /** Seconds after the sound starts. */
  delay?: number;
  /** Glide to this pitch over the note. */
  slideTo?: number;
  /** Soft attack in seconds (default: instant). */
  attack?: number;
}

export type SfxId =
  | 'click'
  | 'build'
  | 'fail'
  | 'alert'
  | 'achievement'
  | 'arkArrived'
  | 'landing'
  | 'research'
  | 'message'
  | 'lost'
  | 'accident'
  | 'newBase'
  | 'toggle'
  | 'meteor'
  | 'rainbowMeteor'
  | 'autoclickAlarm';

export const SFX: Record<SfxId, SfxNote[]> = {
  /** A dig/scoop click (the UI varies the pitch so fast clicking does not drone). */
  click: [{ freq: 420, seconds: 0.06, wave: 'triangle', volume: 0.06, slideTo: 300 }],
  /** Something got built: two soft rising notes. */
  build: [
    { freq: 520, seconds: 0.08, wave: 'sine', volume: 0.06 },
    { freq: 780, seconds: 0.12, wave: 'sine', volume: 0.05, delay: 0.07 },
  ],
  fail: [{ freq: 150, seconds: 0.16, wave: 'square', volume: 0.035, slideTo: 110 }],
  alert: [{ freq: 880, seconds: 0.1, wave: 'sine', volume: 0.04, slideTo: 660 }],
  /** Before the robot voice says "Autoclicker detected" (Marius, 09.12): three hard alarm beeps. */
  autoclickAlarm: [
    { freq: 990, seconds: 0.14, wave: 'square', volume: 0.05, slideTo: 740 },
    { freq: 990, seconds: 0.14, wave: 'square', volume: 0.05, slideTo: 740, delay: 0.2 },
    { freq: 990, seconds: 0.14, wave: 'square', volume: 0.05, slideTo: 740, delay: 0.4 },
  ],
  /** The achievement "pling": two bright rising notes. */
  achievement: [
    { freq: 880, seconds: 0.5, wave: 'sine', volume: 0.06 },
    { freq: 1320, seconds: 0.55, wave: 'sine', volume: 0.06, delay: 0.11 },
  ],
  /** An ark enters orbit: a low, warm horn swell and a fifth above. */
  arkArrived: [
    { freq: 110, seconds: 1.6, wave: 'triangle', volume: 0.07, attack: 0.4 },
    { freq: 165, seconds: 1.4, wave: 'sine', volume: 0.05, attack: 0.4, delay: 0.25 },
    { freq: 220, seconds: 1.2, wave: 'sine', volume: 0.03, attack: 0.3, delay: 0.5 },
  ],
  /** Colonists touch down: a soft descending whoosh that settles. */
  landing: [
    { freq: 900, seconds: 0.45, wave: 'sine', volume: 0.025, slideTo: 260, attack: 0.05 },
    { freq: 392, seconds: 0.3, wave: 'triangle', volume: 0.035, delay: 0.4 },
  ],
  /** Research complete: three rising notes of a major chord. */
  research: [
    { freq: 523, seconds: 0.25, wave: 'sine', volume: 0.05 },
    { freq: 659, seconds: 0.25, wave: 'sine', volume: 0.05, delay: 0.1 },
    { freq: 784, seconds: 0.5, wave: 'sine', volume: 0.05, delay: 0.2 },
  ],
  /** A message from Earth: a radio double-beep. */
  message: [
    { freq: 1200, seconds: 0.07, wave: 'square', volume: 0.018 },
    { freq: 1200, seconds: 0.07, wave: 'square', volume: 0.018, delay: 0.14 },
    { freq: 1600, seconds: 0.12, wave: 'sine', volume: 0.03, delay: 0.28 },
  ],
  /** Colonists lost or dead: a quiet falling minor third (sad, not loud). */
  lost: [
    { freq: 330, seconds: 0.9, wave: 'sine', volume: 0.045, attack: 0.1 },
    { freq: 262, seconds: 1.3, wave: 'sine', volume: 0.045, attack: 0.1, delay: 0.45 },
  ],
  /** An accident: a dull thud and a short rattle. */
  accident: [
    { freq: 90, seconds: 0.3, wave: 'triangle', volume: 0.08, slideTo: 50 },
    { freq: 210, seconds: 0.18, wave: 'square', volume: 0.02, delay: 0.08, slideTo: 140 },
  ],
  /** A new base is founded: a small fanfare. */
  newBase: [
    { freq: 392, seconds: 0.2, wave: 'triangle', volume: 0.05 },
    { freq: 523, seconds: 0.2, wave: 'triangle', volume: 0.05, delay: 0.16 },
    { freq: 659, seconds: 0.2, wave: 'triangle', volume: 0.05, delay: 0.32 },
    { freq: 784, seconds: 0.8, wave: 'sine', volume: 0.06, delay: 0.48 },
  ],
  /** A switch in Settings. */
  toggle: [{ freq: 660, seconds: 0.05, wave: 'sine', volume: 0.04 }],
  /**
   * The Rebirth meteor (Marius, 08.12: "a big sound"). Timed to RebirthScreen's animation:
   * a rising roar while it falls (0–2.1 s), then the impact: a deep boom, a blast of debris
   * and a long rumble. Fits inside REBIRTH.meteorSeconds before the page reloads.
   */
  meteor: [
    { freq: 300, seconds: 2.2, wave: 'noise', volume: 0.05, slideTo: 3200, attack: 1.9 },
    { freq: 140, seconds: 2.1, wave: 'sawtooth', volume: 0.018, slideTo: 70, attack: 1.8 },
    { freq: 70, seconds: 1.8, wave: 'sine', volume: 0.1, slideTo: 24, delay: 2.1 },
    { freq: 110, seconds: 0.9, wave: 'triangle', volume: 0.07, slideTo: 35, delay: 2.1 },
    { freq: 5000, seconds: 0.8, wave: 'noise', volume: 0.1, slideTo: 400, delay: 2.1 },
    { freq: 260, seconds: 1.8, wave: 'noise', volume: 0.09, slideTo: 60, delay: 2.15, attack: 0.15 },
  ],
  /** The 10th meteor: the same impact, with a bright shimmering chord ringing out of it. */
  rainbowMeteor: [
    { freq: 300, seconds: 2.2, wave: 'noise', volume: 0.05, slideTo: 3200, attack: 1.9 },
    { freq: 140, seconds: 2.1, wave: 'sawtooth', volume: 0.018, slideTo: 70, attack: 1.8 },
    { freq: 70, seconds: 1.8, wave: 'sine', volume: 0.1, slideTo: 24, delay: 2.1 },
    { freq: 5000, seconds: 0.8, wave: 'noise', volume: 0.1, slideTo: 400, delay: 2.1 },
    { freq: 260, seconds: 1.8, wave: 'noise', volume: 0.08, slideTo: 60, delay: 2.15, attack: 0.15 },
    { freq: 523, seconds: 1.6, wave: 'sine', volume: 0.04, delay: 2.3, attack: 0.05 },
    { freq: 659, seconds: 1.5, wave: 'sine', volume: 0.04, delay: 2.4, attack: 0.05 },
    { freq: 784, seconds: 1.4, wave: 'sine', volume: 0.04, delay: 2.5, attack: 0.05 },
    { freq: 1047, seconds: 1.3, wave: 'sine', volume: 0.035, delay: 2.6, attack: 0.05 },
    { freq: 1319, seconds: 1.2, wave: 'sine', volume: 0.03, delay: 2.7, attack: 0.05 },
  ],
};

/**
 * Game events that make a sound, and the least time between two of the same kind
 * (so a big landing wave or a run of messages does not machine-gun).
 */
export const SOUND_EVENTS = {
  arkArrived: { minGapSeconds: 4 },
  /** Colonists land a few at a time for minutes: one sound when a landing run starts. */
  landing: { minGapSeconds: 6, quietSeconds: 20 },
  research: { minGapSeconds: 1 },
  message: { minGapSeconds: 3 },
  lost: { minGapSeconds: 10 },
  accident: { minGapSeconds: 3 },
  newBase: { minGapSeconds: 2 },
} as const satisfies Partial<Record<SfxId, { minGapSeconds: number; quietSeconds?: number }>>;

export type SoundEventId = keyof typeof SOUND_EVENTS;

/**
 * The background music: a slow generative ambient piece. A soft pad drifts through the chords,
 * sparse glassy bells pick notes from a pentatonic scale, and a faint wind sits underneath.
 * It never repeats exactly, and it is quiet enough to leave on for hours.
 */
export const MUSIC = {
  /** Root of the piece, Hz (A2). */
  rootHz: 110,
  /** Chords as semitones above the root; each lasts `chordSeconds` and crossfades into the next. */
  chords: [
    [0, 7, 12, 15, 19], // A minor (add 9 feel via the bells)
    [-4, 3, 8, 12, 15], // F major
    [-7, 0, 5, 9, 12], // D minor
    [-2, 5, 10, 14, 17], // G major
    [0, 7, 14, 15, 19], // A minor add 9
    [-9, -2, 3, 7, 12], // C major (low)
  ],
  chordSeconds: 14,
  /** Pad fade-in and fade-out per chord, seconds (overlap makes the crossfade). */
  padFade: 5,
  padVolume: 0.05,
  /** Cents between the two detuned voices of each pad note. */
  padDetuneCents: 7,
  /** Lowpass cutoff on the pad, Hz: brighter by day, darker by night. */
  padCutoffDay: 1300,
  padCutoffNight: 650,
  /** Seconds the pad takes to move between the day and night brightness. */
  moodGlideSeconds: 20,
  /** Bell notes: semitones above the root, A minor pentatonic over two octaves. */
  bellScale: [12, 15, 17, 19, 22, 24, 27, 29, 31, 34, 36],
  bellVolume: 0.025,
  bellSeconds: 3.5,
  /** Echo on the bells. */
  echoSeconds: 0.42,
  echoFeedback: 0.35,
  /** Faint filtered wind. */
  windVolume: 0.012,
  windCutoffHz: 420,
  /** How quickly the music fades in when it starts and out when it stops, seconds. */
  fadeSeconds: 3,
} as const;

/**
 * The music grows with the colony (Marius, 08.12: brighter and fuller as the city grows).
 * Indexed by phase 1–6: a brighter pad, more bells, an octave shimmer on top, a soft bass under.
 * Volumes are on top of MUSIC.padVolume / bellVolume.
 */
export const MUSIC_PHASES: Record<1 | 2 | 3 | 4 | 5 | 6, { cutoffBoost: number; bellChance: number; shimmer: number; bass: number }> = {
  1: { cutoffBoost: 0, bellChance: 0.06, shimmer: 0, bass: 0 },
  2: { cutoffBoost: 250, bellChance: 0.09, shimmer: 0, bass: 0 },
  3: { cutoffBoost: 500, bellChance: 0.11, shimmer: 0.012, bass: 0 },
  4: { cutoffBoost: 800, bellChance: 0.13, shimmer: 0.016, bass: 0.03 },
  5: { cutoffBoost: 1100, bellChance: 0.15, shimmer: 0.02, bass: 0.035 },
  6: { cutoffBoost: 1400, bellChance: 0.17, shimmer: 0.024, bass: 0.04 },
};

/** Default volumes (0–1) the first time the game is opened. */
export const AUDIO_DEFAULTS = {
  musicOn: true,
  sfxOn: true,
  musicVolume: 0.5,
  sfxVolume: 0.8,
} as const;

/**
 * The robot voice on the autoclicker warning (Marius, 09.12), spoken by the browser's own speech
 * engine: low pitch and a slow, even pace make it sound mechanical. Starts after the alarm beeps.
 */
export const ROBOT_VOICE = { text: 'Autoclicker detected', pitch: 0.1, rate: 0.8, delaySeconds: 0.65, lang: 'en' } as const;
