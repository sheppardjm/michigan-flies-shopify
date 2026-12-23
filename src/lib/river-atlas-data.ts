import maps from "@/data/river-maps.json";
import shores from "@/data/atlas-shores.json";
import places from "@/data/atlas-places.json";
import { REGION_LABELS, rivers, speciesById, type RegulationType, type Region, type SpeciesId } from "@/data";
import { REGION_SHORT } from "@/components/wall/river-card";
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
  species: SpeciesId;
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
  speciesNames: Record<SpeciesId, string>;
  /** Every fish on at least one river, in the site's species order, for the filter. */
  speciesOrder: SpeciesId[];
  /** When the DNR regulation-type layer the generated streams' rules came from was last edited, written out ("May 2, 2026"). */
  regulationLayerEdited: string | null;
  source: string;
}

type RiverShape = { d: string; dot: Pt; box: Box };
const SHAPES = maps.rivers as unknown as Record<string, RiverShape>;

const mask = (months: number[]) => months.reduce((m, month) => m | (1 << (month - 1)), 0);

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

  const regionBoxes = {} as Record<Region, Box>;
  for (const region of Object.keys(REGION_LABELS) as Region[]) {
    const box = unionBox(list.filter((r) => r.region === region).map((r) => r.box));
    if (box) regionBoxes[region] = box;
  }

  const speciesNames = {} as Record<SpeciesId, string>;
  for (const [id, s] of speciesById) speciesNames[id] = s.name;
  const present = new Set(list.flatMap((r) => r.fish.map((f) => f.species)));
  const speciesOrder = [...speciesById.keys()].filter((id) => present.has(id));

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
    speciesNames,
    speciesOrder,
    regulationLayerEdited,
    source: `${maps.source} ${shores.source} ${places.source}`,
  };
}

/** An ISO date written out ("May 2, 2026"). */
export function formatIsoDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}
