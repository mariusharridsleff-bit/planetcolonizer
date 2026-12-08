/**
 * "Return settings to normal" (Marius, 08.12): hints and other switches stay as the player set them,
 * also after a rebirth, but a rebirth offers to put them back to how the game starts.
 */
import { AUDIO_DEFAULTS } from '../data';
import { getMusicVolume, getSfxVolume, isMusicOn, isSoundOn, setMusic, setMusicVolume, setSfxVolume, setSound } from './audio';
import { isBaseSceneOn, isScenesOn, setBaseScene, setScenes } from './prefs';
import { hintPrefs, setHints } from './hints.svelte';

/** The names of the settings that differ from a fresh game (empty when everything is normal). */
export function changedSettings(): string[] {
  const out: string[] = [];
  if (!hintPrefs.on) out.push('hints');
  if (!isScenesOn()) out.push('story scenes');
  if (!isBaseSceneOn()) out.push('base scene');
  if (isMusicOn() !== AUDIO_DEFAULTS.musicOn) out.push('music');
  if (isSoundOn() !== AUDIO_DEFAULTS.sfxOn) out.push('sound effects');
  if (Math.abs(getMusicVolume() - AUDIO_DEFAULTS.musicVolume) > 0.005 || Math.abs(getSfxVolume() - AUDIO_DEFAULTS.sfxVolume) > 0.005) out.push('volume');
  return out;
}

/** Back to how a fresh game starts. Hints already seen stay seen (Settings can show them again). */
export function resetSettings(): void {
  setHints(true);
  setScenes(true);
  setBaseScene(true);
  setMusic(AUDIO_DEFAULTS.musicOn);
  setSound(AUDIO_DEFAULTS.sfxOn);
  setMusicVolume(AUDIO_DEFAULTS.musicVolume);
  setSfxVolume(AUDIO_DEFAULTS.sfxVolume);
}

/** The offer shows once per rebirth; this remembers which rebirth it was last shown for. */
const OFFER_KEY = 'planetcolonizer.settingsOfferRebirth';

export function offerSeenFor(rebirths: number): boolean {
  try {
    return Number(localStorage.getItem(OFFER_KEY) ?? -1) >= rebirths;
  } catch {
    return true;
  }
}

export function markOfferSeen(rebirths: number): void {
  try {
    localStorage.setItem(OFFER_KEY, String(rebirths));
  } catch {
    /* private mode */
  }
}
