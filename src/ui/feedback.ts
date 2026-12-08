/**
 * Click feel: small numbers that pop out of buttons, a shake when something can't be done,
 * and short synthesized sounds (no audio files, so nothing to download).
 */

const SOUND_KEY = 'planetcolonizer.sound';

function readSoundPref(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}

let soundOn = readSoundPref();
let ctx: AudioContext | null = null;

export function isSoundOn(): boolean {
  return soundOn;
}

export function setSound(on: boolean): void {
  soundOn = on;
  try {
    localStorage.setItem(SOUND_KEY, on ? 'on' : 'off');
  } catch {
    /* private mode: keep it for this session only */
  }
}

function tone(freq: number, seconds: number, type: OscillatorType, volume: number, slideTo?: number): void {
  if (!soundOn) return;
  try {
    ctx ??= new AudioContext();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  } catch {
    /* audio not available */
  }
}

export const sfx = {
  /** A dig/scoop click; pitch varies a little so fast clicking does not drone. */
  click: (pitch = 1) => tone(420 * pitch * (0.95 + Math.random() * 0.1), 0.06, 'triangle', 0.06, 300 * pitch),
  build: () => {
    tone(520, 0.08, 'sine', 0.06);
    setTimeout(() => tone(780, 0.12, 'sine', 0.05), 70);
  },
  fail: () => tone(150, 0.16, 'square', 0.035, 110),
  alert: () => tone(880, 0.1, 'sine', 0.04, 660),
  /** The achievement "pling": two bright rising notes. */
  achievement: () => {
    tone(880, 0.5, 'sine', 0.06);
    setTimeout(() => tone(1320, 0.55, 'sine', 0.06), 110);
  },
};

/** Pop a short text (e.g. "+2 kg") up from a point, fading out. */
export function floatText(x: number, y: number, text: string, kind: 'gain' | 'bad' = 'gain'): void {
  const el = document.createElement('div');
  el.className = `float-num float-${kind}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

/** Point to show floating text at: the pointer for mouse clicks, else the element's centre. */
export function eventPoint(e: MouseEvent): { x: number; y: number } {
  if (e.clientX || e.clientY) return { x: e.clientX, y: e.clientY };
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/** Shake an element to say "no". */
export function shake(el: Element | null): void {
  if (!el) return;
  el.classList.remove('shake');
  void (el as HTMLElement).offsetWidth;
  el.classList.add('shake');
}
