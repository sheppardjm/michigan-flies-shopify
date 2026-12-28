/**
 * The river map's filter: one fish, one month, or both. A river matches when
 * its record has that fish (in that month), or with no fish named, any fish
 * in that month. Months travel as the 12-bit masks of `river-atlas-data.ts`
 * (bit 0 is January).
 *
 * Lakes use the same filter by fish alone. A fish is a string here: a river's
 * is one of the site's species, a lake's any fish the DNR planted.
 *
 * Pure and free of the river records, so the browser can import it without
 * pulling the data in.
 */

export interface AtlasFilter {
  fish: string | null;
  /** 1 to 12. */
  month: number | null;
}

export const NO_FILTER: AtlasFilter = { fish: null, month: null };

interface FishMonths {
  species: string;
  months: number;
}

export const MONTH_KEYS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"] as const;

export function isFiltered(f: AtlasFilter): boolean {
  return f.fish !== null || f.month !== null;
}

export function matches(fish: FishMonths[], f: AtlasFilter): boolean {
  const bit = f.month ? 1 << (f.month - 1) : 0;
  return fish.some((x) => (f.fish === null || x.species === f.fish) && (!bit || (x.months & bit) !== 0));
}

/**
 * How many rivers have the fish (any fish, when none is named) in each month,
 * and how many have it at all: the month strip draws each month's count as a
 * share of the second.
 */
export function monthCounts(rivers: { fish: FishMonths[] }[], fish: string | null): { counts: number[]; of: number } {
  const counts = Array.from({ length: 12 }, () => 0);
  let of = 0;
  for (const r of rivers) {
    const mask = r.fish.filter((x) => fish === null || x.species === fish).reduce((m, x) => m | x.months, 0);
    if (fish !== null && !r.fish.some((x) => x.species === fish)) continue;
    of++;
    for (let i = 0; i < 12; i++) if (mask & (1 << i)) counts[i]++;
  }
  return { counts, of };
}

/** `?fish=steelhead&month=mar`, ignoring anything this map does not know. */
export function readFilter(params: URLSearchParams, species: ReadonlySet<string>): AtlasFilter {
  const fish = params.get("fish");
  const month = MONTH_KEYS.indexOf((params.get("month") ?? "").toLowerCase() as (typeof MONTH_KEYS)[number]);
  return { fish: fish && species.has(fish) ? fish : null, month: month >= 0 ? month + 1 : null };
}

export function filterParams(f: AtlasFilter): Record<"fish" | "month", string | null> {
  return { fish: f.fish, month: f.month ? MONTH_KEYS[f.month - 1] : null };
}
