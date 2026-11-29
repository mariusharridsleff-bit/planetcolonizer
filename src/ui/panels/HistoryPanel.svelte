<script lang="ts">
  import Modal from './Modal.svelte';
  import { g } from '../game.svelte';
  import { ACHIEVEMENTS, LOG_MESSAGES, RESOURCES, type ResourceId } from '../../data';
  import { recordSeconds } from '../../core';
  import { amount, clock } from '../format';

  let s = $derived(g.s);
</script>

<Modal title="History">
  <div class="cols">
    <section>
      <h3>Achievements ({s.achievements.length}/{ACHIEVEMENTS.length}) · +{s.achievements.length} % production</h3>
      <ul>
        {#each ACHIEVEMENTS as a}
          <li class:got={s.achievements.includes(a.id)}><strong>{a.name}</strong> <small>{a.description}</small></li>
        {/each}
      </ul>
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
      <h3>Log archive</h3>
      <ul>
        {#each s.log as m}
          <li><small>{clock(m.arrivedAt)}</small> {LOG_MESSAGES.find((d) => d.id === m.id)?.text}</li>
        {/each}
      </ul>
      <p class="todo">Coming later: rebirth record splits, meteor gallery, boost collection, material codex.</p>
    </section>
  </div>
</Modal>

<style>
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
  h3 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--gold); margin: 0 0 6px; }
  ul { list-style: none; padding: 0; margin: 0 0 14px; }
  li { padding: 3px 0; border-bottom: 1px dashed var(--line); }
  li:not(.got) strong { color: var(--muted); }
  li.got strong { color: var(--teal); }
  small, .todo { color: var(--muted); font-size: 11px; }
</style>
