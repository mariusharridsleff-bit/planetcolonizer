import { CLICK_GUARD } from '../data';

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
    for (let cycle = 2; cycle <= CLICK_GUARD.maxCycle; cycle++) {
      if (gaps.every((g, i) => i < cycle || alike(g, gaps[i - cycle]!))) return true;
    }
    return false;
  }
}

function alike(a: number, b: number): boolean {
  return Math.abs(a - b) <= Math.max(CLICK_GUARD.toleranceMs, CLICK_GUARD.toleranceShare * Math.max(a, b));
}
