<script lang="ts">
  import { TERRAFORMING_METERS } from '../../data';
  import { meterProgress, terraformProgress } from '../../core';
  import { g, ui } from '../game.svelte';
  import { num } from '../format';

  /**
   * The planet meters (design doc ch. 7). They start at Mars today; terraforming methods (phase 5)
   * raise them, and the 3D planet follows: a bluer sky, water in the craters, green patches.
   */
  const overall = $derived(terraformProgress(g.s));
</script>

<div class="meters">
  {#each TERRAFORMING_METERS as m}
    <div class="tile">
      <div class="k">{m.name}</div>
      <div class="v">{num(g.s.terraform[m.id], 2)} <span class="dim">{m.unit}</span></div>
      <div class="bar"><span style={`width:${meterProgress(g.s, m.id) * 100}%`}></span></div>
      <div class="s">Goal {m.target} {m.unit} · {m.description}</div>
    </div>
  {/each}
</div>
<p class="note">Terraformed: {num(overall * 100, 1)} %. The sky turns blue as the air thickens, water fills the craters first, and green spreads from the shores.</p>
<h4>Methods running</h4>
<p class="note">None yet. Greenhouse gas factories, ice comets, mirrors and the magnetic shield come with phase 5. The meters affect each other, and the planet changes colour as they rise.</p>

{#if $ui.previewLocked}
  <h4>Planet preview (dev)</h4>
  <label class="preview">
    <input
      type="range" min="0" max="100" step="1"
      value={Math.round(($ui.terraformPreview ?? overall) * 100)}
      oninput={(e) => {
        const v = Number((e.currentTarget as HTMLInputElement).value) / 100;
        ui.update((u) => ({ ...u, terraformPreview: v }));
      }}
    />
    <span>{Math.round(($ui.terraformPreview ?? overall) * 100)} %</span>
    <button onclick={() => ui.update((u) => ({ ...u, terraformPreview: null }))}>Reset</button>
  </label>
  <p class="note">Shows the planet as if it were this far terraformed. Only the picture changes, not the game.</p>
{/if}

<style>
  .meters { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .meters .bar { margin: 6px 0 4px; }
  .preview { display: flex; align-items: center; gap: 10px; }
  .preview input { flex: 1; }
</style>
