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

/** Planet / detail view split (Marius, 02.12): share of the width that goes to the planet. */
export const LAYOUT = { defaultSplit: 0.45, minSplit: 0.25, maxSplit: 0.75, bigDetailSplit: 0.28 } as const;
const SPLIT_KEY = 'planetcolonizer.split';

export function getSplit(): number {
  try {
    const v = Number(localStorage.getItem(SPLIT_KEY));
    if (v >= LAYOUT.minSplit && v <= LAYOUT.maxSplit) return v;
  } catch {
    /* no storage */
  }
  return LAYOUT.defaultSplit;
}

export function setSplit(v: number): void {
  try {
    localStorage.setItem(SPLIT_KEY, String(v));
  } catch {
    /* private mode: keep it for this session only */
  }
}

/** The base scene above the building list can be folded away (Marius, 02.12). */
const BASE_SCENE_KEY = 'planetcolonizer.baseScene';
let baseSceneOn = read(BASE_SCENE_KEY);

export function isBaseSceneOn(): boolean {
  return baseSceneOn;
}

export function setBaseScene(on: boolean): void {
  baseSceneOn = on;
  try {
    localStorage.setItem(BASE_SCENE_KEY, on ? 'on' : 'off');
  } catch {
    /* private mode */
  }
}
