<script lang="ts">
  import type { BuildingCategory } from '../../data';
  import type { ArtState } from './artState';

  /** Every drawing in assets/buildings, as SVG text (about 1 kB each, bundled with the game). */
  const FILES = import.meta.glob('../../../assets/buildings/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  const SVGS: Record<string, string> = Object.fromEntries(
    Object.entries(FILES).map(([path, text]) => [path.replace(/^.*building-(.+)\.svg$/, '$1'), text]),
  );
  let nextId = 0;

  interface Props {
    /** File name without building- and .svg (see BUILDING_ART in src/data). */
    art: string;
    category: BuildingCategory | 'equipment';
    state?: ArtState;
    /** 0–1 while printing. */
    progress?: number;
    /** Accessible name. */
    label?: string;
    /** Small copies (list thumbnails) stand still; the scene is where things move. Saves CPU. */
    still?: boolean;
  }
  let { art, category, state = 'running', progress = 1, label = '', still = false }: Props = $props();

  // Ids inside a drawing (the dome's clip path) must be unique on the page.
  const uid = `ba${nextId++}`;
  let svg = $derived((SVGS[art] ?? '').replaceAll('__UID__', uid));
  let colour = $derived(category === 'equipment' ? 'var(--teal)' : `var(--cat-${category})`);
  let p = $derived(Math.min(1, Math.max(0, progress)));
  /** Top of the printed part, in % of the height: the ground is at 100 of 120, so printing starts there. */
  let printTop = $derived((1 - p) * (100 / 120) * 100);
</script>

<span class={`building-art is-${state}`} class:is-still={still} style={`--c:${colour}`} role="img" aria-label={label}>
  {#if state === 'printing'}
    <span class="ba-ghost">{@html svg}</span>
    <span style={`display:block;clip-path:inset(${printTop}% 0 0 0)`}>{@html svg}</span>
    <span class="ba-print-line" style={`top:${printTop}%`}></span>
  {:else}
    {@html svg}
  {/if}
  {#if state === 'broken'}<span class="ba-broken">⚠</span>{/if}
</span>
