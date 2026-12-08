<script lang="ts">
  import { BUILDINGS, SPOOL_MAKER, type BuildingCategory, type BuildingId } from '../../data';
  import { batteryCapacity, powerDraw, toolShare, secondsToDaylightChange } from '../../core';
  import { g, openDashboard, trail } from '../game.svelte';
  import { clock, num } from '../format';
  import LineChart from './LineChart.svelte';
  import { CATEGORY_NAMES, catColor } from './util';

  /** Power per source and building, batteries, the day/night curve and the brownout order, per base. */
  let pickId = $state<string | null>(null);
  let base = $derived(g.s.bases.find((b) => b.id === pickId) ?? g.s.bases.find((b) => b.id === g.s.currentBaseId) ?? g.s.bases[0]!);
  let p = $derived(g.t?.power[base.id]);
  let solar = $derived(g.t?.solarMultiplier ?? 1);
  const running = (b: { status: string; enabled: boolean; broken?: boolean; stalled?: number }) =>
    b.status === 'active' && b.enabled && !b.broken && !((b.stalled ?? 0) > 0);

  let sources = $derived.by(() => {
    const m = new Map<BuildingId, { n: number; on: number; kw: number }>();
    for (const b of base.buildings) {
      const def = BUILDINGS[b.type];
      if (def.powerKw <= 0 || b.status !== 'active') continue;
      const row = m.get(b.type) ?? { n: 0, on: 0, kw: 0 };
      row.n++;
      if (running(b)) {
        row.on++;
        row.kw += def.powerKw * (def.solar ? solar : 1);
      }
      m.set(b.type, row);
    }
    return [...m.entries()].sort((a, b) => b[1].kw - a[1].kw);
  });
  let consumers = $derived.by(() => {
    const tools = toolShare(g.s, base);
    const m = new Map<string, { name: string; cat: BuildingCategory; n: number; kw: number; powered: number }>();
    for (const b of base.buildings) {
      const def = BUILDINGS[b.type];
      if (def.powerKw >= 0 || !running(b)) continue;
      const row = m.get(b.type) ?? { name: def.name, cat: def.category, n: 0, kw: 0, powered: 0 };
      row.n++;
      row.kw += powerDraw(g.s, base, b, tools);
      if (b.powered) row.powered++;
      m.set(b.type, row);
    }
    if (base.buildings.some((b) => b.type === 'escapeCapsule') && g.s.spoolJob !== null)
      m.set('spoolMaker', { name: 'Spool Maker', cat: 'core', n: 1, kw: SPOOL_MAKER.powerKw, powered: p?.spoolMakerPowered ? 1 : 0 });
    return [...m.values()].sort((a, b) => b.kw - a.kw);
  });
  let asked = $derived(consumers.reduce((s, c) => s + c.kw, 0));
  let batCap = $derived(batteryCapacity(base));
  let batPct = $derived(batCap > 0 ? ((p?.batteryKj ?? base.batteryKj) / batCap) * 100 : 0);
  let row = $derived(trail.bases[base.id]);
  let change = $derived(secondsToDaylightChange(g.s));
  // How long the batteries carry the base at night (no sun): kJ / missing kW = seconds.
  let nightGap = $derived(Math.max(0, asked - sources.filter(([t]) => !BUILDINGS[t].solar).reduce((s, [, r]) => s + r.kw, 0)));
  let carry = $derived(nightGap > 0 ? (p?.batteryKj ?? 0) / nightGap : Infinity);
</script>

{#if g.s.bases.length > 1}
  <div class="chips">
    {#each g.s.bases as b}<button class:on={b.id === base.id} onclick={() => (pickId = b.id)}>{b.name}</button>{/each}
  </div>
{/if}

<div class="tiles">
  <div class="tile"><div class="k">Made</div><div class="v">{num(p?.generationKw ?? 0)} kW</div><div class="s">{g.t?.day === false ? 'Night: no sun' : solar < 1 ? `Sun at ${Math.round(solar * 100)} %` : 'Full sun'}</div></div>
  <div class="tile"><div class="k">Asked</div><div class="v" class:bad={p?.brownout}>{num(asked)} kW</div><div class="s">{p?.brownout ? 'Brownout: some buildings are off' : (p?.generationKw ?? 0) < asked ? 'Batteries cover the gap' : 'Every building has power'}</div></div>
  <div class="tile"><div class="k">Batteries</div><div class="v">{batCap > 0 ? `${Math.round(batPct)} %` : '–'}</div><div class="s">{batCap > 0 ? `${num(p?.batteryKj ?? 0)} / ${num(batCap)} kJ` : 'No Battery Bank yet'}</div></div>
  <div class="tile"><div class="k">At night</div><div class="v" class:bad={carry < 120}>{carry === Infinity ? 'Fine' : clock(carry)}</div><div class="s">{carry === Infinity ? 'Enough power without sun' : 'until the batteries are empty'}</div></div>
  {#if change !== null}<div class="tile"><div class="k">{g.t?.day ? 'Sunset in' : 'Sunrise in'}</div><div class="v">{clock(change)}</div><div class="s">A sol is 6 min</div></div>{/if}
</div>

<div class="grid2">
  <div>
    <h4>Day and night</h4>
    <LineChart x={trail.t} shade={trail.day.map((d) => !d)} height={130} format={(v) => `${num(v)} kW`}
      series={[{ name: 'Made', color: 'var(--cat-power)', values: row?.gen ?? [] }, { name: 'Asked', color: 'var(--cat-research)', values: row?.use ?? [] }]} />
    <p class="note">Shaded = night. The curve covers the last two sols while the game is open.</p>
  </div>
  <div>
    <h4>Battery charge</h4>
    <LineChart x={trail.t} shade={trail.day.map((d) => !d)} height={130} format={(v) => `${num(v)} kJ`}
      series={[{ name: 'Stored', color: 'var(--cat-battery)', values: row?.bat ?? [] }]} />
  </div>
</div>

<div class="grid2">
  <div>
    <h4>Sources</h4>
    <table>
      <thead><tr><th>Building</th><th class="n">Running</th><th class="n">kW</th></tr></thead>
      <tbody>
        {#each sources as [type, r]}
          <tr><td><span class="key" style={`background:${catColor('power')}`}></span>{BUILDINGS[type].name}</td><td class="n">{r.on}/{r.n}</td><td class="n good">{num(r.kw)}</td></tr>
        {:else}<tr><td class="dim" colspan="3">No power sources here.</td></tr>{/each}
      </tbody>
    </table>
  </div>
  <div>
    <h4>Users</h4>
    <table>
      <thead><tr><th>Building</th><th class="n">Powered</th><th class="n">kW</th><th style="width:70px">Share</th></tr></thead>
      <tbody>
        {#each consumers as c}
          <tr>
            <td><span class="key" style={`background:${catColor(c.cat)}`}></span>{c.name}</td>
            <td class="n" class:bad={c.powered < c.n}>{c.powered}/{c.n}</td>
            <td class="n">{num(c.kw)}</td>
            <td><div class="bar"><span style={`width:${asked ? (c.kw / asked) * 100 : 0}%;background:${catColor(c.cat)}`}></span></div></td>
          </tr>
        {:else}<tr><td class="dim" colspan="4">Nothing uses power here.</td></tr>{/each}
      </tbody>
    </table>
  </div>
</div>

<h4>Brownout order</h4>
<p class="order">
  {#each base.powerPriority as cat, i}<span><span class="key" style={`background:${catColor(cat)}`}></span>{CATEGORY_NAMES[cat] ?? cat}</span>{#if i < base.powerPriority.length - 1}<span class="dim"> · </span>{/if}{/each}
</p>
<p class="note">Left keeps power longest; the right end is switched off first. <button class="btn" onclick={() => openDashboard('priorities')}>Change order</button></p>

<style>
  .order { display: flex; flex-wrap: wrap; gap: 4px; margin: 0; font-size: 12px; }
</style>
