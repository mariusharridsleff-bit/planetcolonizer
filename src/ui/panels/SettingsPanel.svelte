<script lang="ts">
  import Modal from './Modal.svelte';
  import { getState, replaceState, resetGame } from '../game.svelte';
  import { exportSave, importSave, saveToStorage } from '../../core';
  import { isSoundOn, setSound, sfx } from '../feedback';
  import { isScenesOn, setScenes } from '../prefs';

  let sound = $state(isSoundOn());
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
    {#if confirmReset}
      <button class="danger" onclick={() => { resetGame(); confirmReset = false; message = 'New run started.'; }}>Yes, wipe everything</button>
      <button onclick={() => (confirmReset = false)}>Cancel</button>
    {:else}
      <button class="danger" onclick={() => (confirmReset = true)}>Hard reset</button>
    {/if}
  </div>
  <label class="toggle">
    <input type="checkbox" bind:checked={sound} onchange={() => { setSound(sound); if (sound) sfx.click(); }} />
    Sound effects
  </label>
  <label class="toggle">
    <input type="checkbox" bind:checked={scenes} onchange={() => setScenes(scenes)} />
    Story scenes at big moments
  </label>
  <textarea bind:value={text} rows="5" placeholder="Paste an exported save here"></textarea>
  {#if message}<p class="msg">{message}</p>{/if}
  <p class="hint">The game autosaves every 15 seconds in this browser. Nothing runs while the tab is closed, but the run clock keeps counting.</p>
</Modal>

<style>
  .row { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 8px; }
  button { background: var(--btn); color: var(--text); border: 1px solid var(--line); border-radius: 3px; padding: 5px 10px; font: inherit; font-size: 12px; cursor: pointer; }
  button:hover:not(:disabled) { border-color: var(--teal); }
  button:disabled { opacity: 0.45; }
  .danger { border-color: var(--red); color: var(--red); }
  textarea { width: 100%; box-sizing: border-box; background: var(--card); color: var(--text); border: 1px solid var(--line); border-radius: 3px; font-family: var(--font-mono); font-size: 11px; padding: 6px; }
  .msg { color: var(--teal); }
  .toggle { display: flex; gap: 8px; align-items: center; margin: 4px 0 10px; font-size: 13px; cursor: pointer; }
  .hint { color: var(--muted); font-size: 12px; }
</style>
