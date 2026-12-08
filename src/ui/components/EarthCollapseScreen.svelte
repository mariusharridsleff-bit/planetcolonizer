<script lang="ts">
  import { EARTH_COLLAPSE, METEOR_COLOR_IDS, METEOR_COLORS, type MeteorColorId } from '../../data';
  import { meteorFor, pickMeteorColor } from '../../core';
  import { act, g } from '../game.svelte';
  import earth from '../../../assets/images/scene-earth.svg';

  /**
   * Earth's final transmission (Marius, 08.12): a big, quiet screen while Earth goes dark. It tells
   * why the end came so early (a second impactor, now on course for Mars) and then asks for your
   * favourite colour; the meteor will come in the colour furthest from it. Cannot be skipped.
   */
  const S = EARTH_COLLAPSE.screen;
  /** Seconds between the lines fading in. */
  const LINE_GAP = 2.6;
  const FIRST_LINE = 2.4;

  let step = $state<'transmission' | 'color'>('transmission');
  let color = $state<MeteorColorId | null>(g.s.legacy.favoriteColor);
  let meteor = $derived(color ? meteorFor(g.s, color) : null);
  let meteorHex = $derived(meteor && meteor !== 'rainbow' ? METEOR_COLORS[meteor].hex : '#ffffff');
  const continueAt = FIRST_LINE + S.lines.length * LINE_GAP;
</script>

<div class="backdrop" role="dialog" aria-modal="true" aria-labelledby="collapse-title">
  <div class="earth" aria-hidden="true"><img src={earth} alt="" /></div>
  <div class="text">
    <div class="eyebrow">{S.eyebrow}</div>
    {#if step === 'transmission'}
      <h2 id="collapse-title">{S.title}</h2>
      {#each S.lines as line, i}
        <p class="line" style="animation-delay: {FIRST_LINE + i * LINE_GAP}s">{line}</p>
      {/each}
      <button class="line" style="animation-delay: {continueAt}s" onclick={() => (step = 'color')}>Continue</button>
    {:else}
      <h2 id="collapse-title">{S.colorTitle}</h2>
      <p>{S.colorText}</p>
      <div class="swatches">
        {#each METEOR_COLOR_IDS as id}
          <button class="swatch" class:on={color === id} style="--c: {METEOR_COLORS[id].hex}" onclick={() => (color = id)} aria-pressed={color === id} aria-label={METEOR_COLORS[id].name}>
            <span></span>
          </button>
        {/each}
      </div>
      <p class="meteor">
        {#if color && meteor}
          {#if meteor === 'rainbow'}It comes as a <strong class="rainbow-text">rainbow</strong>.
          {:else}It comes in <strong style="color: {meteorHex}">{METEOR_COLORS[meteor].name}</strong>.{/if}
        {:else}&nbsp;{/if}
      </p>
      <button class="primary" disabled={!color} onclick={() => color && act((s) => pickMeteorColor(s, color!))}>That is my colour</button>
    {/if}
  </div>
</div>

<style>
  .backdrop { position: fixed; inset: 0; z-index: 60; display: grid; grid-template-columns: 1fr 1fr; align-items: center; gap: 40px; padding: 0 8vw; background: #05080d; animation: fade 3s ease-out; }
  .earth { display: grid; place-items: center; }
  /* Earth goes dark over the first lines of the transmission. */
  .earth img { width: 100%; max-width: 620px; animation: dark 14s ease-in forwards; }
  .text { max-width: 520px; }
  .eyebrow { font-size: 10px; text-transform: uppercase; letter-spacing: 0.14em; color: var(--gold); margin-bottom: 6px; }
  h2 { margin: 0 0 18px; font-family: var(--font-display); font-weight: 500; font-size: 28px; letter-spacing: 0.08em; color: var(--text); }
  p { margin: 0 0 14px; color: var(--text-dim); line-height: 1.6; font-size: 14px; }
  .line { opacity: 0; animation: line 1.6s ease-out forwards; }
  button { background: var(--btn); color: var(--teal); border: 1px solid var(--teal); border-radius: 3px; padding: 7px 18px; font: inherit; cursor: pointer; }
  button:disabled { opacity: 0.4; cursor: default; }
  .primary { background: var(--gold); color: var(--bg); border-color: var(--gold); font-weight: 600; }
  .swatches { display: flex; gap: 10px; margin: 6px 0 12px; }
  .swatch { padding: 3px; border-radius: 50%; border: 1px solid var(--line); background: transparent; }
  .swatch span { display: block; width: 30px; height: 30px; border-radius: 50%; background: var(--c); }
  .swatch.on { border-color: var(--gold); box-shadow: 0 0 10px var(--c); }
  .meteor { min-height: 22px; }
  .rainbow-text { background: linear-gradient(90deg, #e5484d, #f2c14e, #4cc38a, #3fd0e0, #9b6bff); background-clip: text; -webkit-background-clip: text; color: transparent; }
  @keyframes fade { from { opacity: 0; } }
  @keyframes line { from { opacity: 0; translate: 0 6px; } to { opacity: 1; translate: 0 0; } }
  @keyframes dark { from { filter: brightness(1) saturate(1); } to { filter: brightness(0.22) saturate(0.3); } }
  @media (prefers-reduced-motion: reduce) { .line, .earth img, .backdrop { animation-duration: 0.01s; animation-delay: 0s !important; } }
</style>
