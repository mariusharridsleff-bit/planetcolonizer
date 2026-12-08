import type { RegionDef, RegionTag } from './types';

/**
 * Every region has deposits (kg) that a base founded there mines (Marius, 03.12). Far from the
 * landing site the deposits are bigger: that is the reason to leave Alpha and build new bases.
 */

/**
 * Regions and their base sites are real places on Mars (Marius, 08.12: so players pick up some
 * real Mars knowledge). Every region has a short true fact, shown on its dashboard.
 * The landing region is always explored.
 */
export const START_REGION = 'acidalia';

export const REGIONS: RegionDef[] = [
  { id: 'acidalia', name: 'Acidalia Planitia', lat: 46, lon: -22, tags: ['flat', 'iceRich'], description: 'Flat northern plain. Your landing site.', sites: ['Arandas Crater', 'Cydonia Mensae', 'Acidalia Colles'], fact: 'In 1976 the Viking 1 orbiter photographed a hill in nearby Cydonia that looked like a human face. Sharper pictures later showed an ordinary mesa.', deposits: { regolith: 90_000, ice: 45_000 } },
  { id: 'chryse', name: 'Chryse Planitia', lat: 20, lon: -50, tags: ['flat', 'aluminiumRich'], description: 'Smooth lowland. Good solar exposure. Bauxite in the old river beds.', sites: ['Viking 1 Site', 'Ares Vallis', 'Maja Valles'], fact: 'Viking 1 landed here on 20 July 1976, the first fully working landing on Mars. Pathfinder and its little rover Sojourner followed in 1997.', deposits: { regolith: 160_000, ice: 15_000, bauxite: 70_000 } },
  { id: 'meridiani', name: 'Meridiani Planum', lat: 0, lon: -5, tags: ['ironRich'], description: 'Hematite-rich plain. Iron ore here.', sites: ['Eagle Crater', 'Endurance Crater', 'Victoria Crater'], fact: 'The rover Opportunity landed here in 2004. It was built for 90 sols and kept driving for almost 15 years, over 45 km.', deposits: { regolith: 140_000, ice: 15_000, iron: 160_000 } },
  { id: 'utopia', name: 'Utopia Planitia', lat: 47, lon: 118, tags: ['iceRich', 'flat'], description: 'Huge plain with buried ice.', sites: ['Viking 2 Site', 'Zhurong Site', 'Mie Crater'], fact: 'Viking 2 landed here in 1976 and China\'s rover Zhurong in 2021. Radar found buried ice here holding about as much water as Lake Superior.', deposits: { regolith: 320_000, ice: 420_000 } },
  { id: 'tharsis', name: 'Tharsis Rise', lat: 2, lon: -112, tags: ['dusty', 'aluminiumRich'], description: 'Volcanic highland. Frequent dust storms. Aluminium-rich lava.', sites: ['Pavonis Mons', 'Arsia Mons', 'Olympus Mons'], fact: 'Olympus Mons, at the edge of Tharsis, is the tallest volcano in the Solar System: about 22 km high and 600 km across.', deposits: { regolith: 360_000, ice: 20_000, bauxite: 420_000 } },
  { id: 'hellas', name: 'Hellas Basin', lat: -42, lon: 70, tags: ['iceRich', 'aluminiumRich'], description: 'Deep impact basin. Thicker air. Clay full of aluminium.', sites: ['Dao Vallis', 'Reull Vallis', 'Alpheus Colles'], fact: 'One of the biggest impact basins in the Solar System, over 2 000 km wide and about 7 km deep. The air at the bottom is the thickest on Mars.', deposits: { regolith: 420_000, ice: 800_000, bauxite: 450_000 } },
  { id: 'arabia', name: 'Arabia Terra', lat: 20, lon: 30, tags: ['ironRich', 'dusty'], description: 'Ancient cratered terrain.', sites: ['Cassini Crater', 'Schiaparelli Crater', 'Mawrth Vallis'], fact: 'Some of the oldest ground on Mars, cratered for about 4 billion years. Mawrth Vallis holds clays that formed in water.', deposits: { regolith: 220_000, ice: 20_000, iron: 260_000 } },
  { id: 'valles', name: 'Valles Marineris', lat: -14, lon: -59, tags: ['ironRich'], description: 'A canyon system 4 000 km long.', sites: ['Candor Chasma', 'Melas Chasma', 'Coprates Chasma'], fact: 'The biggest canyon in the Solar System: over 4 000 km long and up to 7 km deep. On Earth it would reach from New York to Los Angeles. Named after Mariner 9, which found it in 1971.', deposits: { regolith: 260_000, ice: 25_000, iron: 520_000 } },
];

/** What a region tag means, in player words. */
export const REGION_TAG_TEXT: Record<RegionTag, string> = {
  ironRich: 'Iron ore deposits',
  iceRich: 'Buried ice',
  aluminiumRich: 'Bauxite (aluminium ore) deposits',
  flat: 'Flat ground, easy to build',
  dusty: 'Frequent dust storms',
};

/**
 * Base sites (Marius, 08.12): every region has room for several bases. The first site is known
 * once the Rover has explored the region. The others unlock once you have founded bases in
 * `unlockAfterRegions` regions besides your landing region, and the Rover must scout each one
 * (an expedition back to the region). Later sites are found deeper and have bigger deposits.
 */
export const BASE_SITES = {
  perRegion: 3,
  unlockAfterRegions: 2,
  /** Deposit size per site, as a share of the region's deposits. */
  depositScale: [1, 1.2, 1.4],
  /** Where each site sits on the globe, in degrees from the region's centre (lat, lon). */
  offsets: [
    [0, 0],
    [7, 9],
    [-7, 8],
  ],
} as const;
