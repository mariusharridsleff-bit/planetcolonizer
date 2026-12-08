<script lang="ts">
  import Modal from './Modal.svelte';
  import { act, g } from '../game.svelte';
  import { BUILDINGS, TECHS, TECH_IDS, type BuildingId, type TechId } from '../../data';
  import { hasResearchBuilding, hiddenTechCount, isTechAvailable, isTechDone, startResearch } from '../../core';

  /**
   * Research (Marius, 08.12): only what you can research now is shown, so the tree opens one step
   * at a time. Finished research goes in a pile that starts closed.
   */
  let s = $derived(g.s);
  let hasLab = $derived(hasResearchBuilding(s));
  let available = $derived(TECH_IDS.filter((id) => isTechAvailable(s, id) && s.research.active !== id));
  let done = $derived(s.research.done);
  let hidden = $derived(hiddenTechCount(s));
  let showDone = $state(false);

  /** The buildings a technology unlocks, for the "Unlocks" line. */
  const unlocks = (id: TechId) =>
    (Object.keys(BUILDINGS) as BuildingId[]).filter((b) => BUILDINGS[b].unlock.kind === 'research' && (BUILDINGS[b].unlock as { tech: TechId }).tech === id).map((b) => BUILDINGS[b].name);
</script>

{#snippet tech(id: TechId, finished: boolean)}
  {@const t = TECHS[id]}
  {@const opens = unlocks(id)}
  <button class="tech" class:done={finished} disabled={finished || !hasLab || !!s.research.active}
    onclick={() => act((st) => startResearch(st, id))}>
    <strong>{t.name}</strong>
    <small>{t.description}</small>
    {#if opens.length && !opens.every((n) => t.description.includes(n))}<small class="opens">Unlocks {opens.join(', ')}</small>{/if}
    <small class="cost">{finished ? 'Done' : `${t.costRp} RP`}</small>
  </button>
{/snippet}

<Modal title="Research">
  {#if !hasLab}<p class="hint">Your Research Lab is gone. Print a new one to go on researching.</p>{/if}
  {#if s.domeAt === null}<p class="hint">Until the Pressure Dome stands, the Lab can only work out how to print new buildings. One technology at a time.</p>{/if}
  {#if s.research.active}
    {@const t = TECHS[s.research.active]}
    <div class="active">
      Researching <strong>{t.name}</strong> · {Math.floor(s.research.progressRp)} / {t.costRp} RP
      <span class="bar"><span style={`width:${(s.research.progressRp / t.costRp) * 100}%`}></span></span>
    </div>
  {/if}
  {#if available.length}
    <div class="grid">
      {#each available as id (id)}{@render tech(id, false)}{/each}
    </div>
  {:else if !s.research.active}
    <p class="hint">Nothing to research right now.</p>
  {/if}
  {#if hidden > 0}
    <p class="hint more">{hidden} more {hidden === 1 ? 'technology appears' : 'technologies appear'} as you research{s.domeAt === null ? ' and finish the Pressure Dome' : ''}.</p>
  {/if}
  {#if done.length}
    <button class="pile" aria-expanded={showDone} onclick={() => (showDone = !showDone)}>
      <span class="chev">{showDone ? '▾' : '▸'}</span> Completed research ({done.length})
    </button>
    {#if showDone}
      <div class="grid">
        {#each [...done].reverse() as id (id)}{@render tech(id, true)}{/each}
      </div>
    {/if}
  {/if}
</Modal>

<style>
  .hint { color: var(--muted); margin: 0 0 8px; }
  .more { margin-top: 10px; font-size: 12px; }
  .active { margin-bottom: 10px; }
  .bar { display: block; height: 3px; background: var(--line); margin-top: 4px; }
  .bar span { display: block; height: 100%; background: var(--teal); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 6px; }
  .tech { display: flex; flex-direction: column; gap: 2px; text-align: left; background: var(--btn); color: var(--text); border: 1px solid var(--line); border-radius: 4px; padding: 8px 10px; font: inherit; cursor: pointer; }
  .tech:hover:not(:disabled) { border-color: var(--teal); }
  .tech:disabled { opacity: 0.5; cursor: default; }
  .tech.done { opacity: 0.8; border-color: var(--teal); }
  small { font-size: 11px; color: var(--muted); }
  .opens { color: var(--text-dim); }
  .cost { color: var(--gold); }
  .pile { display: flex; gap: 6px; align-items: center; width: 100%; margin: 12px 0 6px; background: none; border: 0; border-top: 1px solid var(--line); padding: 8px 0 0; color: var(--text-dim); font: inherit; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; cursor: pointer; text-align: left; }
  .pile:hover { color: var(--teal); }
  .chev { width: 10px; color: var(--muted); }
</style>
