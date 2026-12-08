/** A point on the planet in degrees. */
export interface LatLon {
  lat: number;
  lon: number;
}

const RAD = Math.PI / 180;

/** Angle between two points on the sphere, in degrees. */
export function arcDegrees(a: LatLon, b: LatLon): number {
  const c = Math.sin(a.lat * RAD) * Math.sin(b.lat * RAD) + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos((a.lon - b.lon) * RAD);
  return Math.acos(Math.min(1, Math.max(-1, c))) / RAD;
}

/**
 * The roads between bases (Marius, 08.12): the shortest network that joins them all (a minimum
 * spanning tree along great circles). Returns pairs of indexes into `sites`. Bases at the same spot get no road.
 */
export function roadNetwork(sites: LatLon[]): [number, number][] {
  const n = sites.length;
  if (n < 2) return [];
  const inTree = new Array<boolean>(n).fill(false);
  const best = new Array<number>(n).fill(Infinity);
  const from = new Array<number>(n).fill(-1);
  best[0] = 0;
  const roads: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!inTree[i] && (u < 0 || best[i]! < best[u]!)) u = i;
    inTree[u] = true;
    if (from[u]! >= 0 && best[u]! > 0.01) roads.push([from[u]!, u]);
    for (let v = 0; v < n; v++) {
      if (inTree[v]) continue;
      const d = arcDegrees(sites[u]!, sites[v]!);
      if (d < best[v]!) [best[v], from[v]] = [d, u];
    }
  }
  return roads;
}
