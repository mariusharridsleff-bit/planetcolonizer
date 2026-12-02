<script lang="ts">
  import { act, g, ui } from '../game.svelte';
  import { ACCIDENTS, LOG_MESSAGES } from '../../data';
  import { answerLog } from '../../core';
  import { clock } from '../format';

  let s = $derived(g.s);
  /** Compact log (Marius, 02.12): messages that need an answer first, then the newest few. */
  const COLLAPSED_COUNT = 3;
  let open = $state(false);
  const isPending = (m: (typeof s.log)[number]) => m.deadline !== null && m.answered === null && !m.expired;
  let newest = $derived([...s.log].reverse());
  let pending = $derived(newest.filter(isPending));
  let rest = $derived(newest.filter((m) => !isPending(m)));
  let messages = $derived([...pending, ...(open ? rest : rest.slice(0, COLLAPSED_COUNT))]);
  let hidden = $derived(open ? 0 : Math.max(0, rest.length - COLLAPSED_COUNT));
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

<section class="log" class:flash class:open bind:this={logEl}>
  <div class="head">
    <span class="eyebrow">Station log</span>
    {#if rest.length > COLLAPSED_COUNT}
      <button class="toggle" onclick={() => (open = !open)}>{open ? 'Show less ⌃' : `Log (${hidden} more) ⌄`}</button>
    {/if}
  </div>
  <div class="list">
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
  </div>
</section>

<style>
  .log { flex: 0 0 auto; display: flex; flex-direction: column; margin: 0 14px 14px; border: 1px solid var(--line); border-radius: 4px; background: var(--bg); max-height: 32vh; }
  .log.open { max-height: 60vh; }
  .head { display: flex; justify-content: space-between; align-items: center; padding: 6px 10px; border-bottom: 1px solid var(--line); }
  .eyebrow { font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--muted); }
  .toggle { border: 0; background: none; color: var(--teal); padding: 0; font-size: 11px; }
  .toggle:hover { color: var(--text); }
  .list { overflow-y: auto; padding: 2px 10px 6px; min-height: 0; }
  .msg { display: flex; flex-wrap: wrap; gap: 2px 6px; align-items: baseline; padding: 5px 0; border-bottom: 1px dashed var(--line); font-size: 11.5px; line-height: 1.35; }
  .msg:last-child { border-bottom: 0; }
  .time { font-family: var(--font-mono); color: var(--muted); font-size: 10px; }
  .from { color: var(--teal); font-size: 11px; }
  .text { color: var(--text-dim); }
  .dark .text { color: var(--muted); font-style: italic; }
  .alert .from { color: var(--red); }
  .pending { border: 1px solid var(--gold); border-radius: 3px; padding: 6px 7px; margin: 5px 0; background: var(--gold-bg); }
  .pending .text { color: var(--text); }
  .choices { display: flex; flex-wrap: wrap; gap: 4px 6px; align-items: center; width: 100%; margin-top: 3px; }
  button { background: var(--btn); color: var(--text); border: 1px solid var(--gold-dim); border-radius: 3px; padding: 3px 8px; font: inherit; font-size: 11px; cursor: pointer; }
  button:hover { border-color: var(--gold); }
  button small { color: var(--muted); margin-left: 4px; }
  .deadline { font-family: var(--font-mono); color: var(--gold); margin-left: auto; font-size: 11px; }
  .done { color: var(--teal); font-size: 11px; }
  .expired { color: var(--red); font-size: 11px; }
  .empty { color: var(--muted); font-size: 11px; padding: 6px 0; }
  .flash .pending { animation: blink 0.5s ease-in-out 5; }
  @keyframes blink { 50% { background: rgba(242, 193, 78, 0.22); } }
</style>
