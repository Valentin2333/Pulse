import type { Dataset } from "./dataset";

export const DEFAULT_SEED = 20261130;

/** Deterministic: the same seed always returns an identical dataset. */
export function generateDataset(_seed: number = DEFAULT_SEED): Dataset {
  throw new Error("not implemented");
}
