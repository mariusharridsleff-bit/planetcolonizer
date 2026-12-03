<script lang="ts">
  import { act, g, showDash, ui } from '../game.svelte';
  import { BALANCE, BUILDINGS, BUILDING_IDS, REGIONS, REGION_TAG_TEXT, type RegionTag } from '../../data';
  import { canFoundBase, canLaunchRover, foundBase, isTechDone, launchRover, missingResources, travelTo } from '../../core';
  import { costText, notEnoughText } from '../format';
  import BuildingArt from '../art/BuildingArt.svelte';
  import { BUILDING_ART, EXTRA_ART } from '../../data';

  /** Region view: what the region under the camera offers, and what you can do there. */
  let s = $derived(g.s);
  let region = $derived(REGIONS.find((r) => r.id === $ui.focusRegion) ?? REGIONS.find((r) => r.id === s.bases[0]?.regionId)!);
  let explored = $derived(s.exploredRegions.includes(region.id));
  let base = $derived(s.bases.find((b) => b.regionId === region.id));

  const TAG_TEXT = REGION_TAG_TEXT;
  /** The Rover drives across the region while it explores (visuals plan, Marius 02.12). */
  let roverHere = $derived(s.rover.targetRegion === region.id && s.rover.remaining > 0);
  let roverAt = $derived(roverHere ? Math.min(1, Math.max(0, 1 - s.rover.remaining / BALANCE.rover.tripSeconds)) : 0);
  let dome = $derived(base?.buildings.find((b) => BUILDINGS[b.type].category === 'project'));
  const special = (tag: RegionTag) => BUILDING_IDS.filter((id) => BUILDINGS[id].requiresRegionTag === tag).map((id) => BUILDINGS[id].name);
</script>

<section class="dash">
  <div class="land" class:fog={!explored && !roverHere} class:night={!(g.t?.day ?? true)}>
    {#if dome}
      <span class="dome"><BuildingArt art={BUILDING_ART[dome.type]} category="project" label={base?.name} /></span>
    {/if}
    {#if roverHere}
      <span class="rover" style={`left:${4 + roverAt * 70}%`}><BuildingArt art={EXTRA_ART.rover} category="equipment" label="Rover exploring" /></span>
    {/if}
    {#if !explored && !roverHere}<span class="unknown">?</span>{/if}
  </div>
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
  .dash { flex: 1 1 auto; min-height: 0; padding: 14px 16px; overflow-y: auto; }
  .land { position: relative; margin: -14px -16px 12px; height: 110px; overflow: hidden; border-bottom: 1px solid var(--line);
    background: linear-gradient(#0b1320, #24140f 70%, #6e2c14 70%, #4f1f0d); }
  .land.night { background: linear-gradient(#03060b, #0d0c12 70%, #3c180b 70%, #2b1108); }
  .land.fog::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(5, 8, 13, 0.2), rgba(5, 8, 13, 0.85)); }
  .rover, .dome { position: absolute; bottom: 0; }
  /* Drawings stand on y=100 of 120, so their bottom sixth goes below the ground line at 70 %. */
  .rover { width: 110px; bottom: calc(30% - 110px * 0.75 * 20 / 120); transition: left 1s linear; }
  .dome { right: 6%; width: 150px; bottom: calc(30% - 150px * 0.75 * 20 / 120); }
  .unknown { position: absolute; right: 12%; top: 26%; font-family: var(--font-display); font-size: 28px; color: var(--muted); z-index: 1; }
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
