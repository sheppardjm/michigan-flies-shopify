import type { RiverSpecies } from "@/data";

/**
 * What a fish-by-month row rests on, in words. The data's letter grades the
 * record, not the odds of a fish being there today, and "A" already means
 * something else on the evidence badges, so tables print these instead.
 */
export const PRESENCE_EVIDENCE: Record<RiverSpecies["confidence"], string> = {
  A: "DNR data",
  B: "Angler reports",
  C: "Inferred",
};
