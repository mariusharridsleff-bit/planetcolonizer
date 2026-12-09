<script lang="ts">
  import { ACHIEVEMENTS, ACHIEVEMENT_BONUS, ACHIEVEMENT_GROUPS, ACHIEVEMENT_POPUP } from '../../data';
  import { pct } from '../format';
  import { achievementQueue, g, ui } from '../game.svelte';
  import { sfx } from '../feedback';
  import { autoclickWarning } from '../autoclickWarning.svelte';

  /** Each popup is its own block so the drop-in animation restarts for the next one. */
  let current = $derived(achievementQueue.ids[0]);
  let def = $derived(ACHIEVEMENTS.find((a) => a.id === current));
  let group = $derived(ACHIEVEMENT_GROUPS.find((x) => x.id === def?.group)?.name ?? '');
  let left = $state(0);
  let paused = $state(false);
  let showing = $state<string | undefined>(undefined);
  /** A short gap between two popups so they read as two. */
  let resting = $state(false);

  $effect(() => {
    // The autoclicker warning always comes first (Marius, 09.12): achievements wait behind it and
    // one that was showing starts over once the warning is closed.
    if (autoclickWarning.open) {
      showing = undefined;
      return;
    }
    if (!current || resting || showing === current) return;
    showing = current;
    left = ACHIEVEMENT_POPUP.seconds;
    sfx.achievement();
  });

  $effect(() => {
    if (!showing) return;
    const id = setInterval(() => {
      if (paused) return;
      left -= 0.1;
      if (left <= 0) next();
    }, 100);
    return () => clearInterval(id);
  });

  function next() {
    achievementQueue.ids.shift();
    showing = undefined;
    paused = false;
    resting = true;
    setTimeout(() => (resting = false), ACHIEVEMENT_POPUP.gapSeconds * 1000);
  }

  function open() {
    ui.update((u) => ({ ...u, panel: 'history' }));
    next();
  }

  let percent = $derived(def ? pct(ACHIEVEMENT_BONUS[def.tier]) : '');
</script>

{#if def && !resting && showing === current}
  {#key current}
    <button class="toast g-{def.group}" type="button" onclick={open}
      onpointerenter={() => (paused = true)} onpointerleave={() => (paused = false)}
      aria-live="polite" title="Open History">
      <span class="shine" aria-hidden="true"></span>
      <span class="row">
        <span class="badge" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" /><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" /></svg>
        </span>
        <span class="text">
          <span class="eyebrow">Achievement unlocked · {group}</span>
          <span class="name">{def.name}</span>
          <span class="desc">{def.description}</span>
        </span>
        <span class="bonus">
          <span class="pct">+{percent}</span>
          <span class="lbl">Production</span>
          <span class="count">{#if achievementQueue.ids.length > 1}<span class="more">+{achievementQueue.ids.length - 1} more · </span>{/if}{g.s.achievements.indexOf(def.id) + 1}/{ACHIEVEMENTS.length}</span>
        </span>
      </span>
      <span class="timer"><span style="width: {(left / ACHIEVEMENT_POPUP.seconds) * 100}%"></span></span>
    </button>
  {/key}
{/if}

<style>
  .toast {
    position: fixed; left: 50%; top: 64px; z-index: 60; width: 440px; padding: 0; text-align: left;
    display: block; overflow: hidden; cursor: pointer; font: inherit; color: var(--text);
    background: var(--panel-glass); backdrop-filter: blur(6px);
    border: 1px solid var(--gold-dim); border-radius: 8px;
    box-shadow: 0 0 0 1px rgba(242, 193, 78, 0.15), 0 12px 40px rgba(0, 0, 0, 0.6), 0 0 30px rgba(242, 193, 78, 0.12);
    animation: drop 0.55s cubic-bezier(0.2, 0.9, 0.3, 1.2) both;
  }
  .toast:focus-visible { outline: 1px solid var(--teal); }
  .shine {
    position: absolute; top: 0; bottom: 0; width: 30%; pointer-events: none;
    background: linear-gradient(100deg, transparent, rgba(242, 193, 78, 0.22), transparent);
    animation: shine 1.1s 0.25s ease-out both;
  }
  .row { display: flex; gap: 16px; align-items: center; padding: 14px 16px 12px; }
  .badge {
    flex: none; width: 52px; height: 52px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
    color: var(--gold); background: var(--gold-bg); border: 2px solid var(--ring);
    animation: pop 0.6s 0.15s cubic-bezier(0.2, 0.9, 0.3, 1.3) both, ring 1.2s 0.3s ease-out 2;
  }
  .g-colony { --ring: var(--cat-housing); }
  .g-expansion { --ring: var(--cat-landing); }
  .g-industry { --ring: var(--cat-factory); }
  .g-science { --ring: var(--cat-research); }
  .g-survival { --ring: var(--cat-oxygen); }
  .g-terraforming { --ring: var(--cat-food); }
  .g-legacy { --ring: var(--gold); }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .eyebrow { font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--gold); }
  .name { font-family: var(--font-display); font-weight: 500; font-size: 18px; letter-spacing: 0.06em; margin-top: 3px; }
  .desc { font-size: 12px; color: var(--text-dim); margin-top: 2px; }
  .bonus { flex: none; display: flex; flex-direction: column; align-items: flex-end; }
  .pct { font-size: 15px; font-weight: 600; color: var(--teal); }
  .lbl { font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
  .count { font-family: var(--font-mono); font-size: 11px; color: var(--text-dim); margin-top: 4px; }
  .timer { display: block; height: 2px; background: var(--line); }
  .timer span { display: block; height: 2px; background: var(--gold); transition: width 0.1s linear; }
  .more { color: var(--muted); }
  @keyframes drop {
    0% { transform: translate(-50%, -40px) scale(0.96); opacity: 0; }
    60% { transform: translate(-50%, 6px) scale(1.01); opacity: 1; }
    100% { transform: translate(-50%, 0) scale(1); opacity: 1; }
  }
  @keyframes pop {
    0% { transform: scale(0.2) rotate(-30deg); opacity: 0; }
    70% { transform: scale(1.18) rotate(4deg); opacity: 1; }
    100% { transform: scale(1) rotate(0); }
  }
  @keyframes shine { 0% { left: -40%; } 100% { left: 120%; } }
  @keyframes ring {
    0% { box-shadow: 0 0 0 0 rgba(242, 193, 78, 0.55); }
    100% { box-shadow: 0 0 0 18px rgba(242, 193, 78, 0); }
  }
  @media (prefers-reduced-motion: reduce) {
    .toast, .badge, .shine { animation: none; }
    .toast { transform: translateX(-50%); }
  }
</style>
