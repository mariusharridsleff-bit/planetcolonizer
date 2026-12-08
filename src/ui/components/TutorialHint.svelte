<script lang="ts">
  import { onDestroy } from 'svelte';
  import { g } from '../game.svelte';
  import { TUTORIAL, type TutorialHintDef } from '../../data';
  import { tutorialHint, tutorialHintDone } from '../../core';
  import { isScenesOn } from '../prefs';
  import exodusIcon from '../../../assets/icons/icon-exodus-command.svg?raw';
  import { hintPrefs, markHintSeen, setHints } from '../hints.svelte';

  /**
   * Tutorial hints (Marius, 08.12): one short tip at a time in the first minutes, next to the part
   * of the screen it is about. "Got it" closes it; "Hide hints" turns them all off (Settings turns
   * them back on). A hint that has done its job (e.g. the Solar Panel is printed) closes by itself.
   */
  const CARD_W = 260;
  const MARGIN = 10;

  /** Wall-clock ms until which no new hint shows (a short breather after one closes). */
  let pauseUntil = $state(0);
  let now = $state(Date.now());
  let shown: TutorialHintDef | null = null;
  let pos = $state<{ left: number; top: number } | null>(null);
  let glowing: Element | null = null;

  let sceneUp = $derived(g.s.scenes.queue.length > 0 && isScenesOn());
  let candidate = $derived(hintPrefs.on ? tutorialHint(g.s, hintPrefs.seen) : null);
  let hint = $derived(!sceneUp && now >= pauseUntil ? candidate : null);

  const timer = setInterval(() => {
    now = Date.now();
    place();
  }, 400);
  onDestroy(() => {
    clearInterval(timer);
    glow(null);
  });

  // A hint that disappears (done, or the window passed) counts as seen once it was on screen.
  $effect(() => {
    const h = hint;
    if (shown && shown.id !== h?.id) {
      if (tutorialHintDone(g.s, shown)) markHintSeen(shown.id);
    }
    shown = h;
    place();
  });

  function glow(el: Element | null) {
    if (el === glowing) return;
    glowing?.classList.remove('tip-glow');
    el?.classList.add('tip-glow');
    glowing = el;
  }

  /** Put the card beside its anchor (left of it, below it or above it), or bottom left. */
  function place() {
    if (!hint) return glow(null), (pos = null);
    const el = document.querySelector(`[data-tip="${hint.anchor}"]`);
    const r = el?.getBoundingClientRect();
    if (!el || !r || r.width === 0) {
      glow(null);
      pos = null;
      return;
    }
    glow(el);
    // Anchors in the right column (goal, manual work, log) get the card to their left, so it never covers them.
    if (r.left > window.innerWidth * 0.6) {
      pos = { left: Math.max(MARGIN, r.left - CARD_W - MARGIN), top: Math.min(Math.max(MARGIN, r.top), window.innerHeight - 130) };
      return;
    }
    const left = Math.min(Math.max(MARGIN, r.left + r.width / 2 - CARD_W / 2), window.innerWidth - CARD_W - MARGIN);
    const below = r.bottom + MARGIN;
    const top = below + 110 < window.innerHeight ? below : Math.max(MARGIN, r.top - 110 - MARGIN);
    // A big anchor (the planet) gets the card inside its lower edge instead.
    pos = r.height > window.innerHeight * 0.5 ? { left, top: r.bottom - 130 } : { left, top };
  }

  function gotIt() {
    if (!hint) return;
    const id = hint.id;
    pauseUntil = Date.now() + TUTORIAL.gapSeconds * 1000;
    now = Date.now();
    markHintSeen(id);
  }
</script>

{#if hint}
  <div class="tip" role="status" style={pos ? `left:${pos.left}px;top:${pos.top}px;width:${CARD_W}px` : `width:${CARD_W}px`} class:corner={!pos}>
    <div class="eyebrow"><span class="icon" aria-hidden="true">{@html exodusIcon}</span>Exodus Command · Hint</div>
    <p>{hint.text}</p>
    <div class="row">
      <button class="ok" onclick={gotIt}>Got it</button>
      <button class="off" title="Turn all hints off. Settings turns them back on." onclick={() => setHints(false)}>Hide hints</button>
    </div>
  </div>
{/if}

<style>
  .tip {
    position: fixed; z-index: 40; background: var(--panel); border: 1px solid var(--teal); border-radius: 4px;
    padding: 8px 10px; font-size: 12px; color: var(--text); box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45);
    animation: tip-in 0.25s ease-out;
  }
  .tip.corner { left: 64px; bottom: 16px; }
  .icon { display: inline-flex; width: 14px; height: 14px; margin-right: 6px; vertical-align: -3px; }
  .icon :global(svg) { width: 14px; height: 14px; }
  .eyebrow { font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--teal); }
  p { margin: 4px 0 8px; line-height: 1.4; }
  .row { display: flex; gap: 8px; align-items: center; }
  button { font: inherit; font-size: 11px; cursor: pointer; border-radius: 4px; }
  .ok { background: var(--btn); color: var(--text); border: 1px solid var(--line); padding: 3px 10px; }
  .ok:hover { border-color: var(--teal); }
  .off { background: none; border: 0; color: var(--muted); padding: 3px 0; margin-left: auto; }
  .off:hover { color: var(--text); }
  :global(.tip-glow) { box-shadow: 0 0 0 1px var(--teal), 0 0 12px rgba(80, 220, 200, 0.35) !important; border-radius: 4px; }
  @keyframes tip-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
</style>
