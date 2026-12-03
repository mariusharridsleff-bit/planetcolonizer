<script lang="ts">
  import { BALANCE, BUILDINGS, type BuildingCategory } from '../../data';
  import { amountTotal, consumptionPerColonist } from '../../core';
  import { g } from '../game.svelte';
  import { amount, clock, num, rate } from '../format';
  import LineChart from './LineChart.svelte';
  import { colonyCap } from './colony';
  import { catColor, resName } from './util';

  /** Oxygen, water and food: made against used per person, and how long the reserves last. */
  const LIFE = ['oxygen', 'water', 'food'] as const;
  let people = $derived(g.s.colonists + 1);
  let rows = $derived(
    LIFE.map((id) => {
      const per = consumptionPerColonist(g.s, id);
      const made = g.made[id] ?? 0;
      const usedAll = g.used[id] ?? 0;
      const byPeople = per * people;
      const byMachines = Math.max(0, usedAll - byPeople);
      const have = amountTotal(g.s, id);
      const net = made - usedAll;
      // Reserve: how long the stock lasts if production stopped, in sols (and minutes).
      const reserveSec = usedAll > 0 ? have / usedAll : Infinity;
      const feeds = Math.max(0, made - byMachines) / per;
      return { id, per, made, byPeople, byMachines, have, cap: colonyCap(g.s, id), net, reserveSec, feeds };
    }),
  );
  let producers = $derived.by(() => {
    const out: { cat: BuildingCategory; name: string; n: number }[] = [];
    for (const cat of ['oxygen', 'water', 'food'] as BuildingCategory[]) {
      const counts = new Map<string, number>();
      for (const base of g.s.bases)
        for (const b of base.buildings)
          if (BUILDINGS[b.type].category === cat && b.status === 'active') counts.set(b.type, (counts.get(b.type) ?? 0) + 1);
      for (const [type, n] of counts) out.push({ cat, name: BUILDINGS[type as keyof typeof BUILDINGS].name, n });
    }
    return out;
  });
  const sol = BALANCE.daylight.solSeconds;
  let h = $derived(g.s.history);
</script>

<div class="tiles">
  <div class="tile"><div class="k">People</div><div class="v">{people}</div><div class="s">{g.s.colonists} colonists and the Commander</div></div>
  {#each rows as r}
    <div class="tile">
      <div class="k"><span class="key" style={`background:${catColor(r.id)}`}></span>{resName(r.id)} reserve</div>
      <div class="v" class:bad={r.reserveSec < sol}>{r.reserveSec === Infinity ? '∞' : `${num(r.reserveSec / sol)} sols`}</div>
      <div class="s">{r.reserveSec === Infinity ? 'nothing used' : `${clock(r.reserveSec)} without production`}</div>
    </div>
  {/each}
</div>

<table>
  <thead><tr><th></th><th class="n">Stock</th><th class="n">Made</th><th class="n">People use</th><th class="n">Machines use</th><th class="n">Net</th><th class="n">Per person</th><th class="n">Feeds</th></tr></thead>
  <tbody>
    {#each rows as r}
      <tr>
        <td><span class="key" style={`background:${catColor(r.id)}`}></span>{resName(r.id)}</td>
        <td class="n" class:bad={r.have < r.cap * 0.1}>{amount(r.id, r.have)} <span class="dim">/ {amount(r.id, r.cap)}</span></td>
        <td class="n good">{rate(r.made).replace('+', '')}</td>
        <td class="n">{rate(r.byPeople).replace('+', '')}</td>
        <td class="n">{r.byMachines > 0.0005 ? rate(r.byMachines).replace('+', '') : '–'}</td>
        <td class="n" class:good={r.net > 0.0005} class:bad={r.net < -0.0005}>{rate(r.net)}</td>
        <td class="n dim">{amount(r.id, r.per * 60)}/min</td>
        <td class="n" class:bad={r.feeds < people}>{Math.floor(r.feeds)} people</td>
      </tr>
    {/each}
  </tbody>
</table>
<p class="note">"Feeds" is how many people the production can keep alive. Under the number of people, the reserve shrinks. Machines use Water too (the O₂ Generator splits it).</p>

<div class="grid2">
  <div>
    <h4>Stock over time</h4>
    <LineChart x={h.t} height={130} format={(v) => num(v)}
      series={LIFE.map((id) => ({ name: resName(id), color: catColor(id), values: h.series[id] ?? [] }))} />
  </div>
  <div>
    <h4>Producers</h4>
    <table>
      <tbody>
        {#each producers as p}
          <tr><td><span class="key" style={`background:${catColor(p.cat)}`}></span>{p.name}</td><td class="n">×{p.n}</td></tr>
        {:else}
          <tr><td class="dim">Nothing makes oxygen, water or food yet.</td></tr>
        {/each}
      </tbody>
    </table>
  </div>
</div>
