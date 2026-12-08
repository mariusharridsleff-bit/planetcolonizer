/** Per-browser tutorial hint settings (not part of the save). */
function read(key: string): boolean {
  try {
    return localStorage.getItem(key) !== 'off';
  } catch {
    return true;
  }
}

/** Tutorial hints (Marius, 08.12): on by default, easy to turn off; the seen ones are remembered. */
const HINTS_KEY = 'planetcolonizer.hints';
const HINTS_SEEN_KEY = 'planetcolonizer.hintsSeen';
export const hintPrefs = $state<{ on: boolean; seen: string[] }>({ on: read(HINTS_KEY), seen: readList(HINTS_SEEN_KEY) });

function readList(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function setHints(on: boolean): void {
  hintPrefs.on = on;
  try {
    localStorage.setItem(HINTS_KEY, on ? 'on' : 'off');
  } catch {
    /* private mode */
  }
}

export function markHintSeen(id: string): void {
  if (hintPrefs.seen.includes(id)) return;
  hintPrefs.seen = [...hintPrefs.seen, id];
  try {
    localStorage.setItem(HINTS_SEEN_KEY, JSON.stringify(hintPrefs.seen));
  } catch {
    /* private mode */
  }
}

/** "Show hints again" in Settings: forget the seen ones and switch them on. */
export function resetHints(): void {
  hintPrefs.seen = [];
  try {
    localStorage.removeItem(HINTS_SEEN_KEY);
  } catch {
    /* private mode */
  }
  setHints(true);
}
