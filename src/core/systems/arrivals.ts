/**
 * The exodus (Marius, 03.12): arks from Earth. Earth announces each ark ahead of time; it arrives,
 * waits in orbit while its people land (as fast as the landing infrastructure allows, and only into
 * free beds), and after ARRIVALS.orbitHoldSeconds whoever is still on board is lost.
 * Pure game logic: no DOM.
 */
import { ARK_NAMES, ARRIVALS, BUILDINGS, EARTH_HABITABILITY, type ArkStage, type LogChoice } from '../../data';
import { lerpCurve, totalBeds } from '../queries';
import type { GameState } from '../state';
import { clampMorale, releaseExcessWorkers } from './life';
import { pushCustomLog } from './events';

/** The schedule stage that ark `wave` belongs to. */
export function arkStage(wave: number): ArkStage {
  let stage = ARRIVALS.stages[0]!;
  for (const s of ARRIVALS.stages) if (wave >= s.fromWave) stage = s;
  return stage;
}

/** Colonists on ark `wave` by the schedule (before any choices). */
export function arkSize(wave: number): number {
  let raw: number = ARRIVALS.firstSize;
  for (let n = 2; n <= wave; n++) raw *= arkStage(n).growth;
  return Math.max(1, Math.round(raw));
}

/** Seconds from ark `wave - 1` arriving to ark `wave` arriving. */
export function arkGapSeconds(wave: number): number {
  return arkStage(wave).gapMinutes * 60;
}

/** How long before it arrives Earth announces ark `wave`. */
export function arkLeadSeconds(wave: number): number {
  if (wave <= 1) return ARRIVALS.firstAfterDomeSeconds;
  return Math.min(ARRIVALS.leadSeconds, arkGapSeconds(wave) * ARRIVALS.leadShareOfGap);
}

const ROMAN = ['', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X'];

export function arkName(wave: number): string {
  const i = wave - 1;
  const round = Math.floor(i / ARK_NAMES.length);
  return `Ark ${ARK_NAMES[i % ARK_NAMES.length]}${ROMAN[round] ?? ` ${round + 1}`}`;
}

/** Earth's habitability right now, in % (falls over the run). */
export function earthHabitability(state: GameState): number {
  return lerpCurve(EARTH_HABITABILITY, state.simSeconds / 3600);
}

/** Colonists per minute that can come down from orbit: drop pods plus every working Landing Pad / Spaceport. */
export function landingPerMinute(state: GameState): number {
  let rate: number = ARRIVALS.podLandingPerMinute;
  for (const base of state.bases)
    for (const b of base.buildings) {
      const per = BUILDINGS[b.type].landingPerMinute;
      if (per && b.status === 'active' && b.enabled && b.powered && !b.broken) rate += per;
    }
  return rate;
}

export function waitingInOrbit(state: GameState): number {
  return state.arrivals.orbit.reduce((s, a) => s + a.waiting, 0);
}

/** Beds that will still be free when everyone already in orbit has landed. */
export function bedsForNextArk(state: GameState): number {
  return Math.max(0, totalBeds(state) - state.colonists - waitingInOrbit(state));
}

/** Called when the first Pressure Dome is done: the first ark is already on its way. */
export function startArrivals(state: GameState): void {
  const a = state.arrivals;
  if (a.nextAt !== null) return;
  a.nextAt = state.simSeconds + ARRIVALS.firstAfterDomeSeconds;
  a.announced = false;
}

/** Choice "Only N": the ark brings `size` people, the rest stay on Earth. */
export function limitArk(state: GameState, wave: number, size: number): void {
  const a = state.arrivals;
  if (a.wave !== wave || size >= a.size) return;
  const left = a.size - Math.max(0, size);
  a.size = Math.max(0, size);
  state.stats.leftBehind += left;
  state.morale = clampMorale(state.morale + Math.max(ARRIVALS.moraleLeftBehindCap, left * ARRIVALS.moralePerLeftBehind));
}

/** Choice "Next ark": this ark does not launch, its people come with the next one. */
export function deferArk(state: GameState, wave: number): void {
  const a = state.arrivals;
  if (a.wave !== wave) return;
  a.carry = (a.carry ?? 0) + a.size;
  a.size = 0;
}

const mmss = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Earth tells you an ark is coming. If you are not ready, it asks what to do. */
function announce(state: GameState): void {
  const a = state.arrivals;
  a.announced = true;
  if (a.size <= 0) return;
  const name = arkName(a.wave);
  const eta = Math.max(0, (a.nextAt ?? state.simSeconds) - state.simSeconds);
  const room = bedsForNextArk(state);
  const short = a.size - room;
  let text = `${name} has launched with ${a.size} colonist${a.size === 1 ? '' : 's'}. It reaches Mars orbit in ${mmss(eta)}.`;
  let choices: LogChoice[] | undefined;
  if (short > 0) {
    text += ` You have free beds for ${room}. Whoever has no bed waits on board, and the ark can only wait ${Math.round(ARRIVALS.orbitHoldSeconds / 60)} minutes.`;
    choices = [
      { label: `Send all ${a.size}`, hint: `Build beds for ${short} more before they land`, effects: [] },
      ...(room > 0 ? [{ label: `Only ${room}`, hint: `${short} stay on Earth (morale)`, effects: [{ kind: 'arkLimit' as const, wave: a.wave, size: room }] }] : []),
      { label: 'Next ark', hint: `They come ${Math.round(arkGapSeconds(a.wave + 1) / 60)} min later, with the next ark`, effects: [{ kind: 'arkDefer' as const, wave: a.wave }] },
    ];
  }
  pushCustomLog(state, { id: `ark-${a.wave}`, from: 'Exodus Command', text, trigger: { kind: 'domeBuilt' }, choices, worst: choices ? 0 : undefined });
}

/** The ark reaches orbit; the next one is scheduled. */
function arrive(state: GameState): void {
  const a = state.arrivals;
  if (a.size > 0) {
    a.orbit.push({ wave: a.wave, name: arkName(a.wave), waiting: a.size, hold: ARRIVALS.orbitHoldSeconds });
  }
  a.wave += 1;
  a.size = arkSize(a.wave) + (a.carry ?? 0);
  a.carry = 0;
  a.nextAt = (a.nextAt ?? state.simSeconds) + arkGapSeconds(a.wave);
  a.announced = false;
}

/** Brings people down from orbit into free beds, as fast as landing allows. Returns how many landed. */
function land(state: GameState, dt: number): number {
  const a = state.arrivals;
  const waiting = waitingInOrbit(state);
  if (waiting <= 0) {
    a.landingCredit = 0;
    return 0;
  }
  a.landingCredit = Math.min(waiting, a.landingCredit + (landingPerMinute(state) / 60) * dt);
  const free = Math.max(0, totalBeds(state) - state.colonists);
  let n = Math.min(Math.floor(a.landingCredit + 1e-6), free, waiting);
  if (n <= 0) return 0;
  a.landingCredit = Math.max(0, a.landingCredit - n);
  const landed = n;
  for (const ark of a.orbit) {
    const take = Math.min(ark.waiting, n);
    ark.waiting -= take;
    n -= take;
    if (n <= 0) break;
  }
  state.colonists += landed;
  state.stats.colonistsArrived += landed;
  state.stats.peakColonists = Math.max(state.stats.peakColonists, state.colonists);
  return landed;
}

/** An ark that cannot wait any more: whoever is still on board is lost. */
function loseArk(state: GameState, name: string, lost: number): void {
  state.stats.colonistsLost += lost;
  state.morale = clampMorale(state.morale + Math.max(ARRIVALS.moraleLostCap, lost * ARRIVALS.moralePerLost));
  releaseExcessWorkers(state);
  pushCustomLog(state, {
    id: `lost-${state.stats.colonistsLost}-${Math.round(state.simSeconds)}`,
    from: name,
    text: `We could not wait any longer. ${lost} colonist${lost === 1 ? '' : 's'} never made it down.`,
    trigger: { kind: 'domeBuilt' },
    tone: 'dark',
  });
}

/** Runs the ark schedule. Returns how many colonists landed this tick (for the drop pod picture). */
export function updateArrivals(state: GameState, dt: number): number {
  const a = state.arrivals;
  if (a.nextAt === null) return 0;
  if (!a.announced && state.simSeconds >= a.nextAt - arkLeadSeconds(a.wave)) announce(state);
  if (state.simSeconds >= a.nextAt) arrive(state);
  const landed = land(state, dt);
  for (const ark of a.orbit) {
    ark.hold -= dt;
    if (ark.hold <= 0 && ark.waiting > 0) {
      loseArk(state, ark.name, ark.waiting);
      ark.waiting = 0;
    }
  }
  a.orbit = a.orbit.filter((ark) => ark.waiting > 0);
  return landed;
}
