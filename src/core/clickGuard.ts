import { CLICK_GUARD } from '../data';

/**
 * Autoclicker shield (Marius, 08.12). Pure and headless: the UI feeds it the time of each click
 * and gets back how much that click counts (0..1). Not saved; the bots in src/sim skip it.
 */
export class ClickGuard {
  private times: number[] = [];
  private evenStreak = 0;

  /** How much a click at `ms` (milliseconds) counts: 1 = fully, 0 = not at all. */
  weigh(ms: number): number {
    const last = this.times[this.times.length - 1];
    if (last !== undefined && ms - last > CLICK_GUARD.resetGapMs) {
      this.times = [];
      this.evenStreak = 0;
    }
    // Too fast: the click is ignored and not remembered, so holding a machine on it gains nothing.
    const inLastSecond = this.times.filter((t) => ms - t < 1000).length;
    if (inLastSecond >= CLICK_GUARD.maxPerSecond) return 0;

    this.times.push(ms);
    // Keep the last second (for the speed limit) and at least the last `window` gaps.
    while (this.times.length > CLICK_GUARD.window + 1 && ms - this.times[0]! >= 1000) this.times.shift();
    if (this.times.length <= CLICK_GUARD.window) return 1;

    const recent = this.times.slice(-(CLICK_GUARD.window + 1));
    const gaps = recent.slice(1).map((t, i) => t - recent[i]!);
    const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    const sd = Math.sqrt(gaps.reduce((a, g) => a + (g - mean) ** 2, 0) / gaps.length);
    if (mean > 0 && sd / mean < CLICK_GUARD.evenSpread) this.evenStreak += 1;
    else this.evenStreak = 0;
    return Math.max(0, 1 - this.evenStreak * CLICK_GUARD.fadePerClick);
  }
}
