<script lang="ts">
  import { BOOSTS, METEOR_COLOR_IDS, METEOR_COLORS, REBIRTH, type MeteorColorId, type RebirthBoostId } from '../../data';
  import { boostStacks, canRebirth, meteorFor, rebirth, rebirthOffer } from '../../core';
  import { g, startNewRun } from '../game.svelte';
  import { fadeOutMusic, playSfx } from '../audio';
  import LeaderNameField from './LeaderNameField.svelte';

  /**
   * Rebirth (Marius, 28.11 and 08.12): pick your favourite colour, then one of three random boosts,
   * then the meteor in the opposite colour wipes the colony and a new run starts. It opens by itself
   * when the countdown after the run's goal is over, and cannot be closed.
   */
  // The colour is usually picked at Earth's final transmission already (Marius, 08.12).
  let step = $state<'color' | 'boost' | 'meteor'>(g.s.arrivals.collapseSeen && g.s.legacy.favoriteColor ? 'boost' : 'color');
  let color = $state<MeteorColorId | null>(g.s.legacy.favoriteColor);
  let boost = $state<RebirthBoostId | null>(null);

  // Drawn once and kept in the save, so it is the same three after a reload.
  const offer = rebirthOffer(g.s);
  // Marius, 09.12: the first rebirth asks for an optional colony leader name (also in Settings).
  const askLeader = g.s.rebirths === 0 && !g.s.legacy.leaderName && !g.s.legacy.leaderAsked;
  let stacks = $derived(boostStacks(g.s));
  let meteor = $derived(color ? meteorFor(g.s, color) : null);
  let meteorHex = $derived(meteor && meteor !== 'rainbow' ? METEOR_COLORS[meteor].hex : '#ffffff');

  function summon() {
    if (!color || !boost || !canRebirth(g.s)) return;
    const next = rebirth($state.snapshot(g.s) as typeof g.s, boost, color);
    if (!next) return;
    step = 'meteor';
    fadeOutMusic();
    playSfx(meteor === 'rainbow' ? 'rainbowMeteor' : 'meteor');
    setTimeout(() => startNewRun(next), REBIRTH.meteorSeconds * 1000);
  }
</script>

<div class="backdrop" role="presentation">
  {#if step === 'meteor'}
    <div class="impact" class:rainbow={meteor === 'rainbow'} style="--meteor: {meteorHex}" aria-live="assertive">
      <div class="streak"></div>
      <div class="flash"></div>
      <p class="impact-text">Impact. Rebirth #{g.s.rebirths + 1}</p>
    </div>
  {:else}
    <div class="card" role="dialog" aria-modal="true" aria-labelledby="rebirth-title">
      <div class="eyebrow">Rebirth #{g.s.rebirths + 1}</div>
      {#if step === 'color'}
        <h2 id="rebirth-title">Pick your favourite colour</h2>
        <p>Mars is green and a billion people live here. Now a meteor is coming, in the opposite colour of the one you pick. Everything is wiped except you, the Escape Capsule at Base Alpha, your boosts and your achievements.</p>
        <div class="swatches">
          {#each METEOR_COLOR_IDS as id (id)}
            <button class="swatch" class:on={color === id} style="--c: {METEOR_COLORS[id].hex}" onclick={() => (color = id)} aria-pressed={color === id}>
              <span class="dot"></span>{METEOR_COLORS[id].name}
            </button>
          {/each}
        </div>
        {#if color && meteor}
          <p class="meteor-note">
            {#if meteor === 'rainbow'}The 10th meteor is a <strong class="rainbow-text">rainbow</strong>.
            {:else}Your meteor: <strong style="color: {meteorHex}">{METEOR_COLORS[meteor].name}</strong>.{/if}
          </p>
        {/if}
        <div class="row">
          <button class="primary" disabled={!color} onclick={() => (step = 'boost')}>Next: pick a boost</button>
        </div>
      {:else}
        <h2 id="rebirth-title">Pick one boost to keep</h2>
        <p>Three boosts drawn from the pool. The one you pick stays with you in every run after this one, and boosts stack.</p>
        <div class="offer">
          {#each offer as id (id)}
            {@const def = BOOSTS[id]}
            <button class="boost" class:on={boost === id} class:rare={def.rare} onclick={() => (boost = id)} aria-pressed={boost === id}>
              {#if def.rare}<em class="tag">Rare</em>{/if}
              <strong>{def.name}</strong>
              <span>{def.description}</span>
              {#if stacks[id]}<small>You have it ×{stacks[id]}. Picking it again stacks.</small>{/if}
            </button>
          {/each}
        </div>
        {#if askLeader}
          <p class="leader-ask">One more thing: what should History call you? You can leave it empty and set it later in Settings.</p>
          <LeaderNameField compact />
        {/if}
        <div class="row">
          <button class="primary meteor-btn" style="--meteor: {meteorHex}" disabled={!boost} onclick={summon}>☄ Keep this boost</button>
          <button onclick={() => (step = 'color')}>Back</button>
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .backdrop { position: fixed; inset: 0; z-index: 70; display: grid; place-items: center; background: rgba(5, 8, 13, 0.75); backdrop-filter: blur(3px); }
  .card { width: 560px; background: var(--panel-glass); border: 1px solid var(--gold); border-radius: 6px; padding: 16px 20px 18px; box-shadow: 0 0 40px rgba(242, 193, 78, 0.12); }
  .eyebrow { font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--gold); }
  h2 { margin: 4px 0 8px; font-family: var(--font-display); font-weight: 500; font-size: 20px; letter-spacing: 0.08em; }
  p { margin: 0 0 10px; color: var(--text-dim); line-height: 1.5; font-size: 13px; }
  button { background: var(--btn); color: var(--text); border: 1px solid var(--line); border-radius: 3px; padding: 6px 12px; font: inherit; font-size: 12px; cursor: pointer; }
  button:hover:not(:disabled) { border-color: var(--teal); }
  button:disabled { opacity: 0.45; cursor: default; }
  .row { display: flex; gap: 6px; margin-top: 14px; }
  .primary { background: var(--gold); color: var(--bg); border-color: var(--gold); font-weight: 600; }
  .meteor-btn { box-shadow: 0 0 14px var(--meteor); }
  .swatches { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
  .swatch { display: flex; align-items: center; gap: 8px; }
  .swatch .dot { width: 14px; height: 14px; border-radius: 50%; background: var(--c); box-shadow: 0 0 6px var(--c); }
  .swatch.on, .boost.on { border-color: var(--gold); background: var(--card); }
  .meteor-note { margin-top: 10px; }
  .rainbow-text { background: linear-gradient(90deg, #e5484d, #f2c14e, #4cc38a, #3fd0e0, #9b6bff); background-clip: text; -webkit-background-clip: text; color: transparent; }
  .offer { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .boost { display: flex; flex-direction: column; gap: 6px; text-align: left; padding: 10px; min-height: 110px; border-radius: 6px; }
  .boost strong { font-size: 13px; color: var(--gold); }
  .boost span { font-size: 12px; color: var(--text-dim); line-height: 1.4; }
  .boost small { color: var(--teal); font-size: 11px; }
  .boost.rare { border-color: var(--gold); background: linear-gradient(160deg, rgba(242, 193, 78, 0.18), transparent 60%); box-shadow: 0 0 14px rgba(242, 193, 78, 0.25); }
  .tag { font-style: normal; font-size: 9px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--bg); background: var(--gold); border-radius: 2px; padding: 1px 5px; align-self: flex-start; }

  .impact { position: fixed; inset: 0; overflow: hidden; pointer-events: none; }
  .streak { position: absolute; top: -20vh; right: -20vw; width: 18px; height: 18px; border-radius: 50%; background: #fff;
    box-shadow: 0 0 20px 8px var(--meteor), 0 0 60px 20px var(--meteor);
    animation: fall 2.2s cubic-bezier(0.5, 0, 0.9, 0.6) forwards; }
  .streak::after { content: ''; position: absolute; top: 50%; left: 50%; width: 260px; height: 6px; transform-origin: 0 50%; transform: rotate(-35deg);
    background: linear-gradient(90deg, var(--meteor), transparent); border-radius: 3px; }
  .flash { position: absolute; inset: 0; background: radial-gradient(circle at 45% 55%, #fff 0%, var(--meteor) 30%, transparent 70%); opacity: 0;
    animation: flash 1.8s ease-out 2.1s forwards; }
  .impact-text { position: absolute; left: 0; right: 0; bottom: 18%; text-align: center; font-family: var(--font-display); font-size: 28px; letter-spacing: 0.2em; color: #fff; opacity: 0;
    animation: text 1.2s ease-out 2.6s forwards; }
  .rainbow .streak { animation: fall 2.2s cubic-bezier(0.5, 0, 0.9, 0.6) forwards, hue 0.6s linear infinite; }
  .rainbow .flash { background: conic-gradient(from 0deg, #e5484d, #f2c14e, #4cc38a, #3fd0e0, #4a7dff, #9b6bff, #e5484d); }
  @keyframes fall { to { top: 55vh; right: 55vw; width: 40px; height: 40px; } }
  @keyframes flash { 0% { opacity: 0; } 15% { opacity: 1; } 100% { opacity: 0.9; } }
  @keyframes text { to { opacity: 1; } }
  @keyframes hue { to { filter: hue-rotate(360deg); } }
</style>
