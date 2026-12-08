import { describe, expect, it } from 'vitest';
import { BOOST_IDS, BOOSTS, METEOR_COLOR_IDS, METEOR_COLORS, REBIRTH, RESOURCES, TERRAFORMING_METERS } from '../src/data';
import {
  arkSizeFor,
  boostPool,
  buildingCost,
  canRebirth,
  categoryBoost,
  consumptionPerColonist,
  createInitialState,
  currentBase,
  deserialize,
  rebirth,
  rebirthOffer,
  runGoalReached,
  serialize,
  storageCap,
  type GameState,
} from '../src/core';
import { arkSize } from '../src/core/systems/arrivals';
import { updateRebirth } from '../src/core/systems/rebirth';

const NOW = 1_800_000_000_000;

function ready(): GameState {
  const s = createInitialState(NOW);
  s.stats.peakColonists = 1_000;
  s.legacy.meteorIn = 0;
  return s;
}

/** The run's goal: 1 billion colonists and every planet meter at its target. */
function atGoal(s: GameState): void {
  s.colonists = REBIRTH.goalColonists;
  for (const m of TERRAFORMING_METERS) s.terraform[m.id] = m.target;
}

describe('rebirth boosts', () => {
  it('has a big pool with unique ids, and every colour has an opposite that is another colour', () => {
    expect(BOOST_IDS.length).toBeGreaterThanOrEqual(15);
    for (const id of BOOST_IDS) expect(BOOSTS[id].id).toBe(id);
    for (const c of METEOR_COLOR_IDS) {
      expect(METEOR_COLORS[c].opposite).not.toBe(c);
      expect(METEOR_COLORS[METEOR_COLORS[c].opposite].opposite).toBe(c);
    }
  });

  it('the meteor cannot come before the goal', () => {
    const s = createInitialState(NOW);
    s.colonists = REBIRTH.goalColonists; // a billion, but Mars is not terraformed
    expect(runGoalReached(s)).toBe(false);
    updateRebirth(s, 1);
    expect(s.legacy.meteorIn).toBeNull();
    expect(canRebirth(s)).toBe(false);
    expect(rebirth(s, rebirthOffer(s)[0]!, 'red', NOW)).toBeNull();
  });

  it('the meteor comes by itself 2.5 minutes after the goal is reached', () => {
    const s = createInitialState(NOW);
    atGoal(s);
    expect(runGoalReached(s)).toBe(true);
    updateRebirth(s, 0.1);
    expect(s.legacy.meteorIn).toBe(REBIRTH.autoDelaySeconds);
    expect(REBIRTH.autoDelaySeconds).toBe(150);
    updateRebirth(s, 149);
    expect(canRebirth(s)).toBe(false);
    updateRebirth(s, 1);
    expect(canRebirth(s)).toBe(true);
    // Due until a boost is picked, even if the colony shrinks meanwhile.
    s.colonists = 10;
    updateRebirth(s, 5);
    expect(canRebirth(s)).toBe(true);
  });

  it('rare boosts are only drawn from the 3rd run on', () => {
    const rare = BOOST_IDS.filter((id) => BOOSTS[id].rare);
    expect(rare.length).toBeGreaterThanOrEqual(3);
    const s = ready();
    s.rebirths = REBIRTH.rareFromRebirths - 1;
    expect(boostPool(s).some((id) => BOOSTS[id].rare)).toBe(false);
    s.rebirths = REBIRTH.rareFromRebirths;
    expect(boostPool(s)).toEqual(expect.arrayContaining(rare));
    let seen = 0;
    for (let i = 0; i < 200; i++) {
      s.legacy.offer = null;
      seen += rebirthOffer(s).filter((id) => BOOSTS[id].rare).length;
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('achievements stay over a rebirth and are never counted twice', () => {
    const s = ready();
    s.achievements.push('firstBreath', 'firstBreath');
    const next = rebirth(s, rebirthOffer(s)[0]!, 'red', NOW)!;
    expect(next.achievements).toEqual(['firstBreath']);
    expect(next.legacy.meteorIn).toBeNull();
  });

  it('offers three different boosts, and the same three after a reload', () => {
    const s = ready();
    const offer = rebirthOffer(s);
    expect(offer).toHaveLength(REBIRTH.offerCount);
    expect(new Set(offer).size).toBe(offer.length);
    const again = deserialize(serialize(s));
    expect(rebirthOffer(again)).toEqual(offer);
  });

  it('different runs get different offers', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const s = createInitialState(NOW + i * 7919);
      seen.add(rebirthOffer(s).join());
    }
    expect(seen.size).toBeGreaterThan(5);
  });

  it('rebirth wipes the colony but keeps boosts, colour, achievements and the run list', () => {
    const s = ready();
    s.resources.regolith = 300;
    s.colonists = 900;
    s.achievements.push('firstBreath');
    s.research.done.push('glassmaking');
    const boost = rebirthOffer(s)[0]!;
    const next = rebirth(s, boost, 'green', NOW + 3_600_000)!;
    expect(next).not.toBeNull();
    expect(next.rebirths).toBe(1);
    expect(next.colonists).toBe(0);
    expect(next.bases).toHaveLength(1);
    expect(next.bases[0]!.buildings.map((b) => b.type)).toEqual(['escapeCapsule']);
    expect(next.legacy.boosts).toEqual([boost]);
    expect(next.legacy.favoriteColor).toBe('green');
    expect(next.legacy.offer).toBeNull();
    expect(next.legacy.runs).toMatchObject([{ rebirth: 0, seconds: 3600, peakColonists: 1_000, meteor: 'magenta' }]);
    expect(next.achievements).toEqual(['firstBreath']);
    expect(next.runStartedAt).toBe(NOW + 3_600_000);
  });

  it('only a boost on offer can be picked', () => {
    const s = ready();
    const offer = rebirthOffer(s);
    const other = BOOST_IDS.find((id) => !offer.includes(id))!;
    expect(rebirth(s, other, 'red', NOW)).toBeNull();
  });

  it('the 10th meteor is a rainbow', () => {
    const s = ready();
    s.rebirths = REBIRTH.rainbowAt - 1;
    const next = rebirth(s, rebirthOffer(s)[0]!, 'red', NOW)!;
    expect(next.legacy.runs.at(-1)!.meteor).toBe('rainbow');
  });

  it('boosts stack by multiplying', () => {
    const s = createInitialState(NOW);
    const base = currentBase(s);
    const plain = buildingCost(s, base, 'solarPanel').regolith!;
    s.legacy.boosts = ['leanFabrication', 'leanFabrication'];
    expect(buildingCost(s, base, 'solarPanel').regolith).toBe(Math.ceil(20 * 0.9 * 0.9));
    expect(buildingCost(s, base, 'solarPanel').regolith).toBeLessThan(plain);

    s.legacy.boosts = ['rapidInsight', 'greenThumb', 'deepVaults', 'thriftyLungs', 'greaterArks'];
    expect(categoryBoost(s, 'research')).toBeCloseTo(1.25);
    expect(categoryBoost(s, 'water')).toBeCloseTo(1.2);
    expect(categoryBoost(s, 'mine')).toBe(1);
    expect(storageCap(s, 'regolith', base)).toBeCloseTo(RESOURCES.regolith.baseCap * 1.5);
    expect(consumptionPerColonist(s, 'oxygen')).toBeCloseTo(0.03 * 0.9);
    expect(arkSizeFor(s, 20)).toBe(Math.round(arkSize(20) * 1.2));
  });

  it('start boosts give resources and research when the new run begins', () => {
    const s = ready();
    s.legacy.boosts = ['supplyCache', 'archivedNotes'];
    s.legacy.offer = ['colonySpirit', 'strongArms', 'swiftRover'];
    const next = rebirth(s, 'colonySpirit', 'blue', NOW)!;
    expect(next.resources.spool).toBe(RESOURCES.spool.start + 20);
    expect(next.resources.glass).toBe(RESOURCES.glass.start + 60);
    expect(next.research.done).toEqual(expect.arrayContaining(['glassmaking', 'foodPreservation', 'bulkStorage', 'energyStorage']));
  });

  it('a boost at its limit is not offered again', () => {
    const s = ready();
    s.legacy.boosts = ['archivedNotes', 'supplyCache', 'supplyCache', 'supplyCache'];
    const pool = boostPool(s);
    expect(pool).not.toContain('archivedNotes');
    expect(pool).not.toContain('supplyCache');
    for (let i = 0; i < 30; i++) {
      s.legacy.offer = null;
      expect(rebirthOffer(s)).not.toContain('archivedNotes');
    }
  });

  it('an old save without the legacy field loads with no boosts', () => {
    const s = createInitialState(NOW) as unknown as Record<string, unknown>;
    delete s.legacy;
    const loaded = deserialize(JSON.stringify(s));
    expect(loaded.legacy.boosts).toEqual([]);
    expect(categoryBoost(loaded, 'research')).toBe(1);
  });
});
