<script lang="ts">
  import { act, g, showDash } from '../game.svelte';
  import { REGIONS, RESOURCES, type ResourceId } from '../../data';
  import { amountTotal, bedsAt, domeCapacity, storageCap, totalBeds, travelTo } from '../../core';
  import { num, rate, shownRate } from '../format';

  /** Orbit view: the whole colony at a glance. Terraforming meters move in here in phase 5. */
  let s = $derived(g.s);
  let t = $derived(g.t);
  const KEY: ResourceId[] = ['oxygen', 'water', 'food', 'regolith', 'spool', 'glass', 'iron', 'aluminium'];
</script>

<section class="dash">
  <div class="eyebrow">Orbit · planet overview</div>
  <h2>Mars</h2>
  <div class="sub">Phase {s.phase} · {s.colonists} colonists / {totalBeds(s)} beds · {s.exploredRegions.length} of {REGIONS.length} regions explored</div>

  <div class="grid">
    {#each KEY as id}
      <div class="stat">
        <span class="label">{RESOURCES[id].name}</span>
        <span class="value">{num(amountTotal(s, id))} {RESOURCES[id].unit}</span>
        <span class="rate" class:neg={shownRate(t?.rates[id] ?? 0, amountTotal(s, id), storageCap(s, id, undefined)) < 0}>{rate(shownRate(t?.rates[id] ?? 0, amountTotal(s, id), storageCap(s, id, undefined)))}</span>
      </div>
    {/each}
  </div>

  <table>
    <thead><tr><th>Base</th><th>Region</th><th>Beds</th><th>Power</th><th></th></tr></thead>
    <tbody>
      {#each s.bases as b}
        {@const p = t?.power[b.id]}
        <tr>
          <td><strong>{b.name}</strong>{b.id === s.currentBaseId ? ' ★' : ''}</td>
          <td>{REGIONS.find((r) => r.id === b.regionId)?.name}</td>
          <td>{bedsAt(s, b)}/{domeCapacity(s, b)}</td>
          <td class:neg={p?.brownout}>{num((p?.generationKw ?? 0) - (p?.requestedKw ?? 0))} kW{p?.brownout ? ' ⚠' : ''}</td>
          <td><button onclick={() => { act((st) => travelTo(st, b.id)); showDash('base'); }}>Go</button></td>
        </tr>
      {/each}
    </tbody>
  </table>
  <p class="later">Terraforming: atmosphere, temperature and water meters open in phase 5.</p>
</section>

<style>
  .dash { padding: 14px 16px; overflow-y: auto; background: var(--panel-glass); border: 1px solid var(--line); border-radius: 6px; backdrop-filter: blur(6px); }
  .eyebrow { font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--muted); }
  h2 { margin: 0; font-family: var(--font-display); font-size: 18px; letter-spacing: 0.06em; }
  .sub { font-size: 12px; color: var(--muted); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 8px; margin: 12px 0; }
  .stat { display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: 4px; padding: 6px 8px; background: var(--card); }
  .label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
  .value { font-size: 14px; font-variant-numeric: tabular-nums; }
  .rate { font-size: 11px; color: var(--teal); font-variant-numeric: tabular-nums; }
  .neg { color: var(--red); }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { text-align: left; font-weight: 400; font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
  td { padding: 4px; border-top: 1px dashed var(--line); }
  button { background: var(--btn); color: var(--text); border: 1px solid var(--line); border-radius: 3px; padding: 2px 8px; font: inherit; font-size: 12px; cursor: pointer; }
  button:hover { border-color: var(--teal); }
  .later { color: var(--muted); font-size: 11px; margin: 10px 0 0; }
</style>
