<script lang="ts">
  import Modal from './Modal.svelte';
  import { getState, replaceState, resetGame } from '../game.svelte';
  import { exportSave, importSave, saveToStorage } from '../../core';
  import { sfx } from '../feedback';
  import { getMusicVolume, getSfxVolume, isMusicOn, isSoundOn, setMusic, setMusicVolume, setSfxVolume, setSound } from '../audio';
  import { isScenesOn, setScenes } from '../prefs';
  import { hintPrefs, resetHints, setHints } from '../hints.svelte';

  let sound = $state(isSoundOn());
  let musicOn = $state(isMusicOn());
  let sfxVol = $state(Math.round(getSfxVolume() * 100));
  let musicVol = $state(Math.round(getMusicVolume() * 100));
  let scenes = $state(isScenesOn());

  let text = $state('');
  let message = $state('');
  let confirmReset = $state(false);

  function doExport() {
    text = exportSave(getState());
    message = 'Copy this text somewhere safe.';
  }
  function doImport() {
    try {
      replaceState(importSave(text));
      message = 'Save loaded.';
    } catch (e) {
      message = `Could not load: ${(e as Error).message}`;
    }
  }
</script>

<Modal title="Settings">
  <div class="row">
    <button onclick={() => { saveToStorage(getState()); message = 'Saved.'; }}>Save now</button>
    <button onclick={doExport}>Export save</button>
    <button onclick={doImport} disabled={!text.trim()}>Import save</button>
  </div>
  <div class="audio">
    <label class="toggle">
      <input type="checkbox" bind:checked={musicOn} onchange={() => setMusic(musicOn)} />
      Music
    </label>
    <input type="range" min="0" max="100" step="1" bind:value={musicVol} disabled={!musicOn} aria-label="Music volume" oninput={() => setMusicVolume(musicVol / 100)} />
    <span class="pct">{musicVol} %</span>
    <label class="toggle">
      <input type="checkbox" bind:checked={sound} onchange={() => { setSound(sound); if (sound) sfx.toggle(); }} />
      Sound effects
    </label>
    <input type="range" min="0" max="100" step="1" bind:value={sfxVol} disabled={!sound} aria-label="Sound effects volume" oninput={() => setSfxVolume(sfxVol / 100)} onchange={() => sfx.build()} />
    <span class="pct">{sfxVol} %</span>
  </div>
  <label class="toggle">
    <input type="checkbox" bind:checked={scenes} onchange={() => setScenes(scenes)} />
    Story scenes at big moments
  </label>
  <div class="hints-row">
    <label class="toggle">
      <input type="checkbox" checked={hintPrefs.on} onchange={(e) => setHints((e.currentTarget as HTMLInputElement).checked)} />
      Hints for new players
    </label>
    {#if hintPrefs.seen.length}<button class="small" onclick={resetHints}>Show hints again</button>{/if}
  </div>
  <textarea bind:value={text} rows="5" placeholder="Paste an exported save here"></textarea>
  {#if message}<p class="msg">{message}</p>{/if}
  <p class="hint">The game autosaves every 15 seconds in this browser. Nothing runs while the tab is closed, but the run clock keeps counting.</p>
  <div class="reset">
    <button class="reset-btn" onclick={() => (confirmReset = true)}>⚠ Reset game</button>
    <p class="hint">Wipes this run and starts over from the beginning.</p>
  </div>
</Modal>

{#if confirmReset}
  <div class="backdrop" role="presentation" onclick={(e) => { if (e.target === e.currentTarget) confirmReset = false; }}>
    <div class="confirm" role="alertdialog" aria-modal="true" aria-labelledby="reset-title">
      <div class="eyebrow">Warning</div>
      <h2 id="reset-title">Reset the game?</h2>
      <p>You are about to wipe everything: your colonists, bases, buildings, research, history, achievements, rebirth boosts and the run clock. A reset gives no new boost. <strong>All progress will be lost</strong>, and it cannot be undone.</p>
      <p>Want to keep this run? Press Export save first and store the text somewhere safe.</p>
      <div class="row">
        <button class="reset-btn" onclick={resetGame}>Yes, reset everything</button>
        <button onclick={() => (confirmReset = false)}>Cancel</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .hints-row { display: flex; align-items: center; gap: 12px; }
  .small { font-size: 11px; padding: 3px 8px; }
  .row { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 8px; }
  button { background: var(--btn); color: var(--text); border: 1px solid var(--line); border-radius: 3px; padding: 5px 10px; font: inherit; font-size: 12px; cursor: pointer; }
  button:hover:not(:disabled) { border-color: var(--teal); }
  button:disabled { opacity: 0.45; }
  textarea { width: 100%; box-sizing: border-box; background: var(--card); color: var(--text); border: 1px solid var(--line); border-radius: 3px; font-family: var(--font-mono); font-size: 11px; padding: 6px; }
  .msg { color: var(--teal); }
  .audio { display: grid; grid-template-columns: 9.5em 1fr 3.5em; align-items: center; column-gap: 10px; margin-bottom: 4px; }
  .audio .toggle { margin: 4px 0; }
  .audio input[type='range'] { accent-color: var(--teal); }
  .audio input[type='range']:disabled { opacity: 0.4; }
  .pct { font-family: var(--font-mono); font-size: 11px; color: var(--text-dim); text-align: right; }
  .toggle { display: flex; gap: 8px; align-items: center; margin: 4px 0 10px; font-size: 13px; cursor: pointer; }
  .hint { color: var(--muted); font-size: 12px; }
  .reset { border-top: 1px solid var(--line); margin-top: 12px; padding-top: 10px; }
  .reset-btn { background: var(--gold); color: var(--bg); border-color: var(--gold); font-weight: 600; letter-spacing: 0.03em; }
  .reset-btn:hover:not(:disabled) { border-color: var(--text); filter: brightness(1.08); }
  .reset-btn:active { translate: 0 1px; }
  .backdrop { position: fixed; inset: 0; z-index: 60; display: grid; place-items: center; background: rgba(5, 8, 13, 0.7); backdrop-filter: blur(3px); }
  .confirm { width: 440px; background: var(--panel-glass); border: 1px solid var(--gold); border-radius: 6px; padding: 14px 18px 16px; box-shadow: 0 0 40px rgba(242, 193, 78, 0.12); }
  .eyebrow { font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--gold); }
  h2 { margin: 4px 0 8px; font-family: var(--font-display); font-weight: 500; font-size: 20px; letter-spacing: 0.08em; }
  .confirm p { margin: 0 0 8px; color: var(--text-dim); line-height: 1.5; font-size: 13px; }
  .confirm strong { color: var(--gold); }
  .confirm .row { margin: 12px 0 0; }
</style>
