<script lang="ts">
  import { act, g, showDash, ui } from '../game.svelte';
  import { BALANCE, BUILDINGS, REGIONS, REGION_TAG_TEXT } from '../../data';
  import { BASE_SITES } from '../../data';
  import {
    canFoundBase,
    canLaunchRover,
    expeditionSeconds,
    extraSitesUnlocked,
    foundBase,
    foundedOtherRegions,
    freeSite,
    isRoverBusy,
    isTechDone,
    launchRover,
    missingResources,
    siteName,
    sitesFound,
    siteToScout,
    travelTo,
  } from '../../core';
  import { clock, costText, depositsText, notEnoughText } from '../format';
  import BuildingArt from '../art/BuildingArt.svelte';
  import { BUILDING_ART, EXTRA_ART } from '../../data';

  /** Region view: what the region under the camera offers, and what you can do there. */
  let s = $derived(g.s);
  let region = $derived(REGIONS.find((r) => r.id === $ui.focusRegion) ?? REGIONS.find((r) => r.id === s.bases[0]?.regionId)!);
  let explored = $derived(s.exploredRegions.includes(region.id));
  let bases = $derived(s.bases.filter((b) => b.regionId === region.id));
  let base = $derived(bases[0]);
  let found = $derived(sitesFound(s, region.id));
  let free = $derived(freeSite(s, region.id));

  const TAG_TEXT = REGION_TAG_TEXT;
  /** The Rover drives across the region while it explores (visuals plan, Marius 02.12). */
  let roverHere = $derived(s.rover.targetRegion === region.id && s.rover.remaining > 0);
  let roverAt = $derived(roverHere ? Math.min(1, Math.max(0, 1 - s.rover.remaining / (s.rover.total || 1))) : 0);
  let dome = $derived(base?.buildings.find((b) => BUILDINGS[b.type].category === 'project'));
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
      <li><strong>Deposits:</strong> {depositsText(region.deposits)}</li>
      {#each region.tags as tag}
        <li>{TAG_TEXT[tag]}</li>
      {/each}
    </ul>
    <p class="fact" title="A true fact about the real place on Mars"><strong>Real Mars:</strong> {region.fact}</p>
  {/if}

  {#if explored}
    <div class="sites">
      <strong>Base sites:</strong> {found} of {BASE_SITES.perRegion} found
      {#each bases as b}
        <span class="site">{siteName(region.id, b.site ?? 0)}: <button onclick={() => { act((st) => travelTo(st, b.id)); showDash('base'); }}>Go to {b.name}</button></span>
      {/each}
    </div>
  {/if}

  <div class="actions">
    {#if explored}
      {#if free !== null}
        {@const missing = missingResources(s, BALANCE.newBaseKit.cost)}
        <button disabled={!canFoundBase(s, region.id) && missing.length === 0} onclick={() => act((st) => foundBase(st, region.id))}>Found a base at {siteName(region.id, free)}</button>
        <small class="cost">New Base Kit: {costText(BALANCE.newBaseKit.cost)}</small>
        {#if missing.length}<small class="not-enough">{notEnoughText(missing)}</small>{/if}
      {/if}
      {#if s.rover.targetRegion === region.id}
        <span class="busy">Rover scouting a new site · {clock(s.rover.remaining)} left</span>
      {:else if siteToScout(s, region.id) && free === null}
        {@const missing = missingResources(s, BALANCE.rover.cost)}
        <button disabled={!canLaunchRover(s, region.id) && missing.length === 0} onclick={() => act((st) => launchRover(st, region.id))}>Scout {siteName(region.id, found)}</button>
        <small class="cost">{costText(BALANCE.rover.cost)} · {clock(expeditionSeconds(s, region.id))} trip{isRoverBusy(s) ? ' · Rover is out' : ''}</small>
        {#if missing.length}<small class="not-enough">{notEnoughText(missing)}</small>{/if}
      {:else if found < BASE_SITES.perRegion && !extraSitesUnlocked(s)}
        <small>More sites open once you have bases in {BASE_SITES.unlockAfterRegions} other regions ({foundedOtherRegions(s)}/{BASE_SITES.unlockAfterRegions}).</small>
      {/if}
    {:else if !isTechDone(s, 'roverNavigation')}
      <small>Research Rover Navigation to explore.</small>
    {:else if s.rover.targetRegion === region.id}
      <span class="busy">Rover exploring · {clock(s.rover.remaining)} left</span>
    {:else}
      {@const missing = missingResources(s, BALANCE.rover.cost)}
      <button disabled={!canLaunchRover(s, region.id) && missing.length === 0} onclick={() => act((st) => launchRover(st, region.id))}>Send Rover</button>
      <small class="cost">{costText(BALANCE.rover.cost)} · {clock(expeditionSeconds(s, region.id))} trip{isRoverBusy(s) ? ' · Rover is out' : ''}</small>
      {#if missing.length}<small class="not-enough">{notEnoughText(missing)}</small>{/if}
    {/if}
  </div>
  <p class="later">Far regions take longer to reach, but their deposits are bigger. Mines slow down as a deposit runs thin. Every region has room for {BASE_SITES.perRegion} bases; later sites have bigger deposits.</p>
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
  .sub { font-size: 12px; color: var(--text-dim); }
  .tags { margin: 10px 0; padding-left: 18px; font-size: 12px; color: var(--text-dim); }
  .sites { font-size: 12px; color: var(--text-dim); display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
  .site { color: var(--teal); }
  .actions { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-top: 8px; }
  button { background: var(--btn); color: var(--text); border: 1px solid var(--line); border-radius: 3px; padding: 4px 10px; font: inherit; font-size: 12px; cursor: pointer; }
  button:hover:not(:disabled) { border-color: var(--teal); }
  button:disabled { opacity: 0.45; cursor: default; }
  small { font-size: 11px; color: var(--muted); }
  .cost { color: var(--gold); }
  .not-enough { color: var(--red); }
  .busy { color: var(--gold); font-size: 12px; }
  .later { color: var(--muted); font-size: 11px; margin: 10px 0 0; }
  .fact { margin: 8px 0 0; padding: 6px 10px; border-left: 2px solid var(--teal); font-size: 12px; color: var(--text-dim); }
  .fact strong { color: var(--teal); font-weight: 600; }
</style>
