/**
 * Good weather (Marius, 08.12: "ja det er kult"): now and then from phase 2, a spell of clear,
 * dust-free sky gives the solar panels a little more. It shows in the Weather field in the top bar.
 * Storms that cut solar power are accidents (accidents.ts); these are the friendly kind.
 */
export interface WeatherBoonDef {
  id: string;
  name: string;
  /** Solar output while it lasts (1.1 = +10 %). */
  solar: number;
  durationSeconds: number;
  /** Earliest phase, and the random gap between two spells (min, then up to twice that). */
  minPhase: number;
  minGapSeconds: number;
  /** One line for the tooltip. */
  description: string;
}

export const WEATHER_BOONS: WeatherBoonDef[] = [
  {
    id: 'clearSkies', name: 'Clear Skies', solar: 1.1, durationSeconds: 5 * 60, minPhase: 2, minGapSeconds: 20 * 60,
    description: 'The wind dropped and the dust settled. Solar output is up 10 % for a while.',
  },
];
