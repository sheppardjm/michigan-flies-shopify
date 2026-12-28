/**
 * Where the state put fish in: one entry per survey section and water, built
 * from the DNR stocking file by `scripts/build-plant-sites.ts` (rivers) and
 * `scripts/build-lakes.ts` (lakes). The file gives a site name and a section a
 * mile square, never a coordinate, so a marker is only good to about a mile.
 */
export interface PlantSite {
  name: string;
  /** In the plates' map units (`river-maps.json`). None where the site is on no water we draw: it is listed, not marked. */
  p?: [number, number];
  /** Years of the first and last plant on file. */
  first: number;
  last: number;
  /** Species put in here, the most recent first. */
  fish: string[];
}

export interface PlantSites {
  /** Sites planted in this year or later are marked as recent. */
  recentFrom: number;
  sites: PlantSite[];
}

export type MarkedSite = PlantSite & { p: [number, number] };
export const markedSites = (sites: PlantSite[]): MarkedSite[] => sites.filter((s): s is MarkedSite => Boolean(s.p));

export const plantYears = ({ first, last }: Pick<PlantSite, "first" | "last">) => (first === last ? String(first) : `${first} to ${last}`);

/** "Brown trout, Atlantic salmon" as it reads in a list: only the first letter is up, except for a proper name. */
export function fishList(fish: string[]): string {
  return fish.map((f, i) => (i === 0 || /^(Atlantic|Chinook|Arctic|Great)/.test(f) ? f : f.charAt(0).toLowerCase() + f.slice(1))).join(", ");
}

/** The DNR's capitals, set as a name. */
export function siteName(raw: string): string {
  return raw
    .trim()
    .replace(/_/g, ", ")
    .toLowerCase()
    .replace(/(^|[\s\-/(.,&])([a-z])/g, (_, before: string, letter: string) => before + letter.toUpperCase())
    .replace(/\b(Fr|Mdot|Usfs|Dnr|Nb|Sb|Wb|Eb|Us)\b/g, (m) => m.toUpperCase())
    .replace(/\bM[- ]?(\d+)\b/g, "M-$1")
    .replace(/(\s)(Of|The|At|And|To|In|On)(?=\s)/g, (_, space: string, word: string) => space + word.toLowerCase())
    .replace(/\b(?:PAS\b|Pas\b|P\.A\.S\.)/g, "access site")
    .replace(/\.$/, "");
}
