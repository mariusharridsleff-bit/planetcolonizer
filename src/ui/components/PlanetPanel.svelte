<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { PlanetView, type PlanetArk, type PlanetDust, type PlanetIcon, type PlanetMarker } from '../../planet/PlanetView';
  import { iconTypes, layoutIcons } from '../../planet/iconLayout';
  import { act, followZoom, g, highlight, live, showDash, ui } from '../game.svelte';
  import { graphics } from '../graphics.svelte';
  import { ACCIDENTS, TERRAFORM, BUILDING_ART, DUST_LOOK, ROAD_LOOK, METEOR_COLORS, BUILDINGS, REGIONS, RESOURCES, type BuildingCategory, type BuildingId, type ResourceId } from '../../data';
  import { bedsAt, domeCapacity, sunHourAngle, isLocalResource, lookAt, meteorApproach, meteorFor, siteLatLon, terraformLook, travelTo } from '../../core';
  import { clock, num } from '../format';
  import colonistsIcon from '../../../assets/icons/icon-stat-colonists.svg?raw';
  import powerIcon from '../../../assets/icons/icon-stat-power.svg?raw';
  import outputIcon from '../../../assets/icons/icon-stat-output.svg?raw';
  import alertIcon from '../../../assets/icons/icon-stat-alert.svg?raw';

  /** Building icons for the planet (assets/icons/buildings/icon-<drawing>.svg), by drawing name. */
  const BUILDING_ICONS: Record<string, string> = Object.fromEntries(
    Object.entries(import.meta.glob('../../../assets/icons/buildings/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>)
      .map(([path, svg]) => [path.replace(/^.*icon-|\.svg$/g, ''), svg]),
  );
  /** Category colours come from the style sheet (--cat-*), so they are defined in one place. */
  const catColors = new Map<BuildingCategory, string>();
  function catColor(cat: BuildingCategory): string {
    let c = catColors.get(cat);
    if (!c) {
      c = getComputedStyle(document.documentElement).getPropertyValue(`--cat-${cat}`).trim() || '#9aa4b1';
      catColors.set(cat, c);
    }
    return c;
  }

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
        if (m.kind === 'accident') {
          const a = g.s.accidents.find((x, i) => `${x.id}-${i}` === m.id);
          if (a?.baseId) {
            act((s) => travelTo(s, a.baseId!));
            showDash('base');
            if (a.uid !== undefined) highlight({ uid: a.uid });
          } else if (a?.regionId) {
            ui.update((u) => ({ ...u, focusRegion: a.regionId! }));
            showDash('region');
          }
          lockedRegion = a?.regionId ?? null;
        } else if (m.kind === 'base') {
          act((s) => travelTo(s, m.id));
          showDash('base');
        } else {
          ui.update((u) => ({ ...u, focusRegion: m.id }));
          showDash('region');
        }
      },
      // A building icon: travel to its base and open that building there.
      onSelectIcon: (icon) => {
        userMoved = true;
        lockedRegion = null;
        act((s) => travelTo(s, icon.baseId));
        showDash('base');
        ui.update((u) => ({ ...u, openBuilding: { baseId: icon.baseId, type: icon.type as BuildingId, at: performance.now() } }));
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
    view.setLowGraphics(graphics.low);
    const alpha = REGIONS.find((r) => r.id === g.s.bases[0]?.regionId);
    if (alpha) view.flyTo(alpha.lat, alpha.lon, 3.2);
  });
  onDestroy(() => {
    view?.dispose();
    if (focusTimer) clearInterval(focusTimer);
  });

  // Keys 1-9 (Marius, 08.12): fly the camera to the base.
  let flownAt = 0;
  $effect(() => {
    const f = $ui.flyBase;
    if (!f || f.at === flownAt || !view) return;
    flownAt = f.at;
    const base = g.s.bases.find((b) => b.id === f.id);
    if (!base) return;
    const at = siteLatLon(base.regionId, base.site ?? 0);
    view.flyTo(at.lat, at.lon, 1.6);
  });

  // Low graphics (Settings): lower resolution and frame rate for the planet.
  $effect(() => {
    view?.setLowGraphics(graphics.low);
  });

  // Terraforming shows on the planet (Marius, 08.12): bluer sky, water in the craters, green patches.
  $effect(() => {
    const preview = $ui.terraformPreview;
    const look = preview !== null ? lookAt(preview) : terraformLook(g.s);
    view?.setTerraform(look);
  });

  // The meteor grows in the sky for the 2.5 minutes after Earth's final transmission (Marius, 08.12).
  $effect(() => {
    const progress = meteorApproach(g.s);
    const fav = g.s.legacy.favoriteColor;
    const m = fav ? meteorFor(g.s, fav) : null;
    const color = m && m !== 'rainbow' ? METEOR_COLORS[m].hex : '#f4f1ea';
    view?.setMeteor(progress === null ? null : { progress, color });
  });

  // The L1 Magnetic Shield out toward the Sun, one arc per section.
  $effect(() => {
    view?.setShield(g.s.shield.sections, TERRAFORM.shield.sections, !!g.s.shield.building);
  });

  // Ice comets on their way, with a flash where they come down.
  $effect(() => {
    view?.setComets(g.s.comets.map((c) => ({ key: c.name, lat: c.lat, lon: c.lon, eta: c.eta, total: c.total })));
  });

  // Base markers show icons and numbers; you can read a base without travelling there.
  $effect(() => {
    // Reads every building on every base: from the engine's plain state (fast), once per step.
    const s = live();
    const t = g.t;
    if (!view) return;
    const markers: PlanetMarker[] = [];
    for (const r of REGIONS) {
      const here = s.bases.filter((b) => b.regionId === r.id);
      // Several bases can share a region (Marius, 08.12): each stands on its own site.
      for (const base of here) {
        const p = t?.power[base.id];
        const net = (p?.generationKw ?? 0) - (p?.requestedKw ?? 0);
        const workers = base.buildings.reduce((n, b) => n + b.workers, 0);
        const stats: PlanetMarker['stats'] = [];
        if (domeCapacity(s, base) > 0) stats.push({ icon: colonistsIcon, text: `${workers}/${bedsAt(s, base)}`, title: 'Colonists working here / beds' });
        stats.push({ icon: powerIcon, text: `${net >= 0 ? '+' : '−'}${num(Math.abs(net))} kW`, tone: p?.brownout || net < 0 ? 'bad' : 'good', title: 'Power surplus' });
        // The material this base makes most of (what it is "for").
        const rates = t?.ratesByBase[base.id] ?? {};
        const top = (Object.entries(rates) as [ResourceId, number][])
          .filter(([id, r]) => isLocalResource(id) && r > 0.005)
          .sort((a, b) => b[1] - a[1])[0];
        if (top) stats.push({ icon: outputIcon, text: `${num(top[1], 2)}${RESOURCES[top[0]].unit ? ' ' + RESOURCES[top[0]].unit : ''}/s ${RESOURCES[top[0]].name}`, tone: 'gold', title: 'Main product' });
        const broken = base.buildings.filter((b) => b.broken).length;
        if (broken) stats.push({ icon: alertIcon, text: `${broken} broken`, tone: 'bad' });
        const at = siteLatLon(r.id, base.site ?? 0);
        markers.push({ id: base.id, kind: 'base', lat: at.lat, lon: at.lon, label: base.name, active: base.id === s.currentBaseId, stats });
      }
      if (!here.length) {
        const explored = s.exploredRegions.includes(r.id);
        markers.push({ id: r.id, kind: 'region', lat: r.lat, lon: r.lon, label: explored ? r.name : '???', explored });
      }
    }
    // Accidents pulse where they happen (north of the base: the building icons sit under it); planet-wide ones (dust, storms) at the base you stand on.
    s.accidents.forEach((a, i) => {
      const def = ACCIDENTS.find((d) => d.id === a.id);
      if (!def) return;
      const base = s.bases.find((b) => b.id === (a.baseId ?? (a.regionId ? undefined : s.currentBaseId)));
      const region = REGIONS.find((r) => r.id === (a.regionId ?? base?.regionId));
      if (!region) return;
      const at = base && base.regionId === region.id ? siteLatLon(region.id, base.site ?? 0) : region;
      const coming = a.warning > 0;
      markers.push({
        id: `${a.id}-${i}`, kind: 'accident', lat: at.lat + 5, lon: at.lon, label: `⚠ ${def.name}`,
        detail: coming ? `in ${Math.ceil(a.warning)} s` : a.outcome ?? def.hint, level: coming ? 'warn' : 'danger',
      });
    });
    view.setMarkers(markers);

    // Dust storms show on the globe (Marius, 08.12): a brown cloud over the region, or over the whole planet.
    const dust: PlanetDust[] = [];
    s.accidents.forEach((a, i) => {
      const def = ACCIDENTS.find((d) => d.id === a.id);
      if (!def?.area) return;
      const strength = a.warning > 0 ? Math.max(0.15, 1 - a.warning / Math.max(1, def.warningSeconds)) : Math.min(1, a.remaining / DUST_LOOK.fadeOutSeconds);
      const base = s.bases.find((b) => b.id === (a.baseId ?? s.currentBaseId));
      if (def.area === 'planet' || !base) dust.push({ key: `${a.id}-${i}`, strength });
      else dust.push({ key: `${a.id}-${i}`, strength, ...siteLatLon(base.regionId, base.site ?? 0) });
    });
    view.setDust(dust);

    // The shadow line follows the game's day clock over the base you are at (Marius, 08.12).
    const here = s.bases.find((b) => b.id === s.currentBaseId) ?? s.bases[0];
    if (here) view.setSun(siteLatLon(here.regionId, here.site ?? 0).lon - sunHourAngle(s));

    // Arks waiting in orbit: small lights with how many are on board (Marius, 08.12).
    view.setArks(
      s.arrivals.orbit.map((a, index): PlanetArk => {
        const left = a.waiting > 0 ? a.supplies / a.waiting : 0;
        return {
          key: `${a.wave}`, index, warn: !!a.warned,
          title: `${a.name} · in orbit\n${num(a.waiting, 0)} people on board, waiting to land\nSupplies for ${clock(left)}`,
        };
      }),
    );

    // Roads between the bases once Inter-Base Transport links them (Marius, 08.12).
    view.setRoads(s.research.done.includes(ROAD_LOOK.research) ? s.bases.map((b) => siteLatLon(b.regionId, b.site ?? 0)) : []);

    // Small building icons around each base (Marius, 08.12): one per kind, ×N when there are more.
    const icons: PlanetIcon[] = [];
    for (const base of s.bases) {
      const r = siteLatLon(base.regionId, base.site ?? 0);
      const byType = new Map<BuildingId, typeof base.buildings>();
      for (const b of base.buildings) {
        if (b.status === 'printing') continue;
        const list = byType.get(b.type) ?? [];
        list.push(b);
        byType.set(b.type, list);
      }
      for (const spot of layoutIcons(iconTypes(byType.keys()))) {
        const list = byType.get(spot.type)!;
        const def = BUILDINGS[spot.type];
        const svg = BUILDING_ICONS[BUILDING_ART[spot.type]];
        if (!svg) continue;
        const broken = list.filter((b) => b.broken).length;
        const running = list.filter((b) => b.enabled && b.powered && !b.broken).length;
        const state = broken ? 'broken' : running ? 'on' : 'off';
        const extra = broken ? ` · ${broken} broken` : running < list.length ? ` · ${list.length - running} off` : '';
        icons.push({
          key: `${base.id}:${spot.type}`, baseId: base.id, type: spot.type, lat: r.lat, lon: r.lon, east: spot.east, north: spot.north,
          svg, color: catColor(def.category), count: list.length, state,
          title: `${def.name}${list.length > 1 ? ` ×${list.length}` : ''} · ${base.name}${extra}\nClick to open`,
        });
      }
    }
    view.setIcons(icons);
  });
</script>

<div class="planet" data-tip="planet" bind:this={container}>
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
  :global(.planet-stats) { display: flex; gap: 8px; margin-top: 2px; }
  :global(.planet-stat) { display: inline-flex; align-items: center; gap: 3px; font-size: 10px; color: var(--text-dim); font-variant-numeric: tabular-nums; }
  :global(.planet-stat i) { display: inline-flex; width: 11px; height: 11px; }
  :global(.planet-stat svg) { width: 11px; height: 11px; }
  :global(.planet-stat.is-good) { color: var(--teal); }
  :global(.planet-stat.is-bad) { color: var(--red); }
  :global(.planet-stat.is-gold) { color: var(--gold); }
  :global(.planet-label--accident) { border-color: var(--gold-dim); max-width: 220px; white-space: normal; }
  :global(.planet-label--accident strong) { color: var(--gold); }
  :global(.planet-label--accident.is-danger) { border-color: var(--red); animation: accident-glow 1.4s ease-in-out infinite; }
  :global(.planet-label--accident.is-danger strong) { color: var(--red); }
  /* Phobos and Deimos (Marius, 08.12): click a moon for its name and a true fact. */
  :global(.planet-moon-card) { position: absolute; left: 0; top: 0; width: 250px; pointer-events: auto; cursor: pointer; padding: 8px 10px; border: 1px solid var(--line); border-left: 2px solid var(--gold); background: rgba(8, 14, 22, 0.9); border-radius: 3px; font-size: 11px; line-height: 1.4; }
  :global(.planet-moon-card strong) { display: block; color: var(--text); font-size: 13px; font-weight: 600; letter-spacing: 0.04em; }
  :global(.planet-moon-card span) { display: block; color: var(--gold); font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; }
  :global(.planet-moon-card p) { margin: 5px 0 0; color: var(--text-dim); }
  @keyframes -global-accident-glow { 50% { box-shadow: 0 0 12px rgba(255, 107, 74, 0.5); } }
</style>
