<script lang="ts">
  import { BUILDINGS, REGIONS, REGION_TAG_TEXT, type BuildingId, type ResourceId } from '../../data';
  import { g } from '../game.svelte';
  import { amount } from '../format';
  import { resName } from './util';

  /**
   * Mines and drills per region. Deposits do not run out yet and every mine works at the surface:
   * depth and remaining deposit get real numbers when mining depth arrives (later phases).
   */
  let regions = $derived(
    g.s.exploredRegions
      .map((id) => REGIONS.find((r) => r.id === id)!)
      .filter(Boolean)
      .map((region) => {
        const bases = g.s.bases.filter((b) => b.regionId === region.id);
        const mines = new Map<BuildingId, { n: number; running: number; out: Partial<Record<ResourceId, number>> }>();
        for (const base of bases)
          for (const b of base.buildings) {
            if (BUILDINGS[b.type].category !== 'mine' || b.status !== 'active') continue;
            const row = mines.get(b.type) ?? { n: 0, running: 0, out: {} };
            row.n++;
            const made = g.t?.output[b.uid];
            if (made && Object.values(made).some((v) => (v ?? 0) > 0)) row.running++;
            for (const [id, v] of Object.entries(made ?? {}) as [ResourceId, number][]) row.out[id] = (row.out[id] ?? 0) + v;
            mines.set(b.type, row);
          }
        return { region, bases, mines: [...mines.entries()] };
      }),
  );
  const risk = (tags: readonly string[]) => (tags.includes('dusty') ? { text: 'High: dust storms', cls: 'bad' } : { text: 'Low', cls: 'good' });
</script>

{#each regions as r (r.region.id)}
  <h4>{r.region.name}</h4>
  <div class="row">
    <div class="facts">
      <div><span class="dim">Bases:</span> {r.bases.length ? r.bases.map((b) => b.name).join(', ') : 'none yet'}</div>
      <div><span class="dim">Deposits:</span> {r.region.tags.filter((t) => t !== 'flat' && t !== 'dusty').map((t) => REGION_TAG_TEXT[t]).join(', ') || 'Regolith only'}</div>
      <div><span class="dim">Risk:</span> <span class={risk(r.region.tags).cls}>{risk(r.region.tags).text}</span></div>
    </div>
    {#if r.mines.length}
      <table>
        <thead><tr><th>Mine</th><th class="n">Running</th><th class="n">Output</th><th class="n">Depth</th><th class="n">Left</th></tr></thead>
        <tbody>
          {#each r.mines as [type, m]}
            <tr>
              <td>{BUILDINGS[type].name}</td>
              <td class="n">{m.running}/{m.n}</td>
              <td class="n good">{(Object.entries(m.out) as [ResourceId, number][]).map(([id, v]) => `${amount(id, v)}/s ${resName(id)}`).join(', ') || '–'}</td>
              <td class="n dim">Surface</td>
              <td class="n dim">Plenty</td>
            </tr>
          {/each}
        </tbody>
      </table>
    {:else}
      <p class="note">No mines here yet.</p>
    {/if}
  </div>
{/each}
<p class="note">Deposits do not run out yet. Deeper mines, deposits that empty and rare materials come in later phases.</p>

<style>
  .row { display: grid; grid-template-columns: 220px 1fr; gap: 14px; align-items: start; }
  .facts { display: flex; flex-direction: column; gap: 3px; font-size: 12px; }
</style>
