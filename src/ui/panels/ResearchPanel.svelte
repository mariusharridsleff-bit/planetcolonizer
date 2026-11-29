<script lang="ts">
  import Modal from './Modal.svelte';
  import { act, g } from '../game.svelte';
  import { TECHS, TECH_IDS } from '../../data';
  import { hasBuilding, isTechAvailable, isTechDone, startResearch } from '../../core';

  let s = $derived(g.s);
  let hasLab = $derived(s.bases.some((b) => hasBuilding(b, 'researchLab')));
</script>

<Modal title="Research">
  {#if !hasLab}<p class="hint">Print a Research Lab to start researching. One technology at a time.</p>{/if}
  {#if s.research.active}
    {@const t = TECHS[s.research.active]}
    <div class="active">
      Researching <strong>{t.name}</strong> · {Math.floor(s.research.progressRp)} / {t.costRp} RP
      <span class="bar"><span style={`width:${(s.research.progressRp / t.costRp) * 100}%`}></span></span>
    </div>
  {/if}
  <div class="grid">
    {#each TECH_IDS as id}
      {@const t = TECHS[id]}
      {@const done = isTechDone(s, id)}
      <button class="tech" class:done disabled={done || !hasLab || !!s.research.active || !isTechAvailable(s, id)}
        onclick={() => act((st) => startResearch(st, id))}>
        <strong>{t.name}</strong>
        <small>{t.description}</small>
        <small class="cost">{done ? 'Done' : `${t.costRp} RP`}{t.requires.length ? ` · needs ${t.requires.map((r) => TECHS[r].name).join(', ')}` : ''}</small>
      </button>
    {/each}
  </div>
</Modal>

<style>
  .hint { color: var(--muted); }
  .active { margin-bottom: 10px; }
  .bar { display: block; height: 3px; background: var(--line); margin-top: 4px; }
  .bar span { display: block; height: 100%; background: var(--teal); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 6px; }
  .tech { display: flex; flex-direction: column; gap: 2px; text-align: left; background: var(--btn); color: var(--text); border: 1px solid var(--line); border-radius: 4px; padding: 8px 10px; font: inherit; cursor: pointer; }
  .tech:hover:not(:disabled) { border-color: var(--teal); }
  .tech:disabled { opacity: 0.5; cursor: default; }
  .tech.done { opacity: 0.8; border-color: var(--teal); }
  small { font-size: 11px; color: var(--muted); }
  .cost { color: var(--gold); }
</style>
