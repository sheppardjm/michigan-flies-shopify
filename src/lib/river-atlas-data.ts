import maps from "@/data/river-maps.json";
import lakeMaps from "@/data/lake-maps.json";
import shores from "@/data/atlas-shores.json";
import places from "@/data/atlas-places.json";
import { REGION_LABELS, lakes, rivers, speciesById, type RegulationType, type Region } from "@/data";
import { REGION_SHORT } from "@/components/wall/river-card";
import type { LakeMap } from "./lake-map";
import { plantYears } from "./plant-sites";
import { encodeRelative, parsePath, unionBox, type Box, type Pt } from "./atlas-geometry";

/** Path data is written on a grid of 1/50 map unit (about 125 m), finer than the 0.03-unit simplification the lines were built with. */
export const ATLAS_GRID = 50;

/**
 * What the statewide river map sends to the browser: every river's line in the
 * shared map frame, and the two things its card shows, fish by month and the
 * gear rules. Built on the server from the typed river records and
 * `river-maps.json`; the page renders it once, so nothing here is fetched on
 * a tap.
 *
 * Months travel as 12-bit masks (bit 0 is January) to keep 140 rivers' worth
 * of fish small.
 */

export interface AtlasFish {
  /** A site species, or on the lake map any fish the DNR planted, by slug. */
  species: string;
  months: number;
  peak: number;
  confidence: "A" | "B" | "C";
}

export interface AtlasRule {
  reach: string;
  tackle: RegulationType;
  allYear: boolean;
  season?: string;
  catchAndRelease: boolean;
  verify: boolean;
}

/** What a lake's card shows in place of fish by month and gear rules. */
export interface AtlasLake {
  /** "About 510 acres, at least 152 ft deep" */
  size: string;
  /** Everything planted, the latest first. */
  plants: { fish: string; years: string; recent: boolean }[];
  launches: number;
}

/** One water on the map: a river, or on the lake map a lake. */
export interface AtlasRiver {
  id: string;
  name: string;
  region: Region;
  locale: string;
  basis: "researched" | "dnr-records";
  /** Path data on the ATLAS_GRID, drawn inside scale(1 / ATLAS_GRID); empty for the two streams drawn as a dot only. */
  d: string;
  /** The page's own reach or plant site, the dot on every plate. */
  dot: Pt;
  box: Box;
  fish: AtlasFish[];
  rules: AtlasRule[];
  lake?: AtlasLake;
}

export interface AtlasTown {
  name: string;
  p: Pt;
  pop: number;
}

export interface AtlasCounty {
  name: string;
  /** Points inside the county its name may be set at, the roomiest first. */
  at: Pt[];
}

export interface AtlasLabel {
  name: string;
  at: Pt;
  rotate?: number;
  /** Bays: named only once the reader has zoomed in. */
  minor?: boolean;
}

export interface AtlasData {
  water: "rivers" | "lakes";
  /** Set when the waters' own paths are on a finer grid than the state's: a pond is a few hundred meters across. */
  shapeGrid?: number;
  /** On the lake map, the first year of the plants its fish buttons show. */
  recentFrom?: number;
  /** Path data is on a grid of 1/grid map units. */
  grid: number;
  width: number;
  height: number;
  kmPerUnit: number;
  /** On the ATLAS_GRID, like the river lines. */
  outline: string;
  /**
   * The land across the water, so the lakes can be painted as lakes: the
   * neighboring states and provinces as one path, and Isle Royale (Michigan,
   * left off the river plates), both on the ATLAS_GRID. Land is kept inside
   * `clip` (map units); the map fades it into the paper before that edge.
   * `channels` are the St. Marys, St. Clair and Detroit rivers as water, to be
   * drawn over the land even-odd (their holes are islands).
   */
  shores: { clip: Box; land: string; isleRoyale: string; channels: string };
  /** All of Michigan, Isle Royale included: the whole-state view. */
  stateBox: Box;
  lakeLabels: AtlasLabel[];
  landLabels: AtlasLabel[];
  rivers: AtlasRiver[];
  /** Every Michigan city, village and census-designated place, largest first. */
  towns: AtlasTown[];
  /** The lines between counties, on the ATLAS_GRID, and the names to set once a reader has zoomed in. */
  counties: { lines: string; names: AtlasCounty[] };
  /** Union of each region's river boxes, for the zoom-to-region buttons. */
  regionBoxes: Record<Region, Box>;
  regionLabels: Record<Region, string>;
  regionShort: Record<Region, string>;
  speciesNames: Record<string, string>;
  /** Every fish on at least one river, in the site's species order, for the filter. */
  speciesOrder: string[];
  /** When the DNR regulation-type layer the generated streams' rules came from was last edited, written out ("May 2, 2026"). */
  regulationLayerEdited: string | null;
  source: string;
}

type RiverShape = { d: string; dot: Pt; box: Box };
const SHAPES = maps.rivers as unknown as Record<string, RiverShape>;

const mask = (months: number[]) => months.reduce((m, month) => m | (1 << (month - 1)), 0);

/** Lake shores are written on a grid of 1/400 map unit, about 16 m. */
const LAKE_GRID = 400;

/** The same map with the lakes on it. A fish counts for the filter if the state planted it since `recentFrom`; the card lists the rest too. */
export function buildLakeAtlasData(): AtlasData {
  const recentFrom = lakeMaps.recentFrom;
  const shapes = lakeMaps.lakes as unknown as Record<string, LakeMap>;
  const names: Record<string, string> = {};
  const slug = (fish: string) => fish.toLowerCase().replace(/[^a-z]+/g, "-");
  const count = new Map<string, number>();
  const list = lakes.flatMap((l): AtlasRiver[] => {
    const shape = shapes[l.id];
    if (!shape) return [];
    const plants = l.plantings
      .filter((p) => Object.keys(p.byYear).length)
      .map((p) => {
        const years = Object.keys(p.byYear).map(Number);
        return { fish: p.species, first: Math.min(...years), last: Math.max(...years) };
      })
      .sort((a, b) => b.last - a.last || a.fish.localeCompare(b.fish));
    const recent = plants.filter((p) => p.last >= recentFrom);
    for (const { fish } of recent) {
      names[slug(fish)] = fish;
      count.set(slug(fish), (count.get(slug(fish)) ?? 0) + 1);
    }
    return [
      {
        id: l.id,
        name: l.name,
        region: l.region,
        locale: l.locale,
        basis: l.basis,
        d: encodeRelative(parsePath(shape.d), LAKE_GRID, true),
        dot: shape.label,
        box: shape.box,
        fish: recent.map((p) => ({ species: slug(p.fish), months: 0xfff, peak: 0, confidence: "A" as const })),
        rules: [],
        lake: {
          size: [l.acres ? `About ${new Intl.NumberFormat("en-US").format(l.acres)} acres` : null, l.maxDepthFt ? `${l.depthIsFloor ? "at least " : ""}${l.maxDepthFt} ft deep` : null].filter(Boolean).join(", "),
          plants: plants.map((p) => ({ fish: p.fish, years: plantYears(p), recent: p.last >= recentFrom })),
          launches: shape.launches.length,
        },
      },
    ];
  });
  const trout = (id: string) => /trout|salmon|splake|grayling/.test(id);
  return {
    ...stateData(list),
    water: "lakes",
    shapeGrid: LAKE_GRID,
    recentFrom,
    speciesNames: names,
    // Trout and salmon first, the most widely planted first.
    speciesOrder: [...count.keys()].sort((a, b) => Number(trout(b)) - Number(trout(a)) || count.get(b)! - count.get(a)! || a.localeCompare(b)),
    regulationLayerEdited: null,
  };
}

export function buildAtlasData(regulationLayerEdited: string | null): AtlasData {
  const list: AtlasRiver[] = [];
  for (const r of rivers) {
    const shape = SHAPES[r.id];
    if (!shape) continue;
    list.push({
      id: r.id,
      name: r.name,
      region: r.region,
      locale: r.locale,
      basis: r.basis,
      d: shape.d ? encodeRelative(parsePath(shape.d), ATLAS_GRID) : "",
      dot: shape.dot,
      box: shape.box,
      fish: r.species.map((s) => ({ species: s.speciesId, months: mask(s.months), peak: mask(s.peakMonths), confidence: s.confidence })),
      rules: r.sections.map((s) => ({
        reach: s.name,
        tackle: s.regulation,
        allYear: s.openAllYear,
        ...(s.season ? { season: s.season } : {}),
        catchAndRelease: s.catchAndRelease,
        verify: s.needsVerification,
      })),
    });
  }

  const speciesNames: Record<string, string> = {};
  for (const [id, s] of speciesById) speciesNames[id] = s.name;
  const present = new Set(list.flatMap((r) => r.fish.map((f) => f.species)));
  return { ...stateData(list), water: "rivers", speciesNames, speciesOrder: [...speciesById.keys()].filter((id) => present.has(id)), regulationLayerEdited };
}

/** Michigan, its neighbors, towns and counties, and the waters given: what both maps share. */
function stateData(list: AtlasRiver[]): Omit<AtlasData, "water" | "speciesNames" | "speciesOrder" | "regulationLayerEdited"> {
  const regionBoxes = {} as Record<Region, Box>;
  for (const region of Object.keys(REGION_LABELS) as Region[]) {
    const box = unionBox(list.filter((r) => r.region === region).map((r) => r.box));
    if (box) regionBoxes[region] = box;
  }

  return {
    grid: ATLAS_GRID,
    width: maps.width,
    height: maps.height,
    kmPerUnit: maps.kmPerUnit,
    outline: encodeRelative(parsePath(maps.outline), ATLAS_GRID, true),
    shores: {
      clip: shores.clip as Box,
      land: encodeRelative(parsePath(shores.land.map((l) => l.d).join("")), ATLAS_GRID, true),
      isleRoyale: encodeRelative(parsePath(shores.isleRoyale), ATLAS_GRID, true),
      channels: encodeRelative(parsePath(shores.channels), ATLAS_GRID, true),
    },
    stateBox: unionBox([[0, 0, maps.width, maps.height], shores.isleBox as Box])!,
    lakeLabels: shores.labels.lakes as AtlasLabel[],
    landLabels: shores.labels.lands as AtlasLabel[],
    rivers: list,
    // Every census place in the state, largest first, so no part of the map is without a name.
    towns: places.towns as AtlasTown[],
    counties: { lines: encodeRelative(parsePath(places.counties.lines), ATLAS_GRID), names: places.counties.names as AtlasCounty[] },
    regionBoxes,
    regionLabels: REGION_LABELS,
    regionShort: REGION_SHORT,
    source: `${maps.source} ${shores.source} ${places.source}`,
  };
}

/** An ISO date written out ("May 2, 2026"). */
export function formatIsoDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}
