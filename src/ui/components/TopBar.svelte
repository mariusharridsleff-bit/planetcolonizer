<script lang="ts">
  import { g } from '../game.svelte';
  import { RESOURCES, type ResourceId } from '../../data';
  import { amount, rate, clock, num, shownRate } from '../format';
  import { amountAt, currentBase, isPooled, storageCap, totalBeds, recordSeconds, isAfk, secondsToDaylightChange } from '../../core';

  const LIFE: ResourceId[] = ['oxygen', 'water', 'food'];
  const MATERIALS: ResourceId[] = ['regolith', 'ice', 'spool', 'silica', 'glass', 'ironOre', 'iron', 'ironTools', 'aluminiumOre', 'aluminium'];

  let s = $derived(g.s);
  let t = $derived(g.t);
  let power = $derived(t?.power[s.currentBaseId]);
  let shown = $derived(MATERIALS.filter((id) => id === 'regolith' || id === 'spool' || (s.stats.produced[id] ?? 0) > 0 || amountAt(s, id) > 0));
  let flip = $derived(secondsToDaylightChange(s));
  let afk = $derived(isAfk(s, g.now));
</script>

<header class="topbar">
  <div class="brand">PLANETCOLONIZER</div>

  <div class="group">
    {#each LIFE as id}
      {@const r = shownRate(g.rates[id] ?? 0, amountAt(s, id), storageCap(s, id))}
      <div class="res" class:warn={amountAt(s, id) < storageCap(s, id) * 0.1} title={RESOURCES[id].name}>
        <span class="label">{RESOURCES[id].name}</span>
        <span class="value">{amount(id, amountAt(s, id))}</span>
        <span class="rate" class:neg={r < 0}>{rate(r)}</span>
      </div>
    {/each}
  </div>

  <div class="group" class:local={!isPooled(s) && s.bases.length > 1} title={!isPooled(s) && s.bases.length > 1 ? `Materials at ${currentBase(s).name}. Each base keeps its own until Inter-Base Transport.` : undefined}>
    {#if !isPooled(s) && s.bases.length > 1}<div class="where">{currentBase(s).name}</div>{/if}
    {#each shown as id}
      {@const r = shownRate(g.rates[id] ?? 0, amountAt(s, id), storageCap(s, id))}
      <div class="res" title={`${RESOURCES[id].name} (cap ${num(storageCap(s, id))})`}>
        <span class="label">{RESOURCES[id].name}</span>
        <span class="value">{amount(id, amountAt(s, id))}</span>
        <span class="rate" class:neg={r < 0}>{rate(r)}</span>
      </div>
    {/each}
  </div>

  <div class="group">
    <div class="res" class:warn={power?.brownout} title="Power produced / power your buildings need (kW)">
      <span class="label">Power</span>
      <span class="value">{num(power?.generationKw ?? 0)} / {num(power?.requestedKw ?? 0)} kW</span>
      <span class="rate">{power?.batteryCapKj ? `${num(power.batteryKj)} / ${num(power.batteryCapKj)} kJ` : power?.brownout ? 'BROWNOUT' : 'grid'}</span>
    </div>
    <div class="res">
      <span class="label">Colonists</span>
      <span class="value">{s.colonists} / {totalBeds(s)}</span>
      <span class="rate">Morale {Math.round(s.morale)} %</span>
    </div>
  </div>

  <div class="group right">
    <div class="res">
      <span class="label">{t?.day ?? true ? '☀ Day' : '☾ Night'}</span>
      <span class="value">{flip === null ? 'Long day' : clock(flip)}</span>
      <span class="rate">Phase {s.phase}</span>
    </div>
    <div class="res record" title="Record clock (wall-clock time of this run)">
      <span class="label">Run time</span>
      <span class="value mono">{clock(recordSeconds(s, g.now))}</span>
      <span class="rate" class:neg={afk}>{afk ? `AFK ×${(t?.afkMultiplier ?? 0).toFixed(2)}` : 'Active'}</span>
    </div>
  </div>
</header>

<style>
  .topbar { display: flex; flex-wrap: wrap; gap: 6px 20px; align-items: stretch; padding: 8px 16px; border-bottom: 1px solid var(--line); background: var(--panel); min-width: 0; }
  .brand { font-family: var(--font-display); letter-spacing: 0.2em; color: var(--gold); align-self: center; font-size: 13px; }
  .group { display: flex; gap: 14px; padding-left: 14px; border-left: 1px solid var(--line); }
  .group.right { margin-left: auto; }
  .group.local { position: relative; }
  .where { position: absolute; top: -7px; left: 14px; font-size: 9px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--gold); }
  .res { display: flex; flex-direction: column; min-width: 78px; }
  .label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
  .value { font-size: 15px; font-variant-numeric: tabular-nums; }
  .rate { font-size: 11px; color: var(--teal); font-variant-numeric: tabular-nums; }
  .rate.neg { color: var(--red); }
  .warn .value { color: var(--red); }
  .mono { font-family: var(--font-mono); }
</style>
