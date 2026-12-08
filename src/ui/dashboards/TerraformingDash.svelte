<script lang="ts">
  import { BUILDINGS, BUILDING_IDS, TECHS, TERRAFORM, TERRAFORMING_METERS, type BuildingId, type ResourceId } from '../../data';
  import { airKept, buildShieldSection, nextShieldTech, shieldBlocker, cometBlocker, isBuildingUnlocked, launchComet, meterProgress, terraformDone, terraformMissing, terraformProgress } from '../../core';
  import { act, g, ui } from '../game.svelte';
  import { amount, clock, num, terraformGainText, terraformNeedText } from '../format';


  /** Every terraforming method you can build, with how many run and what they wait for. */
  let methods = $derived.by(() =>
    BUILDING_IDS.filter((id) => BUILDINGS[id].terraform && isBuildingUnlocked(g.s, id)).map((id: BuildingId) => {
      const def = BUILDINGS[id];
      const all = g.s.bases.flatMap((b) => b.buildings.filter((x) => x.type === id && x.status === 'active'));
      const running = all.filter((b) => g.t?.runs[b.uid] === 'running').length;
      const missing = terraformMissing(g.s, def);
      return { id, def, n: all.length, running, missing, done: terraformDone(g.s, def) };
    }),
  );
  let uplinks = $derived(g.s.bases.filter((b) => b.buildings.some((x) => BUILDINGS[x.type].shieldUplink && x.status === 'active')));
  const shieldCost = Object.entries(TERRAFORM.shield.cost) as [ResourceId, number][];
  let arrays = $derived(g.s.bases.filter((b) => b.buildings.some((x) => BUILDINGS[x.type].cometLauncher && x.status === 'active')));
  const cometCost = Object.entries(TERRAFORM.comet.cost) as [ResourceId, number][];

  /**
   * The planet meters (design doc ch. 7). They start at Mars today; terraforming methods (phase 5)
   * raise them, and the 3D planet follows: a bluer sky, water in the craters, green patches.
   */
  const overall = $derived(terraformProgress(g.s));
</script>

<div class="meters">
  {#each TERRAFORMING_METERS as m}
    <div class="tile">
      <div class="k">{m.name}</div>
      <div class="v">{num(g.s.terraform[m.id], 2)} <span class="dim">{m.unit}</span></div>
      <div class="bar"><span style={`width:${meterProgress(g.s, m.id) * 100}%`}></span></div>
      <div class="s">
        Goal {m.target} {m.unit} · {m.description}
        {#if (g.t?.terraform[m.id] ?? 0) > 0}<br /><span class="rise">+{num(g.t!.terraform[m.id]!, 2)} {m.unit} per hour</span>{/if}
      </div>
    </div>
  {/each}
</div>
<p class="note">Terraformed: {num(overall * 100, 1)} %. The sky turns blue as the air thickens, water fills the craters first, and green spreads from the shores.</p>
<h4>Methods</h4>
{#if methods.length === 0}
  <p class="note">None yet. Research Greenhouse Gases, Polar Melting and Ecopoiesis to start the three lines: atmosphere, water and life.</p>
{:else}
  <div class="methods">
    {#each methods as m}
      <div class="row">
        <span class="name">{m.def.name}</span>
        <span class="dim">×{m.n}{m.n ? ` · ${m.running} running` : ''}</span>
        <span class="what">
          {#if m.done}<span class="good">Done: its meters are at the goal</span>
          {:else if m.missing.length}<span class="warn">Waits for {terraformNeedText(m.missing, m.def.terraformNeeds ?? {})}</span>
          {:else}{terraformGainText(m.def.terraform ?? {})} per hour each{/if}
        </span>
      </div>
    {/each}
  </div>
  <p class="note">
    The solar wind strips {num((1 - airKept(g.s)) * 100, 0)} % of all new air{meterProgress(g.s, 'magnetic') < 1 ? ' until the Magnetic Shield is up' : ''}.
    The planet only takes up so much per hour: the more machines run, the less each one adds.
  </p>
{/if}

{#if uplinks.length || g.s.shield.sections > 0}
  <h4>L1 Magnetic Shield</h4>
  <div class="sections">
    {#each Array(TERRAFORM.shield.sections) as _, i}
      <div class="sec" class:done={i < g.s.shield.sections} class:busy={i === g.s.shield.sections && g.s.shield.building}>
        {#if i < g.s.shield.sections}Section {i + 1} ✓
        {:else if i === g.s.shield.sections && g.s.shield.building}Section {i + 1} · {clock(Math.max(0, g.s.shield.building.remaining))}
        {:else}Section {i + 1}{/if}
      </div>
    {/each}
  </div>
  {#if nextShieldTech(g.s)}
    {#each uplinks as b}
      {@const why = shieldBlocker(g.s, b.id)}
      <div class="row">
        <button class="btn" disabled={why !== null} onclick={() => act((s) => buildShieldSection(s, b.id, Date.now()))}>Launch section {g.s.shield.sections + 1} from {b.name}</button>
        <span class="dim">{why === 'research' ? `needs ${TECHS[nextShieldTech(g.s)!].name}` : why === 'building' ? 'one section is being assembled' : shieldCost.map(([id, n]) => amount(id, n)).join(' · ')}</span>
      </div>
    {/each}
  {/if}
  <p class="note">A huge magnet parked 1 million km sunward of Mars, at the L1 point. Its field throws a magnetic shadow over the planet, so the solar wind flows around Mars instead of stripping the new air. Each of the {TERRAFORM.shield.sections} sections covers {TERRAFORM.shield.perSection} % and takes {Math.round(TERRAFORM.shield.seconds / 60)} min to assemble in orbit.</p>
{/if}

{#if arrays.length || g.s.comets.length}
  <h4>Ice comets</h4>
  {#each g.s.comets as c}
    <div class="row"><span class="name">☄ {c.name}</span><span class="dim">impact in {clock(Math.max(0, c.eta))}</span></div>
  {/each}
  {#each arrays as b}
    {@const why = cometBlocker(g.s, b.id)}
    <div class="row">
      <button class="btn" disabled={why !== null} onclick={() => act((s) => launchComet(s, b.id, Date.now()))}>Launch a comet from {b.name}</button>
      <span class="dim">{why === 'inFlight' ? 'one comet on its way' : cometCost.map(([id, n]) => amount(id, n)).join(' · ')}</span>
    </div>
  {/each}
  <p class="note">Each comet flies {Math.round(TERRAFORM.comet.flightSeconds / 60)} min and comes down in an empty crater: +{TERRAFORM.comet.impact.water} % water, +{TERRAFORM.comet.impact.pressure} kPa, +{TERRAFORM.comet.impact.temperature} °C.</p>
{/if}

{#if $ui.previewLocked}
  <h4>Planet preview (dev)</h4>
  <label class="preview">
    <input
      type="range" min="0" max="100" step="1"
      value={Math.round(($ui.terraformPreview ?? overall) * 100)}
      oninput={(e) => {
        const v = Number((e.currentTarget as HTMLInputElement).value) / 100;
        ui.update((u) => ({ ...u, terraformPreview: v }));
      }}
    />
    <span>{Math.round(($ui.terraformPreview ?? overall) * 100)} %</span>
    <button onclick={() => ui.update((u) => ({ ...u, terraformPreview: null }))}>Reset</button>
  </label>
  <p class="note">Shows the planet as if it were this far terraformed. Only the picture changes, not the game.</p>
{/if}

<style>
  .meters { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .meters .bar { margin: 6px 0 4px; }
  .row { display: flex; align-items: baseline; gap: 10px; padding: 3px 0; border-bottom: 1px solid var(--line); font-size: 12px; }
  .row .name { min-width: 170px; }
  .row .what { margin-left: auto; color: var(--text-dim); }
  .good { color: var(--good, #6cc56c); }
  .warn { color: var(--gold, #f2c14e); }
  .rise { color: var(--good, #6cc56c); }
  .sections { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 6px; }
  .sec { border: 1px solid var(--line); border-radius: 4px; padding: 6px; font-size: 11px; color: var(--text-dim); text-align: center; }
  .sec.done { border-color: #5a7cff; color: #9fb4ff; background: rgba(90, 124, 255, 0.12); }
  .sec.busy { border-color: var(--gold, #f2c14e); color: var(--gold, #f2c14e); }
  .preview { display: flex; align-items: center; gap: 10px; }
  .preview input { flex: 1; }
</style>
