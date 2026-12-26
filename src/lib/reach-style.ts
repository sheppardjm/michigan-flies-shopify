import type { ReachStatus } from "@/lib/river-regs";

/**
 * How a stretch is drawn for its status, shared by the still plate, the live
 * map and the key. Kept apart from river-regs.ts so the live map does not
 * carry that file's data to the browser.
 *
 * The pattern says it without the color: solid is open, a broken gold core is
 * open with fish to go back, dashes are closed, dots are unknown. Dashes are
 * in multiples of the line's width.
 */
export interface ReachStyle {
  /** CSS custom property. */
  color: string;
  dash?: [number, number];
  /** Broken line laid down the middle. */
  core?: { color: string; dash: [number, number] };
}

export const REACH_STYLE: Record<ReachStatus, ReachStyle> = {
  open: { color: "--marine" },
  release: { color: "--marine", core: { color: "--gold", dash: [3.5, 3] } },
  closed: { color: "--danger", dash: [1.6, 1.1] },
  check: { color: "--ink-2", dash: [0.5, 1.1] },
};
export const REACH_CORE_WIDTH = 0.55;

/** What the live map needs of a stretch. Its line is read from the page, by id. */
export interface MapReach {
  lineId: string;
  /** Its number in the list under the map. */
  n: number;
  type: string;
  name: string;
  status: ReachStatus;
  today: string;
  details: string[];
  mid: [number, number];
  /** Too short to letter on the map. */
  short: boolean;
}
