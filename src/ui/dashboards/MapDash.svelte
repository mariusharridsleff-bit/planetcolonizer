<script lang="ts">
  import { REGIONS, REGION_TAG_TEXT } from '../../data';
  import { isPooled, siteLatLon, travelTo } from '../../core';
  import { act, g, showDash } from '../game.svelte';

  /** The flat map of Mars (equirectangular): regions, bases, deposits and transport routes. */
  const W = 720;
  const H = 360;
  const x = (lon: number) => ((lon + 180) / 360) * W;
  const y = (lat: number) => ((90 - lat) / 180) * H;
  let hover = $state<string | null>(null);
  let bases = $derived(g.s.bases.map((b) => ({ b, r: { ...REGIONS.find((r) => r.id === b.regionId)!, ...siteLatLon(b.regionId, b.site ?? 0) } })));
  let routes = $derived(bases.slice(1).map((to) => ({ from: bases[0]!, to })));
  let pooled = $derived(isPooled(g.s));
  let info = $derived(REGIONS.find((r) => r.id === hover));
</script>

<div class="map">
  <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Map of Mars">
    <rect width={W} height={H} class="ground" />
    {#each [-60, -30, 0, 30, 60] as lat}<line x1="0" x2={W} y1={y(lat)} y2={y(lat)} class="grat" />{/each}
    {#each [-120, -60, 0, 60, 120] as lon}<line y1="0" y2={H} x1={x(lon)} x2={x(lon)} class="grat" />{/each}
    {#each routes as rt}
      <line x1={x(rt.from.r.lon)} y1={y(rt.from.r.lat)} x2={x(rt.to.r.lon)} y2={y(rt.to.r.lat)} class="route" class:live={pooled} />
    {/each}
    {#each REGIONS as r}
      {@const known = g.s.exploredRegions.includes(r.id)}
      <g class="region" role="presentation" onpointerenter={() => (hover = r.id)} onpointerleave={() => (hover = null)}>
        <circle cx={x(r.lon)} cy={y(r.lat)} r="14" fill="transparent" />
        <circle cx={x(r.lon)} cy={y(r.lat)} r="5" class={known ? 'known' : 'unknown'} />
        <text x={x(r.lon) + 9} y={y(r.lat) + 4} class:dimtext={!known}>{known ? r.name : '?'}</text>
      </g>
    {/each}
    {#each bases as { b, r }}
      <rect x={x(r.lon) - 6} y={y(r.lat) - 6} width="12" height="12" class="base" rx="2" />
    {/each}
  </svg>
  <div class="legend">
    <span><span class="sw base"></span>Base</span>
    <span><span class="sw known"></span>Explored region</span>
    <span><span class="sw unknown"></span>Not explored</span>
    <span><span class="line" class:live={pooled}></span>{pooled ? 'Transport route' : 'Route (needs Inter-Base Transport)'}</span>
  </div>
</div>

<div class="grid2">
  <div>
    <h4>{info ? (g.s.exploredRegions.includes(info.id) ? info.name : 'Unexplored region') : 'Bases'}</h4>
    {#if info}
      {#if g.s.exploredRegions.includes(info.id)}
        <p class="note">{info.description}</p>
        <p>{info.tags.map((t) => REGION_TAG_TEXT[t]).join(' · ')}</p>
        <p class="note">Real Mars: {info.fact}</p>
      {:else}<p class="note">Send the Rover to find out what is here.</p>{/if}
    {:else}
      <table><tbody>
        {#each bases as { b, r }}
          <tr><td>{b.name}</td><td class="dim">{r.name}</td><td class="n"><button class="btn" onclick={() => { act((s) => travelTo(s, b.id)); showDash('base'); }}>Go</button></td></tr>
        {/each}
      </tbody></table>
    {/if}
  </div>
  <div>
    <h4>Explored</h4>
    <p>{g.s.exploredRegions.length} of {REGIONS.length} regions</p>
  </div>
</div>

<style>
  .map svg { width: 100%; max-height: 44vh; display: block; border: 1px solid var(--line); border-radius: 4px; }
  .ground { fill: #1a0f0b; }
  .grat { stroke: rgba(255, 255, 255, 0.05); stroke-width: 1; }
  .known { fill: var(--teal); }
  .unknown { fill: none; stroke: var(--muted); stroke-width: 1.5; }
  .base { fill: var(--gold); stroke: var(--card); stroke-width: 2; }
  text { fill: var(--text-dim); font-size: 11px; paint-order: stroke; stroke: #1a0f0b; stroke-width: 3px; }
  .dimtext { fill: var(--muted); }
  .route { stroke: var(--muted); stroke-width: 2; stroke-dasharray: 4 4; }
  .route.live { stroke: var(--gold); stroke-dasharray: none; }
  .region { cursor: default; }
  .legend { display: flex; gap: 14px; flex-wrap: wrap; font-size: 11px; color: var(--text-dim); margin: 6px 0; }
  .sw { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 5px; vertical-align: middle; }
  .sw.base { background: var(--gold); border-radius: 2px; }
  .sw.known { background: var(--teal); }
  .sw.unknown { border: 1.5px solid var(--muted); }
  .line { display: inline-block; width: 18px; border-top: 2px dashed var(--muted); margin-right: 5px; vertical-align: middle; }
  .line.live { border-top: 2px solid var(--gold); }
</style>
