<script lang="ts">
  import { showDash, ui, type Panel } from '../game.svelte';

  const items: { id: Panel; label: string }[] = [
    { id: 'none', label: 'Base' },
    { id: 'research', label: 'Research' },
    { id: 'regions', label: 'Regions' },
    { id: 'history', label: 'History' },
    { id: 'settings', label: 'Settings' },
  ];

  function open(id: Panel) {
    if (id === 'none') return showDash('base');
    ui.update((u) => ({ ...u, panel: u.panel === id ? 'none' : id }));
  }
</script>

<nav class="side" class:open={$ui.menuOpen}>
  <button class="burger" aria-label="Menu" onclick={() => ui.update((u) => ({ ...u, menuOpen: !u.menuOpen }))}>☰</button>
  {#each items as item}
    <button class="item" class:active={$ui.panel === item.id && (item.id !== 'none' || $ui.baseOpen)} onclick={() => open(item.id)} title={item.label}>
      <span class="dot"></span>
      {#if $ui.menuOpen}<span>{item.label}</span>{/if}
    </button>
  {/each}
</nav>

<style>
  .side { display: flex; flex-direction: column; gap: 4px; padding: 8px; border-right: 1px solid var(--line); background: var(--panel); width: 44px; transition: width 0.15s; }
  .side.open { width: 150px; }
  button { background: none; border: 1px solid transparent; color: var(--text); text-align: left; padding: 8px; border-radius: 4px; cursor: pointer; display: flex; gap: 10px; align-items: center; font: inherit; }
  button:hover { border-color: var(--line); }
  .item.active { border-color: var(--teal); color: var(--teal); }
  .burger { font-size: 18px; }
  .dot { width: 8px; height: 8px; border: 1px solid currentColor; transform: rotate(45deg); flex: none; }
</style>
