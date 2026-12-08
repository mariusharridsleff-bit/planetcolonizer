import { RESOURCES, type BuildingCategory, type ResourceId } from '../../data';
import { clock } from '../format';

/** Resource name as players read it ("Spools", not "Filament Spool"). */
export function resName(id: ResourceId): string {
  return id === 'spool' ? 'Spools' : RESOURCES[id].name;
}

/** "Full in 03:20", "Empty in 01:05" or "Steady" from stock, cap and the net rate per second. */
export function timeTo(amount: number, cap: number, net: number): { text: string; tone: 'good' | 'bad' | 'calm' } {
  if (net > 0.0005) {
    if (amount >= cap - 0.5) return { text: 'Full', tone: 'calm' };
    return { text: `Full in ${clock((cap - amount) / net)}`, tone: 'good' };
  }
  if (net < -0.0005) {
    if (amount <= 0.5) return { text: 'Empty', tone: 'bad' };
    return { text: `Empty in ${clock(amount / -net)}`, tone: 'bad' };
  }
  return { text: 'Steady', tone: 'calm' };
}

/** The category colour token, for chart series and small keys. */
export function catColor(cat: BuildingCategory | string): string {
  return `var(--cat-${cat})`;
}

/** Plain names for the brownout categories. */
export const CATEGORY_NAMES: Record<string, string> = {
  core: 'Escape Capsule',
  oxygen: 'Oxygen',
  water: 'Water',
  food: 'Food',
  housing: 'Housing',
  decoration: 'Decorations',
  landing: 'Landing',
  project: 'Dome',
  terraform: 'Terraforming',
  research: 'Research',
  mine: 'Mining',
  factory: 'Factories',
  storage: 'Storage',
  power: 'Power',
  battery: 'Batteries',
};
