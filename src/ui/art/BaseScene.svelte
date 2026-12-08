<script lang="ts">
  import { BUILDINGS, BUILDING_ART, EXTRA_ART, SCENE, type BuildingId } from '../../data';
  import { efficiencyOf, upgradeBoost, type Base, type PlacedBuilding } from '../../core';
  import { g } from '../game.svelte';
  import BuildingArt from './BuildingArt.svelte';
  import { artStateOf, artTypeOf, printProgress, stackArtState, type ArtState } from './artState';
  import { layoutScene } from './sceneLayout';

  /**
   * The base scene (step 4 of the visuals plan, Marius 02.12): the dome in the middle, every building
   * around it as a live drawing. Click a building to open it.
   */
  interface Props {
    base: Base;
    /** Types to make glow (alerts point at them). */
    flash?: (type: BuildingId) => boolean;
    onselect: (type: BuildingId) => void;
  }
  let { base, flash = () => false, onselect }: Props = $props();

  let s = $derived(g.s);
  let day = $derived(g.t?.day ?? true);
  let groups = $derived.by(() => {
    const map = new Map<BuildingId, PlacedBuilding[]>();
    for (const b of base.buildings) map.set(b.type, [...(map.get(b.type) ?? []), b]);
    return map;
  });
  let layout = $derived(layoutScene([...groups].map(([type, list]) => ({ type, count: list.length }))));

  const stateOf = (b: PlacedBuilding) =>
    artStateOf(b, base, day, efficiencyOf(b, 1, s.currentBaseId === base.id, upgradeBoost(s, b.type)));
  /** Copy i of a stack shows building i (nearest the dome = first built); the rest share the stack state. */
  function copyState(type: BuildingId, copy: number): { state: ArtState; progress: number; art: BuildingId } {
    const list = groups.get(type) ?? [];
    const b = list[copy];
    if (!b) return { state: stackArtState(list.map(stateOf)), progress: 1, art: type };
    return { state: stateOf(b), progress: printProgress(b), art: artTypeOf(b) };
  }
  function title(type: BuildingId): string {
    const n = groups.get(type)?.length ?? 0;
    return `${BUILDINGS[type].name}${n > 1 ? ` ×${n}` : ''} · click to open`;
  }
  const running = (type: BuildingId) => (groups.get(type) ?? []).some((b) => ['running', 'boost'].includes(stateOf(b)));

  // A drop pod lands by the dome when new colonists arrive.
  let lastArrived = -1;
  let pod = $state(0);
  $effect(() => {
    const n = s.stats.colonistsArrived;
    if (lastArrived >= 0 && n > lastArrived && s.currentBaseId === base.id) {
      pod++;
      const id = pod;
      setTimeout(() => { if (pod === id) pod = 0; }, 5200);
    }
    lastArrived = n;
  });
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;

  // A base wider than the scene scrolls sideways; start with the dome in the middle.
  let scroller: HTMLDivElement | undefined = $state();
  let lastSpan = 1;
  $effect(() => {
    const span = layout.span;
    if (!scroller || span === lastSpan) return;
    lastSpan = span;
    scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) / 2;
  });
</script>

<div class="scene" class:night={!day} style={`aspect-ratio:${SCENE.width} / ${SCENE.height}`} bind:this={scroller}>
<div class="content" style={`width:${layout.span * 100}%`}>
  <svg class="land" viewBox={`0 0 ${SCENE.width} ${SCENE.height}`} preserveAspectRatio="none" aria-hidden="true">
    <path d={`M0 ${SCENE.back.ground - 22} Q110 ${SCENE.back.ground - 38} 240 ${SCENE.back.ground - 26} T470 ${SCENE.back.ground - 30} T650 ${SCENE.back.ground - 20} V${SCENE.height} H0Z`} class="hills" />
    <path d={`M0 ${SCENE.back.ground} Q200 ${SCENE.back.ground - 6} 330 ${SCENE.back.ground - 2} T650 ${SCENE.back.ground} V${SCENE.height} H0Z`} class="ground" />
    <rect x="0" y={SCENE.front.ground} width={SCENE.width} height={SCENE.height - SCENE.front.ground} class="near" />
  </svg>
  {#if day}<span class="sun" style={`left:${100 - 16 / layout.span}%;top:${pct(26, SCENE.height)}`}></span>{/if}

  {#each layout.conveyors as c (c.from + c.to)}
    <span class="belt" class:on={running(c.from) || running(c.to)} style={`left:${c.left}%;top:${c.top}%;width:${c.width}%`}></span>
  {/each}

  {#each layout.items as it (it.type + it.copy)}
    {@const cs = copyState(it.type, it.copy)}
    <button class="item" class:flash={flash(it.type)} class:center={it.row === 'center'}
      style={`left:${it.left}%;top:${it.top}%;width:${it.width}%`} title={title(it.type)} onclick={() => onselect(it.type)}>
      <BuildingArt art={BUILDING_ART[cs.art]} category={BUILDINGS[it.type].category} state={cs.state} progress={cs.progress} label={BUILDINGS[it.type].name} />
    </button>
  {/each}

  {#each layout.signs as sg (sg.type)}
    <span class="sign" style={`left:${sg.left}%;top:${sg.top}%`}>×{sg.count}</span>
  {/each}

  {#if pod}
    {#key pod}
      <span class="pod" style={`left:58%;top:${pct(SCENE.center.ground - 62, SCENE.height)};width:${pct(160 * 0.5, SCENE.width)}`}>
        <BuildingArt art={EXTRA_ART.dropPod} category="equipment" label="Drop pod landing" />
      </span>
    {/key}
  {/if}
</div>
</div>

<style>
  .scene { position: relative; width: 100%; overflow-x: auto; overflow-y: hidden; scrollbar-width: thin; background: linear-gradient(#0b1320, #24140f 62%, #4a1d0f); }
  .scene.night { background: radial-gradient(1px 1px at 12% 18%, #fff9, transparent), radial-gradient(1px 1px at 38% 9%, #fff7, transparent),
      radial-gradient(1px 1px at 63% 22%, #fff8, transparent), radial-gradient(1px 1px at 86% 12%, #fff6, transparent),
      linear-gradient(#03060b, #0d0c12 62%, #22110a); }
  .content { position: relative; height: 100%; min-width: 100%; }
  .land { position: absolute; inset: 0; width: 100%; height: 100%; }
  .hills { fill: #3a170b; opacity: 0.75; }
  .ground { fill: #6e2c14; }
  .near { fill: #4f1f0d; }
  .night .hills { fill: #1f0d07; }
  .night .ground { fill: #3c180b; }
  .night .near { fill: #2b1108; }
  /* Lit windows at night (Marius, 08.12: "koselig"): warm, steady, with a soft glow. Dark in a brownout or when off. */
  .night :global(.building-art:not(.is-off):not(.is-brownout):not(.is-printing) .ba-blink) {
    fill: #ffd27a; filter: drop-shadow(0 0 2px #ffb84d) drop-shadow(0 0 5px rgba(255, 170, 70, 0.55)); animation: scene-window 11s ease-in-out infinite;
  }
  .night :global(.building-art.is-brownout .ba-blink), .night :global(.building-art.is-off .ba-blink) { opacity: 0.08; animation: none; }
  @keyframes -global-scene-window { 0%, 100% { opacity: 1; } 40% { opacity: 0.85; } 70% { opacity: 0.95; } }
  .sun { position: absolute; width: 8px; height: 8px; border-radius: 50%; background: #fff1e0; box-shadow: 0 0 18px 8px rgba(242, 193, 78, 0.25); }
  /* Only the drawn shapes take clicks, so the empty corners of a drawing never hide its neighbour. */
  .item { position: absolute; padding: 0; border: 0; background: none; cursor: pointer; line-height: 0; pointer-events: none; }
  .item :global(svg *) { pointer-events: visiblePainted; }
  .item:focus-visible { outline: 1px solid var(--teal); }
  .item:hover { filter: drop-shadow(0 0 4px var(--teal)); z-index: 2; }
  .item.flash { animation: flash 1s ease-in-out 4; }
  @keyframes flash { 50% { filter: drop-shadow(0 0 6px var(--gold)); } }
  .sign { position: absolute; transform: translate(-50%, -100%); font-size: 10px; line-height: 1; padding: 2px 5px; color: var(--gold); border: 1px solid var(--gold-dim); background: rgba(10, 16, 24, 0.86); border-radius: 2px; font-variant-numeric: tabular-nums; pointer-events: none; z-index: 3; }
  .belt { position: absolute; height: 4px; transform: translateY(-50%); border-radius: 2px; background: #2a3a4d;
    background-image: repeating-linear-gradient(90deg, #46596e 0 4px, transparent 4px 8px); }
  .belt.on { animation: belt 0.6s linear infinite; background-image: repeating-linear-gradient(90deg, var(--cat-mine) 0 4px, transparent 4px 8px); }
  @keyframes belt { to { background-position: 8px 0; } }
  .pod { position: absolute; pointer-events: none; z-index: 2; animation: pod 5.2s linear forwards; }
  @keyframes pod { 0%, 80% { opacity: 1; } 100% { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .belt.on { animation: none; } }
</style>
