import { BOOST_IDS, BOOSTS, MARS_FACTS, MARS_FACTS_PER_RUN, METEOR_COLORS, REBIRTH, RUN_FUN_FACTS, SCENES, type MeteorColorId, type RebirthBoostId } from '../../data';
import { boostStacks } from '../boosts';
import { recordSeconds, storageCap } from '../queries';
import { recordCounts } from '../clickGuard';
import { terraformProgress } from './terraform';
import { nextRandom } from '../rng';
import { createInitialState, type GameState, type PastRun } from '../state';

/**
 * Rebirth (Marius, 28.11 and 08.12): you pick your favourite colour, the meteor comes in the opposite
 * colour and wipes the colony. You, the starting base (the Escape Capsule) and your boosts survive.
 * Before it hits you pick one of three boosts drawn at random from the pool; boosts stack.
 */

/** The run's goal (Marius, 08.12): 1 billion colonists and Mars fully terraformed. */
export function runGoalReached(state: GameState): boolean {
  return state.colonists >= REBIRTH.goalColonists && terraformProgress(state) >= 1;
}

/**
 * The meteor comes by itself REBIRTH.autoDelaySeconds after the goal is reached (it is not summoned
 * by hand). Once the countdown is at 0 the rebirth screen is due and stays due until a boost is picked.
 */
export function updateRebirth(state: GameState, dt: number): void {
  const l = state.legacy;
  if (l.meteorIn === null) {
    if (!runGoalReached(state)) return;
    l.meteorIn = REBIRTH.autoDelaySeconds;
    // The last of the billion has always left Earth by now (an old save may not have marked it).
    state.arrivals.collapsedAt ??= state.simSeconds;
    return;
  }
  l.meteorIn = Math.max(0, l.meteorIn - dt);
}

/** The countdown is over: the player picks a colour and a boost, then the meteor hits. */
export function canRebirth(state: GameState): boolean {
  return state.legacy.meteorIn === 0;
}

/** Boosts that can still be offered (some can only be picked a few times, rare ones come later). */
export function boostPool(state: GameState): RebirthBoostId[] {
  const stacks = boostStacks(state);
  return BOOST_IDS.filter(
    (id) =>
      (BOOSTS[id].maxStacks === undefined || (stacks[id] ?? 0) < BOOSTS[id].maxStacks!) &&
      (!BOOSTS[id].rare || state.rebirths >= REBIRTH.rareFromRebirths),
  );
}

/**
 * The three boosts to pick from at the next meteor: drawn once with the game's own random numbers
 * and kept in the save, so reloading the page does not give new ones.
 */
export function rebirthOffer(state: GameState): RebirthBoostId[] {
  const offer = state.legacy.offer;
  if (offer && offer.length > 0 && offer.every((id) => BOOSTS[id])) return offer;
  const pool = boostPool(state);
  const picked: RebirthBoostId[] = [];
  const weight = (id: RebirthBoostId) => (BOOSTS[id].rare ? REBIRTH.rareWeight : 1);
  while (picked.length < REBIRTH.offerCount && pool.length > 0) {
    let roll = nextRandom(state) * pool.reduce((sum, id) => sum + weight(id), 0);
    let at = 0;
    while (at < pool.length - 1 && roll >= weight(pool[at]!)) roll -= weight(pool[at++]!);
    picked.push(pool.splice(at, 1)[0]!);
  }
  state.legacy.offer = picked;
  return picked;
}

/**
 * Earth's final transmission (Marius, 08.12): the impactor is on course for Mars, and the game asks
 * for your favourite colour then, not at the rebirth. Closes the collapse screen.
 */
export function pickMeteorColor(state: GameState, favorite: MeteorColorId): boolean {
  if (!collapseScreenDue(state) || !METEOR_COLORS[favorite]) return false;
  state.legacy.favoriteColor = favorite;
  state.arrivals.collapseSeen = true;
  return true;
}

/**
 * The collapse screen is due: the meteor countdown has started (Marius, 08.12: the meteor is seen in
 * the sky for the 2.5 minutes after Earth's final transmission) and the colour is not picked yet.
 */
export function collapseScreenDue(state: GameState): boolean {
  return state.legacy.meteorIn !== null && state.arrivals.collapsedAt !== undefined && !state.arrivals.collapseSeen;
}

/** How far the meteor has come in its last 2.5 minutes (0..1), or null when none is coming. */
export function meteorApproach(state: GameState): number | null {
  const left = state.legacy.meteorIn;
  if (left === null) return null;
  return 1 - Math.min(1, left / REBIRTH.autoDelaySeconds);
}

/** The colour the meteor comes in for the next rebirth (a rainbow at REBIRTH.rainbowAt). */
export function meteorFor(state: GameState, favorite: MeteorColorId): MeteorColorId | 'rainbow' {
  return state.rebirths + 1 === REBIRTH.rainbowAt ? 'rainbow' : METEOR_COLORS[favorite].opposite;
}

/**
 * The meteor hits: returns the new run (the old state is left as it was). Null if the countdown
 * is not over yet or the boost was not on offer.
 */
export function rebirth(state: GameState, boost: RebirthBoostId, favorite: MeteorColorId, now = Date.now()): GameState | null {
  if (!canRebirth(state)) return null;
  if (!rebirthOffer(state).includes(boost) || !METEOR_COLORS[favorite]) return null;

  const next = createInitialState(now);
  next.rebirths = state.rebirths + 1;
  next.legacy = {
    boosts: [...state.legacy.boosts, boost],
    favoriteColor: favorite,
    offer: null,
    meteorIn: null,
    leaderName: state.legacy.leaderName ?? null,
    leaderAsked: true,
    runs: [
      ...state.legacy.runs,
      runSummary(state, favorite, now),
    ],
  };
  // Achievements stay over rebirths (Marius, 08.12), each only once, so no double bonus.
  next.achievements = [...new Set(state.achievements)];
  next.stats.achievementsAtStart = [...next.achievements];
  // Story scenes already seen are not replayed every run, but the phase screens are (Marius, 08.12).
  next.scenes.seen = state.scenes.seen.filter((id) => SCENES.find((d) => d.id === id)?.trigger.kind !== 'phase');
  next.rng = (state.rng ^ now) >>> 0;
  applyStartBoosts(next);
  return next;
}

/** What History keeps of a run (Marius, 08.12: split times, deaths, achievements and some facts). */
export function runSummary(state: GameState, favorite: MeteorColorId, now = Date.now()): PastRun {
  const before = new Set(state.stats.achievementsAtStart ?? []);
  return {
    rebirth: state.rebirths,
    seconds: Math.round(recordSeconds(state, now)),
    ...(recordCounts(state) ? {} : { recordVoid: true }),
    peakColonists: state.stats.peakColonists,
    meteor: meteorFor(state, favorite),
    ...(state.legacy.leaderName ? { leaderName: state.legacy.leaderName } : {}),
    milestones: { ...(state.stats.milestones ?? {}) },
    died: state.stats.colonistsDied,
    lostInOrbit: state.stats.colonistsLost,
    achievements: state.achievements.filter((id) => !before.has(id)),
    facts: {
      arks: Math.max(0, state.arrivals.wave - 1),
      bases: state.bases.length,
      research: state.research.done.length,
      clicks: state.stats.clicks,
      peakCps: state.stats.peakCps ?? 0,
      arrived: state.stats.colonistsArrived,
      regolithKg: Math.round(state.stats.produced.regolith ?? 0),
      waterL: Math.round(state.stats.produced.water ?? 0),
      oxygenKg: Math.round(state.stats.produced.oxygen ?? 0),
      foodKg: Math.round(state.stats.produced.food ?? 0),
      spools: Math.round(state.stats.produced.spool ?? 0),
      accidents: state.stats.faultsRepaired + state.stats.stormsSurvived + (state.stats.droneRepairs ?? 0),
      nights: state.stats.nightsWithoutBrownout,
      meteors: state.stats.meteorsSeen,
      leftBehind: state.stats.leftBehind,
      died: state.stats.colonistsDied,
      lostInOrbit: state.stats.colonistsLost,
    },
  };
}

/** The fun-number lines for a run summary, with the numbers filled in. */
export function runFunFacts(facts: Record<string, number> | undefined): string[] {
  if (!facts) return [];
  const out: string[] = [];
  for (const f of RUN_FUN_FACTS) {
    const raw = facts[f.key];
    if (raw === undefined) continue;
    const n = Math.round(raw / (f.divide ?? 1));
    if (n < (f.min ?? 0)) continue;
    out.push(f.text.replace('{n}', n.toLocaleString('en-US')));
  }
  return out;
}

/** A few real Mars facts for run `rebirth`, different from run to run. */
export function marsFactsFor(rebirth: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < MARS_FACTS_PER_RUN; i++) out.push(MARS_FACTS[(rebirth * MARS_FACTS_PER_RUN + i) % MARS_FACTS.length]!);
  return out;
}

/** Seconds faster (negative) or slower (positive) than the run before; null for the first run. */
export function runTimeChange(runs: PastRun[], index: number): number | null {
  if (index <= 0 || !runs[index - 1]) return null;
  return runs[index]!.seconds - runs[index - 1]!.seconds;
}

/** Boosts that act once, when a run starts: extra resources and research already done. */
export function applyStartBoosts(state: GameState): void {
  const base = state.bases[0];
  for (const id of state.legacy.boosts) {
    const e = BOOSTS[id]?.effect;
    if (!e) continue;
    if (e.kind === 'startResources') {
      for (const [rid, n] of Object.entries(e.amounts) as [keyof typeof e.amounts, number][]) {
        state.resources[rid] = Math.min(storageCap(state, rid, base), state.resources[rid] + n);
      }
    } else if (e.kind === 'startResearch') {
      for (const tech of e.techs) if (!state.research.done.includes(tech)) state.research.done.push(tech);
    }
  }
}
