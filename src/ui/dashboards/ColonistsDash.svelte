<script lang="ts">
  import { BALANCE, BUILDINGS, type BuildingCategory } from '../../data';
  import { bedsAt, idleColonists, moraleMultiplier, podInterval, sendSupplies, totalBeds } from '../../core';
  import { act, g } from '../game.svelte';
  import { clock, costText } from '../format';
  import { CATEGORY_NAMES, catColor } from './util';

  /** Jobs, idle hands, morale, housing and the drop pods. */
  let jobs = $derived.by(() => {
    const m = new Map<BuildingCategory, { workers: number; slots: number }>();
    for (const base of g.s.bases)
      for (const b of base.buildings) {
        const def = BUILDINGS[b.type];
        if (def.workerSlots === 0 || b.status !== 'active') continue;
        const row = m.get(def.category) ?? { workers: 0, slots: 0 };
        row.workers += b.workers;
        row.slots += def.workerSlots;
        m.set(def.category, row);
      }
    return [...m.entries()].sort((a, b) => b[1].workers - a[1].workers);
  });
  let idle = $derived(idleColonists(g.s));
  let beds = $derived(totalBeds(g.s));
  let pods = $derived(g.s.dropPods);
  let stations = $derived(g.s.stationMorale);
  let podBlock = $derived(
    g.s.domeAt === null
      ? 'Drop pods start when the first Pressure Dome is done.'
      : stations < BALANCE.stations.noPodsBelow
        ? `The stations are too unhappy (under ${BALANCE.stations.noPodsBelow} %) to send anyone.`
        : beds - g.s.colonists < BALANCE.dropPods.minFreeBeds
          ? `Pods need ${BALANCE.dropPods.minFreeBeds} free beds. Print more housing.`
          : null,
  );
  const supplies = BALANCE.stations.supplies;
</script>

<div class="tiles">
  <div class="tile"><div class="k">Colonists</div><div class="v">{g.s.colonists}</div><div class="s">{g.s.colonists - idle} working · {idle} idle</div></div>
  <div class="tile"><div class="k">Beds</div><div class="v">{g.s.colonists}<span class="dim">/{beds}</span></div><div class="s">{Math.max(0, beds - g.s.colonists)} free</div></div>
  <div class="tile"><div class="k">Morale</div><div class="v" class:bad={g.s.morale < 40} class:good={g.s.morale >= 70}>{Math.round(g.s.morale)} %</div><div class="s">production ×{moraleMultiplier(g.s.morale).toFixed(2)}</div></div>
  <div class="tile"><div class="k">Stations</div><div class="v" class:bad={stations < BALANCE.stations.noPodsBelow}>{Math.round(stations)} %</div><div class="s">morale up in orbit</div></div>
  <div class="tile"><div class="k">Next drop pod</div><div class="v">{podBlock ? '–' : clock(Math.max(0, pods.timer))}</div><div class="s">every {clock(podInterval(g.s))}{pods.penaltyPods ? ` · ${pods.penaltyPods} half-empty` : ''}</div></div>
</div>
{#if podBlock}<p class="note warn">{podBlock}</p>{/if}

<div class="grid2">
  <div>
    <h4>Jobs</h4>
    <table>
      <thead><tr><th>Work</th><th class="n">Workers</th><th style="width:90px">Of slots</th></tr></thead>
      <tbody>
        {#each jobs as [cat, j]}
          <tr>
            <td><span class="key" style={`background:${catColor(cat)}`}></span>{CATEGORY_NAMES[cat] ?? cat}</td>
            <td class="n">{j.workers}/{j.slots}</td>
            <td><div class="bar"><span style={`width:${(j.workers / j.slots) * 100}%;background:${catColor(cat)}`}></span></div></td>
          </tr>
        {:else}<tr><td class="dim" colspan="3">No buildings take workers yet.</td></tr>{/each}
        <tr><td>Idle</td><td class="n" class:warn={idle > 0}>{idle}</td><td></td></tr>
      </tbody>
    </table>
    <p class="note">Assign workers on each building's card in the base view. Each worker adds 50 % with Iron Tools, 25 % without.</p>
  </div>
  <div>
    <h4>Housing per base</h4>
    <table>
      <thead><tr><th>Base</th><th class="n">Beds</th><th class="n">Workers here</th></tr></thead>
      <tbody>
        {#each g.s.bases as base}
          <tr>
            <td>{base.name}</td>
            <td class="n">{bedsAt(g.s, base)}</td>
            <td class="n">{base.buildings.reduce((s, b) => s + b.workers, 0)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
    <h4>The space stations</h4>
    <p class="note">Happier stations send pods more often. Supplies cost {costText(supplies.cost)} and give +{supplies.morale} % station morale.</p>
    <button class="btn" disabled={g.s.suppliesCooldown > 0 || g.s.domeAt === null} onclick={() => act((s) => sendSupplies(s))}>
      {g.s.suppliesCooldown > 0 ? `Supplies again in ${clock(g.s.suppliesCooldown)}` : 'Send supplies'}
    </button>
    <p class="note">Arrived this run: {g.s.stats.colonistsArrived} · died: {g.s.stats.colonistsDied}</p>
  </div>
</div>
