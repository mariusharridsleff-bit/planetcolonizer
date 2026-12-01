<script lang="ts">
  import { DASHBOARDS, type DashboardId } from '../../data';
  import { isDashboardUnlocked } from '../../core';
  import { g, ui } from '../game.svelte';
  import { dashSeen, markDashboardSeen } from './seen.svelte';
  import ResourcesDash from './ResourcesDash.svelte';
  import StatisticsDash from './StatisticsDash.svelte';
  import ExtractionDash from './ExtractionDash.svelte';
  import LifeDash from './LifeDash.svelte';
  import EnergyDash from './EnergyDash.svelte';
  import ColonistsDash from './ColonistsDash.svelte';
  import SafetyDash from './SafetyDash.svelte';
  import PrioritiesDash from './PrioritiesDash.svelte';
  import FactoriesDash from './FactoriesDash.svelte';
  import MapDash from './MapDash.svelte';
  import TerraformingDash from './TerraformingDash.svelte';
  import SpaceDash from './SpaceDash.svelte';

  /**
   * The global dashboards (design doc ch. 12): one screen per system, listed on the left.
   * Locked ones are hidden until their phase, except in the developer preview (?dev).
   */
  let open = $derived(DASHBOARDS.filter((d) => isDashboardUnlocked(g.s, d.id)));
  let locked = $derived(DASHBOARDS.filter((d) => !isDashboardUnlocked(g.s, d.id)));
  let tab = $derived<DashboardId>(
    isDashboardUnlocked(g.s, $ui.dashTab) || $ui.previewLocked ? $ui.dashTab : 'resources',
  );
  let def = $derived(DASHBOARDS.find((d) => d.id === tab)!);
  let isLocked = $derived(!isDashboardUnlocked(g.s, tab));

  $effect(() => {
    if (!isLocked) markDashboardSeen(tab);
  });

  function pick(id: DashboardId) {
    ui.update((u) => ({ ...u, dashTab: id }));
  }

  function unlockText(id: DashboardId): string {
    const u = DASHBOARDS.find((d) => d.id === id)!.unlock;
    if (u.building === 'launchPad') return 'Opens when the Launch Pad is built';
    return `Opens in phase ${u.phase}`;
  }
</script>

<section class="dash-panel" aria-label="Dashboards">
  <nav class="tabs">
    <h2>Dashboards</h2>
    {#each open as d}
      <button class:active={tab === d.id} onclick={() => pick(d.id)}>
        {d.name}
        {#if !dashSeen.ids.includes(d.id)}<span class="badge">new</span>{/if}
      </button>
    {/each}
    {#if locked.length > 0}
      <div class="later">{$ui.previewLocked ? 'Later phases (preview)' : `${locked.length} more open later`}</div>
      {#if $ui.previewLocked}
        {#each locked as d}
          <button class="locked" class:active={tab === d.id} onclick={() => pick(d.id)}>{d.name}</button>
        {/each}
      {/if}
    {/if}
  </nav>
  <div class="content">
    <header>
      <div>
        <h3>{def.name}</h3>
        <p>{def.description}</p>
      </div>
      <button class="close" aria-label="Close" onclick={() => ui.update((u) => ({ ...u, panel: 'none' }))}>×</button>
    </header>
    {#if isLocked}<div class="preview">Preview · {unlockText(tab)}</div>{/if}
    <div class="screen">
      {#if tab === 'resources'}<ResourcesDash />
      {:else if tab === 'statistics'}<StatisticsDash />
      {:else if tab === 'extraction'}<ExtractionDash />
      {:else if tab === 'life'}<LifeDash />
      {:else if tab === 'energy'}<EnergyDash />
      {:else if tab === 'colonists'}<ColonistsDash />
      {:else if tab === 'safety'}<SafetyDash />
      {:else if tab === 'priorities'}<PrioritiesDash />
      {:else if tab === 'factories'}<FactoriesDash />
      {:else if tab === 'map'}<MapDash />
      {:else if tab === 'terraforming'}<TerraformingDash />
      {:else if tab === 'space'}<SpaceDash />
      {/if}
    </div>
  </div>
</section>

<style>
  .dash-panel { display: grid; grid-template-columns: 170px 1fr; min-height: 0; height: 100%; background: var(--panel-glass); border: 1px solid var(--line); border-radius: 6px; backdrop-filter: blur(6px); overflow: hidden; }
  .tabs { display: flex; flex-direction: column; gap: 2px; padding: 12px 8px; border-right: 1px solid var(--line); overflow-y: auto; }
  h2 { font-family: var(--font-display); font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; margin: 0 4px 8px; color: var(--gold); }
  .tabs button { background: none; border: 1px solid transparent; color: var(--text-dim); text-align: left; padding: 6px 8px; border-radius: 4px; cursor: pointer; font: inherit; font-size: 12px; display: flex; justify-content: space-between; align-items: center; }
  .tabs button:hover { border-color: var(--line); color: var(--text); }
  .tabs button.active { border-color: var(--teal); color: var(--teal); }
  .tabs button.locked { color: var(--muted); font-style: italic; }
  .badge { font-size: 9px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--gold); border: 1px solid var(--gold-dim); border-radius: 3px; padding: 0 4px; }
  .later { margin: 10px 4px 4px; font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.06em; }
  .content { display: flex; flex-direction: column; min-height: 0; padding: 12px 16px; }
  header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 8px; }
  h3 { margin: 0; font-family: var(--font-display); font-size: 17px; letter-spacing: 0.06em; }
  header p { margin: 2px 0 0; color: var(--muted); font-size: 12px; }
  .close { background: none; border: none; color: var(--text); font-size: 20px; cursor: pointer; }
  .preview { font-size: 11px; color: var(--gold); border: 1px dashed var(--gold-dim); border-radius: 4px; padding: 4px 8px; margin-bottom: 8px; }
  .screen { overflow-y: auto; min-height: 0; flex: 1; font-size: 12px; }

  /* Shared look for the screens inside (tables, stat tiles, section titles). */
  .screen :global(h4) { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--gold); margin: 14px 0 6px; font-weight: 600; }
  .screen :global(h4:first-child) { margin-top: 0; }
  .screen :global(table) { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  .screen :global(th) { text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); font-weight: 500; padding: 4px 6px; border-bottom: 1px solid var(--line); }
  .screen :global(td) { padding: 4px 6px; border-bottom: 1px dashed var(--line); vertical-align: middle; }
  .screen :global(td.n), .screen :global(th.n) { text-align: right; }
  .screen :global(.good) { color: var(--teal); }
  .screen :global(.bad) { color: var(--red); }
  .screen :global(.warn) { color: var(--gold); }
  .screen :global(.dim) { color: var(--muted); }
  .screen :global(.tiles) { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px; margin-bottom: 6px; }
  .screen :global(.tile) { background: var(--card); border: 1px solid var(--line); border-radius: 4px; padding: 8px 10px; }
  .screen :global(.tile .k) { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); }
  .screen :global(.tile .v) { font-size: 18px; font-family: var(--font-mono); margin-top: 2px; }
  .screen :global(.tile .s) { font-size: 11px; color: var(--text-dim); margin-top: 2px; }
  .screen :global(.grid2) { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .screen :global(.key) { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 6px; vertical-align: middle; }
  .screen :global(.bar) { height: 6px; background: var(--line); border-radius: 3px; overflow: hidden; }
  .screen :global(.bar > span) { display: block; height: 100%; background: var(--teal); border-radius: 3px; }
  .screen :global(.note) { color: var(--muted); font-size: 11px; margin: 6px 0; }
  .screen :global(.chips) { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
  .screen :global(.chips button), .screen :global(.btn) { background: var(--btn); border: 1px solid var(--line); color: var(--text-dim); border-radius: 4px; padding: 3px 9px; font: inherit; font-size: 11px; cursor: pointer; }
  .screen :global(.chips button:hover), .screen :global(.btn:hover) { border-color: var(--teal); color: var(--text); }
  .screen :global(.chips button.on) { border-color: var(--teal); color: var(--teal); }
  .screen :global(.btn:disabled) { opacity: 0.45; cursor: default; }
</style>
