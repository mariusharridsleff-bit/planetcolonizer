<script lang="ts">
  import { act, g, highlight, showDash, ui } from '../game.svelte';
  import { getAlerts, travelTo, type Alert } from '../../core';
  import { sfx } from '../feedback';

  /** Alerts that point the way: click one to jump to the right dashboard and building. */
  let alerts = $derived(getAlerts(g.s, g.t));
  let seen = new Set<string>();

  // A short sound when a new danger appears.
  $effect(() => {
    for (const a of alerts) {
      if (a.level === 'danger' && !seen.has(a.id)) sfx.alert();
    }
    seen = new Set(alerts.map((a) => a.id));
  });

  function go(a: Alert) {
    const t = a.target;
    if (t.panel === 'log') {
      ui.update((u) => ({ ...u, logFlash: performance.now() }));
      return;
    }
    if (t.panel) {
      ui.update((u) => ({ ...u, panel: t.panel as 'research' | 'regions' }));
      return;
    }
    if (t.baseId && t.baseId !== g.s.currentBaseId) act((s) => travelTo(s, t.baseId!));
    showDash('base');
    if (t.uid !== undefined || t.category) highlight({ uid: t.uid, category: t.category });
  }
</script>

{#if alerts.length}
  <div class="alerts">
    {#each alerts.slice(0, 5) as a (a.id)}
      <button class={`alert ${a.level}`} onclick={() => go(a)}>{a.text} <span class="go">›</span></button>
    {/each}
  </div>
{/if}

<style>
  .alerts { position: absolute; top: 10px; left: 12px; right: 12px; display: flex; flex-wrap: wrap; gap: 6px; z-index: 4; pointer-events: none; }
  .alert { pointer-events: auto; background: var(--panel-glass); backdrop-filter: blur(6px); border: 1px solid var(--line); border-radius: 3px; padding: 5px 10px; font: inherit; font-size: 12px; color: var(--text); cursor: pointer; }
  .alert:hover { border-color: var(--teal); }
  /* Pulses three times when it appears, then stays calm. */
  .danger { border-color: var(--red); color: var(--red); animation: glow 1.6s ease-in-out 3; }
  .warn { border-color: var(--gold-dim); color: var(--gold); }
  .info { color: var(--text-dim); }
  .go { margin-left: 4px; opacity: 0.6; }
  @keyframes glow { 50% { box-shadow: 0 0 10px rgba(255, 107, 74, 0.45); } }
</style>
