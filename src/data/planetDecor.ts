/**
 * Things on and around the 3D planet that are only for looks: Phobos and Deimos, the roads between
 * bases and dust storms (Marius, 08.12).
 *
 * Phobos and Deimos circling the 3D planet, and the roads between your bases (Marius, 08.12).
 * Distances and sizes are in planet radii (the planet has radius 1). The real moons are far too small
 * and Deimos too far out to see at this scale, so both are drawn bigger and closer, but their speeds
 * keep the real ratio to the length of a Mars day.
 */

export type MoonId = 'phobos' | 'deimos';

export interface MoonDef {
  id: MoonId;
  name: string;
  /** Shown under the name when you click the moon. */
  subtitle: string;
  /** Orbit radius (planet radii). Real: Phobos 2.8, Deimos 6.9; pulled in so both fit beside the planet in a narrow view. */
  orbit: number;
  /** Real orbital period in hours; turned into screen time with MOON_LOOK.marsDayHours. */
  periodHours: number;
  /** Tilt of the orbit against the equator, degrees (real values, so nearly flat). */
  inclination: number;
  /** Where on its orbit it starts, degrees. */
  phase: number;
  /** Size along its three axes (planet radii): both moons are lumpy potatoes, not balls. */
  size: [number, number, number];
  color: string;
  /** Lumpiness of the surface (share of size). */
  lumps: number;
  /** True, short facts; each click shows the next one. */
  facts: string[];
}

export const MOONS: MoonDef[] = [
  {
    id: 'phobos',
    name: 'Phobos',
    subtitle: 'Inner moon of Mars',
    orbit: 1.55,
    periodHours: 7.65,
    inclination: 1.1,
    phase: 40,
    size: [0.04, 0.032, 0.027],
    color: '#8a7f76',
    lumps: 0.16,
    facts: [
      'About 22 km across. It orbits Mars three times a day, faster than Mars turns, so it rises in the west and sets in the east.',
      'Its name is Greek for "fear". Asaph Hall discovered it in August 1877, six days after Deimos.',
      'It is slowly spiralling inward. In some 30 to 50 million years it will break up into a ring or crash into Mars.',
      'Its biggest crater, Stickney, is about 9 km wide, almost half the size of the whole moon.',
      'It orbits only about 6,000 km above the ground, closer to its planet than any other known moon.',
    ],
  },
  {
    id: 'deimos',
    name: 'Deimos',
    subtitle: 'Outer moon of Mars',
    orbit: 2.4,
    periodHours: 30.3,
    inclination: 1.8,
    phase: 220,
    size: [0.026, 0.021, 0.018],
    color: '#9a8d80',
    lumps: 0.12,
    facts: [
      'About 12 km across, one of the smallest moons in the Solar System. It takes 30 hours to go once around Mars.',
      'Its name is Greek for "dread". Asaph Hall discovered it on 12 August 1877.',
      'Seen from the ground on Mars it looks like a bright star rather than a moon.',
      'It is slowly drifting away from Mars, the opposite of Phobos.',
      'Its surface is smooth, buried under a thick blanket of fine dust that fills most of its craters.',
    ],
  },
];

export const MOON_LOOK = {
  /** Real length of a Mars day in hours: the moons' speeds are set against it. */
  marsDayHours: 24.62,
  /** Moons fade out when the camera comes this close to them (planet radii), so they never block the view. */
  fadeNear: 0.25,
  fadeFar: 0.6,
  /** The click target is this much bigger than the moon: they are tiny. */
  hitScale: 3,
  /** The name card closes by itself after this many seconds. */
  cardSeconds: 14,
} as const;

/**
 * Thin light roads between the bases (Marius, 08.12): a trace of the colony that shows late in the run,
 * once Inter-Base Transport links the bases. The roads join every base along the shortest network.
 */
export const ROAD_LOOK = {
  /** Research that lays the roads. */
  research: 'interBaseTransport',
  color: '#f3e4c8',
  opacity: 0.55,
  /** Height above the ground (planet radii), just enough not to sink into the surface. */
  lift: 0.0025,
  /** One line piece per this many degrees of road. */
  stepDegrees: 1.5,
} as const;

/** Small vehicles driving along the roads (Marius, 08.12): lights that only show when you zoom in. */
export const ROVER_LOOK = {
  color: '#ffe9b0',
  /** One vehicle per this many degrees of road, at least 1 and at most `maxPerRoad`. */
  degreesPerVehicle: 6,
  maxPerRoad: 4,
  /** Driving speed, degrees of arc per second. */
  speed: 0.9,
  /** Dot size (planet radii). */
  size: 0.016,
  /** They fade in below this camera distance and are full at the second (the region zoom starts at 3.2). */
  fadeFrom: 2.9,
  fadeTo: 2.3,
} as const;

/**
 * Arks waiting in orbit (Marius, 08.12): small lights circling Mars, with a tooltip of how many are on
 * board. They turn red when their supplies are about to run out.
 */
export const ARK_LOOK = {
  color: '#cfe8ff',
  warnColor: '#ff6b4a',
  /** Low orbit, inside Phobos (planet radii). */
  orbit: 1.3,
  /** Each ark gets its own orbit, tilted by up to this many degrees. */
  maxTilt: 55,
  /** Radians per frame. */
  speed: 0.0016,
  size: 0.05,
} as const;

/** The sun circles Mars with the game's day clock; it stands over the equator (no seasons). */
export const SUN_LOOK = {
  /** How fast the light catches up after you travel to another base (share per frame). */
  follow: 0.05,
} as const;

/**
 * Dust storms on the globe (Marius, 08.12): a regional Dust Storm is a brown cloud over its base's
 * region, a Global Dust Storm a brown veil over the whole planet. Which accident shows how is set by
 * `area` on the accident (src/data/accidents.ts).
 */
export const DUST_LOOK = {
  color: '#e3b98c',
  /** Height of the dust above the ground (planet radii). */
  lift: 0.014,
  /** Radius of a regional storm, degrees of arc from its centre. */
  regionDegrees: 16,
  /** Darkest the cloud gets (regional) and the veil (global). */
  regionOpacity: 1,
  globalOpacity: 0.7,
  /** The storm turns slowly around its centre (radians per frame). */
  swirl: 0.0012,
  /** It grows in during the warning and fades out over the last seconds. */
  fadeOutSeconds: 15,
} as const;
