<script lang="ts">
  import Modal from './Modal.svelte';
  import { act, g } from '../game.svelte';
  import { BALANCE, REGIONS } from '../../data';
  import { canFoundBase, canLaunchRover, expeditionSeconds, foundBase, isRoverBusy, isTechDone, launchRover, missingResources } from '../../core';
  import { clock, costText, depositsText, notEnoughText } from '../format';

  let s = $derived(g.s);
  let roverReady = $derived(isTechDone(s, 'roverNavigation'));
</script>

<Modal title="Regions">
  <p class="hint">
    New bases can only be founded in regions explored by Rover. Far regions take longer to reach but have bigger deposits.
    Rover: {costText(BALANCE.rover.cost)} per expedition.
    New Base Kit: {costText(BALANCE.newBaseKit.cost)}.
  </p>
  {#if s.rover.targetRegion}
    <p class="busy">Rover is exploring {REGIONS.find((r) => r.id === s.rover.targetRegion)?.name} · {clock(s.rover.remaining)} left</p>
  {:else if s.rover.surveyBaseId}
    <p class="busy">Rover is surveying near {s.bases.find((b) => b.id === s.rover.surveyBaseId)?.name} · {clock(s.rover.remaining)} left</p>
  {/if}
  <table>
    <tbody>
      {#each REGIONS as r}
        {@const explored = s.exploredRegions.includes(r.id)}
        {@const base = s.bases.find((b) => b.regionId === r.id)}
        <tr>
          <td><strong>{r.name}</strong><br /><small>{explored ? r.description : 'Unexplored'}</small></td>
          <td><small>{explored ? depositsText(r.deposits) : `? · ${clock(expeditionSeconds(s, r.id))} trip`}</small></td>
          <td class="act">
            {#if base}
              <span class="ok">{base.name}</span>
            {:else if explored}
              {@const missing = missingResources(s, BALANCE.newBaseKit.cost)}
              <button disabled={!canFoundBase(s, r.id)} onclick={() => act((st) => foundBase(st, r.id))}>Found base</button>
              {#if missing.length}<br /><small class="not-enough">{notEnoughText(missing)}</small>{/if}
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
