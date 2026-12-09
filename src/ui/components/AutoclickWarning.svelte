<script lang="ts">
  import { CLICK_GUARD } from '../../data';
  import { autoclickWarning } from '../autoclickWarning.svelte';

  /** Big warning when the autoclicker shield catches one (Marius, 09.12): pauses the game until closed. */
  const max = CLICK_GUARD.voidRecordAfter;
  const n = $derived(Math.min(autoclickWarning.count, max));
  let button: HTMLButtonElement | undefined = $state();
  $effect(() => { if (autoclickWarning.open) button?.focus(); });
</script>

{#if autoclickWarning.open}
  <div class="veil" role="alertdialog" aria-modal="true" aria-labelledby="ac-title">
    <div class="card">
      <div class="icon" aria-hidden="true">⚠</div>
      <div class="eyebrow">Warning {n} of {max}</div>
      <h2 id="ac-title">Autoclicker detected</h2>
      <div class="pips" aria-hidden="true">
        {#each Array.from({ length: max }, (_, i) => i) as i (i)}<span class:on={i < n}></span>{/each}
      </div>
      <p class="stakes">
        {#if n >= max}This run's record time no longer counts. History marks it as Not counted.
        {:else}At {max} warnings, this run's record time will not count.{/if}
      </p>
      <button bind:this={button} onclick={() => (autoclickWarning.open = false)}>I understand</button>
      <div class="paused">Game paused</div>
    </div>
  </div>
{/if}

<style>
  .veil { position: fixed; inset: 0; z-index: 90; display: flex; align-items: center; justify-content: center;
    background: rgba(20, 4, 2, 0.6); backdrop-filter: blur(3px) grayscale(0.5); }
  .card { width: 600px; max-width: calc(100vw - 48px); padding: 28px 36px 22px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 10px;
    background: var(--panel-glass); border: 2px solid var(--red); border-radius: 10px; color: var(--text);
    box-shadow: 0 0 0 1px rgba(255, 107, 74, 0.3), 0 16px 60px rgba(0, 0, 0, 0.7), 0 0 60px rgba(255, 107, 74, 0.35);
    animation: drop 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.2) both, shake 0.45s 0.5s ease-in-out both; }
  .icon { width: 84px; height: 84px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 46px; color: var(--red);
    border: 3px solid var(--red); background: rgba(255, 107, 74, 0.12); animation: pulse 1.2s ease-in-out infinite; }
  .eyebrow { font-size: 13px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--red); }
  h2 { margin: 0; font-family: var(--font-display); font-weight: 600; font-size: 32px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--red); }
  .pips { display: flex; gap: 8px; margin: 2px 0 6px; }
  .pips span { width: 34px; height: 8px; border-radius: 4px; border: 1px solid var(--red); }
  .pips span.on { background: var(--red); box-shadow: 0 0 10px rgba(255, 107, 74, 0.6); }
  p { margin: 0; font-size: 15px; line-height: 1.45; }
  .stakes { color: var(--red); font-weight: 600; margin-top: 4px; }
  button { margin-top: 10px; padding: 10px 28px; font: inherit; font-size: 15px; letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer;
    color: var(--text); background: rgba(255, 107, 74, 0.18); border: 1px solid var(--red); border-radius: 6px; }
  button:hover, button:focus-visible { background: rgba(255, 107, 74, 0.32); outline: none; }
  .paused { font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--text-dim); }
  @keyframes drop { from { opacity: 0; transform: translateY(-40px) scale(0.9); } to { opacity: 1; transform: none; } }
  @keyframes shake { 0%, 100% { translate: 0; } 20%, 60% { translate: -8px; } 40%, 80% { translate: 8px; } }
  @keyframes pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(255, 107, 74, 0.5); } 50% { box-shadow: 0 0 0 12px rgba(255, 107, 74, 0); } }
</style>
