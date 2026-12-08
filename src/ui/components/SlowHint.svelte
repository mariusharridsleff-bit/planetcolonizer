<script lang="ts">
  /**
   * Suggests Low graphics when the screen has run slowly for a while (Marius, 08.12: suggest it,
   * never switch it on by itself). Shown at most once per page load, and never again after "No thanks".
   */
  import { onDestroy, onMount } from 'svelte';
  import { LOW_GRAPHICS } from '../../data';
  import { dismissLowGraphicsHint, graphics, setLowGraphics } from '../graphics.svelte';

  let show = $state(false);
  let asked = false;
  let frame = 0;
  let slowFor = 0;
  let last = 0;
  let frames = 0;
  let windowStart = 0;

  function watch(time: number) {
    frame = requestAnimationFrame(watch);
    if (document.hidden) {
      last = 0;
      return;
    }
    if (!last) {
      last = windowStart = time;
      frames = 0;
      return;
    }
    frames++;
    last = time;
    // Measure frames per second over one-second windows.
    if (time - windowStart < 1000) return;
    const fps = (frames * 1000) / (time - windowStart);
    windowStart = time;
    frames = 0;
    slowFor = fps < LOW_GRAPHICS.suggestBelowFps ? slowFor + 1 : 0;
    if (!asked && !graphics.low && !graphics.hintDismissed && slowFor >= LOW_GRAPHICS.suggestAfterSeconds) {
      asked = true;
      show = true;
    }
  }

  onMount(() => {
    frame = requestAnimationFrame(watch);
  });
  onDestroy(() => cancelAnimationFrame(frame));
</script>

{#if show}
  <div class="slow" role="status">
    <strong>The game is running slowly on this PC.</strong>
    <span>Low graphics draws a simpler planet and keeps the building drawings still. You can change it any time in Settings.</span>
    <div class="row">
      <button class="primary" onclick={() => { setLowGraphics(true); show = false; }}>Turn on Low graphics</button>
      <button onclick={() => { dismissLowGraphicsHint(); show = false; }}>No thanks</button>
    </div>
  </div>
{/if}

<style>
  .slow { position: fixed; right: 16px; bottom: 16px; z-index: 55; width: 320px; display: flex; flex-direction: column; gap: 6px; padding: 12px 14px; background: var(--panel-glass); border: 1px solid var(--teal); border-radius: 6px; font-size: 12px; color: var(--text-dim); box-shadow: 0 0 24px rgba(62, 230, 214, 0.15); }
  strong { color: var(--text); font-size: 13px; }
  .row { display: flex; gap: 6px; margin-top: 4px; }
  button { background: var(--btn); color: var(--text); border: 1px solid var(--line); border-radius: 3px; padding: 5px 10px; font: inherit; font-size: 12px; cursor: pointer; }
  button:hover { border-color: var(--teal); }
  .primary { border-color: var(--teal); color: var(--teal); }
</style>
