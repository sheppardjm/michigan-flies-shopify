import type { z } from "zod";
import { eggSources } from "./egg-sources";
import type { River, RiverSpecies, Source } from "./schema";

/**
 * Fish a river's record left out until somebody caught a big one: entries on
 * the DNR's Master Angler list, 2022 through 2025, added at the owner's word on
 * December 28, 2026. The catches themselves are in `master-angler.json`.
 *
 * A catch proves the fish and its month, no more. Salmon and lake-run browns
 * get the months they were caught in; resident trout get the river's open
 * season. Neither says the fish spawns there, so none of these brings its eggs
 * into the drift. Lake trout are not here: DNR reports back them up, so their
 * rows sit with the rivers' own records.
 */
const YEAR = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const SEASON = [4, 5, 6, 7, 8, 9];
type Fish = z.input<typeof RiverSpecies>;
const fish = (speciesId: Fish["speciesId"], months: number[], notes: string): Fish => ({ speciesId, months, origin: "unknown", confidence: "B", notes });

export const MASTER_ANGLER_FISH: Record<string, Fish[]> = {
  "au-sable-below-foote-dam": [
    fish("brown-trout", YEAR, "Four on the DNR's Master Angler list, 24 to 27 inches, caught in March, April, May and July. The river is open all year here, and the other months are our estimate."),
    fish("brook-trout", YEAR, "One on the DNR's Master Angler list, 15.8 inches, in May 2022. The river is open all year here, and the other months are our estimate."),
  ],
  "elk-river": [fish("coho", [1], "One on the DNR's Master Angler list, 29.5 inches, in January 2023. That is the only month we have.")],
  "pere-marquette": [fish("brook-trout", YEAR, "One on the DNR's Master Angler list, 16 inches, in May 2023. The other months are our estimate.")],
  "muskegon-below-croton": [fish("atlantic-salmon", [9], "One on the DNR's Master Angler list, 38 inches, in September 2023. That is the only month we have.")],
  "huron-se": [fish("chinook", [9], "One on the DNR's Master Angler list, 40 inches, in September 2022. That is the only month we have.")],
  escanaba: [fish("pink-salmon", [10], "One on the DNR's Master Angler list, 21.4 inches, in October 2022. That is the only month we have.")],
  "brevoort-river": [fish("brook-trout", YEAR, "One on the DNR's Master Angler list, 14 inches, in August 2025. Months are the open season.")],
  "cedar-river-menominee": [fish("brook-trout", YEAR, "Two on the DNR's Master Angler list, 14 and 14.8 inches, in May 2023 and June 2025. Months are the open season.")],
  "chippewa-river": [fish("brown-trout", YEAR, "Two on the DNR's Master Angler list, 24.2 and 28 inches, both in December 2023. Months are the open season.")],
  "days-river": [fish("pink-salmon", [9], "One on the DNR's Master Angler list, 24 inches, in September 2022. That is the only month we have.")],
  "little-muskegon-river": [fish("brook-trout", YEAR, "One on the DNR's Master Angler list, 14.2 inches, in April 2025. Months are the open season.")],
  "manistique-river": [fish("brook-trout", YEAR, "Two on the DNR's Master Angler list, 15.2 and 16 inches, in June 2022 and January 2024. Months are the open season.")],
  "mccoy-creek": [fish("coho", [9], "Three on the DNR's Master Angler list, 29 to 34 inches, all in September, in 2022 and 2024.")],
  "menominee-river": [fish("brown-trout", [10, 11, 12, 1, 2, 3], "Six on the DNR's Master Angler list, 25.9 to 34.5 inches, caught in October, November, December and March. January and February are our estimate.")],
  "pine-river-isabella": [fish("brook-trout", SEASON, "One on the DNR's Master Angler list, 18 inches, in September 2024. Months are the open season.")],
};

const SOURCE: z.input<typeof Source> = { title: "Michigan DNR: Master Angler entries, map data behind the program's viewer", url: "https://www.michigan.gov/dnr/things-to-do/fishing/master-angler" };

/** A river with its Master Angler fish. One its record has come to list since keeps the record's own row. */
export function withMasterAnglerFish(river: River): River {
  const added = (MASTER_ANGLER_FISH[river.id] ?? []).filter((f) => !river.species.some((s) => s.speciesId === f.speciesId));
  if (!added.length) return river;
  const eggs = eggSources.filter((e) => added.some((f) => f.speciesId === e.speciesId)).map((e) => e.id);
  return {
    ...river,
    species: [...river.species, ...added.map((f) => ({ ...f, peakMonths: f.peakMonths ?? [], origin: f.origin ?? "unknown" }))],
    absentEggs: [...new Set([...river.absentEggs, ...eggs])],
    sources: [...river.sources, SOURCE],
  };
}
