<script lang="ts">
  import Modal from './Modal.svelte';
  import { act, g } from '../game.svelte';
  import { BALANCE, BUILDING_ART, BUILDINGS, DECORATION_IDS, DECORATIONS_UNLOCK_COLONISTS, type BuildingId } from '../../data';
  import { amenityCoverage, buildBlocker, buildingCost, build, countOnBase, currentBase, missingResources } from '../../core';
  import { costText, notEnoughText, num } from '../format';
  import BuildingArt from '../art/BuildingArt.svelte';

  /**
   * Decorations (Marius, 08.12): more amenities for a big colony, in their own menu under Research.
   * They open at 15 000 colonists and are printed on the base the Commander stands on.
   */
  let s = $derived(g.s);
  let base = $derived(currentBase(s));
  let cover = $derived(amenityCoverage(s));

  function onBuild(id: BuildingId) {
    act((st) => build(st, base.id, id));
  }
</script>

<Modal title="Decorations">
  <p class="hint">
    A colony of {num(DECORATIONS_UNLOCK_COLONISTS)} needs more than beds and air. Each kind lifts morale when it covers everyone, and
    morale makes everyone work harder. They only work with colonists on staff (two each). Printed at {base.name}.
  </p>
  <table>
    <tbody>
      {#each DECORATION_IDS as id (id)}
        {@const def = BUILDINGS[id]}
        {@const cost = buildingCost(s, base, id)}
        {@const missing = missingResources(s, cost, base)}
        {@const blocker = buildBlocker(s, base, id)}
        <tr>
          <td class="art"><BuildingArt art={BUILDING_ART[id]} category="decoration" state="running" label={def.name} still /></td>
          <td>
            <strong>{def.name}</strong> <small class="dim">×{countOnBase(base, id)} here</small><br />
            <small>{def.description}</small><br />
            <small class="dim">Up to +{BALANCE.morale.perAmenity[def.amenity!]} % morale · covers {Math.round(cover[def.amenity!] * 100)} % of the colony now · {def.powerKw} kW</small>
          </td>
          <td class="act">
            <button disabled={blocker !== null} onclick={() => onBuild(id)}>Print ({costText(cost)})</button>
            {#if missing.length}<br /><small class="not-enough">{notEnoughText(missing)}</small>{/if}
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
</Modal>

<style>
  .hint { color: var(--text-dim); margin: 0 0 12px; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 8px 6px; border-top: 1px solid var(--line); vertical-align: top; }
  td.art { width: 96px; }
  td.act { text-align: right; white-space: nowrap; }
  .dim { color: var(--muted); }
  .not-enough { color: var(--red); }
  button { background: var(--btn); color: var(--text); border: 1px solid var(--line); border-radius: 3px; padding: 4px 10px; font: inherit; font-size: 12px; cursor: pointer; }
  button:hover:not(:disabled) { border-color: var(--teal); }
  button:disabled { opacity: 0.45; cursor: default; }
</style>
