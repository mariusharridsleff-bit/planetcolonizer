/**
 * Procedural, stylized Mars texture drawn on a canvas at startup. No image assets,
 * so the planet costs a few hundred kB of GPU memory and nothing to download.
 */
import { BASE_SITES, REGIONS, TERRAFORM_LOOK } from '../data';

function hash(x: number, y: number, seed: number): number {
  let h = x * 374761393 + y * 668265263 + seed * 982451653;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

/** Tileable value noise in x (wraps around the planet). */
function noise(x: number, y: number, period: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smooth(x - x0);
  const fy = smooth(y - y0);
  const w = (v: number) => ((v % period) + period) % period;
  const a = hash(w(x0), y0, seed);
  const b = hash(w(x0 + 1), y0, seed);
  const c = hash(w(x0), y0 + 1, seed);
  const d = hash(w(x0 + 1), y0 + 1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

function fbm(u: number, v: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 6;
  for (let i = 0; i < 5; i++) {
    sum += amp * noise(u * freq, v * freq, freq, seed + i);
    amp *= 0.5;
    freq *= 2;
  }
  return sum;
}

/** Terraforming look, each 0..1 (core `terraformLook`). */
export interface SurfaceLook {
  sky: number;
  water: number;
  green: number;
  warmth: number;
}

export interface MarsSurface {
  canvas: HTMLCanvasElement;
  /** Repaints the canvas for a terraforming look (a few ms; the fields are computed once). */
  paint(look: SurfaceLook): void;
}

/**
 * The Mars surface as fields computed once (colour, height, latitude, a vegetation noise), so the
 * planet can be repainted cheaply as it is terraformed: water fills the lowest ground and the craters
 * first, green spreads from the shores, and the ice caps shrink as it warms.
 */
export function createMarsSurface(width = 1024, height = 512): MarsSurface {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(width, height);
  const N = width * height;
  const base = new Float32Array(N * 3);
  const relief = new Float32Array(N);
  const veg = new Float32Array(N);
  const lats = new Float32Array(N);
  const tone = new Float32Array(N);

  const light = [214, 112, 62];
  const dark = [112, 44, 22];
  const highland = [176, 88, 50];

  // Craters: bowls with a light rim, in the mid latitudes, stamped into the height map.
  const C = TERRAFORM_LOOK.craters;
  const craters = Array.from({ length: C.count }, (_, k) => ({
    u: hash(k, 1, 31),
    v: 0.5 + (hash(k, 2, 31) - 0.5) * 0.72,
    r: C.minSize + (C.maxSize - C.minSize) * hash(k, 3, 31) ** 2,
  }));

  // Base sites stay dry: every region's sites, in texture coordinates (u = (lon + 180) / 360, v = (90 - lat) / 180).
  const dry = REGIONS.flatMap((r) =>
    BASE_SITES.offsets.map(([dLat, dLon]) => ({ u: (((r.lon + dLon + 180) / 360) % 1 + 1) % 1, v: (90 - (r.lat + dLat)) / 180 })),
  );
  const DRY_R = TERRAFORM_LOOK.water.dryRadius;

  for (let y = 0; y < height; y++) {
    const v = y / height;
    const lat = Math.abs(v - 0.5) * 2; // 0 at equator, 1 at poles
    const stretch = Math.cos((v - 0.5) * Math.PI) * 2; // u distances shrink toward the poles
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const n = fbm(u, v, 7);
      const m = fbm(u + 0.37, v * 1.3, 19);
      let r = dark[0]! + (light[0]! - dark[0]!) * n;
      let g = dark[1]! + (light[1]! - dark[1]!) * n;
      let b = dark[2]! + (light[2]! - dark[2]!) * n;
      if (m > 0.55) {
        const t = Math.min(1, (m - 0.55) * 4);
        r += (highland[0]! - r) * t * 0.6;
        g += (highland[1]! - g) * t * 0.6;
        b += (highland[2]! - b) * t * 0.6;
      }
      let h = n + (m - 0.5) * 0.3;
      for (const c of craters) {
        let du = Math.abs(u - c.u);
        if (du > 0.5) du = 1 - du;
        const dv = v - c.v;
        const d = Math.sqrt((du * stretch) ** 2 + dv * dv) / c.r;
        if (d > 1.25) continue;
        if (d < 1) {
          const bowl = 1 - d * d;
          h -= C.depth * bowl;
          const shade = 1 - 0.22 * bowl;
          r *= shade;
          g *= shade;
          b *= shade;
        } else {
          const rim = 1 - Math.abs(d - 1.1) / 0.15;
          if (rim > 0) {
            h += 0.03 * rim;
            r += (235 - r) * 0.18 * rim;
            g += (150 - g) * 0.18 * rim;
            b += (100 - b) * 0.18 * rim;
          }
        }
      }
      for (const p of dry) {
        let du = Math.abs(u - p.u);
        if (du > 0.5) du = 1 - du;
        const dv = v - p.v;
        const d2 = ((du * stretch) ** 2 + dv * dv) / (DRY_R * DRY_R);
        if (d2 < 1) h += TERRAFORM_LOOK.water.dryLift * (1 - d2) ** 2;
      }
      const i = y * width + x;
      base[i * 3] = r;
      base[i * 3 + 1] = g;
      base[i * 3 + 2] = b;
      relief[i] = h;
      veg[i] = noise(u * 18, v * 18, 18, 41) * 0.65 + noise(u * 48, v * 48, 48, 43) * 0.35;
      lats[i] = lat;
      tone[i] = n;
    }
  }

  // Quantiles, so a meter value maps to a share of the surface.
  const sortedRelief = Float32Array.from(relief).sort();
  const sortedVeg = Float32Array.from(veg).sort();
  const quantile = (arr: Float32Array, q: number) => arr[Math.max(0, Math.min(N - 1, Math.floor(q * (N - 1))))]!;

  const W = TERRAFORM_LOOK.water;
  const G = TERRAFORM_LOOK.green;
  const I = TERRAFORM_LOOK.ice;

  function paint(look: SurfaceLook) {
    const waterCover = look.water * W.maxCover;
    const level = waterCover > 0 ? quantile(sortedRelief, waterCover) : -Infinity;
    const greenCover = look.green * G.maxCover;
    const vegLine = greenCover > 0 ? quantile(sortedVeg, 1 - greenCover) : Infinity;
    const iceEdge = I.edgeFrom + (I.edgeTo - I.edgeFrom) * look.warmth;
    const d = img.data;
    for (let i = 0; i < N; i++) {
      let r = base[i * 3]!;
      let g = base[i * 3 + 1]!;
      let b = base[i * 3 + 2]!;
      const h = relief[i]!;
      const lat = lats[i]!;
      if (h < level) {
        // Water: shallow at the shore, deep further in; a soft edge.
        const depth = Math.min(1, (level - h) / 0.12);
        const edge = Math.min(1, (level - h) / 0.008);
        const wr = W.shallow[0] + (W.deep[0] - W.shallow[0]) * depth;
        const wg = W.shallow[1] + (W.deep[1] - W.shallow[1]) * depth;
        const wb = W.shallow[2] + (W.deep[2] - W.shallow[2]) * depth;
        r += (wr - r) * edge;
        g += (wg - g) * edge;
        b += (wb - b) * edge;
      } else if (vegLine < Infinity) {
        // Green: patchy noise, helped by nearby water and low ground, thinner toward the poles.
        const shore = level > -Infinity ? G.nearWater * Math.max(0, 1 - (h - level) / 0.12) : 0;
        const score = veg[i]! + shore - lat * lat * 0.35;
        const t = Math.max(0, Math.min(1, (score - vegLine) / 0.05));
        if (t > 0) {
          const k = Math.min(1, (score - vegLine) / 0.25);
          const gr = G.light[0] + (G.dark[0] - G.light[0]) * k;
          const gg = G.light[1] + (G.dark[1] - G.light[1]) * k;
          const gb = G.light[2] + (G.dark[2] - G.light[2]) * k;
          const a = t * 0.9;
          r += (gr - r) * a;
          g += (gg - g) * a;
          b += (gb - b) * a;
        }
      }
      // Polar ice caps, shrinking as the planet warms.
      const ice = smooth(Math.max(0, Math.min(1, (lat - iceEdge + tone[i]! * 0.08) * 12)));
      r += (240 - r) * ice;
      g += (236 - g) * ice;
      b += (232 - b) * ice;
      d[i * 4] = r;
      d[i * 4 + 1] = g;
      d[i * 4 + 2] = b;
      d[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }

  paint({ sky: 0, water: 0, green: 0, warmth: 0 });
  return { canvas, paint };
}

/** Cloud cover as a white canvas with soft, streaky alpha (wider east-west, like weather bands). */
export function createCloudCanvas(width = 512, height = 256): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    const v = y / height;
    const lat = Math.abs(v - 0.5) * 2;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const n = noise(u * 8, v * 14, 8, 61) * 0.55 + noise(u * 24, v * 40, 24, 67) * 0.3 + noise(u * 64, v * 96, 64, 71) * 0.15;
      const a = smooth(Math.max(0, Math.min(1, (n - 0.5) / 0.22))) * (1 - lat * lat * 0.6);
      const i = (y * width + x) * 4;
      img.data[i] = 255;
      img.data[i + 1] = 255;
      img.data[i + 2] = 255;
      img.data[i + 3] = a * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Billowing dust for storms (Marius, 08.12): white with alpha, tinted brown by the material. Wraps left to right. */
export function createDustCanvas(width = 256, height = 128): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const n = noise(u * 6, v * 6, 6, 83) * 0.55 + noise(u * 18, v * 18, 18, 89) * 0.3 + noise(u * 48, v * 48, 48, 97) * 0.15;
      const a = 0.25 + 0.75 * smooth(Math.max(0, Math.min(1, (n - 0.35) / 0.3)));
      const i = (y * width + x) * 4;
      img.data[i] = 255;
      img.data[i + 1] = 255;
      img.data[i + 2] = 255;
      img.data[i + 3] = a * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
