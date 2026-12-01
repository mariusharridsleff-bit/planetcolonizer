<script lang="ts">
  import { clock } from '../format';

  /**
   * Small line chart for the dashboards: thin 2 px lines, a quiet grid, a crosshair with a tooltip
   * on hover, and direct labels at the line ends (identity never by colour alone).
   */
  interface Series {
    name: string;
    values: number[];
    /** A CSS colour token, e.g. 'var(--teal)'. */
    color: string;
  }
  let {
    x,
    series,
    height = 120,
    format = (v: number) => v.toFixed(1),
    shade,
    title,
  }: {
    x: number[];
    series: Series[];
    height?: number;
    format?: (v: number) => string;
    /** Shaded columns (e.g. night) where true. */
    shade?: boolean[];
    title?: string;
  } = $props();

  // Drawn at the real pixel width, so text stays 10 px however wide the chart is.
  let W = $state(600);
  const PAD = { l: 44, r: 70, t: 8, b: 18 };
  let hover = $state<number | null>(null);

  let max = $derived(Math.max(1e-9, ...series.flatMap((s) => s.values)));
  let min = $derived(Math.min(0, ...series.flatMap((s) => s.values)));
  let n = $derived(x.length);
  const px = (i: number) => PAD.l + (n <= 1 ? 0 : (i / (n - 1)) * (W - PAD.l - PAD.r));
  const py = (v: number) => PAD.t + (1 - (v - min) / (max - min || 1)) * (height - PAD.t - PAD.b);

  function path(values: number[]) {
    return values.map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(1)} ${py(v).toFixed(1)}`).join(' ');
  }

  function onMove(e: PointerEvent) {
    const svg = e.currentTarget as SVGSVGElement;
    const r = svg.getBoundingClientRect();
    const fx = ((e.clientX - r.left) / r.width) * W;
    if (n < 1) return;
    const i = Math.round(((fx - PAD.l) / (W - PAD.l - PAD.r)) * (n - 1));
    hover = Math.max(0, Math.min(n - 1, i));
  }
</script>

<figure class="chart" bind:clientWidth={W}>
  {#if title}<figcaption>{title}</figcaption>{/if}
  {#if n < 2}
    <div class="empty" style={`height:${height}px`}>Collecting data…</div>
  {:else}
    <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={title ?? series.map((s) => s.name).join(', ')}
      onpointermove={onMove} onpointerleave={() => (hover = null)}>
      {#if shade}
        {#each shade as on, i}
          {#if on && i < n - 1}<rect x={px(i)} y={PAD.t} width={px(i + 1) - px(i) + 0.5} height={height - PAD.t - PAD.b} class="shade" />{/if}
        {/each}
      {/if}
      {#each [0, 0.5, 1] as f}
        {@const v = min + (max - min) * f}
        <line x1={PAD.l} x2={W - PAD.r} y1={py(v)} y2={py(v)} class="grid" />
        <text x={PAD.l - 6} y={py(v) + 3} class="axis" text-anchor="end">{format(v)}</text>
      {/each}
      <text x={PAD.l} y={height - 4} class="axis">{clock(x[0] ?? 0)}</text>
      <text x={W - PAD.r} y={height - 4} class="axis" text-anchor="end">{clock(x[n - 1] ?? 0)}</text>
      {#each series as s}
        <path d={path(s.values)} fill="none" stroke={s.color} stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
        {@const last = s.values[s.values.length - 1] ?? 0}
        <circle cx={px(n - 1)} cy={py(last)} r="3" fill={s.color} />
        <text x={px(n - 1) + 6} y={py(last) + 3} class="label">{s.name}</text>
      {/each}
      {#if hover !== null}
        <line x1={px(hover)} x2={px(hover)} y1={PAD.t} y2={height - PAD.b} class="cross" />
        {#each series as s}<circle cx={px(hover)} cy={py(s.values[hover] ?? 0)} r="4" fill={s.color} stroke="var(--card)" stroke-width="2" />{/each}
      {/if}
      <rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={height - PAD.t - PAD.b} fill="transparent" />
    </svg>
    {#if hover !== null}
      <div class="tip" style={`left:${(px(hover) / W) * 100}%`}>
        <div class="when">{clock(x[hover] ?? 0)}</div>
        {#each series as s}<div><span class="key" style={`background:${s.color}`}></span>{s.name}: <strong>{format(s.values[hover] ?? 0)}</strong></div>{/each}
      </div>
    {/if}
    {#if series.length > 1}
      <div class="legend">{#each series as s}<span><span class="key" style={`background:${s.color}`}></span>{s.name}</span>{/each}</div>
    {/if}
  {/if}
</figure>

<style>
  .chart { position: relative; margin: 0; }
  figcaption { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); margin-bottom: 2px; }
  svg { width: 100%; display: block; overflow: visible; }
  .grid { stroke: var(--line); stroke-width: 1; }
  .axis { fill: var(--muted); font-size: 10px; font-variant-numeric: tabular-nums; }
  .label { fill: var(--text-dim); font-size: 10px; }
  .cross { stroke: var(--text-dim); stroke-width: 1; stroke-dasharray: 2 3; }
  .shade { fill: rgba(90, 124, 255, 0.08); }
  .empty { display: grid; place-items: center; color: var(--muted); font-size: 11px; border: 1px dashed var(--line); border-radius: 4px; }
  .tip { position: absolute; top: 14px; transform: translateX(-50%); pointer-events: none; background: var(--panel); border: 1px solid var(--line); border-radius: 4px; padding: 4px 8px; font-size: 11px; white-space: nowrap; z-index: 2; }
  .when { color: var(--muted); font-family: var(--font-mono); font-size: 10px; }
  .key { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 4px; vertical-align: middle; }
  .legend { display: flex; gap: 12px; font-size: 11px; color: var(--text-dim); margin-top: 2px; }
</style>
