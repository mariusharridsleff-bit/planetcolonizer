<script lang="ts">
  import { act, g } from '../game.svelte';
  import { SCENES, type SceneImage } from '../../data';
  import { dismissScene, markScenesSeen } from '../../core';
  import { isScenesOn } from '../prefs';
  import landing from '../../../assets/images/scene-landing.svg';
  import dome from '../../../assets/images/scene-dome.svg';
  import colonist from '../../../assets/images/scene-colonist.svg';
  import secondBase from '../../../assets/images/scene-second-base.svg';
  import rain from '../../../assets/images/scene-rain.svg';
  import bird from '../../../assets/images/scene-bird.svg';
  import earth from '../../../assets/images/scene-earth.svg';

  /** Chapter scenes at the big moments (first impression, first dome, first colonist…). */
  const IMAGES: Record<SceneImage, string> = { landing, dome, colonist, secondBase, rain, bird, earth };
  let scene = $derived(SCENES.find((d) => d.id === g.s.scenes.queue[0]));

  // Players who switched scenes off never see them; the moments still count as seen.
  $effect(() => {
    if (scene && !isScenesOn()) act((s) => markScenesSeen(s));
  });
</script>

{#if scene && isScenesOn()}
  <div class="backdrop">
    <div class="scene" class:small={!scene.image} role="dialog" aria-modal="true" aria-label={scene.title}>
      {#if scene.image}<img src={IMAGES[scene.image]} alt="" />{/if}
      <div class="body">
        <div class="eyebrow">{scene.eyebrow}</div>
        <h2>{scene.title}</h2>
        {#each scene.text as p}<p>{p}</p>{/each}
        {#if scene.from}<div class="from">— {scene.from}</div>{/if}
        <button onclick={() => act((s) => dismissScene(s))}>Continue</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .backdrop { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; background: rgba(5, 8, 13, 0.6); backdrop-filter: blur(3px); animation: fade 0.6s ease-out; }
  .scene { width: 560px; background: var(--panel-glass); border: 1px solid var(--line); border-radius: 6px; overflow: hidden; box-shadow: 0 0 40px rgba(62, 230, 214, 0.08); }
  .scene.small { width: 400px; border-color: var(--gold-dim); box-shadow: 0 0 40px rgba(242, 193, 78, 0.1); }
  .scene.small .body { padding: 18px 20px 16px; text-align: center; }
  .scene.small h2 { font-size: 22px; }
  .from { margin: 2px 0 4px; font-size: 11px; letter-spacing: 0.08em; color: var(--muted); }
  img { display: block; width: 100%; aspect-ratio: 640 / 260; }
  .body { padding: 14px 18px 16px; }
  .eyebrow { font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--gold); }
  h2 { margin: 4px 0 8px; font-family: var(--font-display); font-weight: 500; font-size: 20px; letter-spacing: 0.08em; }
  p { margin: 0 0 8px; color: var(--text-dim); line-height: 1.5; }
  button { margin-top: 6px; background: var(--btn); color: var(--teal); border: 1px solid var(--teal); border-radius: 3px; padding: 6px 16px; font: inherit; cursor: pointer; }
  button:active { translate: 0 1px; }
  @keyframes fade { from { opacity: 0; } }
</style>
