<script lang="ts">
  import { flowBreakdown, g, goTo, live } from '../game.svelte';
  import { BALANCE, BUILDINGS, RESOURCES, SPOOL_EXTRUDER, type BuildingId, type ResourceId } from '../../data';
  import { amount, rate, clock, num, shownRate } from '../format';
  import { amountAt, currentBase, howToMake, makeTarget, isPooled, rationsCap, storageCap, totalBeds, recordSeconds, recordCounts, isAfk, secondsToDaylightChange, isDay, batteryOutlook, weatherReport } from '../../core';
  import { flip as flipAnim } from 'svelte/animate';
  import { fade } from 'svelte/transition';

  const LIFE: ResourceId[] = ['oxygen', 'water', 'food'];
  const MATERIALS: ResourceId[] = ['regolith', 'ice', 'spool', 'silica', 'glass', 'ironOre', 'iron', 'ironTools', 'aluminiumOre', 'aluminium', 'steel', 'aserith'];

  let s = $derived(g.s);
  let t = $derived(g.t);
  let power = $derived(t?.power[s.currentBaseId]);
  let shown = $derived(MATERIALS.filter((id) => id === 'regolith' || id === 'spool' || (s.stats.produced[id] ?? 0) > 0 || amountAt(s, id) > 0));
  let flip = $derived(secondsToDaylightChange(s));
  let afk = $derived(isAfk(s, g.now));
  /** Weather (Marius, 08.12): storms show 1–2 min before they hit, and while they last. */
  let weather = $derived(weatherReport(s));
  /** Marius, 08.12: show how long the battery lasts, so nobody has to do the maths. */
  let battery = $derived(batteryOutlook(power, isDay(s) ? null : flip));
  let batteryText = $derived.by(() => {
    const b = battery;
    if (b.kind === 'draining') return b.lastsNight ? 'Battery lasts the night' : `Battery: ${clock(b.secondsLeft)} left`;
    if (b.kind === 'charging') return `Battery charging · ${Math.round(b.share * 100)} %`;
    if (b.kind === 'full') return 'Battery full';
    if (b.kind === 'empty') return power?.brownout ? 'BROWNOUT · battery empty' : 'Battery empty';
    return power?.brownout ? 'BROWNOUT' : 'grid';
  });

  /** Marius, 08.12: click a resource to jump to what makes more of it. */
  function hintFor(id: ResourceId): string {
    const h = howToMake(s, id);
    return h ? `\n${h.text}.${h.click ? '' : ' Click to go there.'}` : '';
  }
  /**
   * Hover breakdown (Marius, 08.12): made and used per minute, and by what. Whole colony; manual
   * work is not counted (it comes in bursts).
   */
  const SOURCE_NAMES: Record<string, string> = { colonists: 'Colonists (and you)', spoolMaker: 'Spool Maker (capsule)', spoolExtruder: SPOOL_EXTRUDER.name };
  function perMin(id: ResourceId, v: number): string {
    const unit = RESOURCES[id].unit;
    const n = v * 60;
    return `${n < 10 ? n.toFixed(1) : num(n)}${unit ? ' ' + unit : ''}/min`;
  }
  /** Finished buildings of each type over all bases, counted once per step on the plain state (performance test 08.12). */
  let activeCounts = $derived.by(() => {
    const m = new Map<string, number>();
    for (const base of live().bases) for (const b of base.buildings) if (b.status === 'active') m.set(b.type, (m.get(b.type) ?? 0) + 1);
    return m;
  });
  function flowText(id: ResourceId, _tick: unknown): string {
    const f = flowBreakdown(id);
    if (!f.made.length && !f.used.length) return '';
    const total = (l: [string, number][]) => l.reduce((a, [, v]) => a + v, 0);
    const line = ([src, v]: [string, number]) => {
      const name = SOURCE_NAMES[src] ?? BUILDINGS[src as BuildingId]?.name ?? src;
      const count = activeCounts.get(src) ?? 0;
      return `  ${name}${count > 1 ? ` ×${count}` : ''}: ${perMin(id, v)}`;
    };
    const scope = s.bases.length > 1 ? ' (all bases)' : '';
    const out = [''];
    if (f.made.length) out.push(`+${perMin(id, total(f.made))} made${scope}`, ...f.made.map(line));
    if (f.used.length) out.push(`−${perMin(id, total(f.used))} used${scope}`, ...f.used.map(line));
    return '\n' + out.join('\n').trimStart();
  }

  function more(id: ResourceId) {
    const h = howToMake(s, id);
    if (h && !h.click) goTo(makeTarget(h, s.currentBaseId));
  }
</script>

<header class="topbar">
  <div class="brand">PLANETCOLONIZER</div>

  <div class="group" data-tip="topbar">
    {#each LIFE as id}
      {@const r = shownRate(g.rates[id] ?? 0, amountAt(s, id), storageCap(s, id))}
      <button class="res" class:warn={amountAt(s, id) < storageCap(s, id) * 0.1} title={RESOURCES[id].name + flowText(id, g.rates[id]) + hintFor(id)} onclick={() => more(id)}>
        <span class="label">{RESOURCES[id].name}</span>
        <span class="value">{amount(id, amountAt(s, id))}</span>
        <span class="rate" class:neg={r < 0}>{rate(r)}</span>
      </button>
    {/each}
    <div class="res rations" class:active={s.onRations}
      title={`Emergency Rations: eaten when Food is empty. 1 kg covers ${num(1 / BALANCE.rations.useShare)} kg Food. While you live on them everything runs at half speed and manual work gives 50 % (food buildings keep full speed). Refilled from spare Food, up to ${num(rationsCap(s))} kg. Each Ration Store keeps more.`}>
      <span class="label">Rations</span>
      <span class="value">{amount('food', s.rations)}</span>
      <span class="rate" class:neg={s.onRations}>{s.onRations ? `IN USE · ×${BALANCE.rations.slowdown}` : 'Reserve'}</span>
    </div>
  </div>

  <div class="group">
    <div class="res power" data-tip="power" class:warn={power?.brownout} title={`Power produced / power your buildings need (kW)${power?.batteryCapKj ? `\nBattery Banks: ${num(power.batteryKj)} / ${num(power.batteryCapKj)} kJ` : ''}`}>
      <span class="label">Power</span>
      <span class="value">{num(power?.generationKw ?? 0)} / {num(power?.requestedKw ?? 0)} kW</span>
      <span class="rate" class:neg={battery.kind === 'empty' || (battery.kind === 'draining' && !battery.lastsNight)}>{batteryText}</span>
    </div>
    <div class="res colonists">
      <span class="label">Colonists</span>
      <span class="value" title={`${s.colonists.toLocaleString("en-US")} / ${totalBeds(s).toLocaleString("en-US")} beds`}>{num(s.colonists)} / {num(totalBeds(s))}</span>
      <span class="rate">Morale {Math.round(s.morale)} %</span>
    </div>
  </div>

  <div class="group right">
    <div class="res">
      <span class="label">{t?.day ?? true ? '☀ Day' : '☾ Night'}</span>
      <span class="value">{flip === null ? 'Long day' : clock(flip)}</span>
      <span class="rate">Phase {s.phase}</span>
    </div>
    {#if s.domeAt !== null}
      {@const w = weather[0]}
      <div class="res weather" data-tip="weather" class:warn={!!w && !w.good} class:good={!!w?.good} title={w ? weather.map((x) => `${x.name}: ${x.stage === 'coming' ? `hits in ${clock(x.seconds)}` : `${clock(x.seconds)} left`}, solar output ${Math.round(x.solar * 100)} %.`).join('\n') + (w.good ? '' : '\nBatteries, geothermal and reactors keep running.') : 'No storms in sight.'}>
        <span class="label">Weather</span>
        <span class="value">{w ? w.name : 'Clear'}</span>
        <span class="rate" class:neg={!!w && !w.good}>{w ? `${w.stage === 'coming' ? `Hits in ${clock(w.seconds)}` : `${clock(w.seconds)} left`} · ☀ ${Math.round(w.solar * 100)} %${weather.length > 1 ? ` · +${weather.length - 1}` : ''}` : 'No storms'}</span>
      </div>
    {/if}
    <div class="res record" class:paused={g.paused} title="Record clock: the time of this run. It stops while the game is paused (Space).">
      <span class="label">Run time</span>
      <span class="value mono">{clock(recordSeconds(s, g.now))}</span>
      <span class="rate" class:neg={(afk && !g.paused) || !recordCounts(s)}>{g.paused ? '⏸ Paused' : !recordCounts(s) ? 'Record void (autoclicker)' : afk ? `AFK ×${(t?.afkMultiplier ?? 0).toFixed(2)}` : 'Active'}</span>
    </div>
  </div>
  <!-- Materials come and go; they sit last, so Power and everything before them never
       move. The group wraps inside itself, and gets its own row when the window is narrow (Marius, 08.12). -->
  <div class="group materials" class:local={!isPooled(s) && s.bases.length > 1} title={!isPooled(s) && s.bases.length > 1 ? `Materials at ${currentBase(s).name}. Each base keeps its own until Inter-Base Transport.` : undefined}>
    {#if !isPooled(s) && s.bases.length > 1}<div class="where">{currentBase(s).name}</div>{/if}
    {#each shown as id (id)}
      {@const r = shownRate(g.rates[id] ?? 0, amountAt(s, id), storageCap(s, id))}
      <button class="res" animate:flipAnim={{ duration: 250 }} in:fade={{ duration: 250 }} out:fade={{ duration: 150 }} title={`${RESOURCES[id].name} (cap ${num(storageCap(s, id))})${flowText(id, g.rates[id])}${hintFor(id)}`} onclick={() => more(id)}>
        <span class="label">{RESOURCES[id].name}</span>
        <span class="value">{amount(id, amountAt(s, id))}</span>
        <span class="rate" class:neg={r < 0}>{rate(r)}</span>
      </button>
    {/each}
  </div>
</header>

<style>
  .topbar { display: flex; flex-wrap: wrap; gap: 6px 20px; align-items: stretch; padding: 8px 16px; border-bottom: 1px solid var(--line); background: var(--panel); min-width: 0; }
  .brand { font-family: var(--font-display); letter-spacing: 0.2em; color: var(--gold); align-self: center; font-size: 13px; }
  .group { display: flex; flex: none; gap: 14px; padding-left: 14px; border-left: 1px solid var(--line); align-self: flex-start; }
  .group.materials { flex: 1 1 420px; min-width: 0; flex-wrap: wrap; row-gap: 6px; align-content: flex-start; }
  /* Fixed widths so changing numbers never nudge the bars next to them. */
  .power { width: 170px; }
  .colonists { width: 96px; }
  .group.right .res { width: 92px; }
  .group.local { position: relative; }
  .where { position: absolute; top: -7px; left: 14px; font-size: 9px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--gold); }
  .res { display: flex; flex-direction: column; min-width: 78px; }
  button.res { background: none; border: 0; padding: 0; margin: 0; color: inherit; font: inherit; text-align: left; cursor: pointer; }
  button.res:hover .label { color: var(--teal); }
  .label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
  .value { font-size: 15px; font-variant-numeric: tabular-nums; }
  .rate { font-size: 11px; color: var(--teal); font-variant-numeric: tabular-nums; }
  .rate.neg { color: var(--red); }
  .warn .value { color: var(--red); }
  .weather.warn .value { color: var(--gold); }
  .weather { min-width: 160px; }
  .weather .rate { white-space: nowrap; }
  .weather.good .value { color: var(--teal); }
  .rations .rate { color: var(--muted); }
  .rations .rate.neg { color: var(--red); }
  .rations.active { outline: 1px solid var(--red); outline-offset: 3px; border-radius: 3px; animation: hungry 1.6s ease-in-out infinite; }
  .rations.active .value { color: var(--red); }
  @keyframes hungry { 50% { outline-color: transparent; } }
  .mono { font-family: var(--font-mono); }
  .record.paused .value, .record.paused .rate { color: var(--teal); }
</style>
