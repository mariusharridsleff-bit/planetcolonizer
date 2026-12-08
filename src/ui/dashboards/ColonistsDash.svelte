<script lang="ts">
  import { ARRIVALS, BUILDINGS, type BuildingCategory } from '../../data';
  import { arkGapSeconds, arkName, arkSizeFor, bedsAt, bedsForNextArk, earthCollapsed, earthHabitability, idleColonists, landingPerMinute, moraleMultiplier, totalBeds, waitingInOrbit } from '../../core';
  import { g } from '../game.svelte';
  import { clock } from '../format';
  import { CATEGORY_NAMES, catColor } from './util';

  /** Jobs, idle hands, morale, housing and the arks from Earth. */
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
  let a = $derived(g.s.arrivals);
  let room = $derived(bedsForNextArk(g.s));
  let orbit = $derived(waitingInOrbit(g.s));
  /** The next few arks by the schedule, so you can plan housing ahead (Marius, 03.12). */
  let upcoming = $derived.by(() => {
    if (a.nextAt === null) return [];
    const rows: { wave: number; size: number; at: number }[] = [];
    let at = a.nextAt;
    for (let w = a.wave; w < a.wave + 5; w++) {
      rows.push({ wave: w, size: w === a.wave ? a.size : arkSizeFor(g.s, w), at });
      at += arkGapSeconds(w + 1);
    }
    return rows;
  });
</script>

<div class="tiles">
  <div class="tile"><div class="k">Colonists</div><div class="v">{g.s.colonists}</div><div class="s">{g.s.colonists - idle} working · {idle} idle</div></div>
  <div class="tile"><div class="k">Beds</div><div class="v">{g.s.colonists}<span class="dim">/{beds}</span></div><div class="s">{Math.max(0, beds - g.s.colonists)} free</div></div>
  <div class="tile"><div class="k">Morale</div><div class="v" class:bad={g.s.morale < 40} class:good={g.s.morale >= 70}>{Math.round(g.s.morale)} %</div><div class="s">production ×{moraleMultiplier(g.s.morale).toFixed(2)}</div></div>
  <div class="tile"><div class="k">Earth</div><div class="v" class:bad={earthHabitability(g.s) < 25}>{Math.round(earthHabitability(g.s))} %</div><div class="s">{earthCollapsed(g.s) ? 'Earth has fallen silent' : 'habitable, and falling'}</div></div>
  <div class="tile"><div class="k">Next ark</div><div class="v">{a.nextAt === null ? '–' : clock(a.nextAt - g.s.simSeconds)}</div><div class="s">{a.nextAt === null ? 'after the first dome' : `${a.announced ? a.size : '?'} colonists · beds for ${room}`}</div></div>
  <div class="tile"><div class="k">In orbit</div><div class="v" class:bad={orbit > 0}>{orbit}</div><div class="s">landing {landingPerMinute(g.s)}/min</div></div>
</div>
{#if a.nextAt === null}<p class="note">The arks from Earth start when the first Pressure Dome is done.</p>{/if}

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
    <p class="note">Assign workers on each building's card in the base view. Each worker adds 50 % with Iron Tools, 25 % without. Buildings run at 50 % with nobody there (life support at 80 %).</p>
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
    <h4>Arks from Earth</h4>
    <table>
      <thead><tr><th>Ark</th><th class="n">Colonists</th><th class="n">Arrives</th></tr></thead>
      <tbody>
        {#each upcoming as row (row.wave)}
          <tr>
            <td>{arkName(row.wave)}</td>
            <td class="n">{row.wave === a.wave && a.announced ? row.size : `~${row.size}`}</td>
            <td class="n">{clock(Math.max(0, row.at - g.s.simSeconds))}</td>
          </tr>
        {:else}<tr><td class="dim" colspan="3">No arks yet.</td></tr>{/each}
      </tbody>
    </table>
    <p class="note">People who land need a free bed. Whoever has none waits on board while the ark's supplies last (about {Math.round(ARRIVALS.orbitSupplySeconds / 60)} min, longer as others land). Landing Pads bring them down faster, and Mass Driver Terminals fire supplies up to the arks so they can wait longer.</p>
    <p class="note">Arrived this run: {g.s.stats.colonistsArrived} · died: {g.s.stats.colonistsDied} · lost in orbit: {g.s.stats.colonistsLost} · stayed on Earth: {g.s.stats.leftBehind}</p>
  </div>
</div>
