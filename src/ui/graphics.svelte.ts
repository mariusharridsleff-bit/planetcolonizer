/**
 * Low graphics (Marius, 08.12): for weak PCs. The planet is drawn at a lower resolution and
 * frame rate, and the animated building drawings stand still. Off by default; when the screen
 * runs slowly for a while the game suggests it once, but it never switches it on by itself.
 */
const KEY = 'planetcolonizer.lowGraphics';
const DISMISS_KEY = 'planetcolonizer.lowGraphicsHint';

function read(key: string): boolean {
  try {
    return localStorage.getItem(key) === 'on';
  } catch {
    return false;
  }
}

function write(key: string, on: boolean) {
  try {
    localStorage.setItem(key, on ? 'on' : 'off');
  } catch {
    /* private mode: keep it for this session only */
  }
}

export const graphics = $state({ low: read(KEY), hintDismissed: read(DISMISS_KEY) });

function applyClass() {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('low-graphics', graphics.low);
}
applyClass();

export function setLowGraphics(on: boolean): void {
  graphics.low = on;
  write(KEY, on);
  applyClass();
}

/** "No thanks" on the suggestion: do not ask again in this browser. */
export function dismissLowGraphicsHint(): void {
  graphics.hintDismissed = true;
  write(DISMISS_KEY, true);
}
