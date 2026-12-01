<script lang="ts">
  import { ACCIDENTS, BUILDINGS, REGIONS } from '../../data';
  import { REPAIR_COST, repairBuilding } from '../../core';
  import { act, g, highlight, showDash } from '../game.svelte';
  import { clock, costText } from '../format';
  import { travelTo } from '../../core';

  /** Risk per base, the accidents going on now, repairs, and (later) shields. */
  let rows = $derived(
    g.s.bases.map((base) => {
      const region = REGIONS.find((r) => r.id === base.regionId);
      const broken = base.buildings.filter((b) => b.broken);
      const stalled = base.buildings.filter((b) => (b.stalled ?? 0) > 0);
      const p = g.t?.power[base.id];
      const factors: string[] = [];
      if (region?.tags.includes('dusty')) factors.push('Dust storms often');
      if (broken.length) factors.push(`${broken.length} broken`);
      if (stalled.length) factors.push(`${stalled.length} stalled`);
      if (p?.brownout) factors.push('Brownout');
      if (base.buildings.filter((b) => b.type === 'batteryBank').length === 0 && g.s.domeAt !== null) factors.push('No batteries for the night');
      const level = factors.length >= 3 || broken.length > 1 ? 'High' : factors.length ? 'Medium' : 'Low';
      return { base, region, broken, stalled, factors, level };
    }),
  );
  let active = $derived(g.s.accidents.filter((a) => a.warning > 0 || a.remaining > 0));
  const name = (id: string) => ACCIDENTS.find((a) => a.id === id)?.name ?? id;
  const hint = (id: string) => ACCIDENTS.find((a) => a.id === id)?.hint ?? '';

  function goTo(baseId: string, uid?: number) {
    act((s) => travelTo(s, baseId));
    showDash('base');
    if (uid !== undefined) highlight({ uid });
  }
</script>

<h4>Risk per base</h4>
<table>
  <thead><tr><th>Base</th><th>Region</th><th>Risk</th><th>Why</th><th></th></tr></thead>
  <tbody>
    {#each rows as r}
      <tr>
        <td>{r.base.name}</td>
        <td class="dim">{r.region?.name ?? ''}</td>
        <td class={r.level === 'High' ? 'bad' : r.level === 'Medium' ? 'warn' : 'good'}>{r.level}</td>
        <td>{r.factors.join(' · ') || 'Nothing wrong'}</td>
        <td class="n"><button class="btn" onclick={() => goTo(r.base.id)}>Go there</button></td>
      </tr>
    {/each}
  </tbody>
</table>

<div class="grid2">
  <div>
    <h4>Going on now</h4>
    {#each active as a}
      <div class="acc">
        <strong class="bad">{name(a.id)}</strong>
        <span class="dim">{a.warning > 0 ? `hits in ${clock(a.warning)}` : a.remaining > 0 ? `${clock(a.remaining)} left` : ''}</span>
        <div>{a.outcome ?? hint(a.id)}</div>
        {#if a.baseId}<button class="btn" onclick={() => goTo(a.baseId!, a.uid)}>Show me</button>{/if}
      </div>
    {:else}
      <p class="note">No accidents right now.</p>
    {/each}
  </div>
  <div>
    <h4>Repairs</h4>
    {#each rows.flatMap((r) => r.broken.map((b) => ({ base: r.base, b }))) as item}
      <div class="acc">
        <strong>{BUILDINGS[item.b.type].name}</strong> <span class="dim">at {item.base.name}</span>
        <button class="btn" onclick={() => act((s) => repairBuilding(s, item.b.uid))}>Repair ({costText(REPAIR_COST)})</button>
      </div>
    {:else}
      <p class="note">Nothing is broken. Faults repaired this run: {g.s.stats.faultsRepaired}.</p>
    {/each}
    <h4>Shields</h4>
    <p class="note">Dust shields and meteor defence come with later research.</p>
  </div>
</div>

<style>
  .acc { background: var(--card); border: 1px solid var(--line); border-radius: 4px; padding: 6px 10px; margin-bottom: 6px; display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; }
  .acc > div { flex-basis: 100%; color: var(--text-dim); }
</style>
