<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { PlanetView, type PlanetMarker } from '../../planet/PlanetView';
  import { act, g, ui } from '../game.svelte';
  import { REGIONS } from '../../data';
  import { travelTo } from '../../core';
  import { num } from '../format';

  let container: HTMLDivElement;
  let view: PlanetView | null = null;

  onMount(() => {
    view = new PlanetView(container, {
      onSelect: (m) => {
        if (m.kind === 'base') {
          act((s) => travelTo(s, m.id));
          ui.update((u) => ({ ...u, baseOpen: true, panel: 'none' }));
        } else {
          ui.update((u) => ({ ...u, panel: 'regions' }));
        }
      },
      onZoom: (zoom) => ui.update((u) => ({ ...u, zoom })),
    });
    const alpha = REGIONS.find((r) => r.id === g.s.bases[0]?.regionId);
    if (alpha) view.flyTo(alpha.lat, alpha.lon, 3.2);
  });
  onDestroy(() => view?.dispose());

  // Base markers show icons and numbers; you can read a base without travelling there.
  $effect(() => {
    const s = g.s;
    const t = g.t;
    if (!view) return;
    const markers: PlanetMarker[] = [];
    for (const r of REGIONS) {
      const base = s.bases.find((b) => b.regionId === r.id);
      if (base) {
        const p = t?.power[base.id];
        markers.push({
          id: base.id, kind: 'base', lat: r.lat, lon: r.lon, label: base.name, active: base.id === s.currentBaseId,
          detail: `${base.buildings.length} bldg · ⚡${num((p?.generationKw ?? 0) - (p?.demandKw ?? 0))} kW${p?.brownout ? ' ⚠' : ''}`,
        });
      } else {
        const explored = s.exploredRegions.includes(r.id);
        markers.push({ id: r.id, kind: 'region', lat: r.lat, lon: r.lon, label: explored ? r.name : '???', explored });
      }
    }
    view.setMarkers(markers);
  });
</script>

<div class="planet" bind:this={container}>
  <div class="zoom">{$ui.zoom.toUpperCase()} VIEW · drag to rotate · scroll to zoom · click a base to travel</div>
</div>

<style>
  .planet { position: absolute; inset: 0; overflow: hidden; }
  .zoom { position: absolute; left: 12px; bottom: 10px; font-size: 10px; letter-spacing: 0.12em; color: var(--muted); pointer-events: none; z-index: 2; }
  :global(.planet canvas) { display: block; }
  :global(.planet-labels) { position: absolute; inset: 0; pointer-events: none; z-index: 1; }
  :global(.planet-label) { position: absolute; left: 0; top: 0; pointer-events: auto; cursor: pointer; white-space: nowrap; padding: 3px 7px; border: 1px solid var(--line); background: rgba(8, 14, 22, 0.75); border-radius: 3px; font-size: 11px; display: flex; flex-direction: column; }
  :global(.planet-label strong) { color: var(--teal); font-weight: 600; }
  :global(.planet-label span) { color: var(--text-dim); font-size: 10px; }
  :global(.planet-label.is-active) { border-color: var(--teal); box-shadow: 0 0 12px rgba(62, 230, 214, 0.35); }
  :global(.planet-label--region strong) { color: var(--gold); }
  :global(.planet-label.is-unexplored) { opacity: 0.5; }
</style>
