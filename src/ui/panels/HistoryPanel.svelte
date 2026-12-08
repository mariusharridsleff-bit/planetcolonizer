<script lang="ts">
  import Modal from './Modal.svelte';
  import { g } from '../game.svelte';
  import { ACHIEVEMENTS, ACHIEVEMENT_GROUPS, ACHIEVEMENT_BONUS, BOOSTS, LOG_MESSAGES, METEOR_COLORS, REBIRTH, RESOURCES, type RebirthBoostId, type ResourceId } from '../../data';
  import { achievementBonus, boostStacks, canRebirth, recordSeconds } from '../../core';
  import { pct } from '../format';
  import { amount, clock } from '../format';
  import { ui } from '../game.svelte';

  let s = $derived(g.s);
  let stacks = $derived(Object.entries(boostStacks(s)) as [RebirthBoostId, number][]);
  let ready = $derived(canRebirth(s));
</script>

<Modal title="History">
  <div class="cols">
    <section>
      <h3>Achievements ({s.achievements.length}/{ACHIEVEMENTS.length}) · <span class="bonus">+{pct(achievementBonus(s.achievements))} production</span></h3>
      <div class="bar"><span style="width: {(s.achievements.length / ACHIEVEMENTS.length) * 100}%"></span></div>
      {#each ACHIEVEMENT_GROUPS as grp}
        {@const list = ACHIEVEMENTS.filter((a) => a.group === grp.id)}
        <div class="grp g-{grp.id}">
          <div class="grp-head"><span class="dot"></span>{grp.name} <small>{list.filter((a) => s.achievements.includes(a.id)).length}/{list.length}</small></div>
          <div class="grid">
            {#each list as a (a.id)}
              {#if s.achievements.includes(a.id)}
                <div class="ach got"><span class="ring" aria-hidden="true">✓</span><span><strong>{a.name}</strong><small>{a.description} · +{pct(ACHIEVEMENT_BONUS[a.tier])}</small></span></div>
              {:else}
                <!-- Unearned achievements stay hidden: only their slot shows (Marius, 08.12). -->
                <div class="ach empty" aria-label="Hidden achievement"><span class="ring" aria-hidden="true"></span></div>
              {/if}
            {/each}
          </div>
        </div>
      {/each}
    </section>
    <section>
      <h3>This run</h3>
      <ul>
        <li>Run time: {clock(recordSeconds(s, g.now))} (record clock)</li>
        <li>Rebirth: #{s.rebirths}</li>
        <li>Clicks: {s.stats.clicks}</li>
        <li>Colonists arrived: {s.stats.colonistsArrived} · died: {s.stats.colonistsDied}</li>
        <li>Peak colonists: {s.stats.peakColonists}</li>
        {#each Object.entries(s.stats.produced) as [id, n]}
          <li>{RESOURCES[id as ResourceId].name} produced: {amount(id as ResourceId, n ?? 0)}</li>
        {/each}
      </ul>
      <h3>Rebirth</h3>
      <div class="rebirth">
        {#if stacks.length === 0}
          <p class="muted">No boosts yet. Each meteor lets you keep one of three random boosts, and they stack.</p>
        {:else}
          <ul class="boosts">
            {#each stacks as [id, n] (id)}
              <li><strong>{BOOSTS[id].name}</strong>{#if n > 1}<span class="x">×{n}</span>{/if} <small>{BOOSTS[id].description}</small></li>
            {/each}
          </ul>
        {/if}
        {#if s.legacy.runs.length > 0}
          <ul class="runs">
            {#each s.legacy.runs as r (r.rebirth)}
              {@const hex = r.meteor === 'rainbow' ? 'var(--gold)' : METEOR_COLORS[r.meteor].hex}
              <li><span class="m" style="background: {hex}"></span>Run {r.rebirth + 1}: {clock(r.seconds)} · peak {r.peakColonists.toLocaleString('en-US')} colonists</li>
            {/each}
          </ul>
        {/if}
        <button class="meteor" disabled={!ready} onclick={() => ui.update((u) => ({ ...u, panel: 'none', rebirthOpen: true }))}>☄ Summon the meteor</button>
        {#if !ready}<small>Opens when the colony has had {REBIRTH.unlockPeakColonists.toLocaleString('en-US')} colonists (peak so far {s.stats.peakColonists.toLocaleString('en-US')}).</small>{/if}
      </div>
      <h3>Log archive</h3>
      <ul>
        {#each s.log as m}
          <li><small>{clock(m.arrivedAt)}</small> {LOG_MESSAGES.find((d) => d.id === m.id)?.text}</li>
        {/each}
      </ul>
      <p class="todo">Coming later: rebirth record splits, meteor gallery, material codex.</p>
    </section>
  </div>
</Modal>

<style>
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
  h3 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--gold); margin: 0 0 6px; }
  ul { list-style: none; padding: 0; margin: 0 0 14px; }
  li { padding: 3px 0; border-bottom: 1px dashed var(--line); }
  .bonus { color: var(--teal); }
  .bar { height: 3px; background: var(--line); border-radius: 2px; margin: 0 0 12px; }
  .bar span { display: block; height: 3px; background: var(--gold); border-radius: 2px; }
  .grp { margin-bottom: 12px; }
  .g-colony { --ring: var(--cat-housing); }
  .g-expansion { --ring: var(--cat-landing); }
  .g-industry { --ring: var(--cat-factory); }
  .g-science { --ring: var(--cat-research); }
  .g-survival { --ring: var(--cat-oxygen); }
  .grp-head { display: flex; align-items: center; gap: 6px; font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--text-dim); margin-bottom: 6px; }
  .dot { width: 7px; height: 7px; border-radius: 2px; background: var(--ring); }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
  .ach { display: flex; gap: 8px; align-items: flex-start; min-height: 40px; padding: 7px 8px; border-radius: 6px; box-sizing: border-box; }
  .ach.got { background: var(--card); border: 1px solid var(--gold-dim); }
  .ach.empty { border: 1px dashed var(--line); align-items: center; }
  .ach strong { display: block; font-size: 12px; }
  .ach small { display: block; line-height: 1.3; }
  .ring { flex: none; width: 20px; height: 20px; border-radius: 50%; border: 1.5px solid var(--ring); color: var(--gold); font-size: 11px; display: flex; align-items: center; justify-content: center; }
  .empty .ring { border-color: var(--line); }
  small, .todo, .muted { color: var(--muted); font-size: 11px; }
  .rebirth { margin-bottom: 14px; }
  .boosts small { display: block; }
  .x { margin-left: 5px; color: var(--teal); }
  .m { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; }
  .meteor { background: var(--gold); color: var(--bg); border: 1px solid var(--gold); border-radius: 3px; padding: 5px 10px; font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; margin: 4px 0; }
  .meteor:disabled { opacity: 0.45; cursor: default; }
</style>
