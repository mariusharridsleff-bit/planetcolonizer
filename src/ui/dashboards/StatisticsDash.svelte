<script lang="ts">
  import { ACHIEVEMENTS, RESOURCES, type ResourceId } from '../../data';
  import { achievementBonus, recordSeconds } from '../../core';
  import { g } from '../game.svelte';
  import { amount, clock, num, pct } from '../format';
  import LineChart from './LineChart.svelte';
  import { knownResources } from './colony';
  import { resName } from './util';

  /**
   * Graphs over the whole run. Each view keeps one unit on its one axis: measures of different
   * scale get their own view instead of a second axis.
   */
  interface View { id: string; name: string; series: { key: string; name: string; color: string }[]; format: (v: number) => string; resource?: ResourceId }

  let views = $derived<View[]>([
    { id: 'colonists', name: 'Colonists', series: [{ key: 'colonists', name: 'Colonists', color: 'var(--cat-housing)' }], format: (v) => num(v, 0) },
    { id: 'morale', name: 'Morale', series: [{ key: 'morale', name: 'Colony', color: 'var(--teal)' }, { key: 'earth', name: 'Earth habitability', color: 'var(--gold)' }], format: (v) => `${Math.round(v)} %` },
    { id: 'power', name: 'Power', series: [{ key: 'powerGen', name: 'Made', color: 'var(--cat-power)' }, { key: 'powerUse', name: 'Asked', color: 'var(--cat-research)' }], format: (v) => `${num(v)} kW` },
    { id: 'life', name: 'Life support', series: [{ key: 'oxygen', name: 'Oxygen', color: 'var(--cat-oxygen)' }, { key: 'water', name: 'Water', color: 'var(--cat-water)' }, { key: 'food', name: 'Food', color: 'var(--cat-food)' }], format: (v) => num(v) },
    ...knownResources(g.s, g.made)
      .filter((id) => RESOURCES[id].kind !== 'life')
      .map((id) => ({ id, name: resName(id), resource: id as ResourceId, series: [{ key: id, name: resName(id), color: 'var(--teal)' }], format: (v: number) => amount(id as ResourceId, v) })),
  ]);
  let pick = $state('colonists');
  /** Resource views: what is in store, or how fast it is made (Marius, 08.12). */
  let mode = $state<'stock' | 'made'>('made');
  let view = $derived(views.find((v) => v.id === pick) ?? views[0]!);
  let h = $derived(g.s.history);

  /** Made per minute between two points, from the running total. */
  function perMinute(t: number[], total: number[]): number[] {
    return t.map((ti, i) => {
      if (i === 0) return 0;
      const dt = ti - t[i - 1]!;
      return dt > 0 ? Math.max(0, ((total[i] ?? 0) - (total[i - 1] ?? 0)) / dt) * 60 : 0;
    });
  }
  let lines = $derived.by(() => {
    const r = view.resource;
    if (r && mode === 'made') {
      return { series: [{ name: `${resName(r)} made`, color: 'var(--cat-research)', values: perMinute(h.t, h.series[`made:${r}`] ?? []) }], format: (v: number) => `${amount(r, v)}/min` };
    }
    return { series: view.series.map((x) => ({ name: x.name, color: x.color, values: h.series[x.key] ?? [] })), format: view.format };
  });
  let st = $derived(g.s.stats);
  let produced = $derived(
    (Object.entries(st.produced) as [ResourceId, number][]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]),
  );
</script>

<div class="tiles">
  <div class="tile"><div class="k">Run time</div><div class="v">{clock(recordSeconds(g.s, g.now))}</div><div class="s">Phase {g.s.phase}</div></div>
  <div class="tile"><div class="k">Colonists</div><div class="v">{g.s.colonists}</div><div class="s">Peak {st.peakColonists} · arrived {st.colonistsArrived}</div></div>
  <div class="tile"><div class="k">Lost</div><div class="v" class:bad={st.colonistsDied > 0}>{st.colonistsDied}</div><div class="s">colonists died</div></div>
  <div class="tile"><div class="k">Research</div><div class="v">{g.s.research.done.length}</div><div class="s">technologies done</div></div>
  <div class="tile"><div class="k">Achievements</div><div class="v">{g.s.achievements.length}<span class="dim">/{ACHIEVEMENTS.length}</span></div><div class="s">+{pct(achievementBonus(g.s.achievements))} production</div></div>
  <div class="tile"><div class="k">Clicks</div><div class="v">{num(st.clicks, 0)}</div><div class="s">faults repaired {st.faultsRepaired}</div></div>
</div>

<h4>Over time</h4>
<div class="chips">
  {#each views as v}<button class:on={v.id === view.id} onclick={() => (pick = v.id)}>{v.name}</button>{/each}
</div>
{#if view.resource}
  <div class="chips mode">
    <button class:on={mode === 'made'} onclick={() => (mode = 'made')}>Made per minute</button>
    <button class:on={mode === 'stock'} onclick={() => (mode = 'stock')}>In store</button>
  </div>
{/if}
<LineChart x={h.t} series={lines.series} height={170} format={lines.format} />
<p class="note">One point every {clock(h.every)}; older points thin out as the run gets longer.</p>

<h4>Made this run</h4>
<table>
  <tbody>
    {#each produced as [id, n]}
      <tr><td>{resName(id)}</td><td class="n">{amount(id, n)}</td></tr>
    {/each}
  </tbody>
</table>
