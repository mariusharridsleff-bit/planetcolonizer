import { TERRAFORMING_METERS, TERRAFORM_LOOK, type TerraformMeterId } from '../../data';
import type { GameState } from '../state';

export type TerraformLook = Record<keyof typeof TERRAFORM_LOOK.channels, number>;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** How far one planet meter has come, from Mars today (0) to the goal (1). */
export function meterProgress(state: GameState, id: TerraformMeterId): number {
  const m = TERRAFORMING_METERS.find((x) => x.id === id)!;
  const value = state.terraform?.[id] ?? m.now;
  return clamp01((value - m.now) / (m.target - m.now));
}

/** Overall terraforming, 0..1: the mean of all meters. */
export function terraformProgress(state: GameState): number {
  return TERRAFORMING_METERS.reduce((sum, m) => sum + meterProgress(state, m.id), 0) / TERRAFORMING_METERS.length;
}

/** What the 3D planet should look like: sky, water, green and warmth, each 0..1. */
export function terraformLook(state: GameState): TerraformLook {
  const out = {} as TerraformLook;
  for (const [channel, meters] of Object.entries(TERRAFORM_LOOK.channels) as [keyof TerraformLook, readonly TerraformMeterId[]][]) {
    out[channel] = meters.reduce((sum, id) => sum + meterProgress(state, id), 0) / meters.length;
  }
  return out;
}

/** The same look for a single overall progress value (the dev preview slider). */
export function lookAt(progress: number): TerraformLook {
  const p = clamp01(progress);
  return { sky: p, water: p, green: p, warmth: p };
}
