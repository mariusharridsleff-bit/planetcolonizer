/**
 * Keyboard shortcuts (Marius, 08.12: only these few). Space pauses the colony, 1-9 go to a base
 * (and fly the camera there).
 * Ignored while typing in a field or with Ctrl/Alt/Meta held, so browser shortcuts still work.
 */
import { markActive, travelTo } from '../core';
import { act, g, showDash, togglePause, ui } from './game.svelte';

function typing(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}

export function onShortcut(e: KeyboardEvent): void {
  if (e.ctrlKey || e.altKey || e.metaKey || typing(e.target)) return;
  if (e.code === 'Space') {
    e.preventDefault();
    if (e.repeat) return;
    togglePause();
    act((s) => markActive(s));
    return;
  }
  const digit = /^Digit([1-9])$/.exec(e.code);
  if (digit) {
    const base = g.s.bases[Number(digit[1]) - 1];
    if (!base) return;
    e.preventDefault();
    act((s) => travelTo(s, base.id));
    act((s) => markActive(s));
    showDash('base');
    ui.update((u) => ({ ...u, flyBase: { id: base.id, at: performance.now() } }));
  }
}

export function installShortcuts(): void {
  window.addEventListener('keydown', onShortcut);
}
