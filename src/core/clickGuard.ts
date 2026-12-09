import { CLICK_GUARD } from '../data';
import type { GameState } from './state';

/**
 * Autoclicker shield (Marius, 08.12, tightened 09.12). Pure and headless: the UI feeds it the
 * time of each click and gets back whether it counts. Not saved; the bots in src/sim skip it.
 *
 * - The last `windowClicks` clicks spaced alike, or following a pattern, is one warning and stops
 *   clicks. Every further `windowClicks` machine-like clicks while stopped is another warning.
 * - Moving the mouse proves nothing (Marius, 09.12). Clicks work again once the last
 *   `recoverClicks` clicks have an uneven, human rhythm: they pass the same test, and their gaps
 *   spread at least `humanSpread` around their average, with no pause longer than `pauseMs`.
 */
export class ClickGuard {
  private times: number[] = [];
  /** Clicks that counted in the last second, for the clicks-per-second cap. */
  private counted: number[] = [];
  /** True once a machine-like rhythm was seen: no click counts until the rhythm is human again. */
  blocked = false;

  /**
   * Whether a click at `ms` (milliseconds) counts, and whether it raised a new warning.
   * `allows()` is the short form for callers that only need the first.
   */
  check(ms: number): { counts: boolean; warning: boolean } {
    // Too fast clicks do not count, but their rhythm is still watched (a fast machine is a machine).
    this.counted = this.counted.filter((t) => ms - t < 1000);
    const tooFast = this.counted.length >= CLICK_GUARD.maxPerSecond;
    // While stopped, a pause starts a fresh window: one long gap must not pass for a human rhythm.
    if (this.blocked && ms - (this.times.at(-1) ?? ms) > CLICK_GUARD.pauseMs) this.times = [];
    this.times.push(ms);
    const keep = Math.max(CLICK_GUARD.windowClicks, CLICK_GUARD.cycleClicks);
    if (this.times.length > keep) this.times.splice(0, this.times.length - keep);
    const gaps = this.times.slice(1).map((x, i) => x - this.times[i]!);
    if (this.times.length >= CLICK_GUARD.windowClicks && machineLike(gaps)) {
      // A fresh window for the next warning, so one run of `windowClicks` clicks is one warning.
      this.times = [ms];
      this.blocked = true;
      return { counts: false, warning: true };
    }
    if (this.blocked) {
      // Back to normal after `recoverClicks` clicks with a human rhythm (fewer than for a warning).
      if (this.times.length < CLICK_GUARD.recoverClicks) return { counts: false, warning: false };
      const recent = gaps.slice(1 - CLICK_GUARD.recoverClicks);
      if (machineLike(recent) || !humanSpread(recent)) return { counts: false, warning: false };
      this.blocked = false;
    }
    if (tooFast) return { counts: false, warning: false };
    this.counted.push(ms);
    return { counts: true, warning: false };
  }

  allows(ms: number): boolean {
    return this.check(ms).counts;
  }

  /** Clicks that counted in the second up to the last click. */
  get perSecond(): number {
    return this.counted.length;
  }
}

/**
 * All click buttons together and every button on its own (Marius, 09.12): a click counts only if
 * both allow it, and either one can raise a warning (at most one per click).
 */
export class ClickShield {
  private all = new ClickGuard();
  private each = new Map<string, ClickGuard>();

  check(button: string, ms: number): { counts: boolean; warning: boolean } {
    let own = this.each.get(button);
    if (!own) this.each.set(button, (own = new ClickGuard()));
    const a = this.all.check(ms);
    const b = own.check(ms);
    return { counts: a.counts && b.counts, warning: a.warning || b.warning };
  }

  /** Clicks that counted in the second up to the last click, all buttons together. */
  get perSecond(): number {
    return this.all.perSecond;
  }
}

/**
 * True if the latest gaps (ms) between clicks are alike or follow a "normal" pattern. Pass the
 * gaps oldest first; the last `windowClicks - 1` are checked for the simple patterns and the last
 * `cycleClicks - 1` (when there are that many) for longer cycles.
 */
export function machineLike(all: number[]): boolean {
  const gaps = all.slice(1 - CLICK_GUARD.windowClicks);
  if (gaps.length < 2) return false;
  // Spaced alike: every gap within the tolerance of the average.
  const avg = mean(gaps);
  if (gaps.every((g) => alike(g, avg))) return true;
  // "1, 2, 3, 4, 5" (Marius, 09.12): gaps that grow by the same amount (100, 200, 300) or the
  // same factor (20, 40, 80, 160), and a two-beat rhythm (200, 400, 200, 400).
  if (patterned(gaps, 1, 2)) return true;
  // Longer cycles of those (Marius, 08.12) need more clicks to tell apart from a person.
  const long = all.slice(1 - CLICK_GUARD.cycleClicks);
  return long.length >= CLICK_GUARD.cycleClicks - 1 && patterned(long, 2, CLICK_GUARD.maxCycle);
}

/** Repeating gaps (cycles of 2+), steps or ratios with a cycle from `from` to `to`. */
function patterned(gaps: number[], from: number, to: number): boolean {
  const steps = gaps.slice(1).map((g, i) => g - gaps[i]!);
  const ratios = gaps.slice(1).map((g, i) => g / Math.max(1, gaps[i]!));
  const slack = Math.max(CLICK_GUARD.toleranceMs, CLICK_GUARD.toleranceShare * mean(gaps));
  for (let cycle = from; cycle <= to; cycle++) {
    if (cycle > 1 && repeats(gaps, cycle, alike)) return true;
    if (repeats(steps, cycle, (x, y) => Math.abs(x - y) <= slack)) return true;
    if (repeats(ratios, cycle, (x, y) => Math.abs(x - y) <= CLICK_GUARD.toleranceShare * Math.max(x, y))) return true;
  }
  return false;
}

/** True if the gaps spread enough to look like a person (coefficient of variation). */
function humanSpread(gaps: number[]): boolean {
  const avg = mean(gaps);
  const sd = Math.sqrt(mean(gaps.map((g) => (g - avg) ** 2)));
  return sd >= CLICK_GUARD.humanSpread * avg;
}

/** True if every value matches the one `cycle` places before it. */
function repeats(values: number[], cycle: number, same: (a: number, b: number) => boolean): boolean {
  return values.length > cycle * 2 && values.every((v, i) => i < cycle || same(v, values[i - cycle]!));
}

const mean = (xs: number[]) => xs.reduce((x, y) => x + y, 0) / xs.length;

/** Counts one warning for this run and returns the new count. */
export function noteAutoclicker(state: GameState): number {
  state.stats.autoclicker = (state.stats.autoclicker ?? 0) + 1;
  return state.stats.autoclicker;
}

/** False once the shield warned `voidRecordAfter` times this run. */
export function recordCounts(state: GameState): boolean {
  return (state.stats.autoclicker ?? 0) < CLICK_GUARD.voidRecordAfter;
}

function alike(a: number, b: number): boolean {
  return Math.abs(a - b) <= Math.max(CLICK_GUARD.toleranceMs, CLICK_GUARD.toleranceShare * Math.max(a, b));
}

/** Remembers the most clicks that counted within one second this run (Marius, 09.12). */
export function notePeakCps(state: GameState, cps: number): void {
  if (cps > (state.stats.peakCps ?? 0)) state.stats.peakCps = cps;
}

/** Clicks per minute over the run so far, on the record clock. */
export function clicksPerMinute(state: GameState, seconds: number): number {
  return seconds > 0 ? state.stats.clicks / (seconds / 60) : 0;
}

/** The best peak clicks per second of any run, this one included; runs whose record is void do not count. */
export function bestPeakCps(state: GameState): number {
  const earlier = state.legacy.runs.filter((r) => !r.recordVoid).map((r) => r.facts?.peakCps ?? 0);
  return Math.max(recordCounts(state) ? state.stats.peakCps ?? 0 : 0, ...earlier, 0);
}
