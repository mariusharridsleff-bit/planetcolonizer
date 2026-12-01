import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createMarsCanvas } from './texture';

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

export type ZoomLevel = 'orbit' | 'region' | 'base';

export interface PlanetCallbacks {
  onSelect?: (marker: PlanetMarker) => void;
  onZoom?: (level: ZoomLevel) => void;
}

const RADIUS = 1;
const ZOOM_MIN = 1.25;
const ZOOM_MAX = 6;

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
  private markerGroup = new THREE.Group();
  private markerMeshes = new Map<string, { mesh: THREE.Mesh; label: HTMLDivElement; marker: PlanetMarker }>();
  private labelLayer: HTMLDivElement;
  private raycaster = new THREE.Raycaster();
  private frame = 0;
  private flyTarget: THREE.Vector3 | null = null;
  private lastZoom: ZoomLevel | null = null;
  private resizeObserver: ResizeObserver;

  constructor(private container: HTMLElement, private callbacks: PlanetCallbacks = {}) {
    const { clientWidth: w, clientHeight: h } = container;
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
    const texture = new THREE.CanvasTexture(createMarsCanvas());
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    this.planet = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS, 96, 64),
      new THREE.MeshStandardMaterial({ map: texture, roughness: 1, metalness: 0 }),
    );
    this.scene.add(this.planet);
    this.planet.add(this.markerGroup);

    // Thin atmosphere rim (fresnel glow)
    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS * 1.04, 64, 48),
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.BackSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `varying vec3 vN; varying vec3 vV;
          void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
        fragmentShader: `varying vec3 vN; varying vec3 vV;
          void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 3.0); gl_FragColor = vec4(1.0, 0.55, 0.35, 1.0) * f * 0.9; }`,
      }),
    );
    this.scene.add(atmosphere);

    // Light: a distant sun plus faint fill so the night side is readable.
    const sun = new THREE.DirectionalLight(0xfff1e0, 2.4);
    sun.position.set(5, 2, 4);
    this.scene.add(sun, new THREE.AmbientLight(0x6a7a90, 0.35));

    this.scene.add(createStars());

    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.loop();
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
      if (entry.label.innerHTML !== html) entry.label.innerHTML = html;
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
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.labelLayer.remove();
  }

  // ---- internals ----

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
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.markerGroup.children, false);
    const key = hits[0]?.object.userData.key as string | undefined;
    if (key) this.select(key);
  };

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.container;
    if (w === 0 || h === 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private loop = () => {
    this.frame = requestAnimationFrame(this.loop);
    if (document.hidden) return;

    if (this.flyTarget) {
      this.camera.position.lerp(this.flyTarget, 0.08);
      if (this.camera.position.distanceTo(this.flyTarget) < 0.01) this.flyTarget = null;
    }
    this.controls.update();
    // Purely visual (Marius, 29.11: half the old speed). Day and night come from the engine's own clock.
    this.planet.rotation.y += 0.000075;
    // Accident rings pulse.
    const pulse = 1 + 0.6 * ((performance.now() / 900) % 1);
    for (const { mesh, marker } of this.markerMeshes.values()) {
      if (marker.kind !== 'accident') continue;
      mesh.scale.setScalar(pulse);
      (mesh.material as THREE.MeshBasicMaterial).opacity = 1.4 - pulse * 0.8;
    }

    const dist = this.camera.position.length();
    const zoom: ZoomLevel = dist > 3.2 ? 'orbit' : dist > 1.9 ? 'region' : 'base';
    if (zoom !== this.lastZoom) {
      this.lastZoom = zoom;
      this.callbacks.onZoom?.(zoom);
    }

    this.updateLabels(zoom);
    this.renderer.render(this.scene, this.camera);
  };

  private updateLabels(zoom: ZoomLevel) {
    const { clientWidth: w, clientHeight: h } = this.container;
    const world = new THREE.Vector3();
    const camDir = this.camera.position.clone().normalize();
    for (const { mesh, label, marker } of this.markerMeshes.values()) {
      mesh.getWorldPosition(world);
      const facing = world.clone().normalize().dot(camDir);
      const visible = facing > 0.15 && (marker.kind !== 'region' || zoom !== 'orbit' || marker.explored);
      if (!visible) {
        label.style.display = 'none';
        continue;
      }
      const p = world.project(this.camera);
      label.style.display = '';
      label.style.transform = `translate(-50%, ${marker.kind === 'accident' ? '35%' : '-120%'}) translate(${((p.x + 1) / 2) * w}px, ${((1 - p.y) / 2) * h}px)`;
      label.style.opacity = String(Math.min(1, (facing - 0.15) * 4));
    }
  }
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
