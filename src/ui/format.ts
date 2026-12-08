import { RESOURCES, type ResourceId } from '../data';
import { DEPOSITS, type DepositKind } from '../data';
import { TERRAFORMING_METERS, type TerraformMeterId } from '../data';

/** Short numbers: 1 234, 12.3k, 4.56M … (real units are added by `amount`). */
export function num(n: number, digits = 1): string {
  // Tiny negatives (a store drained to 0 this tick) would read "-0".
  if (n < 0 && n > -0.05) n = 0;
  const a = Math.abs(n);
  if (a >= 1e12) return (n / 1e12).toFixed(2) + 'T';
  if (a >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (a >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (a >= 1e4) return (n / 1e3).toFixed(1) + 'k';
  if (a >= 100) return Math.round(n).toLocaleString('en-US');
  return n.toFixed(a < 10 ? Math.max(digits, 1) : digits).replace(/\.0+$/, '');
}

export function amount(id: ResourceId, n: number): string {
  const unit = RESOURCES[id].unit;
  return unit ? `${num(n)} ${unit}` : num(n);
}

/**
 * Displayed rate. A full store reads as a calm "±0/s" (production and use cancel out at the cap),
 * otherwise tiny jitter is rounded away.
 */
export function shownRate(n: number, amount: number, cap: number): number {
  if (amount >= cap - 0.5 && n > -0.05) return 0;
  return n;
}

export function rate(n: number): string {
  if (Math.abs(n) < 0.0005) return '±0/s';
  const sign = n > 0 ? '+' : '−';
  const a = Math.abs(n);
  return `${sign}${a < 0.1 ? a.toFixed(3) : a < 10 ? a.toFixed(2) : num(a)}/s`;
}

export function clock(seconds: number): string {
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function costText(cost: Partial<Record<ResourceId, number>>): string {
  return (Object.entries(cost) as [ResourceId, number][])
    .map(([id, n]) => (id === 'spool' ? `${n} Spool${n === 1 ? '' : 's'}` : `${amount(id, n)} ${RESOURCES[id].name}`))
    .join(', ');
}

/** "Not enough Regolith and Spools" – shown in red when you can't afford something. */
export function notEnoughText(missing: ResourceId[]): string {
  const names = missing.map((id) => (id === 'spool' ? 'Spools' : RESOURCES[id].name));
  if (names.length === 0) return '';
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return `Not enough ${list}`;
}

/** "+2 kg Regolith" style gain text for floating numbers. */
export function gainText(id: ResourceId, n: number): string {
  return `+${amount(id, n)} ${id === 'spool' ? 'Spool' : RESOURCES[id].name}`;
}

/** "Regolith 160 t · Bauxite 70 t" for a region's or base's deposits (sizes in kg). */
export function depositsText(deposits: Partial<Record<DepositKind, number>>): string {
  return (Object.entries(deposits) as [DepositKind, number][])
    .filter(([, kg]) => kg > 0)
    .map(([kind, kg]) => `${DEPOSITS[kind].name.replace(' Deposit', '')} ${num(kg / 1000, 0)} t`)
    .join(' · ');
}

/** A fraction as a percentage with at most one decimal: 0.005 → "0.5 %", 0.12 → "12 %". */
export function pct(fraction: number): string {
  return `${Math.round(fraction * 1000) / 10} %`;
}

const meter = (id: TerraformMeterId) => TERRAFORMING_METERS.find((m) => m.id === id)!;
const SHORT: Record<TerraformMeterId, string> = { pressure: 'air', temperature: '', oxygen: 'O₂', water: 'water', magnetic: 'shield', biosphere: 'life' };

/** "+2.5 kPa air, +2.5 °C" for a terraforming building (per hour). */
export function terraformGainText(t: Partial<Record<TerraformMeterId, number>>): string {
  return (Object.entries(t) as [TerraformMeterId, number][]).map(([id, v]) => `+${v} ${meter(id).unit}${SHORT[id] ? ' ' + SHORT[id] : ''}`).join(', ');
}

/** "Air pressure ≥ 30 kPa, Mean temperature ≥ −15 °C" for what a building waits for. */
export function terraformNeedText(ids: TerraformMeterId[], needs: Partial<Record<TerraformMeterId, number>>): string {
  return ids.map((id) => `${meter(id).name} ≥ ${String(needs[id]).replace('-', '−')} ${meter(id).unit}`).join(', ');
}
