import { BOOST_IDS, BOOSTS, METEOR_COLORS, REBIRTH, type MeteorColorId, type RebirthBoostId } from '../../data';
import { boostStacks } from '../boosts';
import { recordSeconds, storageCap } from '../queries';
import { nextRandom } from '../rng';
import { createInitialState, type GameState } from '../state';

/**
 * Rebirth (Marius, 28.11 and 08.12): you pick your favourite colour, the meteor comes in the opposite
 * colour and wipes the colony. You, the starting base (the Escape Capsule) and your boosts survive.
 * Before it hits you pick one of three boosts drawn at random from the pool; boosts stack.
 */

/** The meteor can be summoned once the run has reached REBIRTH.unlockPeakColonists. */
export function canRebirth(state: GameState): boolean {
  return state.stats.peakColonists >= REBIRTH.unlockPeakColonists;
}

/** Boosts that can still be offered (some can only be picked a few times). */
export function boostPool(state: GameState): RebirthBoostId[] {
  const stacks = boostStacks(state);
  return BOOST_IDS.filter((id) => BOOSTS[id].maxStacks === undefined || (stacks[id] ?? 0) < BOOSTS[id].maxStacks!);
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
  while (picked.length < REBIRTH.offerCount && pool.length > 0) {
    const at = Math.floor(nextRandom(state) * pool.length);
    picked.push(pool.splice(at, 1)[0]!);
  }
  state.legacy.offer = picked;
  return picked;
}

/** The colour the meteor comes in for the next rebirth (a rainbow at REBIRTH.rainbowAt). */
export function meteorFor(state: GameState, favorite: MeteorColorId): MeteorColorId | 'rainbow' {
  return state.rebirths + 1 === REBIRTH.rainbowAt ? 'rainbow' : METEOR_COLORS[favorite].opposite;
}

/**
 * The meteor hits: returns the new run (the old state is left as it was). Null if the meteor
 * cannot be summoned yet or the boost was not on offer.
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
    runs: [
      ...state.legacy.runs,
      { rebirth: state.rebirths, seconds: Math.round(recordSeconds(state, now)), peakColonists: state.stats.peakColonists, meteor: meteorFor(state, favorite) },
    ],
  };
  // Achievements are a collection: they stay (open question for Marius, 08.12).
  next.achievements = [...state.achievements];
  // Story scenes already seen are not replayed every run.
  next.scenes.seen = [...state.scenes.seen];
  next.rng = (state.rng ^ now) >>> 0;
  applyStartBoosts(next);
  return next;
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
