<script lang="ts">
  import { NAME_RULES } from '../../data';
  import { cleanName, nameAllowed, setLeaderName, suggestName } from '../../core';
  import { act, g } from '../game.svelte';

  /**
   * Colony leader name (Marius, 09.12): optional, shown in History and later on a leaderboard.
   * Asked at the first rebirth and settable in Settings. Goes through the same name filter as bases.
   */
  let { compact = false }: { compact?: boolean } = $props();
  let draft = $state(g.s.legacy.leaderName ?? '');
  let error = $state('');
  let suggestion = $state('');
  let saved = $state('');

  function save() {
    saved = '';
    suggestion = '';
    const clean = cleanName(draft, NAME_RULES.maxLength.leader);
    if (clean && !nameAllowed(clean)) {
      error = 'Name not allowed.';
      suggestion = suggestName(Date.now());
      return;
    }
    const kept = act((st) => setLeaderName(st, draft));
    if (kept === null) return;
    error = '';
    draft = kept;
    saved = kept ? 'Saved.' : 'Name cleared.';
  }
  function useSuggestion() {
    draft = suggestion;
    suggestion = '';
    error = '';
  }
</script>

<div class="leader" class:compact>
  <label for="leader-name">Colony leader name <small>(optional)</small></label>
  <div class="line">
    <input id="leader-name" maxlength={NAME_RULES.maxLength.leader} placeholder="Your name in History" bind:value={draft} oninput={() => (saved = '')} onkeydown={(e) => e.key === 'Enter' && save()} />
    <button onclick={save}>Save</button>
  </div>
  {#if error}<small class="err">{error}{#if suggestion}{' '}How about <button class="suggest" onclick={useSuggestion}>{suggestion}</button>?{/if}</small>{/if}
  {#if saved}<small class="ok">{saved}</small>{/if}
</div>

<style>
  .leader { display: flex; flex-direction: column; gap: 4px; margin: 4px 0 12px; font-size: 13px; }
  .leader small { color: var(--muted); }
  .line { display: flex; gap: 6px; }
  input { background: var(--card); color: var(--text); border: 1px solid var(--line); border-radius: 3px; padding: 4px 6px; font: inherit; font-size: 13px; width: 16em; }
  input:focus { border-color: var(--teal); outline: none; }
  button { background: var(--btn); color: var(--text); border: 1px solid var(--line); border-radius: 3px; padding: 4px 10px; font: inherit; font-size: 12px; cursor: pointer; }
  button:hover { border-color: var(--teal); }
  .leader small.err { color: var(--red); font-size: 11px; }
  .leader small.ok { color: var(--teal); font-size: 11px; }
  .suggest { background: none; border: none; padding: 0; color: var(--teal); text-decoration: underline; font-size: 11px; }
  .compact { margin: 8px 0; }
</style>
