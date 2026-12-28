/**
 * Build a river record for every stream the Michigan DNR plants with trout
 * that has no hand-written record in src/data/rivers.ts.
 *
 *   pnpm build-stocked-streams
 *   pnpm fetch-stocking                      # then refresh the stocking snapshot
 *   pnpm exec tsx scripts/build-river-maps.ts <new ids>
 *
 * A stream qualifies when the DNR Fish Stocking Database holds a State Plant
 * of brown, rainbow or brook trout in it within the last five seasons, the
 * same window `fetch-stocking.ts` keeps raw events for. Plants made by
 * private parties under permit do not count. Waters already mapped by hand
 * in `stocking-waters.ts` are left to their hand-written records.
 *
 * Everything in a generated record is read from an agency dataset or is a
 * rule written down here:
 *
 *   plants, species, sites   DNR Fish Stocking Database (FishStockReport table)
 *   site coordinates         DNR Public Land Survey sections (the town, range
 *                            and section on each plant), moved onto the named
 *                            stream in the DNR Reference Hydro lines
 *   region                   DNR Fishing Report Zones
 *   regulation type, season  DNR Trout and Salmon Inland Stream Regulation Types
 *   river class              DNR Fisheries River Classification (valley segments)
 *   basin, subbasin          USGS Watershed Boundary Dataset
 *   nearest town             Census Bureau TIGERweb places
 *   gauges                   USGS site catalog (same name, same subbasin)
 *
 * Rules, not data (each is an inference and is labeled as one on the page):
 *   hatch offset             latitude bands fitted to the hand-written rivers
 *   thermal class            mapped from the DNR river class
 *   run months               the months most hand-written rivers of the same
 *                            region and basin list for that fish
 *
 * Set STOCKED_CACHE to a directory to cache HTTP responses while developing.
 * Writes src/data/stocked-streams.json; commit the result.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { z } from "zod";
import { researchedRivers } from "../src/data/rivers";
import type { River, RiverSection, RiverSpecies, SpeciesId, UsgsGauge } from "../src/data/schema";
import { HAND_STOCKING_WATERS, type DnrWater } from "../src/data/stocking-waters";

const OUT = "src/data/stocked-streams.json";
const YEAR = new Date().getUTCFullYear();
const RECENT_FROM = YEAR - 4;
/** A plant of one of these, by the state, puts a stream on the list. */
const TROUT = ["Brown trout", "Rainbow trout", "Brook trout"];
const UA = "michiganflies.com stocked-stream build";

const DNR = "https://services3.arcgis.com/Jdnp1TjADvSDxMAX/arcgis/rest/services";
const URLS = {
  stocking: "https://utility.arcgis.com/usrsvcs/servers/fc7739be5f5247e7bf7f2c6bc9471140/rest/services/DNR/FishStockingReportGISAGO/MapServer/0",
  plss: `${DNR}/DNRPublicLandSurveySystemOPENDATA/FeatureServer/1`,
  hydro: `${DNR}/DNRHydrologyOPENDATA/FeatureServer/2`,
  regs: `${DNR}/DNRFisheriesTroutRegsOPENDATA/FeatureServer/0`,
  classification: `${DNR}/DNRFisheriesDataOPENDATA/FeatureServer/3`,
  zones: `${DNR}/DNRFisheriesDataOPENDATA/FeatureServer/10`,
  wbd: "https://hydro.nationalmap.gov/arcgis/rest/services/wbd/MapServer/4",
  places: "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Places_CouSub_ConCity_SubMCD/MapServer",
  usgsSites: "https://waterservices.usgs.gov/nwis/site/",
};

/* ------------------------------------------------------------------ */
/* Hand decisions                                                      */
/* ------------------------------------------------------------------ */

interface Override {
  /** Show this DNR water on another water's page (same stream under two ids, or an unnamed tributary). */
  mergeInto?: number;
  id?: string;
  name?: string;
  system?: string;
  /** What the DNR hydro and regulation layers call it, when that differs from the stocking database. */
  mapNames?: string[];
  /** Leave the water out, with the reason. */
  skip?: string;
}

const OVERRIDES: Record<number, Override> = {
  // The DNR keeps the Indian River under two ids; "(Above Indian Lake)" holds nearly all the plants.
  6135: { mergeInto: 10752 },
  10752: { name: "Indian River", id: "indian-river" },
  // An unnamed tributary planted at one road crossing: shown with the creek it feeds.
  6010: { mergeInto: 10690 },
  // Upstream reaches of rivers whose lower reaches have hand-written records, named for where the plants go in.
  9820: { name: "Grand River (Lansing and Lyons)", id: "grand-lansing-lyons", system: "Grand" },
  8298: { name: "Muskegon River (Big Rapids and Paris)", id: "muskegon-big-rapids", system: "Muskegon" },
  // The Hillsdale County river that drains to the Maumee and Lake Erie, not the one at Berrien Springs.
  9596: {
    name: "St. Joseph River (Maumee)",
    id: "st-joseph-maumee",
    system: "St. Joseph (Maumee)",
    mapNames: ["St Joseph Of Maumee River", "Saint Joseph River", "East Branch Saint Joseph River", "St Joseph River"],
  },
  6490: { name: "Tyler Creek (Bear Creek)", id: "tyler-creek", mapNames: ["Tyler Creek", "Bear Creek"] },
  // The stocking database's "Nottawa River" is Nottawa Creek on the DNR's own maps and in the USGS names.
  9020: { name: "Nottawa Creek (Nottawa River)", id: "nottawa-creek", mapNames: ["Nottawa Creek"] },
  // The Dead River above its storage basin; the maps carry one name for the whole river.
  6007: { mapNames: ["Dead River"] },
  // Two unrelated Cedar Rivers, one in the Upper Peninsula and one feeding the Tittabawassee.
  7124: { name: "Cedar River (Menominee County)", id: "cedar-river-menominee" },
  9436: { name: "North Branch Cedar River (Gladwin County)", id: "north-branch-cedar-river-gladwin" },
  // The creek that joins the Dowagiac River, which has a hand-written record.
  6639: { system: "Dowagiac" },
};

/** Stream names the word test below would read as lakes. */
const FORCE_STREAM = new Set(["Indian River (Above Indian Lake)", "Thunder Bay River", "Lake Creek", "Pratt Lake Creek", "St Joseph of the Maumee"]);
const STREAM_WORD = /\b(river|creek|brook|branch|drain|run|stream|fork|outlet|channel|ditch|rapids)\b/i;
const STILL_WORD = /\b(lakes?|ponds?|reservoir|impoundment|flooding|pit|basin|bay|harbor|quarry|flowage|backwater|hydro|dam)\b/i;
const isStreamName = (name: string) => FORCE_STREAM.has(name) || (STREAM_WORD.test(name) && !STILL_WORD.test(name));

/** DNR rainbow strains that are steelhead lines; mirrors `isSteelheadStrain` in src/lib/stocking.ts. */
const STEELHEAD_STRAINS = ["michigan", "skamania", "chambers creek", "little manistee", "ganaraska"];
const isSteelhead = (strain: string | null) => strain !== null && STEELHEAD_STRAINS.some((s) => strain.toLowerCase().includes(s));

function siteSpecies(species: string, strain: string | null): SpeciesId | null {
  if (species === "Brown trout") return "brown-trout";
  if (species === "Brook trout") return "brook-trout";
  if (species === "Rainbow trout") return isSteelhead(strain) ? "steelhead" : "rainbow-trout";
  if (species === "Chinook salmon") return "chinook";
  if (species === "Coho salmon") return "coho";
  if (species === "Atlantic salmon") return "atlantic-salmon";
  // Lake trout and splake are left out: most are planted at a river mouth for the big lake. dnr-additions.ts lists them where one was caught.
  return null;
}
const RESIDENT: SpeciesId[] = ["brown-trout", "brook-trout", "rainbow-trout"];
const SPECIES_ORDER: SpeciesId[] = ["brown-trout", "rainbow-trout", "brook-trout", "steelhead", "chinook", "coho", "atlantic-salmon", "pink-salmon", "lake-trout", "splake"];
const SPECIES_WORDS: Record<SpeciesId, string> = {
  "brown-trout": "brown trout",
  "brook-trout": "brook trout",
  "rainbow-trout": "rainbow trout",
  steelhead: "steelhead",
  chinook: "Chinook salmon",
  coho: "coho salmon",
  "atlantic-salmon": "Atlantic salmon",
  "pink-salmon": "pink salmon",
  "lake-trout": "lake trout",
  splake: "splake",
};

/**
 * Days to shift the northern-LP hatch baseline, by latitude band in the Lower
 * Peninsula and by longitude in the Upper. Fitted to the offsets the
 * hand-written rivers carry (Dowagiac -14 at 41.95, Rogue -10 at 43.15, Pere
 * Marquette -8 at 43.95, Au Sable 0 at 44.67, Pigeon +10 at 45.2, Two Hearted
 * +18, Escanaba +21). An inference; no chart was read for these streams.
 */
function offsetFor(lat: number, lon: number, region: River["region"]): number {
  if (region === "upper-peninsula") return lon > -86.4 ? 18 : 21;
  if (lat < 42.8) return -14;
  if (lat < 43.3) return -12;
  if (lat < 43.8) return -10;
  if (lat < 44.1) return -8;
  if (lat < 44.9) return 0;
  return 10;
}

/**
 * The site's thermal class from the DNR river class. Cold classes are held
 * cold through July by groundwater; warm classes follow air temperature. An
 * inference, and the page shows the DNR class itself rather than this.
 */
function thermalFor(riverType: string | null): River["thermalClass"] {
  if (!riverType) return "mixed";
  if (/^cold transitional/i.test(riverType)) return "mixed";
  if (/^cold/i.test(riverType)) return "groundwater";
  if (/^warm transitional/i.test(riverType)) return "mixed";
  return "runoff";
}

const ZONE_REGION: Record<string, River["region"]> = {
  "Upper Peninsula": "upper-peninsula",
  "North East Lower Peninsula": "northeast-lp",
  "North West Lower Peninsula": "northwest-lp",
  "South West Lower Peninsula": "southwest-lp",
  "South East Lower Peninsula": "southeast-lp",
};
const REGION_WORDS: Record<River["region"], string> = {
  "southeast-lp": "southeast Lower Peninsula",
  "southwest-lp": "southwest Lower Peninsula",
  "northeast-lp": "northeast Lower Peninsula",
  "northwest-lp": "northwest Lower Peninsula",
  "upper-peninsula": "Upper Peninsula",
};

/**
 * USGS hydrologic subregion (first four digits of the subbasin code) to the
 * Great Lake it drains to. 0420 is the St. Marys and the Carp-Pine of the
 * eastern Upper Peninsula; 0418, 0419, 0424 and 0426 are the lakes themselves,
 * which a river-mouth plant site can fall in. main() checks this table against
 * the basin on every hand-written river before it is used.
 */
function basinFor(huc8: string): River["basin"] {
  const h = huc8.slice(0, 4);
  if (h === "0401" || h === "0402" || h === "0418") return "lake-superior";
  if ((h >= "0403" && h <= "0406") || h === "0419") return "lake-michigan";
  if (h === "0407" || h === "0408" || h === "0420" || h === "0424") return "lake-huron";
  if (h === "0409" || h === "0410" || h === "0426") return "lake-erie-st-clair";
  throw new Error(`Subbasin ${huc8} is outside the Great Lakes subregions this site knows`);
}

/* ------------------------------------------------------------------ */
/* HTTP                                                                */
/* ------------------------------------------------------------------ */

const CACHE = process.env.STOCKED_CACHE;
if (CACHE) mkdirSync(CACHE, { recursive: true });
let live = 0;
const waiting: (() => void)[] = [];
async function slot<T>(fn: () => Promise<T>): Promise<T> {
  if (live >= 6) await new Promise<void>((r) => waiting.push(r));
  live++;
  try {
    return await fn();
  } finally {
    live--;
    waiting.shift()?.();
  }
}

async function getText(url: string, params: Record<string, string>): Promise<string> {
  const full = `${url}?${new URLSearchParams(params)}`;
  const file = CACHE ? `${CACHE}/${createHash("sha1").update(full).digest("hex")}.txt` : null;
  if (file && existsSync(file)) return readFileSync(file, "utf8");
  let last: unknown;
  // The USGS hydrography server answers 504 in bursts; six patient tries ride one out.
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const text = await slot(async () => {
        const res = await fetch(full, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(90_000) });
        if (!res.ok) throw new Error(`${res.status} from ${url}`);
        return res.text();
      });
      if (text.startsWith("{") && /"error"\s*:\s*\{/.test(text.slice(0, 200))) throw new Error(`Service error from ${url}: ${text.slice(0, 300)}`);
      if (file) writeFileSync(file, text);
      return text;
    } catch (e) {
      last = e;
      await new Promise((r) => setTimeout(r, 4000 * (attempt + 1)));
    }
  }
  throw last;
}

interface Feature<A> {
  attributes: A;
  geometry?: { paths?: Pt[][]; rings?: Pt[][]; x?: number; y?: number };
  centroid?: { x: number; y: number };
}
async function arc<A>(layer: string, params: Record<string, string>): Promise<Feature<A>[]> {
  const out: Feature<A>[] = [];
  for (let offset = 0; ; ) {
    const json = JSON.parse(await getText(`${layer}/query`, { f: "json", outSR: "4326", ...params, resultOffset: String(offset) })) as {
      features?: Feature<A>[];
      exceededTransferLimit?: boolean;
    };
    const page = json.features ?? [];
    out.push(...page);
    if (!json.exceededTransferLimit || !page.length) break;
    offset += page.length;
  }
  return out;
}

async function pool<T, R>(items: T[], fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i], i);
      }
    }),
  );
  return out;
}

/* ------------------------------------------------------------------ */
/* Geometry                                                            */
/* ------------------------------------------------------------------ */

type Pt = [number, number]; // lon, lat

function km(a: Pt, b: Pt): number {
  const rad = Math.PI / 180;
  const x = (b[0] - a[0]) * rad * Math.cos(((a[1] + b[1]) / 2) * rad);
  const y = (b[1] - a[1]) * rad;
  return Math.hypot(x, y) * 6371;
}

/** Nearest point on a set of lines to p, working in a local flat projection. */
function nearestOnLines(p: Pt, lines: Pt[][]): { point: Pt; km: number } | null {
  const cos = Math.cos((p[1] * Math.PI) / 180);
  let best: { point: Pt; km: number } | null = null;
  for (const line of lines) {
    for (let i = 0; i + 1 < line.length || (line.length === 1 && i === 0); i++) {
      const a = line[i];
      const b = line[Math.min(i + 1, line.length - 1)];
      const ax = (a[0] - p[0]) * cos;
      const ay = a[1] - p[1];
      const bx = (b[0] - p[0]) * cos;
      const by = b[1] - p[1];
      const dx = bx - ax;
      const dy = by - ay;
      const len = dx * dx + dy * dy;
      const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
      const point: Pt = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
      const d = km(p, point);
      if (!best || d < best.km) best = { point, km: d };
    }
  }
  return best;
}

function inRings(p: Pt, rings: Pt[][]): boolean {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

const round = (n: number, places: number) => Number(n.toFixed(places));

/* ------------------------------------------------------------------ */
/* Words                                                               */
/* ------------------------------------------------------------------ */

const sql = (s: string) => `'${s.replace(/'/g, "''")}'`;
const KEEP_UPPER = /^(MSU|USFS|PAS|BAS|DNR|MDOT|FR|FH|CR|US|CG|NB|SB|EB|WB|II|III|IV)$/;

/** "MSU KELLOGG FOREST" to "MSU Kellogg Forest", "43RD STREET" to "43rd Street", "M-89" kept. */
function titleCase(s: string): string {
  return s
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((w, i, all) => {
      const bare = w.replace(/[^A-Za-z0-9]/g, "");
      if (KEEP_UPPER.test(bare.toUpperCase())) return w.toUpperCase();
      // Kalamazoo County's lettered avenues: "EF AVENUE", "C AVENUE".
      if (/^[A-Z]{1,2}$/i.test(w) && /^AVE(NUE)?\.?$/i.test(all[i + 1] ?? "")) return w.toUpperCase();
      if (w.includes("-") && w.split("-").some((part) => KEEP_UPPER.test(part.toUpperCase()))) {
        return w
          .split("-")
          .map((part) => (KEEP_UPPER.test(part.toUpperCase()) ? part.toUpperCase() : part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()))
          .join("-");
      }
      if (/^\d+(ST|ND|RD|TH)$/i.test(bare)) return w.toLowerCase();
      if (/^[A-Z]{1,2}-\d+$/i.test(w)) return w.toUpperCase();
      return w
        .toLowerCase()
        .replace(/(^|[-/(.])([a-z])/g, (_, lead: string, c: string) => lead + c.toUpperCase())
        .replace(/^Mc([a-z])/, (_, c: string) => `Mc${c.toUpperCase()}`);
    })
    .join(" ");
}

function list(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const count = (n: number, noun: string) => `${n <= 10 ? NUMBER_WORDS[n] : new Intl.NumberFormat("en-US").format(n)} ${noun}${n === 1 ? "" : "s"}`;
const fmtInt = new Intl.NumberFormat("en-US");
function fmtDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}
const countyWords = (counties: string[]) => `${list(counties.map((c) => c.replace(/^Saint /, "St. ")))} ${counties.length > 1 ? "Counties" : "County"}`;
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/\bcounty\b/g, "")
    .replace(/st\./g, "st")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** The stocking database's name as a display name: "East Br Au Gres River" to "East Branch Au Gres River". */
function cleanName(dnr: string): string {
  return dnr
    .replace(/\s*\(.*\)\s*$/, "")
    .replace(/\bBr\b\.?/g, "Branch")
    .replace(/\s+/g, " ")
    .trim();
}

/** Spellings to try in the DNR map layers, uppercased for a case-blind match. */
function mapNames(display: string, dnr: string, extra: string[] = []): string[] {
  const base = [cleanName(display), cleanName(dnr), ...extra];
  const out = new Set<string>();
  for (const n of base) {
    out.add(n);
    out.add(n.replace(/\bSaint\b/g, "St"));
    out.add(n.replace(/\bSt\.?(?=\s)/g, "Saint"));
    out.add(n.replace(/\bBranch\b/g, "Br"));
  }
  return [...out].map((n) => n.toUpperCase());
}

/* ------------------------------------------------------------------ */
/* Stocking records                                                    */
/* ------------------------------------------------------------------ */

interface Plant {
  watersId: number;
  water: string;
  county: string;
  species: string;
  strain: string | null;
  date: string;
  year: number;
  count: number;
  lengthCm: number | null;
  operation: string;
  site: string;
  geoId: string;
}

interface RawRow {
  County_Name: string;
  Water_Body_Name: string;
  waters_id: number;
  SPEC_COMM_Alt: string;
  str_comm: string | null;
  stocking_date: number;
  Number_Fish_Stocked: number | null;
  Average_Length: number | null;
  Operation: string | null;
  sitename: string | null;
  town: string | null;
  range: string | null;
  sec: string | null;
}

async function plants(where: string): Promise<Plant[]> {
  const out: Plant[] = [];
  for (let offset = 0; ; offset += 2000) {
    const json = JSON.parse(
      await getText(`${URLS.stocking}/query`, {
        f: "json",
        where,
        outFields: "County_Name,Water_Body_Name,waters_id,SPEC_COMM_Alt,str_comm,stocking_date,Number_Fish_Stocked,Average_Length,Operation,sitename,town,range,sec",
        orderByFields: "ObjectID ASC",
        resultOffset: String(offset),
        resultRecordCount: "2000",
        returnGeometry: "false",
      }),
    ) as { features?: { attributes: RawRow }[] };
    const page = json.features ?? [];
    for (const { attributes: r } of page) {
      const date = new Date(r.stocking_date).toISOString().slice(0, 10);
      out.push({
        watersId: r.waters_id,
        water: r.Water_Body_Name.trim(),
        county: r.County_Name.trim(),
        species: r.SPEC_COMM_Alt.trim(),
        strain: (r.str_comm ?? "").trim() || null,
        date,
        year: Number(date.slice(0, 4)),
        count: r.Number_Fish_Stocked ?? 0,
        lengthCm: r.Average_Length,
        operation: (r.Operation ?? "").trim(),
        site: (r.sitename ?? "").trim(),
        geoId: `${(r.town ?? "").trim()}${(r.range ?? "").trim()}${(r.sec ?? "").trim()}`,
      });
    }
    if (page.length < 2000) break;
  }
  return out;
}

const qualifies = (p: Plant) => p.operation === "State Plant" && TROUT.includes(p.species) && p.year >= RECENT_FROM;

function coveredByHand(p: Plant): boolean {
  for (const waters of Object.values(HAND_STOCKING_WATERS)) {
    for (const w of waters) {
      if (w.watersId !== p.watersId) continue;
      if (w.counties?.length && !w.counties.includes(p.county)) continue;
      return true;
    }
  }
  return false;
}

/* ------------------------------------------------------------------ */
/* Per-stream assembly                                                 */
/* ------------------------------------------------------------------ */

interface Site {
  name: string;
  county: string;
  geoId: string;
  plants: number;
  last: string;
  section: Pt | null;
  /** On the named stream when the hydro layer has it within reach of the section; else the section centroid. */
  point: Pt | null;
  onStream: boolean;
}

interface Stream {
  primary: number;
  dnrName: string;
  name: string;
  id: string;
  system: string;
  waters: DnrWater[];
  /** Every plant on record for these waters outside the hand-mapped reaches, all species. */
  plants: Plant[];
  counties: string[];
  sites: Site[];
  names: string[];
}

interface RegAttrs {
  DNRName: string | null;
  StreamType: string | null;
  Designated: number | null;
  GearRestriction: string | null;
  FSeasonStart: string | null;
  FSeasonEnd: string | null;
  PSeasonStart: string | null;
  PSeasonEnd: string | null;
  DPL: string | null;
  Tackle: string | null;
  BKT: number | null;
  BNT: number | null;
  RBT: number | null;
  GRFSeasonStart: string | null;
  GRFSeasonEnd: string | null;
  GRDPL: string | null;
  GRTackle: string | null;
  GRSL: string | null;
  GRLocDesc: string | null;
  SpawningClosure: string | null;
}

const REG_FIELDS = "DNRName,StreamType,Designated,GearRestriction,FSeasonStart,FSeasonEnd,PSeasonStart,PSeasonEnd,DPL,Tackle,BKT,BNT,RBT,GRFSeasonStart,GRFSeasonEnd,GRDPL,GRTackle,GRSL,GRLocDesc,SpawningClosure";
const tidy = (s: string | null) => (s ?? "").replace(/[“”]/g, '"').replace(/Artifical/g, "Artificial").replace(/\s+/g, " ").trim();

function regKey(a: RegAttrs): string {
  return [a.StreamType, a.Designated, a.GearRestriction].join("|");
}

function sectionFor(stream: Stream, a: RegAttrs, sites: Site[], whole: boolean): z.input<typeof RiverSection> {
  const gear = tidy(a.GRTackle);
  const tackle = gear || tidy(a.Tackle);
  const regulation: RiverSection["regulation"] = /flies only/i.test(tackle)
    ? "flies-only"
    : /lures only/i.test(gear)
      ? "artificial-lures-only"
      : a.GearRestriction
        ? "gear-restricted"
        : "general";
  const fStart = tidy(a.GRFSeasonStart) || tidy(a.FSeasonStart);
  const fEnd = tidy(a.GRFSeasonEnd) || tidy(a.FSeasonEnd);
  const openAllYear = fStart === "January 1st" && fEnd === "December 31st";
  const type = tidy(a.StreamType);
  const label = a.GearRestriction
    ? `Gear Restricted water ${a.GearRestriction}${type ? `, ${type}` : ""}`
    : type === "Unclassified"
      ? "No regulation Type and not a designated trout stream, so the general inland stream rules apply"
      : /MWB/.test(type)
        ? `Michigan-Wisconsin boundary water (${type})`
        : `${type}${a.Designated ? " designated trout stream" : ", not a designated trout stream"}`;
  const named = sites.filter((x) => x.name !== UNNAMED).map((x) => x.name);
  const parts = [`${label}.`];
  if (!whole) parts.push(named.length ? `Plant sites on this reach: ${list(named)}.` : "The plant site on this reach is recorded without a road or landmark.");
  if (fStart && fEnd && !/fishing guide/i.test(fStart)) parts.push(`Fishing season: ${fStart} to ${fEnd}.`);
  const pStart = tidy(a.PSeasonStart);
  const pEnd = tidy(a.PSeasonEnd);
  if (pStart && pEnd && (pStart !== fStart || pEnd !== fEnd) && !/fishing guide/i.test(pStart)) {
    parts.push(/ for /.test(pStart) ? `Possession opens: ${pStart} Closes: ${pEnd}` : `Possession season: ${pStart} to ${pEnd}.`);
  }
  if (a.BKT || a.BNT || a.RBT) parts.push(`Minimum size: brook trout ${a.BKT} in, brown trout ${a.BNT} in, rainbow trout ${a.RBT} in.`);
  const limit = tidy(a.GRDPL) || tidy(a.DPL);
  if (limit && !/fishing guide/i.test(limit)) parts.push(`Daily limit: ${limit}`);
  if (tackle && !/^Artificial lures and all types of natural bait may be used\.$/.test(tackle) && !/fishing guide/i.test(tackle)) parts.push(`Tackle: ${tackle}${/[.!]$/.test(tackle) ? "" : "."}`);
  if (/fishing guide/i.test(tidy(a.Tackle))) parts.push("Great Lakes connecting water: see the Michigan Fishing Guide.");
  if (tidy(a.GRLocDesc)) parts.push(`Reach: ${tidy(a.GRLocDesc)}${/[.!]$/.test(tidy(a.GRLocDesc)) ? "" : "."}`);
  if (tidy(a.SpawningClosure)) parts.push(tidy(a.SpawningClosure));
  const short = a.GearRestriction ? `Gear Restricted ${a.GearRestriction}` : type === "Unclassified" ? "undesignated" : /MWB/.test(type) ? "boundary water" : a.Designated ? type : `non-designated ${type}`;
  return {
    name: whole ? `${stream.name} at the plant sites` : `${stream.name}, ${short} reach`,
    regulation,
    openAllYear,
    notes: parts.join(" "),
  };
}

/**
 * Run months for a migratory fish, taken from the hand-written rivers nearest
 * in kind: same region and Great Lake first, then the region, then the lake,
 * then the state. A month counts when at least two thirds of those rivers
 * list it, which keeps the summer-run months of the few Skamania rivers off
 * streams planted with winter-run fish. One river alone is copied as it is.
 */
function runMonths(speciesId: SpeciesId, region: River["region"], basin: River["basin"]): { months: number[]; peakMonths: number[]; from: string } | null {
  const lake = basin === "lake-erie-st-clair" ? "Lake Erie and Lake St. Clair" : `Lake ${cap(basin.replace("lake-", ""))}`;
  // Each pool is described so that "river" or "rivers" can follow the first part.
  const pools: [[string, string], River[]][] = [
    [[REGION_WORDS[region], ` on ${lake}`], researchedRivers.filter((r) => r.region === region && r.basin === basin)],
    [[REGION_WORDS[region], ""], researchedRivers.filter((r) => r.region === region)],
    [["", ` on ${lake}`], researchedRivers.filter((r) => r.basin === basin)],
    [["Michigan", ""], researchedRivers],
  ];
  for (const [from, pool] of pools) {
    const having = pool.filter((r) => r.species.some((s) => s.speciesId === speciesId));
    if (!having.length) continue;
    const entries = having.map((r) => r.species.find((s) => s.speciesId === speciesId)!);
    const pick = (get: (e: RiverSpecies) => number[]) => Array.from({ length: 12 }, (_, i) => i + 1).filter((m) => entries.filter((e) => get(e).includes(m)).length * 3 >= entries.length * 2);
    const months = pick((e) => e.months);
    if (!months.length) continue;
    return {
      months,
      peakMonths: pick((e) => e.peakMonths),
      from:
        having.length === 1
          ? `they are copied from the ${having[0].name}, the only profiled ${`${from[0]} river`.trim()}${from[1]} that holds this fish`
          : `they are the months listed by ${having.length === 2 ? "both" : `at least two thirds of the ${NUMBER_WORDS[having.length] ?? having.length}`} profiled ${`${from[0]} rivers`.trim()}${from[1]} that hold this fish`,
    };
  }
  return null;
}

async function main() {
  /* 1. Which waters qualify. */
  const recentTrout = (await plants(`SPEC_COMM_Alt IN (${TROUT.map((t) => sql(t.padEnd(24))).join(",")}) AND stocking_date >= TIMESTAMP '${RECENT_FROM}-01-01 00:00:00'`)).filter(qualifies);
  const candidateIds = [...new Set(recentTrout.filter((p) => isStreamName(p.water) && !coveredByHand(p)).map((p) => p.watersId))];
  const stillWaters = new Set(recentTrout.filter((p) => !isStreamName(p.water)).map((p) => p.water));
  console.log(`${recentTrout.length} state trout plants since ${RECENT_FROM}; ${candidateIds.length} stream waters without a hand-written record; ${stillWaters.size} lakes and ponds set aside`);

  /* 2. Their whole record, all species. */
  const all: Plant[] = [];
  for (let i = 0; i < candidateIds.length; i += 40) all.push(...(await plants(`waters_id IN (${candidateIds.slice(i, i + 40).join(",")})`)));
  const byWater = new Map<number, Plant[]>();
  for (const p of all) if (!coveredByHand(p)) byWater.set(p.watersId, [...(byWater.get(p.watersId) ?? []), p]);

  /* 3. Group waters into pages. */
  const groups = new Map<number, number[]>();
  for (const id of candidateIds) {
    const o = OVERRIDES[id];
    if (o?.skip) {
      console.log(`skip ${id}: ${o.skip}`);
      continue;
    }
    const primary = o?.mergeInto ?? id;
    groups.set(primary, [...(groups.get(primary) ?? []), id]);
  }
  const handNames = new Set(Object.values(HAND_STOCKING_WATERS).flat().map((w) => cleanName(w.name).toLowerCase()));
  const drafts = [...groups.entries()].map(([primary, ids]) => {
    const rows = ids.flatMap((id) => byWater.get(id) ?? []);
    const primaryRows = byWater.get(primary) ?? rows;
    const dnrName = mode(primaryRows.filter((p) => p.year >= RECENT_FROM).map((p) => p.water)) ?? mode(primaryRows.map((p) => p.water))!;
    const q = rows.filter(qualifies);
    const counties = rank(q.map((p) => p.county));
    return { primary, ids, rows, dnrName, counties };
  });
  const cleanCount = new Map<string, number>();
  for (const d of drafts) cleanCount.set(cleanName(d.dnrName).toLowerCase(), (cleanCount.get(cleanName(d.dnrName).toLowerCase()) ?? 0) + 1);

  const streams: Stream[] = drafts.map((d) => {
    const o = OVERRIDES[d.primary] ?? {};
    const clean = cleanName(d.dnrName);
    const clash = (cleanCount.get(clean.toLowerCase()) ?? 0) > 1 || handNames.has(clean.toLowerCase());
    const own = d.dnrName.match(/\(([^)]+)\)\s*$/)?.[1];
    const name = o.name ?? (clash ? `${clean} (${own && !/above|below/i.test(own) ? own : `${d.counties[0].replace(/^Saint /, "St. ")} County`})` : clean);
    const waters: DnrWater[] = d.ids.map((id) => {
      const rows = byWater.get(id) ?? [];
      const split = Object.values(HAND_STOCKING_WATERS).flat().some((w) => w.watersId === id);
      return { watersId: id, name: mode(rows.map((p) => p.water))!, ...(split ? { counties: [...new Set(rows.map((p) => p.county))].sort() } : {}) };
    });
    return {
      primary: d.primary,
      dnrName: d.dnrName,
      name,
      id: o.id ?? slug(name),
      system: o.system ?? "",
      waters,
      plants: d.rows,
      counties: d.counties,
      sites: [],
      names: mapNames(name, d.dnrName, o.mapNames),
    };
  });
  const ids = new Set(researchedRivers.map((r) => r.id));
  for (const s of streams) {
    if (ids.has(s.id)) throw new Error(`Id ${s.id} (${s.dnrName}, water ${s.primary}) is taken; give it an id in OVERRIDES`);
    ids.add(s.id);
  }

  /* 4. Plant sites, from the survey section on each plant. */
  const sectionIds = [...new Set(streams.flatMap((s) => s.plants.filter(qualifies).map((p) => p.geoId)))];
  const sections = new Map<string, Pt>();
  for (let i = 0; i < sectionIds.length; i += 60) {
    const rows = await arc<{ GeoID: string }>(URLS.plss, { where: `GeoID IN (${sectionIds.slice(i, i + 60).map(sql).join(",")})`, outFields: "GeoID", returnGeometry: "false", returnCentroid: "true" });
    for (const f of rows) if (f.centroid) sections.set(f.attributes.GeoID, [f.centroid.x, f.centroid.y]);
  }
  for (const s of streams) {
    const bySite = new Map<string, Plant[]>();
    for (const p of s.plants.filter(qualifies)) bySite.set(`${p.site}|${p.geoId}`, [...(bySite.get(`${p.site}|${p.geoId}`) ?? []), p]);
    s.sites = [...bySite.values()]
      .map((ps) => ({
        name: siteName(ps[0].site, s),
        county: ps[0].county,
        geoId: ps[0].geoId,
        plants: ps.length,
        last: ps.map((p) => p.date).sort().at(-1)!,
        section: sections.get(ps[0].geoId) ?? null,
        point: sections.get(ps[0].geoId) ?? null,
        onStream: false,
      }))
      .sort((a, b) => b.plants - a.plants || a.name.localeCompare(b.name));
    if (!s.sites.some((x) => x.section)) throw new Error(`No survey section found for any plant site on ${s.name}`);
  }

  /* 5. Reference layers fetched once. */
  const zones = (await arc<{ FishingReportArea: string }>(URLS.zones, { where: "1=1", outFields: "FishingReportArea", maxAllowableOffset: "0.002" })).map((f) => ({
    region: ZONE_REGION[f.attributes.FishingReportArea],
    rings: f.geometry?.rings ?? [],
  }));
  // Every subbasin that touches Michigan, in one request: the USGS server times out under many small ones.
  const subbasins = (await arc<{ huc8: string; name: string }>(URLS.wbd, { where: "states LIKE '%MI%'", outFields: "huc8,name", maxAllowableOffset: "0.003", geometryPrecision: "4" })).map((f) => ({
    huc8: f.attributes.huc8,
    name: f.attributes.name,
    rings: f.geometry?.rings ?? [],
  }));
  // A river-mouth site can land in the lake's own unit, or in the sliver the simplified outlines leave
  // along the shore; either way the river's subbasin is the nearest land unit.
  const isLake = (huc8: string) => ["0418", "0419", "0424", "0426"].includes(huc8.slice(0, 4));
  const subbasinAt = (p: Pt) => {
    const land = subbasins.filter((b) => !isLake(b.huc8));
    const inside = land.find((b) => inRings(p, b.rings));
    if (inside) return inside;
    const near = land.map((b) => ({ b, km: nearestOnLines(p, b.rings)?.km ?? Infinity })).sort((a, b) => a.km - b.km)[0];
    if (near && near.km <= 5) return near.b;
    return subbasins.find((b) => inRings(p, b.rings));
  };
  const basinMismatch = researchedRivers.flatMap((r) => {
    const b = subbasinAt([r.centroid.lon, r.centroid.lat]);
    return b && basinFor(b.huc8) !== r.basin ? [`${r.id} is ${r.basin} by hand, ${basinFor(b.huc8)} by subbasin ${b.huc8} ${b.name}`] : [];
  });
  if (basinMismatch.length) throw new Error(`Subbasin-to-basin table disagrees with hand-written rivers:\n${basinMismatch.join("\n")}`);
  const regsMeta = JSON.parse(await getText(URLS.regs, { f: "json" })) as { editingInfo?: { dataLastEditDate?: number } };
  const regsEdited = regsMeta.editingInfo?.dataLastEditDate ? new Date(regsMeta.editingInfo.dataLastEditDate).toISOString().slice(0, 10) : null;
  const gaugeCatalog = parseGauges(
    await getText(URLS.usgsSites, { format: "rdb", stateCd: "mi", siteType: "ST", siteStatus: "active", hasDataTypeCd: "iv", parameterCd: "00060,00010", seriesCatalogOutput: "true", outputDataTypeCd: "iv" }),
  );

  /* 6. Each stream. */
  const problems: string[] = [];
  const built = await pool(streams, async (s) => {
    const pts = s.sites.filter((x) => x.section).map((x) => x.section!);
    const pad = 0.05;
    const box = [Math.min(...pts.map((p) => p[0])) - pad * 1.4, Math.min(...pts.map((p) => p[1])) - pad, Math.max(...pts.map((p) => p[0])) + pad * 1.4, Math.max(...pts.map((p) => p[1])) + pad];
    const envelope = { geometry: box.join(","), geometryType: "esriGeometryEnvelope", inSR: "4326" };
    const nameList = s.names.map(sql).join(",");

    // The stream itself, to move each site off its section centroid and onto the water. The hydro
    // layer misses some names the regulation layer carries, and the other way round, so use both.
    const hydro = await arc<{ Name: string }>(URLS.hydro, { where: `UPPER(Name) IN (${nameList})`, outFields: "Name", ...envelope });
    const regs = await arc<RegAttrs>(URLS.regs, { where: `isActive = 1 AND UPPER(DNRName) IN (${nameList})`, outFields: REG_FIELDS, ...envelope });
    const lines = [...hydro, ...regs].flatMap((f) => f.geometry?.paths ?? []);
    for (const site of s.sites) {
      if (!site.section) continue;
      const hit = nearestOnLines(site.section, lines);
      // A section is a mile square, so its centroid is under 1.2 km from any stream that crosses it.
      if (hit && hit.km <= 2) {
        site.point = [round(hit.point[0], 5), round(hit.point[1], 5)];
        site.onStream = true;
      }
    }
    const located = s.sites.filter((x) => x.point);
    if (!located.some((x) => x.onStream)) problems.push(`${s.id}: no hydro line named ${s.names[0]} near the plant sites; using section centroids`);

    // Centroid: the plant site nearest all the others, weighted by plants.
    const anchors = located.some((x) => x.onStream) ? located.filter((x) => x.onStream) : located;
    const center = anchors.reduce((best, a) => {
      const cost = (x: Site) => anchors.reduce((sum, b) => sum + km(x.point!, b.point!) * b.plants, 0);
      return cost(a) < cost(best) ? a : best;
    }).point!;

    // Zones are drawn to the shore, so a site on a river-mouth dock takes the nearest one.
    const nearZone = zones.map((z) => ({ z, km: nearestOnLines(center, z.rings)?.km ?? Infinity })).sort((a, b) => a.km - b.km)[0];
    const region = zones.find((z) => inRings(center, z.rings))?.region ?? (nearZone.km <= 5 ? nearZone.z.region : undefined);
    if (!region) throw new Error(`${s.id}: centroid ${center} is in no DNR fishing report zone`);

    const sub = subbasinAt(center);
    if (!sub) throw new Error(`${s.id}: no USGS subbasin at ${center}`);
    const huc = { attributes: { huc8: sub.huc8, name: sub.name } };
    const basin = basinFor(huc.attributes.huc8);

    // River class: the valley segment that runs through the centroid. The layer names most segments
    // for the stream they follow, which catches a centroid that sits at the mouth of something bigger.
    const segments = await arc<{ RiverType: string; MUName: string | null }>(URLS.classification, { geometry: center.join(","), geometryType: "esriGeometryPoint", inSR: "4326", distance: "300", units: "esriSRUnit_Meter", outFields: "RiverType,MUName" });
    const segment = segments
      .filter((f) => f.attributes.RiverType && f.attributes.RiverType !== "Coastline")
      .map((f) => ({ type: f.attributes.RiverType, named: (f.attributes.MUName ?? "").trim(), km: nearestOnLines(center, f.geometry?.paths ?? [])?.km ?? Infinity }))
      .sort((a, b) => a.km - b.km)[0];
    // A segment named for some other channel is not evidence about this one, however close it runs.
    const sameWater = (named: string) => !named || s.names.some((n) => n === named.toUpperCase() || named.toUpperCase().includes(n) || n.includes(named.toUpperCase()));
    const centered = located.some((x) => x.onStream);
    const riverType = centered && segment && sameWater(segment.named) ? segment.type : null;
    if (!centered) problems.push(`${s.id}: centroid is a section centroid, not a point on the stream; class left off`);
    else if (!segment) problems.push(`${s.id}: no DNR river class within 300 m of the centroid; class left off`);
    else if (!riverType) problems.push(`${s.id}: the nearest classified segment (${Math.round(segment.km * 1000)} m) is named ${segment.named} by the DNR; class left off`);

    // Regulation type at each plant site.
    const bySignature = new Map<string, { attrs: RegAttrs; sites: Site[] }>();
    for (const site of located) {
      const nearest = (features: Feature<RegAttrs>[], reach: number) =>
        features
          .map((f) => ({ attrs: f.attributes, km: nearestOnLines(site.point!, f.geometry?.paths ?? [])?.km ?? Infinity }))
          .filter((x) => x.km <= reach)
          .sort((a, b) => a.km - b.km)[0];
      let near = nearest(regs, site.onStream ? 1.5 : 2);
      if (!near && site.onStream) {
        // Most of the layer's features carry no name. The site already sits on the stream, so an
        // unnamed feature within 120 m is the stream; a feature with some other name is not.
        const around = await arc<RegAttrs>(URLS.regs, { where: "isActive = 1 AND DNRName IS NULL", outFields: REG_FIELDS, geometry: site.point!.join(","), geometryType: "esriGeometryPoint", inSR: "4326", distance: "120", units: "esriSRUnit_Meter" });
        near = nearest(around, 0.12);
      }
      if (!near) continue;
      const entry = bySignature.get(regKey(near.attrs)) ?? { attrs: near.attrs, sites: [] };
      entry.sites.push(site);
      bySignature.set(regKey(near.attrs), entry);
    }
    const matched = [...bySignature.values()].flatMap((e) => e.sites).length;
    if (!matched) problems.push(`${s.id}: no regulation feature named ${s.names[0]} at the plant sites`);
    else if (matched < located.length) problems.push(`${s.id}: regulation found at ${matched} of ${located.length} plant sites`);
    const riverSections = [...bySignature.values()].map((e) => sectionFor(s, e.attrs, e.sites, bySignature.size === 1));
    const seasonal = riverSections.length > 0 && riverSections.every((x) => !x.openAllYear);
    const mixedSeason = riverSections.some((x) => x.openAllYear) && riverSections.some((x) => !x.openAllYear);

    // Nearest town.
    let town: string | null = null;
    for (const distance of ["0", "4000", "10000", "25000"]) {
      const found = (
        await Promise.all(
          ["4", "5"].map((layer) =>
            arc<{ BASENAME: string; INTPTLAT: string; INTPTLON: string }>(`${URLS.places}/${layer}`, {
              geometry: center.join(","),
              geometryType: "esriGeometryPoint",
              inSR: "4326",
              ...(distance === "0" ? {} : { distance, units: "esriSRUnit_Meter" }),
              where: "STATE = '26'",
              outFields: "BASENAME,INTPTLAT,INTPTLON",
              returnGeometry: "false",
            }),
          ),
        )
      ).flat();
      if (!found.length) continue;
      town = found.map((f) => ({ name: f.attributes.BASENAME, km: km(center, [Number(f.attributes.INTPTLON), Number(f.attributes.INTPTLAT)]) })).sort((a, b) => a.km - b.km)[0].name;
      break;
    }

    // Gauges on the same stream in the same subbasin, near a plant site.
    const gauges: UsgsGauge[] = gaugeCatalog
      .filter((g) => g.huc8 === huc.attributes.huc8 && s.names.some((n) => g.station.startsWith(`${gaugeName(n)} `)))
      .map((g) => ({ g, km: Math.min(...located.map((x) => km(x.point!, [g.lon, g.lat]))) }))
      .filter((x) => x.km <= 25)
      .sort((a, b) => a.km - b.km)
      .slice(0, 3)
      .map(({ g }) => ({ siteId: g.siteId, name: titleCase(g.station.replace(/,\s*MI\.?$/i, "")).replace(/\b(Near|At|Above|Below|Of|And)\b/g, (w) => w.toLowerCase()), hasWaterTemp: g.temp, hasDischarge: g.flow }));

    /* Fish: what the state has planted in the window. */
    const recent = s.plants.filter((p) => p.operation === "State Plant" && p.year >= RECENT_FROM);
    const bySpecies = new Map<SpeciesId, Plant[]>();
    for (const p of recent) {
      const id = siteSpecies(p.species, p.strain);
      if (id) bySpecies.set(id, [...(bySpecies.get(id) ?? []), p]);
    }
    const species: z.input<typeof RiverSpecies>[] = [];
    for (const id of SPECIES_ORDER) {
      const ps = bySpecies.get(id);
      if (!ps) continue;
      const latest = [...ps].sort((a, b) => a.date.localeCompare(b.date)).at(-1)!;
      const size = latest.lengthCm ? `, averaging ${(latest.lengthCm / 2.54).toFixed(1)} in` : "";
      const planted = `${count(ps.length, "state plant")} since ${RECENT_FROM}, the latest ${fmtInt.format(latest.count)} fish${latest.strain ? ` of ${latest.strain} strain` : ""}${size} on ${fmtDate(latest.date)}`;
      if (RESIDENT.includes(id)) {
        species.push({
          speciesId: id,
          months: seasonal ? [4, 5, 6, 7, 8, 9] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
          peakMonths: [],
          origin: "stocked",
          confidence: "A",
          notes: `${cap(planted)}. ${
            seasonal
              ? "Months are the open season at the plant sites, the last Saturday in April through September."
              : mixedSeason
                ? "Open all year at some plant sites and for the trout season at others; see the gear rules."
                : riverSections.length
                  ? "Open to fishing all year at the plant sites; check the possession season in the gear rules."
                  : "No season was read for this stream; the months assume the general rule, open all year."
          }`,
        });
      } else {
        const run = runMonths(id, region, basin);
        if (!run) {
          problems.push(`${s.id}: no hand-written river lists ${id}; left off the species table`);
          continue;
        }
        species.push({
          speciesId: id,
          months: run.months,
          peakMonths: run.peakMonths,
          origin: "stocked",
          confidence: "C",
          notes: `${cap(planted)}${id === "steelhead" ? "; the DNR's Michigan and Skamania rainbow strains are steelhead" : ""}. Run months are inferred, not read from this stream: ${run.from}.`,
        });
      }
    }
    if (!species.length) throw new Error(`${s.id}: no modeled species among its recent state plants`);

    /* Words. */
    const q = s.plants.filter(qualifies);
    const latest = [...q].sort((a, b) => a.date.localeCompare(b.date)).at(-1)!;
    const kind = /creek|brook|drain|run\b/i.test(s.name) ? "stream" : "river";
    const fishWords = list(species.map((x) => SPECIES_WORDS[x.speciesId]));
    const regPhrases = [...bySignature.values()].map((e) => {
      const t = tidy(e.attrs.StreamType);
      if (e.attrs.GearRestriction) return `Gear Restricted water ${e.attrs.GearRestriction}`;
      if (t === "Unclassified") return "water with no trout stream designation";
      if (/MWB/.test(t)) return "a Michigan-Wisconsin boundary water";
      return e.attrs.Designated ? `a ${t} designated trout stream` : `a ${t} stream that is not a designated trout stream`;
    });
    const regWords = riverSections.length
      ? ` The DNR regulates the planted ${riverSections.length > 1 ? "reaches" : "reach"} as ${list(regPhrases)}${
          seasonal ? ", open from the last Saturday in April through September" : mixedSeason ? ", with different seasons" : ", open to fishing all year"
        }.`
      : "";
    const classWords = riverType ? ` It classes the water there as a ${riverType.toLowerCase()}.` : "";
    const character =
      `A ${kind} in ${countyWords(s.counties)}, in the USGS ${huc.attributes.name.replace(/ River$/, "")} subbasin, that the Michigan DNR plants with ${fishWords}: ` +
      `${count(q.length, "state trout plant")} at ${count(s.sites.length, "site")} since ${RECENT_FROM}, the latest on ${fmtDate(latest.date)}.` +
      regWords +
      (riverSections.length ? classWords : classWords.replace(" It classes", " The DNR classes")) +
      " This page is built from DNR and USGS records alone. We have read no local hatch chart or guide report for it, so the hatch calendar is the statewide baseline shifted for latitude. If you fish it, you know more than we do.";

    const river: z.input<typeof River> = {
      id: s.id,
      name: s.name,
      system: s.system,
      region,
      basin,
      thermalClass: thermalFor(riverType),
      offsetDays: offsetFor(center[1], center[0], region),
      centroid: { lat: round(center[1], 4), lon: round(center[0], 4) },
      locale: `${countyWords(s.counties)}${town ? `, near ${town}` : ""}`,
      character,
      sections: riverSections,
      gauges,
      species,
      signatureHatches: [],
      hatchOverrides: [],
      absentHatches: [],
      localShops: [],
      sources: [
        { title: "Michigan DNR Fish Stocking Database (plants 1979 to present)", url: "https://www.michigandnr.com/fishstock/", year: YEAR },
        ...(riverSections.length ? [{ title: "Michigan DNR: Trout and Salmon Inland Stream Regulation Types (map layer)", url: URLS.regs, ...(regsEdited ? { year: Number(regsEdited.slice(0, 4)) } : {}) }] : []),
        ...(riverType ? [{ title: "Michigan DNR Institute for Fisheries Research: Fisheries River Classification", url: URLS.classification }] : []),
        { title: "Michigan DNR: Fishing Report Zones, survey sections and reference hydrography (region and plant site locations)", url: URLS.zones },
        { title: "USGS Watershed Boundary Dataset (subbasins)", url: URLS.wbd },
        ...(gauges.length ? [{ title: "USGS Water Data for Michigan (stream gauges)", url: "https://waterdata.usgs.gov/state/michigan/" }] : []),
      ],
      basis: "dnr-records",
      ...(riverType ? { dnrRiverType: riverType } : {}),
    };
    return {
      river,
      waters: s.waters,
      // Names as the USGS writes them, for the flowlines build-river-maps.ts draws: the regulation layer's first, then the hydro layer's.
      mapNames: [...new Set([...regs.map((f) => (f.attributes.DNRName ?? "").trim()), ...hydro.map((f) => f.attributes.Name.trim()), cleanName(s.name)].filter(Boolean))],
      subbasin: { huc8: huc.attributes.huc8, name: huc.attributes.name },
      base: baseName(s.name),
      sites: s.sites.map((x) => ({ name: x.name, county: x.county, plants: x.plants, last: x.last, lat: x.point ? round(x.point[1], 5) : null, lon: x.point ? round(x.point[0], 5) : null, onStream: x.onStream })),
    };
  });

  /* 7. Systems: branches of one stream share a system when they share a subbasin. */
  const handSystems = new Set(researchedRivers.map((r) => r.system));
  for (const b of built) {
    if (b.river.system) continue;
    const sameBase = built.filter((x) => x.base === b.base);
    const split = sameBase.some((x) => x.subbasin.huc8 !== b.subbasin.huc8);
    const disambiguated = /\(/.test(b.river.name);
    if (split && sameBase.some((x) => !/\(/.test(x.river.name))) {
      throw new Error(`${sameBase.map((x) => x.river.name).join(" and ")} share a name but not a subbasin; name them apart in OVERRIDES`);
    }
    b.river.system = disambiguated || handSystems.has(b.base) ? b.river.name.replace(/ River(?= \(|$)/, "") : b.base;
  }

  built.sort((a, b) => a.river.name.localeCompare(b.river.name));
  writeFileSync(
    OUT,
    `${JSON.stringify(
      {
        builtAt: new Date().toISOString(),
        recentFromYear: RECENT_FROM,
        qualifying: `State Plant of ${list(TROUT.map((t) => t.toLowerCase()))} in a stream since ${RECENT_FROM}, with no hand-written river record`,
        regulationLayerEdited: regsEdited,
        streams: built.map((b) => ({ river: b.river, waters: b.waters, mapNames: b.mapNames, subbasin: b.subbasin, sites: b.sites })),
      },
      null,
      1,
    )}\n`,
  );

  for (const b of built) {
    const r = b.river;
    console.log(
      `${r.id.padEnd(30)} ${r.region.padEnd(16)} ${String(r.offsetDays).padStart(4)}  ${(r.dnrRiverType ?? "-").padEnd(30)} ${(r.sections ?? []).map((x) => x.notes?.split(/[.,]/)[0]).join(" / ").slice(0, 44).padEnd(44)} ${r.species.map((x) => x.speciesId).join(",")}`,
    );
  }
  console.log(`\nWrote ${built.length} streams to ${OUT}`);
  if (problems.length) console.log(`\n${problems.length} notes:\n${problems.sort().join("\n")}`);
}

function mode(items: string[]): string | undefined {
  return rank(items)[0];
}
/** Distinct values, most frequent first. */
function rank(items: string[]): string[] {
  const n = new Map<string, number>();
  for (const i of items) n.set(i, (n.get(i) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k]) => k);
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** What a site is called when the DNR entered only the stream's own name for it. */
const UNNAMED = "a site recorded only by the stream's name";

/** A site name for prose; the DNR often enters the stream's own name where no road or park is recorded. */
function siteName(raw: string, s: { dnrName: string; name: string }): string {
  const t = titleCase(raw);
  const own = [s.dnrName, s.name, cleanName(s.name)].map((n) => n.toLowerCase().replace(/\bbranch\b/g, "br").replace(/[^a-z0-9]/g, ""));
  const bare = raw.toLowerCase().replace(/\b(north|n)\b/g, "n").replace(/\bbranch\b/g, "br").replace(/[^a-z0-9]/g, "");
  if (!raw || own.some((n) => n === bare || n.replace(/^(north|south|east|west|middle)/, (m) => m[0]) === bare)) return UNNAMED;
  return t;
}

/** "North Branch Crockery Creek" to "Crockery Creek"; "East Branch Whitefish River" to "Whitefish". */
function baseName(name: string): string {
  const stem = cleanName(name).replace(/^(North|South|East|West|Middle)\s+(Branch|Fork)\s+(?!River$)/i, "");
  return stem.replace(/ River$/, "").trim();
}

/** USGS station names abbreviate nothing, so "SAINT"/"ST" variants are already in the name list. */
const gaugeName = (n: string) => n.replace(/\./g, "");

interface Gauge {
  siteId: string;
  station: string;
  lat: number;
  lon: number;
  huc8: string;
  temp: boolean;
  flow: boolean;
}
function parseGauges(rdb: string): Gauge[] {
  const rows = rdb.split("\n").filter((l) => l && !l.startsWith("#"));
  const head = rows[0].split("\t");
  const col = (name: string) => head.indexOf(name);
  const cutoff = `${YEAR - 1}-01-01`;
  const out = new Map<string, Gauge>();
  for (const line of rows.slice(2)) {
    const c = line.split("\t");
    if (c[col("end_date")] < cutoff) continue;
    const id = c[col("site_no")];
    const g = out.get(id) ?? { siteId: id, station: c[col("station_nm")].toUpperCase(), lat: Number(c[col("dec_lat_va")]), lon: Number(c[col("dec_long_va")]), huc8: c[col("huc_cd")].slice(0, 8), temp: false, flow: false };
    if (c[col("parm_cd")] === "00010") g.temp = true;
    if (c[col("parm_cd")] === "00060") g.flow = true;
    out.set(id, g);
  }
  return [...out.values()].filter((g) => g.temp || g.flow);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
