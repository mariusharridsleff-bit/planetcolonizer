/** Small per-browser preferences (not part of the save). */
const SCENES_KEY = 'planetcolonizer.scenes';

function read(key: string): boolean {
  try {
    return localStorage.getItem(key) !== 'off';
  } catch {
    return true;
  }
}

let scenesOn = read(SCENES_KEY);

export function isScenesOn(): boolean {
  return scenesOn;
}

export function setScenes(on: boolean): void {
  scenesOn = on;
  try {
    localStorage.setItem(SCENES_KEY, on ? 'on' : 'off');
  } catch {
    /* private mode: keep it for this session only */
  }
}
