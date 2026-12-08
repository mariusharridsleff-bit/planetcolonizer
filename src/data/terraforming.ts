/**
 * How terraforming shows on the 3D planet (Marius, 08.12): a bluer sky, water in the craters and
 * green patches as the planet meters rise. Each look channel runs 0..1 and comes from the meters
 * in TERRAFORMING_METERS (see core/systems/terraform.ts).
 */
export const TERRAFORM_LOOK = {
  /** Which meters drive each look channel (averaged). */
  channels: {
    sky: ['pressure', 'oxygen'],
    water: ['water'],
    green: ['biosphere'],
    warmth: ['temperature'],
  },
  /** The planet is only repainted when a channel moved this much (repainting costs a few ms). */
  repaintStep: 0.01,
  sky: {
    /** Atmosphere rim colour (linear RGB 0..1) on Mars today and on a finished planet. */
    from: [1.0, 0.55, 0.35],
    to: [0.35, 0.65, 1.0],
    /** Rim strength today and when finished. */
    strengthFrom: 0.9,
    strengthTo: 1.5,
    /** How far the glow reaches in over the disc (lower = wider). Today and finished. */
    powerFrom: 3.0,
    powerTo: 2.0,
    /** Faint blue haze over the whole day side when the air is thick (0..1 at full sky). */
    haze: 0.18,
  },
  water: {
    /** Share of the surface under water at a full water meter (the deepest ground fills first). */
    maxCover: 0.3,
    /** sRGB colours: shallow edge and deep water. */
    shallow: [70, 140, 170],
    deep: [22, 58, 104],
    /** Ground around every base site is raised a little so no base ends up under water (canvas u units). */
    dryRadius: 0.035,
    dryLift: 0.4,
  },
  green: {
    /** Share of the dry land that is green at a full biosphere meter. */
    maxCover: 0.55,
    /** sRGB colours: young lichen and mature forest. */
    light: [126, 150, 74],
    dark: [52, 96, 46],
    /** Land near water greens first (0 = no preference). */
    nearWater: 0.35,
  },
  ice: {
    /** Latitude where the polar caps start today (0 = equator, 1 = pole), and when fully warm (Marius, 08.12: shrink a little). */
    edgeFrom: 0.86,
    edgeTo: 0.92,
  },
  /**
   * A thin, drifting cloud layer once the air is thick (Marius, 08.12: never so thick that the planet
   * is hard to see, and the clouds must move).
   */
  clouds: {
    /** Sky progress where the first clouds show, and where they are fullest. */
    start: 0.3,
    full: 0.9,
    /** Opacity at full: thin on purpose. */
    maxOpacity: 0.42,
    /** Extra turn per frame relative to the planet, radians (they drift east). */
    drift: 0.0003,
    /** Clouds fade out as you zoom in on a base (camera distance from, to). */
    fadeFrom: 2.4,
    fadeTo: 1.6,
  },
  craters: {
    /** Craters stamped into the height map; they hold the first water. */
    count: 46,
    minSize: 0.012,
    maxSize: 0.05,
    depth: 0.22,
  },
} as const;
