<script lang="ts">
  import { BUILDINGS, type BuildingId, type ResourceId } from '../../data';
  import { printSlots } from '../../core';
  import { g } from '../game.svelte';
  import { amount, clock } from '../format';
  import { resName } from './util';

  /** Every production chain (buildings with inputs), bottlenecks in red, and the print queue. */
  let pickId = $state<string | null>(null);
  let base = $derived(g.s.bases.find((b) => b.id === pickId) ?? g.s.bases.find((b) => b.id === g.s.currentBaseId) ?? g.s.bases[0]!);

  let chains = $derived.by(() => {
    const m = new Map<BuildingId, { n: number; running: number; starved: number; full: number; off: number; out: Partial<Record<ResourceId, number>> }>();
    for (const b of base.buildings) {
      const def = BUILDINGS[b.type];
      if (!def.inputs || !def.outputs || b.status !== 'active') continue;
      const row = m.get(b.type) ?? { n: 0, running: 0, starved: 0, full: 0, off: 0, out: {} };
      row.n++;
      const run = g.t?.runs[b.uid];
      if (!b.enabled || !b.powered || b.broken) row.off++;
      else if (run === 'starved') row.starved++;
      else if (run === 'full') row.full++;
      else row.running++;
      for (const [id, v] of Object.entries(g.t?.output[b.uid] ?? {}) as [ResourceId, number][]) row.out[id] = (row.out[id] ?? 0) + v;
      m.set(b.type, row);
    }
    return [...m.entries()];
  });
  let queue = $derived(base.buildings.filter((b) => b.status === 'printing' || b.status === 'upgrading'));
  let slots = $derived(printSlots(g.s, base));
  const io = (r: Partial<Record<ResourceId, number>>) => (Object.keys(r) as ResourceId[]).map(resName).join(' + ');
</script>

{#if g.s.bases.length > 1}
  <div class="chips">
    {#each g.s.bases as b}<button class:on={b.id === base.id} onclick={() => (pickId = b.id)}>{b.name}</button>{/each}
  </div>
{/if}

<h4>Production chains · {base.name}</h4>
<table>
  <thead><tr><th>Factory</th><th>Chain</th><th class="n">Running</th><th>Status</th><th class="n">Making now</th></tr></thead>
  <tbody>
    {#each chains as [type, c]}
      {@const def = BUILDINGS[type]}
      <tr class:starved={c.starved > 0}>
        <td>{def.name} <span class="dim">×{c.n}</span></td>
        <td class="dim">{io(def.inputs ?? {})} → {io(def.outputs ?? {})}</td>
        <td class="n">{c.running}/{c.n}</td>
        <td>
          {#if c.starved}<span class="bad">Short of {io(def.inputs ?? {})} ({c.starved})</span>
          {:else if c.full}<span class="warn">Output full ({c.full})</span>
          {:else if c.off}<span class="dim">Off or no power ({c.off})</span>
          {:else}<span class="good">Running</span>{/if}
        </td>
        <td class="n">{(Object.entries(c.out) as [ResourceId, number][]).map(([id, v]) => `${amount(id, v)}/s`).join(', ') || '–'}</td>
      </tr>
    {:else}
      <tr><td colspan="5" class="dim">No factories on this base yet.</td></tr>
    {/each}
  </tbody>
</table>
<p class="note">Red = a bottleneck: the factory waits for its input. Build more of what feeds it, or fewer of it.</p>

<h4>Print queue · {queue.length} job{queue.length === 1 ? '' : 's'}, {slots} printer slot{slots === 1 ? '' : 's'}</h4>
<table>
  <tbody>
    {#each queue as b}
      {@const target = BUILDINGS[b.upgradeTo ?? b.type]}
      <tr>
        <td>{b.status === 'upgrading' ? 'Upgrading to ' : ''}{target.name}</td>
        <td class="n">{clock(b.timer)} left</td>
        <td style="width:140px"><div class="bar"><span style={`width:${Math.max(0, 100 - (b.timer / target.printSeconds) * 100)}%`}></span></div></td>
      </tr>
    {:else}
      <tr><td class="dim">The printer is free.</td></tr>
    {/each}
  </tbody>
</table>

<style>
  tr.starved td:first-child { color: var(--red); }
</style>
