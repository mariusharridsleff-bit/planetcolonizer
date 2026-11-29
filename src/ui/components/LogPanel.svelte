<script lang="ts">
  import { act, g, ui } from '../game.svelte';
  import { ACCIDENTS, LOG_MESSAGES } from '../../data';
  import { answerLog } from '../../core';
  import { clock } from '../format';

  let s = $derived(g.s);
  let messages = $derived([...s.log].reverse());
  let accidents = $derived(s.accidents.map((a) => ({ a, def: ACCIDENTS.find((d) => d.id === a.id)! })));
  const def = (id: string) => LOG_MESSAGES.find((m) => m.id === id)!;
  let logEl: HTMLElement;
  let flash = $state(false);
  // An alert about a pending message scrolls the log to it and makes it blink.
  $effect(() => {
    if (!$ui.logFlash) return;
    flash = true;
    logEl?.querySelector('.pending')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const t = setTimeout(() => (flash = false), 2500);
    return () => clearTimeout(t);
  });
</script>

<section class="log" class:flash bind:this={logEl}>
  <div class="eyebrow">Station log</div>
  {#each accidents as { a, def: d }}
    <div class="msg alert">
      <span class="from">⚠ {d.name}</span>
      <span class="text">{a.warning > 0 ? `Incoming in ${Math.ceil(a.warning)} s. ${d.hint}` : a.outcome ?? d.hint}</span>
    </div>
  {/each}
  {#each messages as m (m.id)}
    {@const d = def(m.id)}
    <div class="msg" class:dark={d.tone === 'dark'} class:pending={m.deadline !== null && m.answered === null && !m.expired}>
      <span class="time">{clock(m.arrivedAt)}</span>
      <span class="from">{d.from}</span>
      <span class="text">“{d.text}”</span>
      {#if d.choices}
        <div class="choices">
          {#if m.answered !== null}
            <span class="done">You chose: {d.choices[m.answered]?.label}</span>
          {:else if m.expired}
            <span class="expired">No answer. The stations noticed.</span>
          {:else}
            {#each d.choices as c, i}
              <button onclick={() => act((st) => answerLog(st, m.id, i))} title={c.hint}>{c.label} <small>{c.hint}</small></button>
            {/each}
            <span class="deadline">{clock(m.deadline ?? 0)}</span>
          {/if}
        </div>
      {/if}
    </div>
  {:else}
    <div class="empty">No messages yet. The space stations are watching.</div>
  {/each}
</section>

<style>
  .log { padding: 10px 16px; overflow-y: auto; border-top: 1px solid var(--line); background: var(--panel); }
  .eyebrow { font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--muted); margin-bottom: 6px; }
  .msg { display: flex; flex-wrap: wrap; gap: 4px 10px; align-items: baseline; padding: 6px 0; border-bottom: 1px dashed var(--line); font-size: 13px; }
  .time { font-family: var(--font-mono); color: var(--muted); font-size: 11px; }
  .from { color: var(--teal); font-size: 12px; }
  .dark .text { color: var(--muted); font-style: italic; }
  .alert .from { color: var(--red); }
  .pending { background: linear-gradient(90deg, var(--gold-bg), transparent); }
  .choices { display: flex; gap: 8px; align-items: center; width: 100%; padding-left: 52px; }
  button { background: var(--btn); color: var(--text); border: 1px solid var(--gold-dim); border-radius: 3px; padding: 4px 10px; font: inherit; font-size: 12px; cursor: pointer; }
  button:hover { border-color: var(--gold); }
  button small { color: var(--muted); margin-left: 4px; }
  .deadline { font-family: var(--font-mono); color: var(--gold); margin-left: auto; }
  .done { color: var(--teal); font-size: 12px; }
  .expired { color: var(--red); font-size: 12px; }
  .empty { color: var(--muted); font-size: 12px; }
  .flash .pending { animation: blink 0.5s ease-in-out 5; }
  @keyframes blink { 50% { background: rgba(242, 193, 78, 0.18); } }
</style>
