import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createCloudCanvas, createDustCanvas, createMarsSurface, type MarsSurface, type SurfaceLook } from './texture';
import { ARK_LOOK, DUST_LOOK, LOW_GRAPHICS, MOON_LOOK, MOONS, PLANET_ICONS, PLANET_LABELS, ROAD_LOOK, ROVER_LOOK, SUN_LOOK, TERRAFORM_LOOK, type MoonDef, type MoonId } from '../data';
import { roadNetwork, type LatLon } from './roads';

/** One key number on a base marker: a small icon (our own SVG) and a short text. */
export interface MarkerStat {
  /** Trusted SVG markup from assets/icons. */
  icon: string;
  text: string;
  tone?: 'good' | 'bad' | 'gold';
  title?: string;
}

export interface PlanetMarker {
  id: string;
  /** Accidents pulse on the planet (design doc ch. 12); clicking one flies the camera there. */
  kind: 'base' | 'region' | 'accident';
  lat: number;
  lon: number;
  label: string;
  /** Short line under the label, e.g. "4 colonists · +1.2 kg/s". */
  detail?: string;
  active?: boolean;
  explored?: boolean;
  /** Key numbers with icons (base markers). */
  stats?: MarkerStat[];
  /** Accident markers: 'warn' while it is coming, 'danger' once it hit. */
  level?: 'warn' | 'danger';
}

/** A small building icon standing on the surface next to its base (Marius, 08.12). */
export interface PlanetIcon {
  /** Unique per base and kind of building. */
  key: string;
  baseId: string;
  type: string;
  /** The base's place on the planet and the icon's offset from it (planet radii, see iconLayout). */
  lat: number;
  lon: number;
  east: number;
  north: number;
  /** Trusted SVG markup (assets/icons/buildings) drawn with `currentColor`. */
  svg: string;
  color: string;
  count: number;
  state: 'on' | 'off' | 'broken';
  /** Hover text. */
  title: string;
}

/** An ice comet on its way (Marius, 08.12): it flies in with a tail and lights up the crater it hits. */
export interface PlanetComet {
  key: string;
  lat: number;
  lon: number;
  /** Seconds left and the whole flight. */
  eta: number;
  total: number;
}

/** A dust storm on the globe (Marius, 08.12): over one place, or (no lat/lon) over the whole planet. */
export interface PlanetDust {
  key: string;
  lat?: number;
  lon?: number;
  /** 0..1: grows in during the warning, fades out at the end. */
  strength: number;
}

/** An ark waiting in orbit (Marius, 08.12): a light circling Mars, with a tooltip. */
export interface PlanetArk {
  key: string;
  /** Its place in the list, to give each ark its own orbit. */
  index: number;
  title: string;
  /** Supplies nearly gone: the light turns red. */
  warn: boolean;
}

export type ZoomLevel = 'orbit' | 'region' | 'base';

export interface PlanetCallbacks {
  onSelect?: (marker: PlanetMarker) => void;
  onSelectIcon?: (icon: PlanetIcon) => void;
  onZoom?: (level: ZoomLevel) => void;
}

const RADIUS = 1;
const ZOOM_MIN = 1.25;
const ZOOM_MAX = 6;
/** Radians per frame the planet turns (purely visual). */
const PLANET_SPIN = 0.000075;

/** Inverse of latLonToVector: the latitude/longitude a direction points at. */
export function vectorToLatLon(v: THREE.Vector3): { lat: number; lon: number } {
  const n = v.clone().normalize();
  const lat = 90 - THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(n.y, -1, 1)));
  let lon = THREE.MathUtils.radToDeg(Math.atan2(n.z, -n.x)) - 180;
  if (lon < -180) lon += 360;
  return { lat, lon };
}

export function latLonToVector(lat: number, lon: number, r = RADIUS): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

/**
 * The zoomable 3D Mars in the middle of the screen. Kept deliberately light:
 * one textured sphere, one atmosphere shell, a starfield, and HTML labels.
 */
export class PlanetView {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private planet: THREE.Mesh;
  private surface: MarsSurface;
  private surfaceTexture: THREE.CanvasTexture;
  private atmosphere: THREE.ShaderMaterial;
  private haze: THREE.ShaderMaterial;
  private hazeMesh: THREE.Mesh;
  private clouds: THREE.Mesh | null = null;
  private cloudOpacity = 0;
  private comets = new Map<string, { comet: PlanetComet; at: number; head: THREE.Sprite; tail: THREE.Sprite[]; path: THREE.QuadraticBezierCurve3 }>();
  private flashes: { sprite: THREE.Sprite; born: number }[] = [];
  /** The L1 Magnetic Shield between Mars and the Sun: one arc per section. */
  private shield: { group: THREE.Group; arcs: THREE.Mesh[]; core: THREE.Sprite; sections: number; building: boolean } | null = null;
  private glow: THREE.Texture | null = null;
  private look: SurfaceLook = { sky: 0, water: 0, green: 0, warmth: 0 };
  private markerGroup = new THREE.Group();
  private markerMeshes = new Map<string, { mesh: THREE.Mesh; label: HTMLDivElement; marker: PlanetMarker; w?: number; h?: number }>();
  private labelLayer: HTMLDivElement;
  private iconGroup = new THREE.Group();
  private icons = new Map<string, { sprite: THREE.Sprite; canvas: HTMLCanvasElement; icon: PlanetIcon; look: string }>();
  /** Icon pictures by colour and markup, loaded once. */
  private iconImages = new Map<string, HTMLImageElement>();
  private hoverQueued = false;
  private raycaster = new THREE.Raycaster();
  private frame = 0;
  private flyTarget: THREE.Vector3 | null = null;
  private lastZoom: ZoomLevel | null = null;
  private resizeObserver: ResizeObserver;
  /** The meteor coming for Mars in its last 2.5 minutes (Marius, 08.12): a dot in the sky that grows. */
  private meteor: { sprite: THREE.Sprite; color: string; progress: number } | null = null;
  /** Phobos and Deimos (Marius, 08.12): small, calm, and clicking one tells you what it is. */
  private moons: { def: MoonDef; mesh: THREE.Mesh; hit: THREE.Mesh; angle: number; tilt: THREE.Quaternion; facts: number }[] = [];
  private moonCard: { el: HTMLDivElement; moon: MoonId; until: number } | null = null;
  /** Thin light roads between the bases, late in the run (Marius, 08.12). */
  private roads: THREE.LineSegments | null = null;
  private roadsKey = '';
  /** Vehicles on the roads: one cloud of points, moved every frame while you are zoomed in. */
  private roadArcs: { a: THREE.Vector3; b: THREE.Vector3; angle: number }[] = [];
  private vehicles: { road: number; t: number; dir: 1 | -1 }[] = [];
  private vehiclePoints: THREE.Points | null = null;
  private arks = new Map<string, { sprite: THREE.Sprite; ark: PlanetArk; angle: number; tilt: THREE.Quaternion; warn: boolean }>();
  /** The sun over the planet's own ground (local coordinates): it follows the game's day clock. */
  private sun: THREE.DirectionalLight;
  private sunLocal = new THREE.Vector3(1, 0, 0);
  private sunTarget: THREE.Vector3 | null = null;
  private shieldSpin = 0;
  private dust = new Map<string, { mesh: THREE.Mesh; global: boolean }>();
  /** One dust texture, made the first time a storm comes, shared by all storms. */
  private dustTexture: THREE.CanvasTexture | null = null;

  constructor(private container: HTMLElement, private callbacks: PlanetCallbacks = {}) {
    const { clientWidth: w, clientHeight: h } = container;
    this.size = { w, h };
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    this.labelLayer = document.createElement('div');
    this.labelLayer.className = 'planet-labels';
    container.appendChild(this.labelLayer);

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.05, 100);
    this.camera.position.copy(latLonToVector(30, -22, 3.8));

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.minDistance = ZOOM_MIN;
    this.controls.maxDistance = ZOOM_MAX;
    this.controls.rotateSpeed = 0.5;
    this.controls.zoomSpeed = 0.8;
    this.controls.addEventListener('start', () => (this.flyTarget = null));

    // Planet
    this.surface = createMarsSurface();
    const texture = new THREE.CanvasTexture(this.surface.canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    this.surfaceTexture = texture;
    this.planet = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS, 96, 64),
      new THREE.MeshStandardMaterial({ map: texture, roughness: 1, metalness: 0 }),
    );
    this.scene.add(this.planet);
    this.planet.add(this.markerGroup);
    this.planet.add(this.iconGroup);

    // Thin atmosphere rim (fresnel glow). Dusty orange today, blue as the air thickens (terraforming).
    const sky = TERRAFORM_LOOK.sky;
    this.atmosphere = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color(...sky.from) }, uStrength: { value: sky.strengthFrom }, uPower: { value: sky.powerFrom } },
      vertexShader: `varying vec3 vN; varying vec3 vV;
        void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uColor; uniform float uStrength; uniform float uPower; varying vec3 vN; varying vec3 vV;
        void main(){ float f = pow(1.0 - abs(dot(vN, vV)), uPower); gl_FragColor = vec4(uColor, 1.0) * f * uStrength; }`,
    });
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(RADIUS * 1.04, 64, 48), this.atmosphere));

    // Blue haze over the day side once the air is thick. Invisible (and skipped) on Mars today.
    this.haze = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color(...sky.to) }, uAmount: { value: 0 }, uSun: { value: new THREE.Vector3(5, 2, 4).normalize() } },
      vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vW;
        void main(){ vN = normalize(normalMatrix*normal); vW = normalize((modelMatrix*vec4(position,0.0)).xyz); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uColor; uniform float uAmount; uniform vec3 uSun; varying vec3 vN; varying vec3 vV; varying vec3 vW;
        void main(){ float day = clamp(dot(vW, uSun) * 1.5 + 0.2, 0.0, 1.0); float f = 0.35 + pow(1.0 - abs(dot(vN, vV)), 2.0);
          gl_FragColor = vec4(uColor, 1.0) * f * day * uAmount; }`,
    });
    this.hazeMesh = new THREE.Mesh(new THREE.SphereGeometry(RADIUS * 1.006, 64, 48), this.haze);
    this.hazeMesh.renderOrder = 1;
    this.hazeMesh.visible = false;
    this.scene.add(this.hazeMesh);

    // Light: a distant sun plus faint fill so the night side is readable.
    const sun = new THREE.DirectionalLight(0xfff1e0, 2.4);
    sun.position.set(5, 2, 4);
    this.sun = sun;
    this.scene.add(sun, new THREE.AmbientLight(0x6a7a90, 0.35));

    this.scene.add(createStars());

    for (const def of MOONS) {
      const mesh = createMoonMesh(def);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(Math.max(...def.size) * MOON_LOOK.hitScale, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
      hit.userData.moon = def.id;
      mesh.add(hit);
      this.scene.add(mesh);
      const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), THREE.MathUtils.degToRad(def.inclination));
      this.moons.push({ def, mesh, hit, angle: THREE.MathUtils.degToRad(def.phase), tilt, facts: 0 });
    }

    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.loop();
  }

  /**
   * Terraforming on the planet (Marius, 08.12): sky colour, water in the craters, green patches and
   * smaller ice caps. Cheap to call often: the surface is only repainted when a channel moved a step.
   */
  setTerraform(look: SurfaceLook): void {
    const step = TERRAFORM_LOOK.repaintStep;
    const moved = (Object.keys(look) as (keyof SurfaceLook)[]).some((k) => Math.abs(look[k] - this.look[k]) >= step || (look[k] !== this.look[k] && (look[k] === 0 || look[k] === 1)));
    if (!moved) return;
    this.look = { ...look };
    const sky = TERRAFORM_LOOK.sky;
    const t = look.sky;
    (this.atmosphere.uniforms.uColor!.value as THREE.Color).setRGB(
      sky.from[0] + (sky.to[0] - sky.from[0]) * t,
      sky.from[1] + (sky.to[1] - sky.from[1]) * t,
      sky.from[2] + (sky.to[2] - sky.from[2]) * t,
    );
    this.atmosphere.uniforms.uStrength!.value = sky.strengthFrom + (sky.strengthTo - sky.strengthFrom) * t;
    this.atmosphere.uniforms.uPower!.value = sky.powerFrom + (sky.powerTo - sky.powerFrom) * t;
    this.haze.uniforms.uAmount!.value = sky.haze * t * t;
    this.hazeMesh.visible = t > 0.01;
    const c = TERRAFORM_LOOK.clouds;
    this.cloudOpacity = c.maxOpacity * THREE.MathUtils.smoothstep(t, c.start, c.full);
    if (this.cloudOpacity > 0 && !this.clouds) this.clouds = this.createClouds();
    this.surface.paint(look);
    this.surfaceTexture.needsUpdate = true;
  }

  /** Made the first time there is enough air for clouds, so Mars today pays nothing for them. */
  private createClouds(): THREE.Mesh {
    const texture = new THREE.CanvasTexture(createCloudCanvas());
    texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS * 1.012, 64, 48),
      new THREE.MeshLambertMaterial({ map: texture, transparent: true, depthWrite: false, opacity: 0 }),
    );
    mesh.renderOrder = 2;
    this.scene.add(mesh);
    return mesh;
  }

  /**
   * The L1 Magnetic Shield (Marius, 08.12): a ring of `total` arcs out toward the Sun. Finished
   * sections glow blue, the one being assembled pulses, the rest show as a faint outline.
   */
  setShield(sections: number, total: number, building: boolean): void {
    if (sections === 0 && !building) {
      if (this.shield) this.shield.group.visible = false;
      return;
    }
    if (!this.shield) {
      const group = new THREE.Group();
      const sun = new THREE.Vector3(5, 2, 4).normalize();
      group.position.copy(sun.clone().multiplyScalar(1.9));
      group.lookAt(0, 0, 0);
      const gap = 0.12;
      const arcs = Array.from({ length: total }, (_, i) => {
        const mesh = new THREE.Mesh(
          new THREE.TorusGeometry(0.14, 0.008, 6, 24, (Math.PI * 2) / total - gap),
          new THREE.MeshBasicMaterial({ color: 0x5a7cff, transparent: true, opacity: 0.15, depthWrite: false }),
        );
        mesh.rotation.z = (i * Math.PI * 2) / total + gap / 2;
        group.add(mesh);
        return mesh;
      });
      const core = this.glowSprite(0x9fb4ff, 0.06, 0.8);
      group.add(core);
      this.scene.add(group);
      this.shield = { group, arcs, core, sections: 0, building: false };
    }
    this.shield.group.visible = true;
    this.shield.sections = sections;
    this.shield.building = building;
    this.shield.arcs.forEach((arc, i) => {
      const m = arc.material as THREE.MeshBasicMaterial;
      m.color.set(i < sections ? 0x7f9cff : i === sections && building ? 0xf2c14e : 0x5a7cff);
      m.opacity = i < sections ? 0.95 : i === sections && building ? 0.6 : 0.15;
    });
  }

  /** Comets in flight. A comet that leaves the list near the end of its flight has hit: a flash. */
  setComets(list: PlanetComet[]): void {
    const now = performance.now();
    const seen = new Set<string>();
    for (const c of list) {
      seen.add(c.key);
      const entry = this.comets.get(c.key);
      if (entry) {
        entry.comet = c;
        entry.at = now;
        continue;
      }
      const target = latLonToVector(c.lat, c.lon, RADIUS);
      const out = target.clone().normalize();
      const side = new THREE.Vector3(0, 1, 0).cross(out).normalize();
      if (side.lengthSq() < 0.01) side.set(1, 0, 0);
      const path = new THREE.QuadraticBezierCurve3(
        out.clone().multiplyScalar(4.5).addScaledVector(side, 3.5),
        out.clone().multiplyScalar(2.2).addScaledVector(side, 0.6),
        target,
      );
      const head = this.glowSprite(0xe8f6ff, 0.09);
      const tail = Array.from({ length: 14 }, (_, i) => this.glowSprite(0x9fd8ff, 0.07 * (1 - i / 16), 0.75 * (1 - i / 14)));
      this.planet.add(head, ...tail);
      this.comets.set(c.key, { comet: c, at: now, head, tail, path });
    }
    for (const [key, entry] of this.comets) {
      if (seen.has(key)) continue;
      const left = entry.comet.eta - (now - entry.at) / 1000;
      if (left < 5) {
        const flash = this.glowSprite(0xffffff, 0.05);
        flash.position.copy(entry.path.v2).multiplyScalar(1.005);
        this.planet.add(flash);
        this.flashes.push({ sprite: flash, born: now });
      }
      for (const sp of [entry.head, ...entry.tail]) {
        this.planet.remove(sp);
        sp.material.dispose();
      }
      this.comets.delete(key);
    }
  }

  private glowSprite(color: number, size: number, opacity = 1): THREE.Sprite {
    if (!this.glow) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const ctx = c.getContext('2d')!;
      const grd = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(0.25, 'rgba(255,255,255,0.6)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, 64, 64);
      this.glow = new THREE.CanvasTexture(c);
    }
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
    sprite.scale.setScalar(size);
    return sprite;
  }

  /** Moves comets along their path (smoothly between game ticks) and fades impact flashes. */
  private updateComets() {
    const now = performance.now();
    for (const { comet, at, head, tail, path } of this.comets.values()) {
      const left = Math.max(0, comet.eta - (now - at) / 1000);
      // Slow far out, faster as Mars pulls it in.
      const p = Math.min(1, Math.pow(1 - left / comet.total, 1.6));
      head.position.copy(path.getPoint(p));
      tail.forEach((sp, i) => sp.position.copy(path.getPoint(Math.max(0, p - (i + 1) * 0.012))));
    }
    this.flashes = this.flashes.filter((f) => {
      const t = (now - f.born) / 2500;
      if (t >= 1) {
        this.planet.remove(f.sprite);
        f.sprite.material.dispose();
        return false;
      }
      f.sprite.scale.setScalar(0.05 + t * 0.35);
      f.sprite.material.opacity = 1 - t;
      return true;
    });
  }

  setMarkers(markers: PlanetMarker[]): void {
    const seen = new Set<string>();
    for (const m of markers) {
      const key = `${m.kind}:${m.id}`;
      seen.add(key);
      let entry = this.markerMeshes.get(key);
      if (!entry) {
        const mesh = m.kind === 'base' ? baseMesh() : m.kind === 'accident' ? accidentMesh() : regionMesh();
        mesh.position.copy(latLonToVector(m.lat, m.lon, RADIUS * (m.kind === 'accident' ? 1.004 : 1.002)));
        mesh.lookAt(latLonToVector(m.lat, m.lon, RADIUS * 2));
        mesh.userData.key = key;
        this.markerGroup.add(mesh);
        const label = document.createElement('div');
        label.className = `planet-label planet-label--${m.kind}`;
        label.addEventListener('click', () => this.select(key));
        this.labelLayer.appendChild(label);
        entry = { mesh, label, marker: m };
        this.markerMeshes.set(key, entry);
      }
      entry.marker = m;
      const stats = m.stats?.length
        ? `<span class="planet-stats">${m.stats.map((st) => `<span class="planet-stat${st.tone ? ` is-${st.tone}` : ''}"${st.title ? ` title="${escapeHtml(st.title)}"` : ''}><i>${st.icon}</i>${escapeHtml(st.text)}</span>`).join('')}</span>`
        : '';
      const html = `<strong>${escapeHtml(m.label)}</strong>${m.detail ? `<span>${escapeHtml(m.detail)}</span>` : ''}${stats}`;
      if (entry.label.innerHTML !== html) {
        entry.label.innerHTML = html;
        entry.w = undefined; // measured again the next time it shows
      }
      entry.label.classList.toggle('is-active', !!m.active);
      entry.label.classList.toggle('is-unexplored', m.kind === 'region' && !m.explored);
      entry.label.classList.toggle('is-danger', m.kind === 'accident' && m.level === 'danger');
      const mat = entry.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = m.kind === 'region' ? (m.explored ? 0.8 : 0.3) : 1;
    }
    for (const [key, entry] of this.markerMeshes) {
      if (seen.has(key)) continue;
      this.markerGroup.remove(entry.mesh);
      entry.label.remove();
      this.markerMeshes.delete(key);
    }
  }

  /** Building icons around the bases. Only icons whose number or state changed are redrawn. */
  setIcons(icons: PlanetIcon[]): void {
    const seen = new Set<string>();
    for (const icon of icons) {
      seen.add(icon.key);
      let entry = this.icons.get(icon.key);
      if (!entry) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = ICON_PX;
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
        sprite.userData.iconKey = icon.key;
        this.iconGroup.add(sprite);
        entry = { sprite, canvas, icon, look: '' };
        this.icons.set(icon.key, entry);
      }
      entry.icon = icon;
      const pos = surfaceOffset(icon.lat, icon.lon, icon.east, icon.north, RADIUS + PLANET_ICONS.size * 0.55);
      if (!entry.sprite.position.equals(pos)) entry.sprite.position.copy(pos);
      const look = `${icon.svg.length}|${icon.color}|${icon.count}|${icon.state}`;
      if (look !== entry.look) {
        entry.look = look;
        this.drawIcon(entry);
      }
    }
    for (const [key, entry] of this.icons) {
      if (seen.has(key)) continue;
      this.iconGroup.remove(entry.sprite);
      entry.sprite.material.map?.dispose();
      entry.sprite.material.dispose();
      this.icons.delete(key);
    }
  }

  /**
   * Roads between the bases (Marius, 08.12). Pass the bases' places once the roads exist (late in the
   * run), or an empty list for none. Only rebuilt when a base is added or moved.
   */
  setRoads(sites: LatLon[]): void {
    const key = sites.map((p) => `${p.lat.toFixed(2)},${p.lon.toFixed(2)}`).join(';');
    if (key === this.roadsKey) return;
    this.roadsKey = key;
    if (this.roads) {
      this.planet.remove(this.roads);
      this.roads.geometry.dispose();
      (this.roads.material as THREE.Material).dispose();
      this.roads = null;
    }
    if (this.vehiclePoints) {
      this.vehiclePoints.removeFromParent();
      this.vehiclePoints.geometry.dispose();
      (this.vehiclePoints.material as THREE.Material).dispose();
      this.vehiclePoints = null;
    }
    this.roadArcs = [];
    this.vehicles = [];
    const pairs = roadNetwork(sites);
    if (!pairs.length) return;
    const points: number[] = [];
    const r = RADIUS + ROAD_LOOK.lift;
    for (const [i, j] of pairs) {
      const a = latLonToVector(sites[i]!.lat, sites[i]!.lon, 1);
      const b = latLonToVector(sites[j]!.lat, sites[j]!.lon, 1);
      const steps = Math.max(2, Math.ceil(THREE.MathUtils.radToDeg(a.angleTo(b)) / ROAD_LOOK.stepDegrees));
      let prev = a.clone().multiplyScalar(r);
      for (let k = 1; k <= steps; k++) {
        const p = slerpUnit(a, b, k / steps).multiplyScalar(r);
        points.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
        prev = p;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    this.roads = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: ROAD_LOOK.color, transparent: true, opacity: ROAD_LOOK.opacity, depthWrite: false }));
    this.roads.renderOrder = 1;
    this.planet.add(this.roads);

    // Small vehicles drive back and forth along each road (Marius, 08.12), spread out evenly.
    for (const [i, j] of pairs) {
      const a = latLonToVector(sites[i]!.lat, sites[i]!.lon, 1);
      const b = latLonToVector(sites[j]!.lat, sites[j]!.lon, 1);
      const angle = a.angleTo(b);
      const road = this.roadArcs.push({ a, b, angle }) - 1;
      const n = THREE.MathUtils.clamp(Math.round(THREE.MathUtils.radToDeg(angle) / ROVER_LOOK.degreesPerVehicle), 1, ROVER_LOOK.maxPerRoad);
      for (let k = 0; k < n; k++) this.vehicles.push({ road, t: (k + 0.5) / n, dir: k % 2 ? -1 : 1 });
    }
    const vgeo = new THREE.BufferGeometry();
    vgeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(this.vehicles.length * 3), 3));
    this.vehiclePoints = new THREE.Points(
      vgeo,
      new THREE.PointsMaterial({ map: glowTexture(), color: ROVER_LOOK.color, size: ROVER_LOOK.size, transparent: true, depthWrite: false, opacity: 0 }),
    );
    this.vehiclePoints.renderOrder = 2;
    this.vehiclePoints.visible = false;
    this.planet.add(this.vehiclePoints);
  }

  /**
   * The point on Mars where the sun stands straight overhead (Marius, 08.12): the shadow line on the
   * globe follows the game's day and night. Changes glide, so travelling to another base looks smooth.
   */
  setSun(subsolarLon: number): void {
    const target = latLonToVector(0, subsolarLon, 1);
    if (!this.sunTarget) this.sunLocal.copy(target);
    this.sunTarget = target;
  }

  /** Arks waiting in orbit: small lights, each on its own tilted orbit. */
  setArks(arks: PlanetArk[]): void {
    const seen = new Set<string>();
    for (const ark of arks) {
      seen.add(ark.key);
      let entry = this.arks.get(ark.key);
      if (!entry) {
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: ARK_LOOK.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        sprite.scale.setScalar(ARK_LOOK.size);
        sprite.userData.arkKey = ark.key;
        this.scene.add(sprite);
        // Spread the orbits: golden-angle turns of the orbit plane, tilts that alternate side.
        const node = ark.index * 2.39996;
        const tiltDeg = ((ark.index * 37) % ARK_LOOK.maxTilt) * (ark.index % 2 ? -1 : 1) + 8;
        const tilt = new THREE.Quaternion()
          .setFromAxisAngle(new THREE.Vector3(0, 1, 0), node)
          .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), THREE.MathUtils.degToRad(tiltDeg)));
        entry = { sprite, ark, angle: ark.index * 1.3, tilt, warn: false };
        this.arks.set(ark.key, entry);
      }
      entry.ark = ark;
      if (entry.warn !== ark.warn) {
        entry.warn = ark.warn;
        entry.sprite.material.color.set(ark.warn ? ARK_LOOK.warnColor : ARK_LOOK.color);
      }
    }
    for (const [key, entry] of this.arks) {
      if (seen.has(key)) continue;
      this.scene.remove(entry.sprite);
      entry.sprite.material.dispose();
      this.arks.delete(key);
    }
  }

  /** Dust storms: a brown cloud over a region, or a brown veil over the whole planet. */
  setDust(storms: PlanetDust[]): void {
    const seen = new Set<string>();
    for (const st of storms) {
      seen.add(st.key);
      let entry = this.dust.get(st.key);
      const global = st.lat === undefined || st.lon === undefined;
      if (!entry) {
        if (!this.dustTexture) {
          this.dustTexture = new THREE.CanvasTexture(createDustCanvas());
          this.dustTexture.colorSpace = THREE.SRGBColorSpace;
          this.dustTexture.wrapS = THREE.RepeatWrapping;
        }
        const r = RADIUS + DUST_LOOK.lift;
        // A regional storm is a cap of the sphere around +y, turned to point at its place.
        const geo = global
          ? new THREE.SphereGeometry(r, 64, 48)
          : new THREE.SphereGeometry(r, 48, 16, 0, Math.PI * 2, 0, THREE.MathUtils.degToRad(DUST_LOOK.regionDegrees));
        // A regional cap also fades to nothing at its rim (alphaMap rows run from centre to rim).
        const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: DUST_LOOK.color, map: this.dustTexture, transparent: true, depthWrite: false, opacity: 0, alphaMap: global ? null : radialFade() }));
        mesh.renderOrder = 3;
        if (global) this.scene.add(mesh);
        else {
          mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), latLonToVector(st.lat!, st.lon!, 1));
          this.planet.add(mesh);
        }
        entry = { mesh, global };
        this.dust.set(st.key, entry);
      }
      (entry.mesh.material as THREE.MeshLambertMaterial).opacity = THREE.MathUtils.clamp(st.strength, 0, 1) * (global ? DUST_LOOK.globalOpacity : DUST_LOOK.regionOpacity);
    }
    for (const [key, entry] of this.dust) {
      if (seen.has(key)) continue;
      entry.mesh.removeFromParent();
      entry.mesh.geometry.dispose();
      const mat = entry.mesh.material as THREE.MeshLambertMaterial;
      mat.alphaMap?.dispose();
      mat.dispose();
      this.dust.delete(key);
    }
  }

  /** Shows the meteor in the sky (progress 0..1 of its approach), or hides it with null. */
  setMeteor(m: { progress: number; color: string } | null): void {
    if (!m) {
      if (this.meteor) {
        this.scene.remove(this.meteor.sprite);
        this.meteor.sprite.material.map?.dispose();
        this.meteor.sprite.material.dispose();
        this.meteor = null;
      }
      return;
    }
    if (this.meteor && this.meteor.color !== m.color) this.setMeteor(null);
    if (!this.meteor) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 64;
      const ctx = canvas.getContext('2d')!;
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.18, m.color);
      grad.addColorStop(0.45, m.color + '66');
      grad.addColorStop(1, m.color + '00');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
      const material = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthTest: false, depthWrite: false });
      const sprite = new THREE.Sprite(material);
      sprite.renderOrder = 10;
      this.scene.add(sprite);
      this.meteor = { sprite, color: m.color, progress: 0 };
    }
    this.meteor.progress = THREE.MathUtils.clamp(m.progress, 0, 1);
  }

  /** The meteor stays in the same spot of the sky (upper right) and grows as it comes closer. */
  private updateMeteor() {
    if (!this.meteor) return;
    const far = 8;
    // Upper right of the view, whatever the shape of the planet pane.
    const tanV = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const dir = new THREE.Vector3(0.6 * tanV * this.camera.aspect, 0.62 * tanV, -1).normalize().applyQuaternion(this.camera.quaternion);
    this.meteor.sprite.position.copy(this.camera.position).addScaledVector(dir, far);
    const p = this.meteor.progress;
    const flicker = 1 + 0.08 * Math.sin(performance.now() / 160);
    this.meteor.sprite.scale.setScalar(far * (0.012 + 0.11 * p * p) * flicker);
  }

  /** The point on the (slowly rotating) planet in the middle of the screen. */
  getFocus(): { lat: number; lon: number } {
    return vectorToLatLon(this.planet.worldToLocal(this.camera.position.clone()));
  }

  /** Smoothly fly the camera to look at a point on the surface. */
  flyTo(lat: number, lon: number, distance = 1.7): void {
    // The planet turns slowly, so the point has to be found where it is now, not at lat/lon in world space.
    this.planet.updateMatrixWorld();
    this.flyTarget = this.planet.localToWorld(latLonToVector(lat, lon, 1)).normalize().multiplyScalar(distance);
  }

  /** True while the camera is still flying to a point picked by flyTo. */
  isFlying(): boolean {
    return this.flyTarget !== null;
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.setIcons([]);
    this.setRoads([]);
    this.setDust([]);
    this.setArks([]);
    this.closeMoonCard();
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.labelLayer.remove();
  }

  // ---- internals ----

  /** Paints one icon: a dark disc with a ring in the category colour, the line icon and a gold ×N. */
  private drawIcon(entry: { sprite: THREE.Sprite; canvas: HTMLCanvasElement; icon: PlanetIcon }) {
    const { icon, canvas } = entry;
    const color = icon.state === 'off' ? '#6c7c8d' : icon.color;
    const src = icon.svg.replace(/currentColor/g, color);
    let img = this.iconImages.get(src);
    if (!img) {
      img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(src)}`;
      this.iconImages.set(src, img);
    }
    const paint = () => {
      if (this.icons.get(icon.key) !== entry) return;
      const c = canvas.getContext('2d')!;
      const S = ICON_PX;
      c.clearRect(0, 0, S, S);
      c.beginPath();
      c.arc(S / 2, S / 2, S * 0.4, 0, Math.PI * 2);
      c.fillStyle = 'rgba(8, 14, 22, 0.86)';
      c.fill();
      c.lineWidth = S * 0.045;
      c.strokeStyle = icon.state === 'broken' ? '#ff6b4a' : color;
      c.stroke();
      c.drawImage(img!, S * 0.25, S * 0.24, S * 0.5, S * 0.5);
      if (icon.count > 1) {
        const text = `×${compactCount(icon.count)}`;
        c.font = `600 ${Math.round(S * 0.24)}px Inter, 'Segoe UI', system-ui, sans-serif`;
        const w = c.measureText(text).width + S * 0.12;
        const h = S * 0.3;
        const x = S - w - S * 0.01;
        const y = S - h - S * 0.01;
        c.fillStyle = 'rgba(10, 16, 24, 0.94)';
        c.strokeStyle = '#f2c14e';
        c.lineWidth = S * 0.025;
        c.beginPath();
        c.roundRect(x, y, w, h, S * 0.05);
        c.fill();
        c.stroke();
        c.fillStyle = '#f2c14e';
        c.textBaseline = 'middle';
        c.fillText(text, x + S * 0.06, y + h / 2 + S * 0.01);
      }
      if (icon.state === 'broken') {
        c.fillStyle = '#ff6b4a';
        c.beginPath();
        c.arc(S * 0.82, S * 0.18, S * 0.13, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#05080d';
        c.font = `700 ${Math.round(S * 0.2)}px Inter, system-ui, sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('!', S * 0.82, S * 0.19);
        c.textAlign = 'start';
      }
      (entry.sprite.material.map as THREE.CanvasTexture).needsUpdate = true;
    };
    if (img.complete && img.naturalWidth) paint();
    else img.addEventListener('load', paint, { once: true });
  }

  /** The moon under the mouse, if it is in front of the planet and not faded out. */
  private moonAt(clientX: number, clientY: number): (typeof this.moons)[number] | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const targets = this.moons.filter((m) => m.mesh.visible).map((m) => m.hit);
    if (!targets.length) return null;
    const hit = this.raycaster.intersectObjects(targets, false)[0];
    if (!hit) return null;
    const planetHit = this.raycaster.intersectObject(this.planet, false)[0];
    if (planetHit && planetHit.distance < hit.distance) return null;
    return this.moons.find((m) => m.hit === hit.object) ?? null;
  }

  /** The ark light under the mouse, if it is not hidden behind the planet. */
  private arkAt(clientX: number, clientY: number): PlanetArk | null {
    if (!this.arks.size) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = this.raycaster.intersectObjects([...this.arks.values()].map((a) => a.sprite), false)[0];
    if (!hit) return null;
    const planetHit = this.raycaster.intersectObject(this.planet, false)[0];
    if (planetHit && planetHit.distance < hit.distance) return null;
    return this.arks.get(hit.object.userData.arkKey as string)?.ark ?? null;
  }

  /** Sun, arks and road vehicles move every frame. */
  private updateSky(dist: number) {
    if (this.sunTarget) this.sunLocal.lerp(this.sunTarget, SUN_LOOK.follow).normalize();
    const sunWorld = this.sunLocal.clone().applyQuaternion(this.planet.quaternion);
    this.sun.position.copy(sunWorld).multiplyScalar(5);
    (this.haze.uniforms.uSun!.value as THREE.Vector3).copy(sunWorld);
    if (this.shield?.group.visible) {
      // The L1 shield stays between Mars and the Sun as the light moves, and turns slowly.
      this.shieldSpin = (this.shieldSpin + 0.0008) % (Math.PI * 2);
      this.shield.group.position.copy(sunWorld).multiplyScalar(1.9);
      this.shield.group.lookAt(0, 0, 0);
      this.shield.group.rotateZ(this.shieldSpin);
    }

    const p = new THREE.Vector3();
    for (const a of this.arks.values()) {
      a.angle = (a.angle + ARK_LOOK.speed) % (Math.PI * 2);
      p.set(Math.cos(a.angle) * ARK_LOOK.orbit, 0, -Math.sin(a.angle) * ARK_LOOK.orbit).applyQuaternion(a.tilt);
      a.sprite.position.copy(p);
      a.sprite.material.opacity = 0.75 + 0.25 * Math.sin(performance.now() / 300 + a.ark.index);
    }

    const pts = this.vehiclePoints;
    if (!pts) return;
    const fade = THREE.MathUtils.clamp((ROVER_LOOK.fadeFrom - dist) / (ROVER_LOOK.fadeFrom - ROVER_LOOK.fadeTo), 0, 1);
    pts.visible = fade > 0.02;
    if (!pts.visible) return;
    (pts.material as THREE.PointsMaterial).opacity = fade;
    const pos = pts.geometry.attributes.position as THREE.BufferAttribute;
    const r = RADIUS + ROAD_LOOK.lift * 2;
    const step = THREE.MathUtils.degToRad(ROVER_LOOK.speed) / 60;
    this.vehicles.forEach((v, i) => {
      const road = this.roadArcs[v.road]!;
      v.t += (v.dir * step) / Math.max(road.angle, 1e-4);
      if (v.t > 1 || v.t < 0) {
        v.t = THREE.MathUtils.clamp(v.t, 0, 1);
        v.dir = v.dir === 1 ? -1 : 1;
      }
      const q = slerpUnit(road.a, road.b, v.t).multiplyScalar(r);
      pos.setXYZ(i, q.x, q.y, q.z);
    });
    pos.needsUpdate = true;
  }

  /** The moon's name, that it is a moon of Mars, and one true fact (the next one on each click). */
  private showMoonCard(moon: (typeof this.moons)[number]) {
    const { def } = moon;
    const fact = def.facts[moon.facts % def.facts.length]!;
    moon.facts++;
    if (!this.moonCard) {
      const el = document.createElement('div');
      el.className = 'planet-moon-card';
      el.addEventListener('click', () => this.closeMoonCard());
      this.labelLayer.appendChild(el);
      this.moonCard = { el, moon: def.id, until: 0 };
    }
    this.moonCard.moon = def.id;
    this.moonCard.until = performance.now() + MOON_LOOK.cardSeconds * 1000;
    this.moonCard.el.innerHTML = `<strong>${escapeHtml(def.name)}</strong><span>${escapeHtml(def.subtitle)}</span><p>${escapeHtml(fact)}</p>`;
  }

  private closeMoonCard() {
    this.moonCard?.el.remove();
    this.moonCard = null;
  }

  /** The moons circle Mars the same way it turns; Phobos overtakes the planet, Deimos lags behind it. */
  private updateMoons() {
    const camPos = this.camera.position;
    const local = new THREE.Vector3();
    for (const m of this.moons) {
      m.angle = (m.angle + PLANET_SPIN * (MOON_LOOK.marsDayHours / m.def.periodHours)) % (Math.PI * 2);
      local.set(Math.cos(m.angle) * m.def.orbit, 0, -Math.sin(m.angle) * m.def.orbit).applyQuaternion(m.tilt);
      m.mesh.position.copy(local);
      // Tidally locked: the long side always points at Mars.
      m.mesh.lookAt(0, 0, 0);
      const near = camPos.distanceTo(local);
      const fade = THREE.MathUtils.clamp((near - MOON_LOOK.fadeNear) / (MOON_LOOK.fadeFar - MOON_LOOK.fadeNear), 0, 1);
      const mat = m.mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = fade;
      mat.transparent = fade < 1;
      m.mesh.visible = fade > 0.02;
    }
    const card = this.moonCard;
    if (!card) return;
    const moon = this.moons.find((m) => m.def.id === card.moon);
    if (!moon || !moon.mesh.visible || performance.now() > card.until) {
      this.closeMoonCard();
      return;
    }
    const p = moon.mesh.position.clone().project(this.camera);
    const { clientWidth: w, clientHeight: h } = this.container;
    card.el.style.display = p.z > 1 ? 'none' : '';
    // Above the moon, but always inside the planet pane.
    const cw = card.el.offsetWidth;
    const ch = card.el.offsetHeight;
    const x = THREE.MathUtils.clamp(((p.x + 1) / 2) * w, cw / 2 + 8, Math.max(cw / 2 + 8, w - cw / 2 - 8));
    const y = Math.max(((1 - p.y) / 2) * h, ch + 22);
    card.el.style.transform = `translate(-50%, calc(-100% - 14px)) translate(${x}px, ${y}px)`;
  }

  /** The icon under the mouse, if any (only icons that can be seen count). */
  private iconAt(clientX: number, clientY: number): PlanetIcon | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const visible = this.iconGroup.children.filter((o) => o.visible);
    if (!visible.length) return null;
    const planetHit = this.raycaster.intersectObject(this.planet, false)[0];
    for (const hit of this.raycaster.intersectObjects(visible, false)) {
      // Icons on the far side of the planet are hidden by it.
      if (planetHit && hit.distance > planetHit.distance + 0.02) continue;
      return this.icons.get(hit.object.userData.iconKey as string)?.icon ?? null;
    }
    return null;
  }

  private onPointerMove = (e: PointerEvent) => {
    if (e.buttons || this.hoverQueued) return;
    this.hoverQueued = true;
    requestAnimationFrame(() => {
      this.hoverQueued = false;
      const icon = this.iconAt(e.clientX, e.clientY);
      const moon = icon ? null : this.moonAt(e.clientX, e.clientY);
      const ark = icon || moon ? null : this.arkAt(e.clientX, e.clientY);
      const el = this.renderer.domElement;
      el.title = icon?.title ?? (moon ? `${moon.def.name} · ${moon.def.subtitle}` : ark?.title ?? '');
      el.style.cursor = icon || moon ? 'pointer' : '';
    });
  };

  private select(key: string) {
    const entry = this.markerMeshes.get(key);
    if (!entry) return;
    this.flyTo(entry.marker.lat, entry.marker.lon, entry.marker.kind === 'base' ? 1.6 : 2.4);
    this.callbacks.onSelect?.(entry.marker);
  }

  private downAt = { x: 0, y: 0 };
  private onPointerDown = (e: PointerEvent) => {
    this.downAt = { x: e.clientX, y: e.clientY };
  };
  private onPointerUp = (e: PointerEvent) => {
    // Ignore drags (rotation).
    if (Math.hypot(e.clientX - this.downAt.x, e.clientY - this.downAt.y) > 5) return;
    const moon = this.moonAt(e.clientX, e.clientY);
    if (moon) {
      this.showMoonCard(moon);
      return;
    }
    this.closeMoonCard();
    const icon = this.iconAt(e.clientX, e.clientY);
    if (icon) {
      this.flyTo(icon.lat, icon.lon, 1.6);
      this.callbacks.onSelectIcon?.(icon);
      return;
    }
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.markerGroup.children, false);
    const key = hits[0]?.object.userData.key as string | undefined;
    if (key) this.select(key);
  };

  /** Container size, kept by the ResizeObserver so the frame loop never forces a layout. */
  private size = { w: 0, h: 0 };

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.container;
    this.size = { w, h };
    if (w === 0 || h === 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  /** Low graphics (Settings): lower resolution and frame rate. */
  private low = false;
  private lastFrame = 0;

  setLowGraphics(on: boolean): void {
    if (on === this.low) return;
    this.low = on;
    this.renderer.setPixelRatio(on ? LOW_GRAPHICS.pixelRatio : Math.min(window.devicePixelRatio, 1.5));
    this.resize();
  }

  private loop = (time = 0) => {
    this.frame = requestAnimationFrame(this.loop);
    if (document.hidden) return;
    if (this.low) {
      if (time - this.lastFrame < 1000 / LOW_GRAPHICS.fps - 2) return;
      this.lastFrame = time;
    }

    if (this.flyTarget) {
      this.camera.position.lerp(this.flyTarget, 0.08);
      if (this.camera.position.distanceTo(this.flyTarget) < 0.01) this.flyTarget = null;
    }
    this.controls.update();
    // Purely visual (Marius, 29.11: half the old speed). Day and night come from the engine's own clock.
    this.planet.rotation.y += PLANET_SPIN;
    // Accident rings pulse.
    const pulse = 1 + 0.6 * ((performance.now() / 900) % 1);
    for (const { mesh, marker } of this.markerMeshes.values()) {
      if (marker.kind !== 'accident') continue;
      mesh.scale.setScalar(pulse);
      (mesh.material as THREE.MeshBasicMaterial).opacity = 1.4 - pulse * 0.8;
    }

    const dist = this.camera.position.length();
    if (this.clouds) {
      // Clouds drift over the ground and thin out when you zoom in on a base.
      const c = TERRAFORM_LOOK.clouds;
      this.clouds.rotation.y = (this.clouds.rotation.y + PLANET_SPIN + c.drift) % (Math.PI * 2);
      const near = THREE.MathUtils.clamp((dist - c.fadeTo) / (c.fadeFrom - c.fadeTo), 0, 1);
      const opacity = this.cloudOpacity * near;
      (this.clouds.material as THREE.MeshLambertMaterial).opacity = opacity;
      this.clouds.visible = opacity > 0.002;
    }
    const zoom: ZoomLevel = dist > 3.2 ? 'orbit' : dist > 1.9 ? 'region' : 'base';
    if (zoom !== this.lastZoom) {
      this.lastZoom = zoom;
      this.callbacks.onZoom?.(zoom);
    }

    this.updateLabels(zoom);
    this.updateIcons(dist);
    this.updateMeteor();
    if (this.comets.size || this.flashes.length) this.updateComets();
    if (this.shield?.group.visible) {
      // The section being assembled pulses; the ring turns slowly.
      const t = performance.now() / 1000;
      const busy = this.shield.arcs[this.shield.sections];
      if (this.shield.building && busy) (busy.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.3 * Math.sin(t * 3);
      this.shield.core.material.opacity = 0.4 + 0.15 * this.shield.sections;
    }
    this.updateMoons();
    this.updateSky(dist);
    // Dust swirls slowly: the veil drifts over the planet, a regional cloud turns around its centre.
    for (const { mesh, global } of this.dust.values()) {
      if (global) mesh.rotation.y += PLANET_SPIN + DUST_LOOK.swirl * 0.5;
      else mesh.rotateY(DUST_LOOK.swirl);
    }
    this.renderer.render(this.scene, this.camera);
  };

  /** Icons fade in as you zoom towards the bases and keep a readable size on screen. */
  private updateIcons(dist: number) {
    const { fadeFrom, fadeTo, size, minScale, maxScale } = PLANET_ICONS;
    const fade = THREE.MathUtils.clamp((fadeFrom - dist) / (fadeFrom - fadeTo), 0, 1);
    const scale = size * THREE.MathUtils.clamp((dist - RADIUS) / 0.6, minScale, maxScale);
    const camDir = this.camera.position.clone().normalize();
    const world = new THREE.Vector3();
    for (const { sprite, icon } of this.icons.values()) {
      sprite.getWorldPosition(world);
      const facing = world.normalize().dot(camDir);
      const opacity = fade * THREE.MathUtils.clamp((facing - 0.1) * 5, 0, 1) * (icon.state === 'off' ? 0.6 : 1);
      sprite.visible = opacity > 0.02;
      sprite.material.opacity = opacity;
      sprite.scale.set(scale, scale, 1);
    }
  }

  private updateLabels(zoom: ZoomLevel) {
    const { w, h } = this.size;
    const world = new THREE.Vector3();
    const camDir = this.camera.position.clone().normalize();
    const entries = [...this.markerMeshes.values()];
    const baseCount = entries.filter((e) => e.marker.kind === 'base').length;
    // Base labels (Marius, 09.12): the active base first, so it always keeps its label.
    entries.sort((a, b) => Number(!!b.marker.active) - Number(!!a.marker.active));
    const placed: { x0: number; y0: number; x1: number; y1: number }[] = [];
    for (const entry of entries) {
      const { mesh, label, marker } = entry;
      mesh.getWorldPosition(world);
      const facing = world.clone().normalize().dot(camDir);
      let visible = facing > 0.15 && (marker.kind !== 'region' || zoom !== 'orbit' || marker.explored);
      if (visible && marker.kind === 'base' && zoom === 'orbit' && baseCount > PLANET_LABELS.orbitAllUpTo && !marker.active) visible = false;
      if (!visible) {
        label.style.display = 'none';
        continue;
      }
      const p = world.project(this.camera);
      const x = ((p.x + 1) / 2) * w;
      const y = ((1 - p.y) / 2) * h;
      label.style.display = '';
      if (marker.kind === 'base') {
        // The label sits centred above the marker (translate -50 %, -120 %).
        if (!entry.w) {
          entry.w = label.offsetWidth;
          entry.h = label.offsetHeight;
        }
        const g = PLANET_LABELS.gap;
        const box = { x0: x - entry.w / 2 - g, x1: x + entry.w / 2 + g, y0: y - entry.h! * 1.2 - g, y1: y - entry.h! * 0.2 + g };
        if (placed.some((o) => box.x0 < o.x1 && box.x1 > o.x0 && box.y0 < o.y1 && box.y1 > o.y0)) {
          label.style.display = 'none';
          continue;
        }
        placed.push(box);
      }
      label.style.transform = `translate(-50%, -120%) translate(${x}px, ${y}px)`;
      label.style.opacity = String(Math.min(1, (facing - 0.15) * 4));
    }
  }
}

const ICON_PX = 96;

/** A point a little east/north (planet radii) of lat/lon, at radius r. */
function surfaceOffset(lat: number, lon: number, east: number, north: number, r: number): THREE.Vector3 {
  const dLat = THREE.MathUtils.radToDeg(north / RADIUS);
  const dLon = THREE.MathUtils.radToDeg(east / (RADIUS * Math.max(0.2, Math.cos(THREE.MathUtils.degToRad(lat)))));
  return latLonToVector(lat + dLat, lon + dLon, r);
}

/** 7, 250, 1.2k, 34k: short enough for the ×N sign. */
function compactCount(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1e6) return `${+(n / 1000).toFixed(n < 1e4 ? 1 : 0)}k`;
  return `${+(n / 1e6).toFixed(n < 1e7 ? 1 : 0)}M`;
}

/** A soft round light (arks, vehicles), made once and shared. */
let glow: THREE.CanvasTexture | null = null;
function glowTexture(): THREE.CanvasTexture {
  if (glow) return glow;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const c = canvas.getContext('2d')!;
  const grad = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.6, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = grad;
  c.fillRect(0, 0, 32, 32);
  glow = new THREE.CanvasTexture(canvas);
  return glow;
}

/** Alpha for a regional dust cap: thick in the middle, soft at the rim (rows run centre → rim). */
let radialFadeCanvas: HTMLCanvasElement | null = null;
function radialFade(): THREE.CanvasTexture {
  if (!radialFadeCanvas) {
    radialFadeCanvas = document.createElement('canvas');
    radialFadeCanvas.width = 4;
    radialFadeCanvas.height = 64;
    const c = radialFadeCanvas.getContext('2d')!;
    const grad = c.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#d0d0d0');
    grad.addColorStop(1, '#000000');
    c.fillStyle = grad;
    c.fillRect(0, 0, 4, 64);
  }
  return new THREE.CanvasTexture(radialFadeCanvas);
}

/** The point a share t of the way from unit vector a to unit vector b along the great circle. */
function slerpUnit(a: THREE.Vector3, b: THREE.Vector3, t: number): THREE.Vector3 {
  const angle = a.angleTo(b);
  if (angle < 1e-6) return a.clone();
  const s = Math.sin(angle);
  return a.clone().multiplyScalar(Math.sin((1 - t) * angle) / s).addScaledVector(b, Math.sin(t * angle) / s);
}

/** A lumpy little moon: a sphere pushed in and out by a few fixed waves, stretched into a potato. */
function createMoonMesh(def: MoonDef): THREE.Mesh {
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const seed = def.id === 'phobos' ? 1.3 : 2.7;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const bump =
      Math.sin(v.x * 3.1 + seed) * Math.cos(v.y * 2.7 - seed) * 0.6 +
      Math.sin(v.z * 5.3 + seed * 2) * Math.sin(v.x * 4.1) * 0.3 +
      Math.cos(v.y * 7.7 + v.z * 6.1 + seed) * 0.15;
    // One big dent, like Stickney on Phobos.
    const dent = Math.max(0, v.dot(new THREE.Vector3(0.7, 0.3, 0.65).normalize()) - 0.8) * 2.5;
    v.multiplyScalar(1 + def.lumps * bump - def.lumps * dent);
    // x is up/down, y sideways, z (the long axis) points at Mars after lookAt.
    pos.setXYZ(i, v.x * def.size[1], v.y * def.size[2], v.z * def.size[0]);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: def.color, roughness: 1, metalness: 0, flatShading: true }));
}

function baseMesh(): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.022, 0.03, 6).rotateX(Math.PI / 2).translate(0, 0, 0.015),
    new THREE.MeshBasicMaterial({ color: 0x3ee6d6, transparent: true }),
  );
  return m;
}

function accidentMesh(): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.RingGeometry(0.035, 0.045, 32),
    new THREE.MeshBasicMaterial({ color: 0xff6b4a, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
  );
}

function regionMesh(): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.RingGeometry(0.03, 0.036, 32),
    new THREE.MeshBasicMaterial({ color: 0xf2c14e, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
  );
}

function createStars(): THREE.Points {
  const count = 1500;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(40 + Math.random() * 20);
    positions.set([v.x, v.y, v.z], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.08, sizeAttenuation: true, transparent: true, opacity: 0.7 }));
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
