<script lang="ts">
  import Modal from './Modal.svelte';
  import { act, g } from '../game.svelte';
  import { BALANCE, REGIONS } from '../../data';
  import { canFoundBase, canLaunchRover, foundBase, isTechDone, launchRover, missingResources } from '../../core';
  import { costText, notEnoughText } from '../format';

  let s = $derived(g.s);
  let roverReady = $derived(isTechDone(s, 'roverNavigation'));
</script>

<Modal title="Regions">
  <p class="hint">
    New bases can only be founded in regions explored by Rover.
    Rover: {costText(BALANCE.rover.cost)}, {BALANCE.rover.tripSeconds} s per trip.
    New Base Kit: {costText(BALANCE.newBaseKit.cost)}.
  </p>
  {#if s.rover.targetRegion}
    <p class="busy">Rover is exploring {REGIONS.find((r) => r.id === s.rover.targetRegion)?.name} · {Math.ceil(s.rover.remaining)} s left</p>
  {/if}
  <table>
    <tbody>
      {#each REGIONS as r}
        {@const explored = s.exploredRegions.includes(r.id)}
        {@const base = s.bases.find((b) => b.regionId === r.id)}
        <tr>
          <td><strong>{r.name}</strong><br /><small>{explored ? r.description : 'Unexplored'}</small></td>
          <td><small>{explored ? r.tags.join(', ') : '?'}</small></td>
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
              {#if roverReady && !s.rover.targetRegion && missing.length}<br /><small class="not-enough">{notEnoughText(missing)}</small>{/if}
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
