import type { RegionDef, RegionTag } from './types';

/**
 * Placeholder regions for the first hour. Names are real Martian features.
 * The landing region is always explored.
 */
export const START_REGION = 'acidalia';

export const REGIONS: RegionDef[] = [
  { id: 'acidalia', name: 'Acidalia Planitia', lat: 46, lon: -22, tags: ['flat', 'iceRich'], description: 'Flat northern plain. Your landing site.' },
  { id: 'chryse', name: 'Chryse Planitia', lat: 20, lon: -50, tags: ['flat', 'aluminiumRich'], description: 'Smooth lowland. Good solar exposure. Bauxite in the old river beds.' },
  { id: 'meridiani', name: 'Meridiani Planum', lat: 0, lon: -5, tags: ['ironRich'], description: 'Hematite-rich plain. Iron ore here.' },
  { id: 'utopia', name: 'Utopia Planitia', lat: 47, lon: 118, tags: ['iceRich', 'flat'], description: 'Huge plain with buried ice.' },
  { id: 'tharsis', name: 'Tharsis Rise', lat: 2, lon: -112, tags: ['dusty', 'aluminiumRich'], description: 'Volcanic highland. Frequent dust storms. Aluminium-rich lava.' },
  { id: 'hellas', name: 'Hellas Basin', lat: -42, lon: 70, tags: ['iceRich', 'aluminiumRich'], description: 'Deep impact basin. Thicker air. Clay full of aluminium.' },
  { id: 'arabia', name: 'Arabia Terra', lat: 20, lon: 30, tags: ['ironRich', 'dusty'], description: 'Ancient cratered terrain.' },
  { id: 'valles', name: 'Valles Marineris', lat: -14, lon: -59, tags: ['ironRich'], description: 'A canyon system 4 000 km long.' },
];

/** What a region tag means, in player words. */
export const REGION_TAG_TEXT: Record<RegionTag, string> = {
  ironRich: 'Iron ore deposits',
  iceRich: 'Buried ice',
  aluminiumRich: 'Bauxite (aluminium ore) deposits',
  flat: 'Flat ground, easy to build',
  dusty: 'Frequent dust storms',
};
