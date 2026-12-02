<script lang="ts">
  import { ui, showDash, type Dash } from '../game.svelte';
  import BaseDashboard from './BaseDashboard.svelte';
  import PlanetDashboard from './PlanetDashboard.svelte';
  import RegionDashboard from './RegionDashboard.svelte';

  /** The detail view right of the planet. It follows the zoom (orbit → planet, region → region, base → base) unless pinned. */
  const TABS: { id: Dash; label: string }[] = [
    { id: 'planet', label: 'Planet' },
    { id: 'region', label: 'Region' },
    { id: 'base', label: 'Base' },
  ];
</script>

<div class="frame">
  <div class="bar">
    {#each TABS as tab}
      <button class:active={$ui.dash === tab.id} onclick={() => showDash(tab.id)}>{tab.label}</button>
    {/each}
    <button class="pin" class:active={$ui.pinned} title={$ui.pinned ? 'Pinned: stays while you fly around' : 'Follows the zoom level. Click to pin'}
      onclick={() => ui.update((u) => ({ ...u, pinned: !u.pinned }))}>{$ui.pinned ? '📌 Pinned' : 'Pin'}</button>
    <button class="close" aria-label="Hide the detail view" title="Hide the detail view (the Base button in the menu brings it back)" onclick={() => ui.update((u) => ({ ...u, baseOpen: false }))}>×</button>
  </div>
  {#if $ui.dash === 'planet'}<PlanetDashboard />
  {:else if $ui.dash === 'region'}<RegionDashboard />
  {:else}<BaseDashboard />{/if}
</div>

<style>
  .frame { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; }
  .bar { display: flex; align-items: stretch; border-bottom: 1px solid var(--line); flex: 0 0 auto; }
  button { background: none; color: var(--muted); border: 0; border-right: 1px solid var(--line); padding: 8px 14px; font: inherit; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer; }
  button:hover { color: var(--text); }
  button.active { color: var(--teal); box-shadow: inset 0 -2px 0 var(--teal); }
  .pin { margin-left: auto; border-left: 1px solid var(--line); }
  .close { font-size: 15px; line-height: 1; border-right: 0; }
</style>
