import type { BuildingId } from './types';

/**
 * Add-ons bought for one building, where it stands (no extra plots).
 * Spool Extruder (Marius, 29.11): turns a Regolith Scraper's output into Composite Spools.
 */
export const SPOOL_EXTRUDER = {
  id: 'spoolExtruder',
  name: 'Spool Extruder',
  building: 'regolithScraper' as BuildingId,
  /** Shows up once you have this many of the building. */
  unlockCount: 2,
  /** Costs this much more than the building itself. */
  costMultiplier: 1.5,
  /** kg of the building's Regolith per Spool (same as the Spool Maker). */
  regolithPerSpool: 25,
  /** With the Fine Nozzle upgrade. */
  regolithPerSpoolFineNozzle: 15,
  description: 'This Scraper turns its Regolith into Composite Spools (25 kg each, 15 with the Fine Nozzle). Switch it off to get Regolith again.',
} as const;
