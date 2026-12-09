<script lang="ts">
  import Modal from './Modal.svelte';
  import { g } from '../game.svelte';
  import { CLICK_GUARD, RUN_MILESTONES, ACHIEVEMENTS, ACHIEVEMENT_GROUPS, ACHIEVEMENT_BONUS, BOOSTS, LOG_MESSAGES, METEOR_COLORS, REBIRTH, RESOURCES, type RebirthBoostId, type ResourceId } from '../../data';
  import { achievementBonus, bestPeakCps, boostStacks, clicksPerMinute, marsFactsFor, recordCounts, recordSeconds, runFunFacts, runTimeChange } from '../../core';
  import { pct } from '../format';
  import { amount, clock } from '../format';

  let s = $derived(g.s);
  let stacks = $derived(Object.entries(boostStacks(s)) as [RebirthBoostId, number][]);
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
        <li>Colony leader: {s.legacy.leaderName ?? 'unnamed (set a name in Settings)'}</li>
        <li>Run time: {clock(recordSeconds(s, g.now))} (record clock){#if !recordCounts(s)} · does not count as a record (autoclicker){/if}</li>
        <li>Rebirth: #{s.rebirths}</li>
        <li>Clicks: {s.stats.clicks} · {Math.round(clicksPerMinute(s, recordSeconds(s, g.now)))} per minute</li>
        <li>Fastest clicking: {s.stats.peakCps ?? 0} clicks/s · record {bestPeakCps(s)} clicks/s</li>
        <li>Colonists arrived: {s.stats.colonistsArrived} · died: {s.stats.colonistsDied}</li>
        <li>Peak colonists: {s.stats.peakColonists}</li>
        {#each RUN_MILESTONES.filter((m) => s.stats.milestones?.[m.id] !== undefined) as m (m.id)}
          <li class="split"><span>{m.name}</span><span>{clock(s.stats.milestones![m.id]!)}</span></li>
        {/each}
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
            {#each s.legacy.runs as r, i (r.rebirth)}
              {@const change = runTimeChange(s.legacy.runs, i)}
              {@const hex = r.meteor === 'rainbow' ? 'var(--gold)' : METEOR_COLORS[r.meteor].hex}
              <li>
                <details>
                  <summary><span class="m" style="background: {hex}"></span>Run {r.rebirth + 1}: <span class:void={r.recordVoid}>{clock(r.seconds)}</span>{#if r.recordVoid}<span class="not-counted" title="The autoclicker shield caught this run {CLICK_GUARD.voidRecordAfter} times, so its time is not a record">Not counted</span>{/if}{#if change !== null}<span class="delta" class:faster={change < 0} class:slower={change > 0} title="Compared with the run before">{change < 0 ? '▲' : change > 0 ? '▼' : '='} {clock(Math.abs(change))} {change < 0 ? 'faster' : change > 0 ? 'slower' : ''}</span>{/if} · peak {r.peakColonists.toLocaleString('en-US')} colonists</summary>
                  {#if r.milestones}
                    <div class="summary">
                      {#if r.leaderName}<div class="split"><span>Colony leader</span><span>{r.leaderName}</span></div>{/if}
                      {#each RUN_MILESTONES.filter((m) => r.milestones?.[m.id] !== undefined) as m (m.id)}
                        <div class="split"><span>{m.name}</span><span>{clock(r.milestones[m.id]!)}</span></div>
                      {/each}
                      <div class="split"><span>Died</span><span>{(r.died ?? 0).toLocaleString('en-US')}</span></div>
                      <div class="split"><span>Lost in orbit</span><span>{(r.lostInOrbit ?? 0).toLocaleString('en-US')}</span></div>
                      {#if r.achievements?.length}
                        <div class="ach-run">Achievements: {r.achievements.map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.name ?? id).join(', ')}</div>
                      {/if}
                      {#if r.facts}
                        <ul class="facts">
                          {#each runFunFacts(r.facts) as line}<li>{line}</li>{/each}
                        </ul>
                      {/if}
                      <div class="mars-head">Real Mars</div>
                      <ul class="facts mars">
                        {#each marsFactsFor(r.rebirth) as line}<li>{line}</li>{/each}
                      </ul>
                    </div>
                  {/if}
                </details>
              </li>
            {/each}
          </ul>
        {/if}
        <small>The meteor comes by itself {Math.round(REBIRTH.autoDelaySeconds / 60 * 10) / 10} minutes after the goal: {REBIRTH.goalColonists.toLocaleString('en-US')} colonists and a fully terraformed Mars. Rare gold boosts can turn up from rebirth #{REBIRTH.rareFromRebirths + 1}.</small>
      </div>
      <h3>Log archive</h3>
      <ul>
        {#each s.log as m}
          <li><small>{clock(m.arrivedAt)}</small> {LOG_MESSAGES.find((d) => d.id === m.id)?.text}</li>
        {/each}
      </ul>
      <p class="todo">Coming later: how your time compares with your other runs, meteor gallery, material codex.</p>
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
  .g-terraforming { --ring: var(--cat-food); }
  .g-legacy { --ring: var(--gold); }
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
  .split { display: flex; justify-content: space-between; gap: 10px; font-size: 12px; }
  .split span:last-child { color: var(--teal); font-variant-numeric: tabular-nums; }
  summary { cursor: pointer; }
  .summary { padding: 6px 0 2px 14px; }
  .ach-run { font-size: 11px; color: var(--gold); margin: 4px 0; }
  .facts li { border: none; padding: 1px 0; font-size: 11px; color: var(--text-dim); }
  .void { color: var(--muted); text-decoration: line-through; }
  .not-counted { margin-left: 8px; padding: 0 6px; border: 1px solid var(--muted); border-radius: 3px; color: var(--muted); font-size: 11px; }
  .delta { margin-left: 8px; font-size: 11px; }
  .delta.faster { color: var(--teal); }
  .delta.slower { color: var(--red); }
  .mars-head { margin-top: 6px; font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }
  .facts.mars li { color: var(--text-dim); font-style: italic; }
  .m { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; }

</style>
