/**
 * Finds the game events that should make a sound by comparing a few counters between two loop
 * steps (one loop step can run many engine ticks, so events are counted, not caught one by one).
 * No DOM here, so it can be tested.
 */
import { SOUND_EVENTS, type SoundEventId } from '../data';
import type { GameState } from '../core';

export interface SoundCounters {
  wave: number;
  arrived: number;
  researched: number;
  log: number;
  lost: number;
  accidents: number;
  bases: number;
}

export function soundCounters(s: GameState): SoundCounters {
  return {
    wave: s.arrivals.wave,
    arrived: s.stats.colonistsArrived,
    researched: s.research.done.length,
    log: s.log.length,
    lost: s.stats.colonistsLost + s.stats.colonistsDied,
    accidents: s.accidents.length,
    bases: s.bases.length,
  };
}

/** Events between two snapshots, most important first (only one plays per step). */
export function detectSoundEvents(prev: SoundCounters, next: SoundCounters): SoundEventId[] {
  const out: SoundEventId[] = [];
  if (next.bases > prev.bases && prev.bases > 0) out.push('newBase');
  if (next.lost > prev.lost) out.push('lost');
  if (next.wave > prev.wave) out.push('arkArrived');
  if (next.researched > prev.researched) out.push('research');
  if (next.accidents > prev.accidents) out.push('accident');
  if (next.log > prev.log) out.push('message');
  if (next.arrived > prev.arrived) out.push('landing');
  return out;
}

/**
 * Keeps the same sound from repeating too fast (SOUND_EVENTS[id].minGapSeconds) and plays at
 * most one event sound per loop step. An event with `quietSeconds` (landing, which trickles in
 * for minutes) only sounds when it starts again after that long without it.
 * Returns the one to play, if any.
 */
export class SoundEventGate {
  private playedAt: Partial<Record<SoundEventId, number>> = {};
  private seenAt: Partial<Record<SoundEventId, number>> = {};

  pick(events: SoundEventId[], nowSeconds: number): SoundEventId | null {
    let chosen: SoundEventId | null = null;
    for (const id of events) {
      const rule: { minGapSeconds: number; quietSeconds?: number } = SOUND_EVENTS[id];
      const seen = this.seenAt[id];
      this.seenAt[id] = nowSeconds;
      if (chosen) continue;
      if (rule.quietSeconds !== undefined && seen !== undefined && nowSeconds - seen < rule.quietSeconds) continue;
      const played = this.playedAt[id];
      if (played !== undefined && nowSeconds - played < rule.minGapSeconds) continue;
      this.playedAt[id] = nowSeconds;
      chosen = id;
    }
    return chosen;
  }
}
