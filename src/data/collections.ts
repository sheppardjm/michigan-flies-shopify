import type { SpeciesId } from "./schema";

/**
 * Boxes of flies, one per river, that map onto Shopify collections.
 *
 * They are picked by hand, for how we fish the river. The fly finder's own
 * longer list for a river comes from `scripts/river-batch.ts`, which is a place
 * to start and not a source of truth.
 */

export interface CollectionFly {
  flyId: string;
  /** How many of it are in the box. */
  count: number;
  /** The owner says it has caught fish on this river. */
  caughtHere?: true;
  /** Months we would fish it on the collection river. */
  months: number[];
  forSpecies: SpeciesId[];
}

export interface Collection {
  id: string;
  title: string;
  description: string;
  /** How the flies were picked, and what we can and can't say for them. */
  why: string;
  riverId?: string;
  /** Shopify collection handle; products in the batch carry the tag `collection:<id>`. */
  shopifyHandle: string;
  status: "coming-soon" | "live";
  flies: CollectionFly[];
}

export const collections: Collection[] = [
  {
    id: "two-hearted-first-batch",
    title: "Two Hearted River box",
    description:
      "Twelve patterns, two of each, for the way we fish the Two Hearted. Five of them have caught fish there, and not one is fancy. The rest are leeches, streamers and eggs for steelhead in spring and Chinook in late September. You will leave some of them in the brush, which is why there are two.",
    why: "We cut this down from 55. The nymph, the caddis, the worm, the rubber legs and the midge are here because they have caught fish on this river. The other seven are our pick for steelhead and salmon, and we don't have a fish to show you for each one. The month strip shows when we would fish each one here.",
    riverId: "two-hearted",
    shopifyHandle: "two-hearted-river-box",
    status: "coming-soon",
    flies: [
      { flyId: "pheasant-tail-nymph", count: 2, caughtHere: true, months: [4, 5, 9, 10, 11], forSpecies: ["steelhead", "brook-trout", "rainbow-trout"] },
      { flyId: "little-black-caddis-adult", count: 2, caughtHere: true, months: [5, 6, 7], forSpecies: ["brook-trout", "rainbow-trout"] },
      { flyId: "san-juan-worm", count: 2, caughtHere: true, months: [4, 5, 9, 10, 11], forSpecies: ["steelhead", "brook-trout", "rainbow-trout"] },
      { flyId: "pats-rubber-legs", count: 2, caughtHere: true, months: [4, 5, 6, 7, 8, 9, 10, 11], forSpecies: ["steelhead", "brook-trout", "rainbow-trout"] },
      { flyId: "zebra-midge", count: 2, caughtHere: true, months: [4, 5, 6, 7, 8, 9, 10, 11], forSpecies: ["brook-trout", "rainbow-trout"] },
      { flyId: "egg-sucking-leech", count: 2, months: [4, 5, 9, 10, 11], forSpecies: ["steelhead", "chinook", "coho"] },
      { flyId: "woolly-bugger", count: 2, months: [4, 5, 9, 10, 11], forSpecies: ["steelhead", "chinook", "coho"] },
      { flyId: "black-string-leech", count: 2, months: [4, 5, 9, 10, 11], forSpecies: ["steelhead", "chinook", "coho"] },
      { flyId: "intruder", count: 2, months: [4, 9, 10, 11], forSpecies: ["steelhead", "chinook", "coho"] },
      { flyId: "white-zonker", count: 2, months: [4, 5], forSpecies: ["steelhead"] },
      { flyId: "glo-bug", count: 2, months: [4, 5, 9, 10, 11], forSpecies: ["steelhead", "chinook", "coho"] },
      { flyId: "nuke-egg", count: 2, months: [4, 9, 10, 11], forSpecies: ["steelhead", "chinook", "coho"] },
    ],
  },
];

export const collectionById = new Map(collections.map((c) => [c.id, c]));

/** "12 patterns, 24 flies". */
export function boxCount(c: Collection): string {
  const total = c.flies.reduce((n, f) => n + f.count, 0);
  return `${c.flies.length} ${c.flies.length === 1 ? "pattern" : "patterns"}, ${total} flies`;
}
