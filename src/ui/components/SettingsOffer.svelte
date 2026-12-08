<script lang="ts">
  import { g } from '../game.svelte';
  import exodusIcon from '../../../assets/icons/icon-exodus-command.svg?raw';
  import { isScenesOn } from '../prefs';
  import { changedSettings, markOfferSeen, offerSeenFor, resetSettings } from '../settingsReset';

  /**
   * After a rebirth (Marius, 08.12): settings you changed stay changed, but a new run offers once
   * to put them back to normal (hints on, scenes on, sound as at the start).
   */
  let closedFor = $state(-1);
  let changed = $state<string[]>([]);
  let rebirths = $derived(g.s.rebirths);
  $effect(() => {
    if (rebirths > 0 && !offerSeenFor(rebirths)) changed = changedSettings();
  });
  let show = $derived(!(g.s.scenes.queue.length > 0 && isScenesOn()) && rebirths > 0 && closedFor !== rebirths && changed.length > 0 && !offerSeenFor(rebirths));

  function close(reset: boolean) {
    if (reset) resetSettings();
    markOfferSeen(rebirths);
    closedFor = rebirths;
  }
</script>

{#if show}
  <div class="offer" role="status">
    <div class="eyebrow"><span class="icon" aria-hidden="true">{@html exodusIcon}</span>New run</div>
    <p>You changed some settings last run ({changed.join(', ')}). Keep them, or start fresh?</p>
    <div class="row">
      <button class="ok" onclick={() => close(true)}>Return settings to normal</button>
      <button class="off" onclick={() => close(false)}>Keep my settings</button>
    </div>
  </div>
{/if}

<style>
  .offer {
    position: fixed; z-index: 41; left: 64px; bottom: 16px; width: 300px; background: var(--panel); border: 1px solid var(--teal);
    border-radius: 4px; padding: 8px 10px; font-size: 12px; color: var(--text); box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45);
  }
  .icon { display: inline-flex; width: 14px; height: 14px; margin-right: 6px; vertical-align: -3px; }
  .icon :global(svg) { width: 14px; height: 14px; }
  .eyebrow { font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--teal); }
  p { margin: 4px 0 8px; line-height: 1.4; }
  .row { display: flex; gap: 8px; align-items: center; }
  button { font: inherit; font-size: 11px; cursor: pointer; border-radius: 4px; }
  .ok { background: var(--btn); color: var(--text); border: 1px solid var(--line); padding: 3px 10px; }
  .ok:hover { border-color: var(--teal); }
  .off { background: none; border: 0; color: var(--muted); padding: 3px 0; margin-left: auto; }
  .off:hover { color: var(--text); }
</style>
