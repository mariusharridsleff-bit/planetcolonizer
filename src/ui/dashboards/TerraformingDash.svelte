<script lang="ts">
  import { TERRAFORMING_METERS } from '../../data';

  /**
   * The planet meters (design doc ch. 7). Terraforming arrives in phase 5: until then every meter
   * shows Mars as it is today against the goal.
   */
  const pct = (m: (typeof TERRAFORMING_METERS)[number]) => {
    const start = m.id === 'temperature' ? -63 : 0;
    return Math.max(0, Math.min(100, ((m.now - start) / (m.target - start)) * 100));
  };
</script>

<div class="meters">
  {#each TERRAFORMING_METERS as m}
    <div class="tile">
      <div class="k">{m.name}</div>
      <div class="v">{m.now} <span class="dim">{m.unit}</span></div>
      <div class="bar"><span style={`width:${pct(m)}%`}></span></div>
      <div class="s">Goal {m.target} {m.unit} · {m.description}</div>
    </div>
  {/each}
</div>
<h4>Methods running</h4>
<p class="note">None yet. Greenhouse gas factories, ice comets, mirrors and the magnetic shield come with phase 5. The meters affect each other, and the planet changes colour as they rise.</p>

<style>
  .meters { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .meters .bar { margin: 6px 0 4px; }
</style>
