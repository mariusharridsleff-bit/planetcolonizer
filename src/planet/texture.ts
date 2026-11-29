/**
 * Procedural, stylized Mars texture drawn on a canvas at startup. No image assets,
 * so the planet costs a few hundred kB of GPU memory and nothing to download.
 */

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

export function createMarsCanvas(width = 1024, height = 512): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(width, height);

  const light = [214, 112, 62];
  const dark = [112, 44, 22];
  const highland = [176, 88, 50];

  for (let y = 0; y < height; y++) {
    const v = y / height;
    const lat = Math.abs(v - 0.5) * 2; // 0 at equator, 1 at poles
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
      // Polar ice caps.
      const ice = smooth(Math.max(0, Math.min(1, (lat - 0.86 + n * 0.08) * 12)));
      r += (240 - r) * ice;
      g += (236 - g) * ice;
      b += (232 - b) * ice;

      const i = (y * width + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
