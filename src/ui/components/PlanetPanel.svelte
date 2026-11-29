<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { PlanetView, type PlanetMarker } from '../../planet/PlanetView';
  import { act, followZoom, g, showDash, ui } from '../game.svelte';
  import { REGIONS } from '../../data';
  import { travelTo } from '../../core';
  import { num } from '../format';

  let container: HTMLDivElement;
  let view: PlanetView | null = null;
  /** Dashboards only start following the zoom once the player moves the camera themselves. */
  let userMoved = false;
  let focusTimer: ReturnType<typeof setInterval> | null = null;
  /** A region the player clicked stays chosen until they move the camera themselves. */
  let lockedRegion: string | null = null;

  function nearestRegion(lat: number, lon: number): string {
    const rad = Math.PI / 180;
    let best = REGIONS[0]!.id;
    let bestCos = -2;
    for (const r of REGIONS) {
      const c = Math.sin(lat * rad) * Math.sin(r.lat * rad) + Math.cos(lat * rad) * Math.cos(r.lat * rad) * Math.cos((lon - r.lon) * rad);
      if (c > bestCos) [bestCos, best] = [c, r.id];
    }
    return best;
  }

  onMount(() => {
    view = new PlanetView(container, {
      onSelect: (m) => {
        userMoved = true;
        lockedRegion = m.kind === 'region' ? m.id : null;
        if (m.kind === 'base') {
          act((s) => travelTo(s, m.id));
          showDash('base');
        } else {
          ui.update((u) => ({ ...u, focusRegion: m.id }));
          showDash('region');
        }
      },
      // While the camera flies to a clicked marker, the dashboard stays on what was clicked.
      onZoom: (zoom) => (userMoved && !view?.isFlying() && !lockedRegion ? followZoom(zoom) : ui.update((u) => ({ ...u, zoom }))),
    });
    const markMoved = () => {
      userMoved = true;
      lockedRegion = null;
    };
    container.addEventListener('wheel', markMoved, { passive: true });
    // A drag (not a click) releases the lock; clicks on markers set it again on pointer-up.
    let downAt = { x: 0, y: 0 };
    container.addEventListener('pointerdown', (e) => {
      userMoved = true;
      downAt = { x: e.clientX, y: e.clientY };
    });
    container.addEventListener('pointermove', (e) => {
      if (e.buttons && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) lockedRegion = null;
    });
    // Keep track of which region is in the middle of the screen (for the region dashboard).
    focusTimer = setInterval(() => {
      if (!view || lockedRegion || view.isFlying()) return;
      const f = view.getFocus();
      const id = nearestRegion(f.lat, f.lon);
      if (id !== $ui.focusRegion && $ui.zoom !== 'base') ui.update((u) => ({ ...u, focusRegion: id }));
    }, 400);
    const alpha = REGIONS.find((r) => r.id === g.s.bases[0]?.regionId);
    if (alpha) view.flyTo(alpha.lat, alpha.lon, 3.2);
  });
  onDestroy(() => {
    view?.dispose();
    if (focusTimer) clearInterval(focusTimer);
  });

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
          detail: `${base.buildings.length} bldg · ⚡${num((p?.generationKw ?? 0) - (p?.requestedKw ?? 0))} kW${p?.brownout ? ' ⚠' : ''}`,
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
