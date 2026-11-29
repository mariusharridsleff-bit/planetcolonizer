<script lang="ts">
  import { act, g, showDash, ui } from '../game.svelte';
  import { BALANCE, BUILDINGS, BUILDING_IDS, REGIONS, type RegionTag } from '../../data';
  import { canFoundBase, canLaunchRover, foundBase, isTechDone, launchRover, missingResources, travelTo } from '../../core';
  import { costText, notEnoughText } from '../format';

  /** Region view: what the region under the camera offers, and what you can do there. */
  let s = $derived(g.s);
  let region = $derived(REGIONS.find((r) => r.id === $ui.focusRegion) ?? REGIONS.find((r) => r.id === s.bases[0]?.regionId)!);
  let explored = $derived(s.exploredRegions.includes(region.id));
  let base = $derived(s.bases.find((b) => b.regionId === region.id));

  const TAG_TEXT: Record<RegionTag, string> = {
    ironRich: 'Iron ore deposits',
    iceRich: 'Buried ice',
    aluminiumRich: 'Bauxite (aluminium ore) deposits',
    flat: 'Flat ground, easy to build',
    dusty: 'Frequent dust storms',
  };
  const special = (tag: RegionTag) => BUILDING_IDS.filter((id) => BUILDINGS[id].requiresRegionTag === tag).map((id) => BUILDINGS[id].name);
</script>

<section class="dash">
  <div class="eyebrow">Region</div>
  <h2>{explored ? region.name : 'Unexplored region'}</h2>
  <div class="sub">{explored ? region.description : 'Send the Rover to find out what is here.'}</div>

  {#if explored}
    <ul class="tags">
      {#each region.tags as tag}
        {@const only = special(tag)}
        <li><strong>{TAG_TEXT[tag]}</strong>{only.length ? ` · only here: ${only.join(', ')}` : ''}</li>
      {/each}
    </ul>
  {/if}

  <div class="actions">
    {#if base}
      <span class="ok">{base.name} is here.</span>
      <button onclick={() => { act((st) => travelTo(st, base.id)); showDash('base'); }}>Go to {base.name}</button>
    {:else if explored}
      {@const missing = missingResources(s, BALANCE.newBaseKit.cost)}
      <button disabled={!canFoundBase(s, region.id) && missing.length === 0} onclick={() => act((st) => foundBase(st, region.id))}>Found a base here</button>
      <small class="cost">New Base Kit: {costText(BALANCE.newBaseKit.cost)}</small>
      {#if missing.length}<small class="not-enough">{notEnoughText(missing)}</small>{/if}
    {:else if !isTechDone(s, 'roverNavigation')}
      <small>Research Rover Navigation to explore.</small>
    {:else if s.rover.targetRegion === region.id}
      <span class="busy">Rover exploring · {Math.ceil(s.rover.remaining)} s left</span>
    {:else}
      {@const missing = missingResources(s, BALANCE.rover.cost)}
      <button disabled={!canLaunchRover(s, region.id) && missing.length === 0} onclick={() => act((st) => launchRover(st, region.id))}>Send Rover</button>
      <small class="cost">{costText(BALANCE.rover.cost)} · {BALANCE.rover.tripSeconds} s</small>
      {#if missing.length}<small class="not-enough">{notEnoughText(missing)}</small>{/if}
    {/if}
  </div>
  <p class="later">Deposits, depth and risk per region open with deeper mining in phase 2–3.</p>
</section>

<style>
  .dash { padding: 14px 16px; overflow-y: auto; background: var(--panel-glass); border: 1px solid var(--line); border-radius: 6px; backdrop-filter: blur(6px); }
  .eyebrow { font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--muted); }
  h2 { margin: 0; font-family: var(--font-display); font-size: 18px; letter-spacing: 0.06em; }
  .sub { font-size: 12px; color: var(--muted); }
  .tags { margin: 10px 0; padding-left: 18px; font-size: 12px; color: var(--text-dim); }
  .actions { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-top: 8px; }
  button { background: var(--btn); color: var(--text); border: 1px solid var(--line); border-radius: 3px; padding: 4px 10px; font: inherit; font-size: 12px; cursor: pointer; }
  button:hover:not(:disabled) { border-color: var(--teal); }
  button:disabled { opacity: 0.45; cursor: default; }
  small { font-size: 11px; color: var(--muted); }
  .cost { color: var(--gold); }
  .not-enough { color: var(--red); }
  .ok { color: var(--teal); font-size: 12px; }
  .busy { color: var(--gold); font-size: 12px; }
  .later { color: var(--muted); font-size: 11px; margin: 10px 0 0; }
</style>
