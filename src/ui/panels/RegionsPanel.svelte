<script lang="ts">
  import Modal from './Modal.svelte';
  import { act, g } from '../game.svelte';
  import { BALANCE, REGIONS } from '../../data';
  import { BASE_SITES } from '../../data';
  import { canFoundBase, canLaunchRover, expeditionSeconds, extraSitesUnlocked, foundBase, freeSite, isRoverBusy, isTechDone, launchRover, missingResources, siteName, sitesFound, siteToScout } from '../../core';
  import { clock, costText, depositsText, notEnoughText } from '../format';

  let s = $derived(g.s);
  let roverReady = $derived(isTechDone(s, 'roverNavigation'));
</script>

<Modal title="Regions">
  <p class="hint">
    New bases can only be founded in regions explored by Rover. Far regions take longer to reach but have bigger deposits.
    Rover: {costText(BALANCE.rover.cost)} per expedition.
    New Base Kit: {costText(BALANCE.newBaseKit.cost)}.
    Every region has {BASE_SITES.perRegion} base sites.
    {extraSitesUnlocked(s) ? 'Send the Rover back to a region to scout its next site.' : `More sites open once you have bases in ${BASE_SITES.unlockAfterRegions} regions besides your landing site.`}
  </p>
  {#if s.rover.targetRegion}
    <p class="busy">Rover is {s.exploredRegions.includes(s.rover.targetRegion) ? 'scouting a site in' : 'exploring'} {REGIONS.find((r) => r.id === s.rover.targetRegion)?.name} · {clock(s.rover.remaining)} left</p>
  {:else if s.rover.surveyBaseId}
    <p class="busy">Rover is surveying near {s.bases.find((b) => b.id === s.rover.surveyBaseId)?.name} · {clock(s.rover.remaining)} left</p>
  {/if}
  <table>
    <tbody>
      {#each REGIONS as r}
        {@const explored = s.exploredRegions.includes(r.id)}
        {@const here = s.bases.filter((b) => b.regionId === r.id)}
        {@const free = freeSite(s, r.id)}
        <tr>
          <td><strong>{r.name}</strong><br /><small>{explored ? r.description : 'Unexplored'}</small>
            {#if explored}<br /><small>Sites {sitesFound(s, r.id)}/{BASE_SITES.perRegion}{here.length ? ' · ' + here.map((b) => b.name).join(', ') : ''}</small>{/if}</td>
          <td><small>{explored ? depositsText(r.deposits) : `? · ${clock(expeditionSeconds(s, r.id))} trip`}</small></td>
          <td class="act">
            {#if explored && free !== null}
              {@const missing = missingResources(s, BALANCE.newBaseKit.cost)}
              <button disabled={!canFoundBase(s, r.id)} onclick={() => act((st) => foundBase(st, r.id))}>Found base ({siteName(r.id, free)})</button>
              {#if missing.length}<br /><small class="not-enough">{notEnoughText(missing)}</small>{/if}
            {:else if explored && siteToScout(s, r.id)}
              <button disabled={!canLaunchRover(s, r.id)} onclick={() => act((st) => launchRover(st, r.id))}>Scout {siteName(r.id, sitesFound(s, r.id))}</button>
            {:else if explored}
              <span class="ok">{here.length ? 'All found sites in use' : ''}</span>
            {:else}
              {@const missing = missingResources(s, BALANCE.rover.cost)}
              <button disabled={!roverReady || !canLaunchRover(s, r.id)} onclick={() => act((st) => launchRover(st, r.id))}>
                {roverReady ? 'Send Rover' : 'Needs Rover Navigation'}
              </button>
              {#if roverReady && !isRoverBusy(s) && missing.length}<br /><small class="not-enough">{notEnoughText(missing)}</small>{/if}
            {/if}
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
</Modal>

<style>
  .hint, small { color: var(--muted); }
  .busy { color: var(--gold); }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 6px 4px; border-bottom: 1px dashed var(--line); vertical-align: top; }
  .act { text-align: right; }
  .ok { color: var(--teal); }
  .not-enough { color: var(--red); }
  button { background: var(--btn); color: var(--text); border: 1px solid var(--line); border-radius: 3px; padding: 4px 10px; font: inherit; font-size: 12px; cursor: pointer; }
  button:hover:not(:disabled) { border-color: var(--teal); }
  button:disabled { opacity: 0.45; cursor: default; }
</style>
