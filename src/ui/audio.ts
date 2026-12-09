/**
 * The game's sound: synthesized sound effects and a slow generative ambient soundtrack,
 * all made with Web Audio at runtime (no audio files). The notes and numbers live in
 * src/data/audio.ts. Browsers only allow sound after the player has clicked or pressed a key,
 * so everything waits for the first input (`installAudioUnlock`).
 */
import { AUDIO_DEFAULTS, MUSIC, MUSIC_PHASES, ROBOT_VOICE, SFX, type SfxId } from '../data';

// ---- Preferences (per browser, not part of the save; a reset keeps them) ----

const KEYS = {
  sfxOn: 'planetcolonizer.sound',
  musicOn: 'planetcolonizer.music',
  sfxVolume: 'planetcolonizer.sfxVolume',
  musicVolume: 'planetcolonizer.musicVolume',
} as const;

function readFlag(key: string, fallback: boolean): boolean {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v !== 'off';
  } catch {
    return fallback;
  }
}

function readVolume(key: string, fallback: number): number {
  try {
    const raw = localStorage.getItem(key);
    const v = raw === null ? NaN : Number(raw);
    return Number.isFinite(v) && v >= 0 && v <= 1 ? v : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode: keep it for this session only */
  }
}

const prefs = {
  sfxOn: readFlag(KEYS.sfxOn, AUDIO_DEFAULTS.sfxOn),
  musicOn: readFlag(KEYS.musicOn, AUDIO_DEFAULTS.musicOn),
  sfxVolume: readVolume(KEYS.sfxVolume, AUDIO_DEFAULTS.sfxVolume),
  musicVolume: readVolume(KEYS.musicVolume, AUDIO_DEFAULTS.musicVolume),
};

export const isSoundOn = (): boolean => prefs.sfxOn;
export const isMusicOn = (): boolean => prefs.musicOn;
export const getSfxVolume = (): number => prefs.sfxVolume;
export const getMusicVolume = (): number => prefs.musicVolume;

export function setSound(on: boolean): void {
  prefs.sfxOn = on;
  write(KEYS.sfxOn, on ? 'on' : 'off');
}

export function setSfxVolume(v: number): void {
  prefs.sfxVolume = clamp01(v);
  write(KEYS.sfxVolume, String(prefs.sfxVolume));
  if (graph) ramp(graph.sfx.gain, prefs.sfxVolume, 0.05);
}

export function setMusic(on: boolean): void {
  prefs.musicOn = on;
  write(KEYS.musicOn, on ? 'on' : 'off');
  if (on) startMusic();
  else stopMusic();
}

export function setMusicVolume(v: number): void {
  prefs.musicVolume = clamp01(v);
  write(KEYS.musicVolume, String(prefs.musicVolume));
  if (graph) ramp(graph.music.gain, prefs.musicVolume, 0.1);
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

// ---- Audio graph ----

interface Graph {
  ctx: AudioContext;
  sfx: GainNode;
  music: GainNode;
}

let graph: Graph | null = null;
let unlocked = false;

function ramp(param: AudioParam, value: number, seconds: number): void {
  if (!graph) return;
  const t = graph.ctx.currentTime;
  param.cancelScheduledValues(t);
  param.setValueAtTime(param.value, t);
  param.linearRampToValueAtTime(value, t + seconds);
}

function getGraph(): Graph | null {
  if (graph) return graph;
  if (typeof AudioContext === 'undefined') return null;
  try {
    const ctx = new AudioContext();
    // A gentle limiter so stacked sounds never clip.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.ratio.value = 4;
    comp.connect(ctx.destination);
    const sfx = ctx.createGain();
    sfx.gain.value = prefs.sfxVolume;
    sfx.connect(comp);
    const music = ctx.createGain();
    music.gain.value = prefs.musicVolume;
    music.connect(comp);
    graph = { ctx, sfx, music };
    return graph;
  } catch {
    return null;
  }
}

/**
 * Starts audio on the first click or key press (browsers block sound before that), and pauses
 * it while the tab is hidden. Call once at startup.
 */
export function installAudioUnlock(): void {
  if (typeof window === 'undefined') return;
  const unlock = () => {
    if (unlocked) return;
    const gr = getGraph();
    if (!gr) return;
    unlocked = true;
    void gr.ctx.resume();
    if (prefs.musicOn) startMusic();
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
  document.addEventListener('visibilitychange', () => {
    if (!graph) return;
    if (document.hidden) void graph.ctx.suspend();
    else if (unlocked) void graph.ctx.resume();
  });
}

// ---- Sound effects ----

/** Play a sound effect; `pitch` scales every note (1 = as written); `always` ignores mute and volume. */
export function playSfx(id: SfxId, pitch = 1, always = false): void {
  if (!prefs.sfxOn && !always) return;
  const gr = getGraph();
  if (!gr) return;
  try {
    const { ctx } = gr;
    if (ctx.state === 'suspended' && unlocked) void ctx.resume();
    for (const n of SFX[id]) {
      const t = ctx.currentTime + (n.delay ?? 0);
      const gain = ctx.createGain();
      let osc: AudioScheduledSourceNode;
      if (n.wave === 'noise') {
        // Filtered noise; the "pitch" is the lowpass cutoff.
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer(ctx);
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(n.freq * pitch, t);
        if (n.slideTo) filter.frequency.exponentialRampToValueAtTime(n.slideTo * pitch, t + n.seconds);
        src.connect(filter).connect(gain);
        osc = src;
      } else {
        const o = ctx.createOscillator();
        o.type = n.wave;
        o.frequency.setValueAtTime(n.freq * pitch, t);
        if (n.slideTo) o.frequency.exponentialRampToValueAtTime(n.slideTo * pitch, t + n.seconds);
        o.connect(gain);
        osc = o;
      }
      if (n.attack) {
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(n.volume, t + n.attack);
      } else {
        gain.gain.setValueAtTime(n.volume, t);
      }
      gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(n.seconds, (n.attack ?? 0) + 0.02));
      // `always` sounds skip the volume slider too (they cannot be muted).
      gain.connect(always ? gr.ctx.destination : gr.sfx);
      osc.start(t);
      osc.stop(t + n.seconds + 0.05);
    }
  } catch {
    /* audio not available */
  }
}

/** Two seconds of white noise, made once and shared. */
let noise: AudioBuffer | null = null;
function noiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noise) return noise;
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return noise;
}

/** Fade the music away for a big moment (the meteor); it comes back after the page reloads. */
export function fadeOutMusic(): void {
  if (music) stopMusic();
}

// ---- Music ----

interface MusicPlayer {
  fade: GainNode;
  padFilter: BiquadFilterNode;
  bells: GainNode;
  timer: ReturnType<typeof setInterval>;
  nextChordAt: number;
  chord: number;
  stopping: ReturnType<typeof setTimeout> | null;
  sources: AudioScheduledSourceNode[];
}

let music: MusicPlayer | null = null;
let night = false;
let phase: keyof typeof MUSIC_PHASES = 1;

const padCutoff = () => (night ? MUSIC.padCutoffNight : MUSIC.padCutoffDay) + MUSIC_PHASES[phase].cutoffBoost;

const STEP_SECONDS = 0.5;
const hz = (semitones: number) => MUSIC.rootHz * 2 ** (semitones / 12);

function startMusic(): void {
  if (!unlocked) return;
  const gr = getGraph();
  if (!gr) return;
  const { ctx } = gr;
  if (music) {
    // Stopping, or already playing: fade back in.
    if (music.stopping) clearTimeout(music.stopping);
    music.stopping = null;
    ramp(music.fade.gain, 1, MUSIC.fadeSeconds);
    return;
  }
  try {
    const fade = ctx.createGain();
    fade.gain.value = 0;
    fade.connect(gr.music);

    // Pad: detuned voices through a slowly breathing lowpass.
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.Q.value = 0.6;
    padFilter.frequency.value = padCutoff();
    padFilter.connect(fade);
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.frequency.value = 0.04;
    lfoDepth.gain.value = 220;
    lfo.connect(lfoDepth).connect(padFilter.frequency);
    lfo.start();

    // Bells with a soft echo.
    const bells = ctx.createGain();
    bells.gain.value = 1;
    const echo = ctx.createDelay(2);
    echo.delayTime.value = MUSIC.echoSeconds;
    const feedback = ctx.createGain();
    feedback.gain.value = MUSIC.echoFeedback;
    const echoTone = ctx.createBiquadFilter();
    echoTone.type = 'lowpass';
    echoTone.frequency.value = 2200;
    bells.connect(fade);
    bells.connect(echo);
    echo.connect(echoTone).connect(feedback).connect(echo);
    echoTone.connect(fade);

    // Wind: looping filtered noise whose loudness drifts.
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuffer(ctx);
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = MUSIC.windCutoffHz;
    const wind = ctx.createGain();
    wind.gain.value = MUSIC.windVolume;
    const gust = ctx.createOscillator();
    const gustDepth = ctx.createGain();
    gust.frequency.value = 0.07;
    gustDepth.gain.value = MUSIC.windVolume * 0.6;
    gust.connect(gustDepth).connect(wind.gain);
    windSrc.connect(windFilter).connect(wind).connect(fade);
    windSrc.start();
    gust.start();

    music = {
      fade,
      padFilter,
      bells,
      timer: setInterval(musicStep, STEP_SECONDS * 1000),
      nextChordAt: ctx.currentTime + 0.1,
      chord: 0,
      stopping: null,
      sources: [lfo, windSrc, gust],
    };
    ramp(fade.gain, 1, MUSIC.fadeSeconds);
    musicStep();
  } catch {
    music = null;
  }
}

function stopMusic(): void {
  if (!music || !graph) return;
  const m = music;
  ramp(m.fade.gain, 0, MUSIC.fadeSeconds);
  if (m.stopping) clearTimeout(m.stopping);
  m.stopping = setTimeout(() => {
    clearInterval(m.timer);
    for (const s of m.sources) {
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
    }
    m.fade.disconnect();
    if (music === m) music = null;
  }, MUSIC.fadeSeconds * 1000 + 100);
}

/** Schedules what is due: the next pad chord a little ahead of time, and maybe a bell. */
function musicStep(): void {
  if (!music || !graph || music.stopping) return;
  const { ctx } = graph;
  const now = ctx.currentTime;
  if (ctx.state !== 'running') return;
  // After a long suspend the clock jumps; never schedule in the past.
  if (music.nextChordAt < now) music.nextChordAt = now + 0.1;
  if (music.nextChordAt < now + 1) {
    playChord(MUSIC.chords[music.chord % MUSIC.chords.length] ?? MUSIC.chords[0], music.nextChordAt);
    music.chord += 1;
    music.nextChordAt += MUSIC.chordSeconds;
  }
  if (Math.random() < MUSIC_PHASES[phase].bellChance) {
    const scale = MUSIC.bellScale;
    playBell(hz(scale[Math.floor(Math.random() * scale.length)] ?? scale[0]), now + Math.random() * STEP_SECONDS);
  }
}

function playChord(notes: readonly number[], t: number): void {
  if (!music || !graph) return;
  const { ctx } = graph;
  const end = t + MUSIC.chordSeconds + MUSIC.padFade;
  const peak = MUSIC.padVolume / notes.length;
  for (const semi of notes) {
    for (const detune of [-MUSIC.padDetuneCents, MUSIC.padDetuneCents]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = hz(semi);
      osc.detune.value = detune;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(peak, t + MUSIC.padFade);
      gain.gain.setValueAtTime(peak, end - MUSIC.padFade);
      gain.gain.linearRampToValueAtTime(0, end);
      osc.connect(gain).connect(music.padFilter);
      osc.start(t);
      osc.stop(end + 0.1);
    }
  }
  // Later phases: a soft shimmer an octave above the top notes, and a bass under the lowest.
  const { shimmer, bass } = MUSIC_PHASES[phase];
  const sorted = [...notes].sort((a, b) => a - b);
  const layers: [number, OscillatorType, number][] = [];
  if (shimmer > 0) for (const semi of sorted.slice(-2)) layers.push([semi + 12, 'triangle', shimmer / 2]);
  if (bass > 0 && sorted[0] !== undefined) layers.push([sorted[0] - 12, 'sine', bass]);
  for (const [semi, wave, vol] of layers) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.value = hz(semi);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + MUSIC.padFade);
    gain.gain.setValueAtTime(vol, end - MUSIC.padFade);
    gain.gain.linearRampToValueAtTime(0, end);
    osc.connect(gain).connect(music.fade);
    osc.start(t);
    osc.stop(end + 0.1);
  }
}

function playBell(freq: number, t: number): void {
  if (!music || !graph) return;
  const { ctx } = graph;
  // A sine with a quiet partial a bit above the octave gives a glassy bell.
  for (const [mult, vol] of [[1, 1], [2.76, 0.18]] as const) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq * mult;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(MUSIC.bellVolume * vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + MUSIC.bellSeconds / mult);
    osc.connect(gain).connect(music.bells);
    osc.start(t);
    osc.stop(t + MUSIC.bellSeconds + 0.1);
  }
}

/** Night makes the pad darker and softer; it glides there slowly. Cheap to call every tick. */
export function setMusicMood(isNight: boolean): void {
  if (isNight === night) return;
  night = isNight;
  glideBrightness();
}

/** The music grows with the colony: call with the current phase (cheap to call every tick). */
export function setMusicPhase(next: number): void {
  const p = Math.min(6, Math.max(1, Math.round(next))) as keyof typeof MUSIC_PHASES;
  if (p === phase) return;
  phase = p;
  // The new layers come in with the next chord; the brightness glides there now.
  glideBrightness();
}

function glideBrightness(): void {
  if (!music || !graph) return;
  const p = music.padFilter.frequency;
  const t = graph.ctx.currentTime;
  p.cancelScheduledValues(t);
  p.setValueAtTime(p.value, t);
  p.linearRampToValueAtTime(padCutoff(), t + MUSIC.moodGlideSeconds);
}

/**
 * Alarm beeps and a robot voice saying "Autoclicker detected" (Marius, 09.12). The voice is the
 * browser's speech engine at a low pitch (no audio file). It can NOT be muted (Marius, 09.12): it
 * plays at full volume even with sound effects off. Skipped where the browser has no speech engine.
 */
export function playAutoclickAlarm(): void {
  playSfx('autoclickAlarm', 1, true);
  const speech = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  if (!speech || typeof SpeechSynthesisUtterance === 'undefined') return;
  setTimeout(() => {
    try {
      speech.cancel();
      const u = new SpeechSynthesisUtterance(ROBOT_VOICE.text);
      const voice = speech.getVoices().find((v) => v.lang.startsWith(ROBOT_VOICE.lang));
      if (voice) u.voice = voice;
      u.lang = voice?.lang ?? 'en-US';
      u.pitch = ROBOT_VOICE.pitch;
      u.rate = ROBOT_VOICE.rate;
      u.volume = 1;
      speech.speak(u);
    } catch {
      /* no voice: the beeps are enough */
    }
  }, ROBOT_VOICE.delaySeconds * 1000);
}
