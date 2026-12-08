import { BUILDINGS, COMET_SITES, REGIONS, TERRAFORM, TERRAFORMING_METERS, TERRAFORM_LOOK, type BuildingDef, type TechId, type TerraformMeterId } from '../../data';
import type { GameState } from '../state';
import { pushCustomLog } from './events';

export type TerraformLook = Record<keyof typeof TERRAFORM_LOOK.channels, number>;
/** Meter change per hour, per meter. */
export type TerraformRates = Partial<Record<TerraformMeterId, number>>;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const meterDef = (id: TerraformMeterId) => TERRAFORMING_METERS.find((x) => x.id === id)!;

/** How far one planet meter has come, from Mars today (0) to the goal (1). */
export function meterProgress(state: GameState, id: TerraformMeterId): number {
  const m = meterDef(id);
  const value = state.terraform?.[id] ?? m.now;
  return clamp01((value - m.now) / (m.target - m.now));
}

/** Overall terraforming, 0..1: the mean of all meters. */
export function terraformProgress(state: GameState): number {
  return TERRAFORMING_METERS.reduce((sum, m) => sum + meterProgress(state, m.id), 0) / TERRAFORMING_METERS.length;
}

/** What the 3D planet should look like: sky, water, green and warmth, each 0..1. */
export function terraformLook(state: GameState): TerraformLook {
  const out = {} as TerraformLook;
  for (const [channel, meters] of Object.entries(TERRAFORM_LOOK.channels) as [keyof TerraformLook, readonly TerraformMeterId[]][]) {
    out[channel] = meters.reduce((sum, id) => sum + meterProgress(state, id), 0) / meters.length;
  }
  return out;
}

/** The same look for a single overall progress value (the dev preview slider). */
export function lookAt(progress: number): TerraformLook {
  const p = clamp01(progress);
  return { sky: p, water: p, green: p, warmth: p };
}

/** Share of new air that stays (the rest is stripped by the solar wind until the shield is up). */
export function airKept(state: GameState): number {
  const k = TERRAFORM.airKeptWithoutShield;
  return k + (1 - k) * meterProgress(state, 'magnetic');
}

/** Meters a terraforming building still waits for (empty = it can work). */
export function terraformMissing(state: GameState, def: BuildingDef): TerraformMeterId[] {
  return (Object.entries(def.terraformNeeds ?? {}) as [TerraformMeterId, number][]).filter(([id, min]) => (state.terraform[id] ?? meterDef(id).now) < min).map(([id]) => id);
}

/** True when every meter this building raises is already at its goal. */
export function terraformDone(state: GameState, def: BuildingDef): boolean {
  return (Object.keys(def.terraform ?? {}) as TerraformMeterId[]).every((id) => meterProgress(state, id) >= 1);
}

/**
 * Raises the meters for one building's work: `amount` is meter units per hour × hours worked.
 * Air (pressure, oxygen) is partly lost without the magnetic shield. Meters stop at their goal.
 * Returns what was actually added, per hour (for the dashboard), given the hours worked.
 */
export function addTerraform(state: GameState, gains: TerraformRates, hours: number, rates?: TerraformRates): void {
  const kept = airKept(state);
  for (const [id, perHour] of Object.entries(gains) as [TerraformMeterId, number][]) {
    const m = meterDef(id);
    const scaled = perHour * (id === 'pressure' || id === 'oxygen' ? kept : 1);
    const before = state.terraform[id] ?? m.now;
    const after = Math.min(m.target, before + scaled * hours);
    state.terraform[id] = after;
    if (rates && hours > 0) rates[id] = (rates[id] ?? 0) + (after - before) / hours;
  }
}

/**
 * Applies one tick of terraforming. `raw` is what every building together would add per hour; the
 * planet takes up at most TERRAFORM.maxPerHour (soft cap). Returns the real rise per hour.
 */
export function applyTerraform(state: GameState, raw: TerraformRates, dt: number): TerraformRates {
  const out: TerraformRates = {};
  const max = TERRAFORM.maxPerHour as Record<TerraformMeterId, number>;
  const taken: TerraformRates = {};
  for (const [id, r] of Object.entries(raw) as [TerraformMeterId, number][]) if (r > 0) taken[id] = (max[id] * r) / (r + max[id]);
  addTerraform(state, taken, dt / 3600, out);
  return out;
}

// ---------- L1 Magnetic Shield ----------

/** The research the next shield section needs, or null when the shield is finished. */
export function nextShieldTech(state: GameState): TechId | null {
  const sh = TERRAFORM.shield;
  return state.shield.sections >= sh.sections ? null : (sh.techs[state.shield.sections] as TechId);
}

/** Assembly in orbit counts down; a finished section raises the Magnetic shield meter. */
export function updateShield(state: GameState, dt: number): void {
  const b = state.shield.building;
  if (!b) return;
  b.remaining -= dt;
  if (b.remaining > 0) return;
  const sh = TERRAFORM.shield;
  state.shield.building = null;
  state.shield.sections = Math.min(sh.sections, state.shield.sections + 1);
  state.terraform.magnetic = Math.min(100, Math.max(state.terraform.magnetic, state.shield.sections * sh.perSection));
  const done = state.shield.sections >= sh.sections;
  pushCustomLog(state, {
    id: `shield-${state.shield.sections}`,
    from: 'Shield Control',
    text: done
      ? 'The last section of the L1 Magnetic Shield is in place. Mars sits in its magnetic shadow: the solar wind can no longer strip the air.'
      : `Section ${state.shield.sections} of ${sh.sections} of the L1 Magnetic Shield is in place. The shield now covers ${state.shield.sections * sh.perSection} % of the solar wind.`,
    trigger: { kind: 'runTime', seconds: 0 },
  });
}

// ---------- Ice comets ----------

export function isCometLauncher(type: keyof typeof BUILDINGS): boolean {
  return !!BUILDINGS[type].cometLauncher;
}

/** Where the next comet comes down: an empty crater, well away from every base. */
export function cometSite(state: GameState): { lat: number; lon: number } {
  const n = state.stats.cometsLaunched ?? 0;
  const rad = Math.PI / 180;
  const bases = state.bases.map((b) => REGIONS.find((r) => r.id === b.regionId)).filter((r) => !!r);
  const far = (lat: number, lon: number) =>
    bases.every((r) => {
      const c = Math.sin(lat * rad) * Math.sin(r.lat * rad) + Math.cos(lat * rad) * Math.cos(r.lat * rad) * Math.cos((lon - r.lon) * rad);
      return Math.acos(Math.max(-1, Math.min(1, c))) / rad >= TERRAFORM.comet.minDistanceFromBase;
    });
  for (let i = 0; i < COMET_SITES.length; i++) {
    const [lat, lon] = COMET_SITES[(n + i) % COMET_SITES.length]!;
    if (far(lat, lon)) return { lat, lon };
  }
  const [lat, lon] = COMET_SITES[n % COMET_SITES.length]!;
  return { lat, lon };
}

/** Comets in flight count down; on impact they raise the meters and Comet Control reports in. */
export function updateComets(state: GameState, dt: number): number {
  let hits = 0;
  for (const c of state.comets) c.eta -= dt;
  const landed = state.comets.filter((c) => c.eta <= 0);
  if (!landed.length) return 0;
  state.comets = state.comets.filter((c) => c.eta > 0);
  for (const c of landed) {
    hits++;
    addTerraform(state, TERRAFORM.comet.impact, 1);
    state.stats.cometsLanded = (state.stats.cometsLanded ?? 0) + 1;
    const i = TERRAFORM.comet.impact;
    pushCustomLog(state, {
      id: `comet-${state.stats.cometsLanded}`,
      from: 'Comet Control',
      text: `Comet ${c.name} came down in an empty crater at ${Math.abs(c.lat)}°${c.lat >= 0 ? 'N' : 'S'} ${Math.abs(c.lon)}°${c.lon >= 0 ? 'E' : 'W'}. A new lake is steaming: +${i.water} % water, +${i.pressure} kPa, +${i.temperature} °C.`,
      trigger: { kind: 'runTime', seconds: 0 },
    });
  }
  return hits;
}
