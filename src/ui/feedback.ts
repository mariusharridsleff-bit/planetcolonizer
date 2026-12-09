/**
 * Click feel: small numbers that pop out of buttons, a shake when something can't be done,
 * and short synthesized sounds (no audio files, so nothing to download).
 */

import { playAutoclickAlarm, playSfx } from './audio';

export { isSoundOn, setSound } from './audio';

/** Short synthesized sounds (notes in src/data/audio.ts, engine in ./audio.ts). */
export const sfx = {
  /** A dig/scoop click; pitch varies a little so fast clicking does not drone. */
  click: (pitch = 1) => playSfx('click', pitch * (0.95 + Math.random() * 0.1)),
  build: () => playSfx('build'),
  fail: () => playSfx('fail'),
  alert: () => playSfx('alert'),
  /** The achievement "pling": two bright rising notes. */
  achievement: () => playSfx('achievement'),
  toggle: () => playSfx('toggle'),
  /** Alarm beeps and a robot voice: "Autoclicker detected" (Marius, 09.12). */
  autoclicker: () => playAutoclickAlarm(),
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
