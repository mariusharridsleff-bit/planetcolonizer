<script lang="ts">
  import { ui, showDash, type Dash } from '../game.svelte';
  import BaseDashboard from './BaseDashboard.svelte';
  import PlanetDashboard from './PlanetDashboard.svelte';
  import RegionDashboard from './RegionDashboard.svelte';

  /** The floating dashboard. It follows the zoom (orbit → planet, region → region, base → base) unless pinned. */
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
    <button class="close" aria-label="Close" onclick={() => ui.update((u) => ({ ...u, baseOpen: false }))}>×</button>
  </div>
  {#if $ui.dash === 'planet'}<PlanetDashboard />
  {:else if $ui.dash === 'region'}<RegionDashboard />
  {:else}<BaseDashboard />{/if}
</div>

<style>
  .frame { display: flex; flex-direction: column; min-height: 0; }
  .frame > :global(section) { min-height: 0; }
  .bar { display: flex; gap: 2px; align-self: flex-start; }
  button { background: var(--panel-glass); color: var(--muted); border: 1px solid var(--line); border-bottom: none; border-radius: 4px 4px 0 0; padding: 4px 10px; font: inherit; font-size: 11px; letter-spacing: 0.06em; text-transform: uppercase; cursor: pointer; }
  button:hover { color: var(--text); }
  button.active { color: var(--teal); border-color: var(--teal); }
  .pin { margin-left: 8px; }
  .close { font-size: 14px; line-height: 1; }
</style>
