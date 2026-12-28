import type { PlantSite } from "./plant-sites";
import type { PlateFrame } from "./river-plate";

/** A lake drawn on the river plates' ground, from `src/data/lake-maps.json` (written by `scripts/build-lakes.ts`). All points are in the plates' map units. */
export interface LakeMap {
  /** The shoreline, islands included. */
  d: string;
  box: [number, number, number, number];
  /** Open water, where the lake's name goes. */
  label: [number, number];
  launches: { name: string; carryDown: boolean; p: [number, number] }[];
  plants: PlantSite[];
}

/** A lake's plate from 768 pixels, and on a phone. A pond gets a couple of miles of country around it; the rivers' frames would leave it a speck. */
export const LAKE_WIDE_FRAME: PlateFrame = { aspect: 1120 / 500, minWidth: 0.9, pad: 0.12 };
export const LAKE_PHONE_FRAME: PlateFrame = { aspect: 4 / 3, minWidth: 0.6, pad: 0.12 };
