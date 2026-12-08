/**
 * The exodus (Marius, 03.12): arks from Earth. Earth announces each ark ahead of time; it arrives,
 * waits in orbit while its people land (as fast as the landing infrastructure allows, and only into
 * free beds). Its supplies dwindle while people wait on board; when they run out, whoever is still
 * on board is lost.
 * Pure game logic: no DOM.
 */
import { ARRIVALS, BUILDINGS, EARTH_COLLAPSE, EARTH_EXODUS_HABITABILITY, EARTH_HABITABILITY, REBIRTH, type ArkStage, type LogChoice } from '../../data';
import { categoryBoost, domeCapacity, lerpCurve, plannedBeds, totalBeds } from '../queries';
import type { ArkInOrbit, GameState } from '../state';
import { clampMorale, releaseExcessWorkers } from './life';
import { pushCustomLog } from './events';
import { terraformProgress } from './terraform';
import { rebirthMultiplier } from '../boosts';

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

/** Ark size with the Greater Arks rebirth boost. */
export function arkSizeFor(state: GameState, wave: number): number {
  return Math.max(1, Math.round(arkSize(wave) * rebirthMultiplier(state, 'arkSize')));
}

/** How long a full ark's supplies last in orbit (Deep Larders rebirth boost). */
export function orbitSupplySeconds(state: GameState): number {
  return ARRIVALS.orbitSupplySeconds * rebirthMultiplier(state, 'arkSupplies');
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

/** Arks go by their number (Marius, 08.12): "1st ark", "3rd ark", "12th ark". */
export function arkName(wave: number): string {
  const n = Math.max(1, Math.round(wave));
  const teen = n % 100 >= 11 && n % 100 <= 13;
  const suffix = teen ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th';
  return `${n}${suffix} ark`;
}

/** Earth's habitability right now, in %: falls with time and as people leave; 0 once Earth has collapsed. */
export function earthHabitability(state: GameState): number {
  if (earthCollapsed(state)) return 0;
  const byTime = lerpCurve(EARTH_HABITABILITY, state.simSeconds / 3600);
  const byExodus = lerpCurve(EARTH_EXODUS_HABITABILITY, Math.log10(1 + (state.arrivals.sent ?? 0)));
  return Math.min(byTime, byExodus);
}

/** The last of the billion has left Earth (Marius, 08.12). */
export function earthCollapsed(state: GameState): boolean {
  return state.arrivals.collapsedAt !== undefined;
}

/** How many people Mars may hold now: 500 million until it is fully terraformed (Marius, 08.12), then the goal. */
export function colonyLimit(state: GameState): number {
  return terraformProgress(state) >= 1 ? REBIRTH.goalColonists : Math.min(REBIRTH.goalColonists, ARRIVALS.limitBeforeTerraformed);
}

/** Colonists Earth may still send now, counting everyone waiting in orbit. */
export function stillNeeded(state: GameState): number {
  return Math.max(0, colonyLimit(state) - state.colonists - waitingInOrbit(state));
}

/** Colonists per minute that can come down from orbit: drop pods plus every working Landing Pad / Spaceport. */
export function landingPerMinute(state: GameState): number {
  let rate: number = ARRIVALS.podLandingPerMinute;
  for (const base of state.bases)
    for (const b of base.buildings) {
      const per = BUILDINGS[b.type].landingPerMinute;
      if (per && b.status === 'active' && b.enabled && b.powered && !b.broken) rate += per * categoryBoost(state, 'landing');
    }
  return rate;
}

/** Person-seconds of supplies per second that Mass Driver Terminals fire up to the arks in orbit. */
export function orbitResupplyPerSecond(state: GameState): number {
  let rate = 0;
  for (const base of state.bases)
    for (const b of base.buildings) {
      const per = BUILDINGS[b.type].orbitResupply;
      if (per && b.status === 'active' && b.enabled && b.powered && !b.broken) rate += per * categoryBoost(state, 'landing');
    }
  return rate;
}

/** Seconds an ark in orbit can still wait at the rate its people use supplies now. */
export function orbitSecondsLeft(ark: ArkInOrbit): number {
  return ark.waiting > 0 ? Math.max(0, ark.supplies / ark.waiting) : Infinity;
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
  if (a.wave === 1) a.size = arkSizeFor(state, 1) + (a.carry ?? 0);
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

/** Beds that will be free when the next ark arrives, counting housing being printed (up to each dome's room). */
export function bedsComing(state: GameState): number {
  let beds = 0;
  for (const base of state.bases) beds += Math.min(plannedBeds(base), domeCapacity(state, base));
  return Math.max(0, beds - state.colonists - waitingInOrbit(state));
}

/**
 * Earth fills the ark for the people you can take in (Marius, 03.12: the schedule is the best case;
 * a player who is behind gets smaller arks and a longer run), and never past the run's goal of a
 * billion (Marius, 08.12). Returns true when this ark carries the last of them.
 */
function fitArk(state: GameState): boolean {
  const a = state.arrivals;
  const cap = Math.max(ARRIVALS.minAdaptiveSize, Math.round(ARRIVALS.readyShare * bedsComing(state)));
  const left = stillNeeded(state);
  a.size = Math.max(0, Math.min(a.size, cap, left));
  return a.size > 0 && a.size >= left && colonyLimit(state) >= REBIRTH.goalColonists;
}

/** The last ark has left: Exodus Command's final message, habitability 0 %, no more planned arks. */
function collapseEarth(state: GameState): void {
  const a = state.arrivals;
  if (a.collapsedAt !== undefined) return;
  a.collapsedAt = state.simSeconds;
  pushCustomLog(state, { id: 'earth-collapse', from: EARTH_COLLAPSE.message.from, text: EARTH_COLLAPSE.message.text, trigger: { kind: 'domeBuilt' }, tone: 'dark' });
}

/** After the collapse: a ship nobody scheduled brings people the colony still needs (no dead end). */
function announceStraggler(state: GameState): void {
  const a = state.arrivals;
  const list = EARTH_COLLAPSE.stragglers;
  const pick = list[a.wave % list.length]!;
  const eta = Math.max(0, (a.nextAt ?? state.simSeconds) - state.simSeconds);
  pushCustomLog(state, {
    id: `straggler-${a.wave}`,
    from: pick.from,
    text: `${pick.text} ${people(a.size)} on board, in Mars orbit in ${mmss(eta)}.`,
    trigger: { kind: 'domeBuilt' },
    tone: 'dark',
  });
}

const people = (n: number) => `${n.toLocaleString('en-US')} colonist${n === 1 ? '' : 's'}`;

/** Earth tells you an ark is coming. If you are not ready, it asks what to do. */
function announce(state: GameState): void {
  const a = state.arrivals;
  a.announced = true;
  const last = fitArk(state);
  if (a.size <= 0) {
    // Held back at the limit before terraforming: Exodus Command says so once.
    if (!earthCollapsed(state) && colonyLimit(state) < REBIRTH.goalColonists && !state.log.some((m) => m.id === 'arks-held')) {
      pushCustomLog(state, { id: 'arks-held', from: 'Exodus Command', text: ARRIVALS.holdText, trigger: { kind: 'domeBuilt' }, tone: 'dark' });
    }
    return;
  }
  if (earthCollapsed(state)) return announceStraggler(state);
  a.final = last;
  const name = arkName(a.wave);
  const eta = Math.max(0, (a.nextAt ?? state.simSeconds) - state.simSeconds);
  const room = bedsForNextArk(state);
  const short = a.size - room;
  let text = `The ${name} has launched with ${people(a.size)}. It reaches Mars orbit in ${mmss(eta)}.`;
  let choices: LogChoice[] | undefined;
  if (last) text += ` ${EARTH_COLLAPSE.finalArkText}`;
  if (short > 0 && last) {
    // No next ark to wait for, and nobody stays behind on Earth now.
    text += ` You have free beds for ${room.toLocaleString('en-US')}. Whoever has no bed waits on board, and the ark has supplies for ${Math.round(orbitSupplySeconds(state) / 60)} minutes.`;
  } else if (short > 0) {
    text += ` You have free beds for ${room.toLocaleString('en-US')}. Whoever has no bed waits on board, and the ark has supplies for ${Math.round(orbitSupplySeconds(state) / 60)} minutes.`;
    choices = [
      { label: `Send all ${a.size.toLocaleString('en-US')}`, hint: `Build beds for ${short.toLocaleString('en-US')} more before they land`, effects: [] },
      ...(room > 0 ? [{ label: `Only ${room.toLocaleString('en-US')}`, hint: `${short.toLocaleString('en-US')} stay on Earth (morale)`, effects: [{ kind: 'arkLimit' as const, wave: a.wave, size: room }] }] : []),
      { label: 'Next ark', hint: `They come ${Math.round(arkGapSeconds(a.wave + 1) / 60)} min later, with the next ark`, effects: [{ kind: 'arkDefer' as const, wave: a.wave }] },
    ];
  }
  pushCustomLog(state, { id: `ark-${a.wave}`, from: 'Exodus Command', text, trigger: { kind: 'domeBuilt' }, choices, worst: choices ? 0 : undefined });
  if (last) collapseEarth(state);
}

/** The ark reaches orbit; the next one is scheduled. */
function arrive(state: GameState): void {
  const a = state.arrivals;
  if (a.size > 0) {
    a.sent = (a.sent ?? 0) + a.size;
    const name = earthCollapsed(state) && !a.final ? 'Straggler ship' : arkName(a.wave);
    a.orbit.push({ wave: a.wave, name, waiting: a.size, supplies: a.size * orbitSupplySeconds(state) });
  }
  a.final = false;
  a.wave += 1;
  a.size = arkSizeFor(state, a.wave) + (a.carry ?? 0);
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
    text: `Our supplies ran out in orbit. ${lost} colonist${lost === 1 ? '' : 's'} never made it down.`,
    trigger: { kind: 'domeBuilt' },
    tone: 'dark',
  });
}

/** A last call from an ark 2 minutes before its supplies run out (Marius, 08.12). */
function warnArk(state: GameState, ark: ArkInOrbit): void {
  const left = orbitSecondsLeft(ark);
  const limit = ARRIVALS.orbitFinalWarningSeconds;
  if (ark.warned) {
    if (left > limit * 1.5) ark.warned = false;
    return;
  }
  if (ark.waiting <= 0 || left > limit || ark.supplies <= 0) return;
  ark.warned = true;
  pushCustomLog(state, {
    id: `last-call-${ark.wave}-${Math.round(state.simSeconds)}`,
    from: ark.name,
    text: `Two minutes of supplies left on board. ${ark.waiting.toLocaleString('en-US')} colonist${ark.waiting === 1 ? '' : 's'} will be lost unless they can come down. Free beds and landing capacity now.`,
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
  // Mass Driver Terminals top up the arks, oldest first, never past what an ark set out with per person.
  let resupply = orbitResupplyPerSecond(state) * dt;
  for (const ark of a.orbit) {
    if (resupply <= 0) break;
    const add = Math.min(resupply, Math.max(0, ark.waiting * orbitSupplySeconds(state) - ark.supplies));
    ark.supplies += add;
    resupply -= add;
  }
  for (const ark of a.orbit) {
    ark.supplies = Math.max(0, ark.supplies - ark.waiting * dt);
    warnArk(state, ark);
    if (ark.supplies <= 0 && ark.waiting > 0) {
      loseArk(state, ark.name, ark.waiting);
      ark.waiting = 0;
    }
  }
  a.orbit = a.orbit.filter((ark) => ark.waiting > 0);
  return landed;
}
