<script lang="ts">
  import { g, showDash, ui, type Panel } from '../game.svelte';
  import { TECH_IDS } from '../../data';
  import { hasResearchBuilding, isBuildingUnlocked, isResearchOpen, isTechAvailable } from '../../core';
  import { newDashboards } from '../dashboards/seen.svelte';
  import dashIcon from '../../../assets/icons/icon-menu-dashboards.svg?raw';
  import baseIcon from '../../../assets/icons/icon-menu-base.svg?raw';
  import researchIcon from '../../../assets/icons/icon-menu-research.svg?raw';
  import regionsIcon from '../../../assets/icons/icon-menu-regions.svg?raw';
  import historyIcon from '../../../assets/icons/icon-menu-history.svg?raw';
  import settingsIcon from '../../../assets/icons/icon-menu-settings.svg?raw';
  import decorationsIcon from '../../../assets/icons/icon-menu-decorations.svg?raw';

  // Icons are our own SVGs (assets/icons), drawn in currentColor so they follow hover/active colours.
  const items: { id: Panel; label: string; icon: string }[] = [
    { id: 'none', label: 'Base', icon: baseIcon },
    { id: 'dashboards', label: 'Dashboards', icon: dashIcon },
    { id: 'research', label: 'Research', icon: researchIcon },
    // Marius, 08.12: under the Lab, from 15 000 colonists.
    { id: 'decorations', label: 'Decorations', icon: decorationsIcon },
    { id: 'regions', label: 'Regions', icon: regionsIcon },
    { id: 'history', label: 'History', icon: historyIcon },
    { id: 'settings', label: 'Settings', icon: settingsIcon },
  ];

  let fresh = $derived(newDashboards(g.s).length);
  // Marius, 08.12: the Research menu appears with the first Research Lab.
  /** New research to pick while the Lab stands idle. */
  let pickable = $derived(hasResearchBuilding(g.s) && !g.s.research.active ? TECH_IDS.filter((id) => isTechAvailable(g.s, id)).length : 0);
  let shownItems = $derived(items.filter((i) => (i.id !== 'research' || isResearchOpen(g.s)) && (i.id !== 'decorations' || isBuildingUnlocked(g.s, 'canteen'))));

  function open(id: Panel) {
    if (id === 'none') return showDash('base');
    ui.update((u) => ({ ...u, panel: u.panel === id ? 'none' : id }));
  }
</script>

<nav class="side" class:open={$ui.menuOpen}>
  <button class="burger" aria-label="Menu" onclick={() => ui.update((u) => ({ ...u, menuOpen: !u.menuOpen }))}>☰</button>
  {#each shownItems as item (item.id)}
    <button class="item" data-tip={item.id} class:active={$ui.panel === item.id && (item.id !== 'none' || $ui.baseOpen)} onclick={() => open(item.id)} title={item.label} aria-label={item.label}>
      <span class="icon">{@html item.icon}</span>
      {#if item.id === 'dashboards' && fresh > 0}<span class="dot" title={`${fresh} new`}>{fresh}</span>{/if}
      {#if item.id === 'research' && pickable > 0}<span class="dot" title={`${pickable} to research`}>{pickable}</span>{/if}
      {#if $ui.menuOpen}<span>{item.label}</span>{/if}
    </button>
  {/each}
</nav>

<style>
  .side { display: flex; flex-direction: column; gap: 4px; padding: 8px; border-right: 1px solid var(--line); background: var(--panel); width: 48px; transition: width 0.15s; }
  .side.open { width: 150px; }
  button { background: none; border: 1px solid transparent; color: var(--text-dim); text-align: left; padding: 6px; border-radius: 4px; cursor: pointer; display: flex; gap: 10px; align-items: center; font: inherit; }
  button:hover { border-color: var(--line); color: var(--text); }
  .item.active { border-color: var(--teal); color: var(--teal); }
  .burger { font-size: 18px; justify-content: center; }
  .item { position: relative; }
  .dot { position: absolute; top: 1px; left: 22px; min-width: 14px; height: 14px; padding: 0 3px; border-radius: 7px; background: var(--gold); color: var(--bg); font-size: 9px; font-weight: 700; display: grid; place-items: center; }
  .icon { width: 20px; height: 20px; flex: none; display: inline-flex; }
  .icon :global(svg) { width: 20px; height: 20px; }
</style>
