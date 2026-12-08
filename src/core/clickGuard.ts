import { CLICK_GUARD } from '../data';
import type { GameState } from './state';

/**
 * Autoclicker shield (Marius, 08.12). Pure and headless: the UI feeds it the time of each click
 * and how far the mouse moved, and gets back whether a click counts. Not saved; the bots in
 * src/sim skip it.
 */
export class ClickGuard {
  private times: number[] = [];
  private moved = 0;
  /** True once a machine-like rhythm was seen: no click counts until a person moves the mouse. */
  blocked = false;

  /** Whether a click at `ms` (milliseconds) counts. */
  allows(ms: number): boolean {
    if (this.blocked) return false;
    // Too fast: ignored and not remembered.
    if (this.times.filter((t) => ms - t < 1000).length >= CLICK_GUARD.maxPerSecond) return false;
    this.times.push(ms);
    const keep = Math.max(CLICK_GUARD.evenClicks, CLICK_GUARD.patternClicks);
    while (this.times.length > keep && ms - this.times[0]! >= 1000) this.times.shift();
    if (this.machineLike()) {
      this.blocked = true;
      this.moved = 0;
      return false;
    }
    return true;
  }

  /** The mouse moved `px` pixels. Enough movement while blocked means a person is there. */
  pointerMoved(px: number): void {
    if (!this.blocked) return;
    this.moved += px;
    if (this.moved >= CLICK_GUARD.humanMovePx) {
      this.blocked = false;
      this.times = [];
      this.moved = 0;
    }
  }

  private machineLike(): boolean {
    const gapsOf = (clicks: number) => {
      if (this.times.length < clicks) return null;
      const t = this.times.slice(-clicks);
      return t.slice(1).map((x, i) => x - t[i]!);
    };
    const even = gapsOf(CLICK_GUARD.evenClicks);
    if (even && even.every((g) => alike(g, even[0]!))) return true;
    const gaps = gapsOf(CLICK_GUARD.patternClicks);
    if (!gaps) return false;
    // "Normal" patterns (Marius, 08.12): a repeating rhythm (200, 400, 200, 400), steps that grow
    // by the same amount (100, 150, 200) or by the same factor (20, 40, 80, 160), and repeating
    // cycles of those steps.
    const steps = gaps.slice(1).map((g, i) => g - gaps[i]!);
    const ratios = gaps.slice(1).map((g, i) => g / Math.max(1, gaps[i]!));
    const slack = Math.max(CLICK_GUARD.toleranceMs, CLICK_GUARD.toleranceShare * (gaps.reduce((x, y) => x + y, 0) / gaps.length));
    for (let cycle = 1; cycle <= CLICK_GUARD.maxCycle; cycle++) {
      if (cycle > 1 && repeats(gaps, cycle, alike)) return true;
      if (repeats(steps, cycle, (x, y) => Math.abs(x - y) <= slack)) return true;
      if (repeats(ratios, cycle, (x, y) => Math.abs(x - y) <= CLICK_GUARD.toleranceShare * Math.max(x, y))) return true;
    }
    return false;
  }
}

/** True if every value matches the one `cycle` places before it. */
function repeats(values: number[], cycle: number, same: (a: number, b: number) => boolean): boolean {
  return values.length > cycle * 2 && values.every((v, i) => i < cycle || same(v, values[i - cycle]!));
}

/** The shield caught an autoclicker: counts it for this run and returns the new count. */
export function noteAutoclicker(state: GameState): number {
  state.stats.autoclicker = (state.stats.autoclicker ?? 0) + 1;
  return state.stats.autoclicker;
}

/** False once the shield caught an autoclicker `voidRecordAfter` times this run. */
export function recordCounts(state: GameState): boolean {
  return (state.stats.autoclicker ?? 0) < CLICK_GUARD.voidRecordAfter;
}

function alike(a: number, b: number): boolean {
  return Math.abs(a - b) <= Math.max(CLICK_GUARD.toleranceMs, CLICK_GUARD.toleranceShare * Math.max(a, b));
}
