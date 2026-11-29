<script lang="ts">
  import { act, g, ui } from '../game.svelte';
  import { BALANCE, BUILDINGS, REGIONS, RESOURCES, type BuildingId, type ResourceId } from '../../data';
  import {
    build, buildBlocker, buildableTypes, canAfford, currentBase, efficiencyOf, idleColonists,
    isBuildingUnlocked, isTechDone, overdrive, plotsUsed, setWorkers, toggleBuilding, travelTo,
    upgradeBuilding, upgradeCost,
  } from '../../core';
  import { costText, num } from '../format';

  let s = $derived(g.s);
  let base = $derived(currentBase(s));
  let region = $derived(REGIONS.find((r) => r.id === base.regionId));
  let used = $derived(plotsUsed(base));
  let types = $derived(buildableTypes(s));
  let power = $derived(g.t?.power[base.id]);
  let showBuild = $state(false);

  const BLOCKER_TEXT = { locked: 'Locked', unique: 'Already built', plots: 'No free plots', region: 'Wrong region', cost: 'Not enough resources' } as const;

  /** One cell per plot, coloured by the building's category. */
  let cells = $derived.by(() => {
    const out: { cat: string; name: string }[] = [];
    for (const b of base.buildings) {
      const def = BUILDINGS[b.upgradeTo ?? b.type];
      for (let i = 0; i < def.plots; i++) out.push({ cat: def.category, name: def.name });
    }
    while (out.length < BALANCE.plotsPerBase) out.push({ cat: 'empty', name: 'Free plot' });
    return out;
  });

  function io(amounts: Partial<Record<ResourceId, number>> | undefined, eff: number) {
    if (!amounts) return '';
    return (Object.entries(amounts) as [ResourceId, number][])
      .map(([id, n]) => `${num(n * eff, 2)}${RESOURCES[id].unit ? ' ' + RESOURCES[id].unit : ''} ${RESOURCES[id].name}`)
      .join(', ');
  }
</script>

<section class="dash">
  <header>
    <div>
      <div class="eyebrow">Base dashboard</div>
      <h2>{base.name}</h2>
      <div class="sub">{region?.name} · {region?.tags.join(', ')}</div>
    </div>
    {#if s.bases.length > 1}
      <div class="travel">
        {#each s.bases as b}
          <button class:active={b.id === base.id} onclick={() => act((st) => travelTo(st, b.id))}>{b.name}</button>
        {/each}
      </div>
    {/if}
    <button class="close" aria-label="Close" onclick={() => ui.update((u) => ({ ...u, baseOpen: false }))}>×</button>
  </header>

  <div class="plots" title={`${used} / ${BALANCE.plotsPerBase} plots used`}>
    {#each cells as c}<span class={`plot cat-${c.cat}`} title={c.name}></span>{/each}
    <span class="plots-text">{used}/{BALANCE.plotsPerBase} plots</span>
  </div>

  <div class="meta">
    <span>Power {num(power?.generationKw ?? 0)} kW in / {num(power?.demandKw ?? 0)} kW out</span>
    {#if power?.batteryCapKj}<span>Battery {num(power.batteryKj)} / {num(power.batteryCapKj)} kJ</span>{/if}
    <span>Idle colonists: {idleColonists(s)}</span>
    {#if s.currentBaseId === base.id}<span class="cmd">★ Commander here (+1 worker everywhere)</span>{/if}
  </div>

  <div class="buildings">
    {#each base.buildings as b (b.uid)}
      {@const def = BUILDINGS[b.type]}
      {@const eff = efficiencyOf(b, 1, s.currentBaseId === base.id)}
      {@const up = def.upgradesTo}
      <article class="card" class:off={!b.enabled || (b.status === 'active' && !b.powered)}>
        <div class="row">
          <strong>{def.name}</strong>
          <span class={`tag cat-${def.category}`}>{def.category}</span>
        </div>
        {#if b.status !== 'active'}
          <div class="status">{b.status === 'printing' ? 'Printing' : 'Upgrading'}… {Math.ceil(b.timer)} s</div>
        {:else}
          {#if def.outputs}<div class="io">{def.inputs ? io(def.inputs, eff) + ' → ' : ''}{io(def.outputs, eff)} /s</div>{/if}
          {#if def.rpPerWorker}<div class="io">{num((b.workers + (s.currentBaseId === base.id ? 1 : 0)) * def.rpPerWorker)} RP/s</div>{/if}
          {#if def.beds}<div class="io">{def.beds} beds</div>{/if}
          {#if def.powerKw}<div class="io">{def.powerKw > 0 ? '+' : ''}{def.powerKw} kW{def.solar ? ' (daylight)' : ''}</div>{/if}
          {#if !b.powered && b.enabled}<div class="status warn">No power</div>{/if}
        {/if}
        <div class="controls">
          {#if def.workerSlots > 0}
            <span class="workers">
              <button onclick={() => act((st) => setWorkers(st, b.uid, b.workers - 1))}>−</button>
              {b.workers}/{def.workerSlots}
              <button onclick={() => act((st) => setWorkers(st, b.uid, b.workers + 1))}>+</button>
            </span>
            <span class="eff">{Math.round(eff * 100)} %</span>
          {/if}
          {#if b.type !== 'escapeCapsule' && def.powerKw < 0}
            <button onclick={() => act((st) => toggleBuilding(st, b.uid))}>{b.enabled ? 'On' : 'Off'}</button>
          {/if}
          {#if isTechDone(s, 'overdrive') && def.workerSlots > 0 && b.status === 'active'}
            <button disabled={b.boostCooldown > 0} onclick={() => act((st) => overdrive(st, b.uid))}>
              {b.boost > 0 ? `⚡ ${Math.ceil(b.boost)} s` : b.boostCooldown > 0 ? `${Math.ceil(b.boostCooldown)} s` : 'Overdrive'}
            </button>
          {/if}
          {#if up && isBuildingUnlocked(s, up) && b.status === 'active'}
            <button disabled={!canAfford(s, upgradeCost(b.type, up))} title={costText(upgradeCost(b.type, up))}
              onclick={() => act((st) => upgradeBuilding(st, b.uid))}>Upgrade → {BUILDINGS[up].name}</button>
          {/if}
        </div>
      </article>
    {/each}

    <button class="card add" onclick={() => (showBuild = !showBuild)}>{showBuild ? 'Close build menu' : '+ Print a building'}</button>
  </div>

  {#if showBuild}
    <div class="buildmenu">
      {#each types as id}
        {@const def = BUILDINGS[id as BuildingId]}
        {@const blocker = buildBlocker(s, base, id)}
        <button class="option" disabled={blocker !== null} onclick={() => act((st) => build(st, base.id, id))}>
          <span class="row"><strong>{def.name}</strong><span>{def.plots} plot{def.plots === 1 ? '' : 's'}</span></span>
          <small>{def.description}</small>
          <small class="cost">{costText(def.cost)}</small>
          {#if blocker && blocker !== 'cost'}<small class="warn">{BLOCKER_TEXT[blocker]}</small>{/if}
        </button>
      {/each}
    </div>
  {/if}
</section>

<style>
  .dash { padding: 14px 16px; overflow-y: auto; background: var(--panel-glass); border: 1px solid var(--line); border-radius: 6px; backdrop-filter: blur(6px); }
  header { display: flex; align-items: flex-start; gap: 16px; }
  h2 { margin: 0; font-family: var(--font-display); font-size: 18px; letter-spacing: 0.06em; }
  .sub { font-size: 12px; color: var(--muted); }
  .eyebrow { font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--muted); }
  .travel { display: flex; gap: 4px; flex-wrap: wrap; }
  .travel .active { border-color: var(--teal); color: var(--teal); }
  .close { margin-left: auto; font-size: 18px; line-height: 1; }
  .plots { display: flex; gap: 3px; align-items: center; margin: 12px 0 8px; }
  .plot { width: 18px; height: 10px; border: 1px solid var(--line); background: transparent; }
  .plots-text { margin-left: 8px; font-size: 11px; color: var(--muted); }
  .meta { display: flex; gap: 14px; flex-wrap: wrap; font-size: 12px; color: var(--text-dim); margin-bottom: 10px; }
  .cmd { color: var(--gold); }
  .buildings { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 8px; }
  .card { border: 1px solid var(--line); border-radius: 4px; padding: 8px 10px; background: var(--card); display: flex; flex-direction: column; gap: 4px; font-size: 12px; }
  .card.off { opacity: 0.55; }
  .row { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
  .tag { font-size: 9px; text-transform: uppercase; letter-spacing: 0.1em; padding: 1px 5px; border-radius: 2px; border: 1px solid currentColor; }
  .io { color: var(--text-dim); }
  .status { color: var(--gold); }
  .warn { color: var(--red); }
  .controls { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; margin-top: 2px; }
  .workers { display: inline-flex; gap: 4px; align-items: center; }
  .eff { color: var(--teal); font-variant-numeric: tabular-nums; }
  button { background: var(--btn); color: var(--text); border: 1px solid var(--line); border-radius: 3px; padding: 3px 8px; font: inherit; font-size: 12px; cursor: pointer; }
  button:hover:not(:disabled) { border-color: var(--teal); }
  button:disabled { opacity: 0.45; cursor: default; }
  .add { border-style: dashed; color: var(--teal); align-items: center; justify-content: center; min-height: 60px; font-size: 13px; }
  .buildmenu { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 6px; margin-top: 10px; }
  .option { display: flex; flex-direction: column; gap: 2px; text-align: left; padding: 8px 10px; }
  .option small { color: var(--muted); font-size: 11px; }
  .option .cost { color: var(--gold); }
  /* Category colours, shared by plots and tags. */
  .cat-empty { opacity: 0.4; }
  .cat-core { background: #9aa4b1; color: #9aa4b1; }
  .cat-power { background: #f2c14e; color: #f2c14e; }
  .cat-battery { background: #e6a23c; color: #e6a23c; }
  .cat-mine { background: #c1440e; color: #e0703c; }
  .cat-water { background: #3b9ede; color: #5bb6f0; }
  .cat-oxygen { background: #3ee6d6; color: #3ee6d6; }
  .cat-food { background: #6cc56c; color: #6cc56c; }
  .cat-housing { background: #b58cf0; color: #b58cf0; }
  .cat-research { background: #5a7cff; color: #8aa0ff; }
  .cat-storage { background: #8d8d8d; color: #b5b5b5; }
  .cat-factory { background: #d06b9b; color: #e88ab6; }
  .cat-project { background: #ffffff; color: #ffffff; }
  .tag.cat-core, .tag.cat-power, .tag.cat-battery, .tag.cat-mine, .tag.cat-water, .tag.cat-oxygen, .tag.cat-food,
  .tag.cat-housing, .tag.cat-research, .tag.cat-storage, .tag.cat-factory, .tag.cat-project { background: transparent; }
</style>
