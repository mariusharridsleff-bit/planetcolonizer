import { BUILDING_SCENE, PLANET_ICONS, type BuildingId } from '../data';

/** Where one building icon sits, as an offset from its base on the surface (planet radii). */
export interface IconSpot {
  type: BuildingId;
  east: number;
  north: number;
}

/** The kinds of building that get an icon on the planet (the dome is the base marker itself). */
export function iconTypes(types: Iterable<BuildingId>): BuildingId[] {
  const order = PLANET_ICONS.slotOrder;
  return [...new Set(types)]
    .filter((t) => BUILDING_SCENE[t].slot !== 'center')
    .sort((a, b) => {
      const sa = BUILDING_SCENE[a];
      const sb = BUILDING_SCENE[b];
      // `order` counts outward from the dome: left of it the farthest comes first, right of it the nearest.
      const oa = sa.slot === 'backRight' || sa.slot === 'frontRight' ? -sa.order : sa.order;
      const ob = sb.slot === 'backRight' || sb.slot === 'frontRight' ? -sb.order : sb.order;
      return order.indexOf(sa.slot) - order.indexOf(sb.slot) || ob - oa || a.localeCompare(b);
    });
}

/**
 * Lays the icons out in a small honeycomb under the base marker: columns from left (west) to right
 * (east), each filled from the top, every other column half a step lower. Pure maths, so it can be
 * tested without a browser.
 */
export function layoutIcons(types: BuildingId[]): IconSpot[] {
  const { top, spacing, curve, size } = PLANET_ICONS;
  // The smile never lifts an icon up into the base label (with many kinds of building the ends get high).
  const maxBend = top - size * 1.1;
  const n = types.length;
  if (!n) return [];
  const rows = Math.max(1, Math.ceil(Math.sqrt(n / 2)));
  const cols = Math.ceil(n / rows);
  const colStep = spacing * 0.87;
  return types.map((type, i) => {
    const col = Math.floor(i / rows);
    const row = i % rows;
    // The last column may be short: centre it on its own.
    const inCol = col === cols - 1 ? n - col * rows : rows;
    const east = (col - (cols - 1) / 2) * colStep;
    const north = -top - (row + (rows - inCol) / 2) * spacing - (col % 2) * spacing * 0.5 + Math.min(maxBend, curve * east * east);
    return { type, east, north };
  });
}
