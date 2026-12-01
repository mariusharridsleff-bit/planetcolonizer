<script lang="ts">
  import { RESOURCES, type ResourceId } from '../../data';
  import { amountTotal } from '../../core';
  import { g } from '../game.svelte';
  import { amount, rate } from '../format';
  import Sparkline from './Sparkline.svelte';
  import { colonyCap, KIND_NAMES, knownResources } from './colony';
  import { resName, timeTo } from './util';

  /** Every material the colony knows: stock and cap, made and used, trend, time to full or empty. */
  let rows = $derived(
    knownResources(g.s, g.made).map((id) => {
      const have = amountTotal(g.s, id);
      const cap = colonyCap(g.s, id);
      const made = g.made[id] ?? 0;
      const used = g.used[id] ?? 0;
      const net = Math.abs(made - used) < 0.0005 ? 0 : made - used;
      return { id, have, cap, made, used, net, eta: timeTo(have, cap, net), trend: (g.s.history.series[id] ?? []).slice(-40) };
    }),
  );
  let groups = $derived(
    (['life', 'raw', 'refined', 'filament', 'tool'] as const)
      .map((kind) => ({ kind, rows: rows.filter((r) => RESOURCES[r.id].kind === kind) }))
      .filter((grp) => grp.rows.length > 0),
  );
  const fmt = (id: ResourceId, n: number) => amount(id, n);
</script>

<table>
  <thead>
    <tr>
      <th>Resource</th>
      <th class="n">Stock</th>
      <th style="width:90px">Of cap</th>
      <th class="n">Made</th>
      <th class="n">Used</th>
      <th class="n">Net</th>
      <th>Trend</th>
      <th>Full / empty</th>
    </tr>
  </thead>
  {#each groups as grp}
    <tbody>
      <tr><th colspan="8" class="group">{KIND_NAMES[grp.kind]}</th></tr>
      {#each grp.rows as r (r.id)}
        <tr>
          <td>{resName(r.id)}</td>
          <td class="n">{fmt(r.id, r.have)} <span class="dim">/ {fmt(r.id, r.cap)}</span></td>
          <td><div class="bar"><span style={`width:${Math.min(100, (r.have / r.cap) * 100)}%`} class:low={RESOURCES[r.id].kind === 'life' && r.have < r.cap * 0.1}></span></div></td>
          <td class="n good">{r.made > 0.0005 ? rate(r.made).replace('+', '') : '–'}</td>
          <td class="n">{r.used > 0.0005 ? rate(r.used).replace('+', '') : '–'}</td>
          <td class="n" class:good={r.net > 0} class:bad={r.net < 0}>{rate(r.net)}</td>
          <td><Sparkline values={r.trend} color={r.net < 0 ? 'var(--red)' : 'var(--teal)'} /></td>
          <td class={r.eta.tone === 'bad' ? 'bad' : r.eta.tone === 'good' ? '' : 'dim'}>{r.eta.text}</td>
        </tr>
      {/each}
    </tbody>
  {/each}
</table>
<p class="note">Colony totals over every base. Made and used are averaged over a few seconds; the trend covers the last {Math.round((40 * g.s.history.every) / 60)} min.</p>

<style>
  .group { color: var(--gold); padding-top: 10px; }
  .bar > span.low { background: var(--red); }
</style>
