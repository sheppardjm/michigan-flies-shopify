/**
 * Compile the lake pages from Michigan DNR records.
 *
 *   pnpm add-lake "Higgins Lake, Roscommon" ["Crystal Lake, Benzie" ...]
 *   pnpm add-stocked-lakes               # every lake the state planted with trout or salmon in the last five seasons
 *   pnpm build-lakes                     # refresh every lake in the manifest
 *
 * `add-lake` finds each lake by name and county, writes its DNR ids into
 * src/data/lake-manifest.json and compiles it. `--system <id>` files the new
 * lakes under a chain listed in the manifest. Nothing is written if any lake
 * cannot be found or could be more than one water.
 *
 * Only lakes with a plant of trout, salmon, splake or grayling belong on the
 * site; src/data/lakes.test.ts fails on any other.
 *
 * What each field is read from:
 *
 *   size, outline, trout rules   DNR Trout and Salmon Inland Lake Regulations
 *   depth                        the manifest's sourced `depth`, or else the
 *                                DNR (IFR) Lake Deep Points, by location
 *   counties                     Census counties as the DNR serves them
 *   region                       DNR Fishing Report Zones
 *   plants                       DNR Fish Stocking Database, 1979 on
 *   launches                     DNR Boat Launches, by name and location
 *   plant sites                  the survey section on each plant, a mile
 *                                square, moved to the lake
 *
 * The lake's map (shoreline, launches, plant sites) goes to
 * src/data/lake-maps.json. Then `pnpm exec tsx scripts/build-river-terrain.ts`
 * makes the photograph under it.
 *
 * The deep points give the deepest contour drawn, which can be far short of
 * the deepest water (Intermediate Lake: 20 ft there, 69 ft in truth). A depth
 * from that layer is shown as "at least". Put a better one in `depth`.
 *
 * The rules layer covers trout and salmon only. Rules for other fish go in a
 * lake's `extraRules`, read from the printed digest by a person.
 *
 * To write a lake up by hand, add a record with the same id to
 * src/data/lakes.ts. It takes over from the compiled one, field by field.
 * When a new digest comes out: check the rules, change DIGEST, and rebuild.
 */
import { readFileSync, writeFileSync } from "node:fs";
import type { z } from "zod";
import { Lake, type LakePlanting, type Region } from "../src/data/schema";
import type { LakeMap } from "../src/lib/lake-map";
import { RECENT_FROM, STOCKING, fetchSections, nearest, sectionId, toPlate, toSites, type SiteRow } from "./plant-sites";
import { queryStocking } from "./stocking-query";

const MANIFEST = "src/data/lake-manifest.json";
const OUT = "src/data/dnr-lakes.json";
const MAPS = "src/data/lake-maps.json";
const DIGEST = {
  validThrough: "March 31, 2027",
  title: "2026 Michigan Fishing Regulations",
  year: 2026,
  url: "https://www.michigan.gov/dnr/-/media/Project/Websites/dnr/Documents/LED/digests/2026-Michigan-Fishing-Regulations_web_accessible.pdf",
};
const DNR = "https://services3.arcgis.com/Jdnp1TjADvSDxMAX/arcgis/rest/services";
const URLS = {
  lakes: `${DNR}/DNRFisheriesTroutRegsOPENDATA/FeatureServer/2`,
  depths: `${DNR}/DNRHydrologyOPENDATA/FeatureServer/0`,
  counties: `${DNR}/FISHHydrographyOPENDATA/FeatureServer/5`,
  zones: `${DNR}/DNRFisheriesDataOPENDATA/FeatureServer/10`,
  launches: `${DNR}/Boat_Launches/FeatureServer/0`,
  stocking: "https://utility.arcgis.com/usrsvcs/servers/fc7739be5f5247e7bf7f2c6bc9471140/rest/services/DNR/FishStockingReportGISAGO/MapServer/0",
};
const ZONE_REGION: Record<string, Region> = {
  "Upper Peninsula": "upper-peninsula",
  "North East Lower Peninsula": "northeast-lp",
  "North West Lower Peninsula": "northwest-lp",
  "South West Lower Peninsula": "southwest-lp",
  "South East Lower Peninsula": "southeast-lp",
};
const TROUT = /trout|salmon|splake/i;
const PRIVATE = /private/i;
/** Launches this close to the drawn shore, under the lake's own name, are the lake's. */
const LAUNCH_KM = 0.25;

interface ManifestLake {
  id: string;
  name: string;
  aliases?: string[];
  /** WaterID in the DNR lake regulation layer. */
  waterId: number;
  /** waters_id in the DNR stocking database. Empty means no plants were found under the lake's name. */
  stockingIds: number[];
  system?: string;
  extraRules?: string[];
  /** Launches (SiteName) the DNR files under another spelling, or under no lake. */
  launches?: string[];
  depth?: { ft: number; source: { title: string; url: string } };
}
interface Manifest {
  systems: Record<string, { name: string; riverIds: string[] }>;
  lakes: ManifestLake[];
}

/* ---------------------------------------------------------------- DNR */

type Pt = [number, number];
interface Feature<A> {
  attributes: A;
  geometry?: { rings?: Pt[][]; x?: number; y?: number };
}
interface LakeRow {
  DNRName: string;
  WaterID: number;
  LakeType: string;
  FSeasonStart: string;
  FSeasonEnd: string;
  PSeasonStart: string;
  PSeasonEnd: string;
  DPL: string;
  Tackle: string;
  SpawningClosure: string | null;
  Shape__Area: number;
  [size: string]: string | number | null;
}
interface PlantRow extends SiteRow {
  Operation: string | null;
}

async function arc<A>(layer: string, params: Record<string, string>): Promise<Feature<A>[]> {
  const out: Feature<A>[] = [];
  for (;;) {
    const res = await fetch(`${layer}/query`, {
      method: "POST",
      headers: { "User-Agent": "michiganflies.com lake build" },
      body: new URLSearchParams({ f: "json", where: "1=1", outSR: "4326", ...params, ...(out.length ? { resultOffset: String(out.length) } : {}) }),
    });
    if (!res.ok) throw new Error(`${layer}: HTTP ${res.status}`);
    const json = (await res.json()) as { features?: Feature<A>[]; exceededTransferLimit?: boolean; error?: { message: string } };
    if (json.error) throw new Error(`${layer}: ${json.error.message}`);
    out.push(...(json.features ?? []));
    if (!json.exceededTransferLimit || !json.features?.length) return out;
  }
}

/** Layer features whose bounds meet the box, by default with shapes. */
const inBox = <A>(layer: string, [w, s, e, n]: number[], outFields: string, extra: Record<string, string> = {}) =>
  arc<A>(layer, { geometry: `${w},${s},${e},${n}`, geometryType: "esriGeometryEnvelope", inSR: "4326", spatialRel: "esriSpatialRelIntersects", outFields, ...extra });

/* ----------------------------------------------------------- geometry */

function bounds(rings: Pt[][], pad = 0) {
  const xs = rings.flatMap((r) => r.map((p) => p[0]));
  const ys = rings.flatMap((r) => r.map((p) => p[1]));
  const lo = (v: number[]) => v.reduce((a, b) => Math.min(a, b));
  const hi = (v: number[]) => v.reduce((a, b) => Math.max(a, b));
  return [lo(xs) - pad, lo(ys) - pad, hi(xs) + pad, hi(ys) + pad];
}

function inRings([x, y]: Pt, rings: Pt[][]): boolean {
  let inside = false;
  for (const ring of rings)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  return inside;
}

function toSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

/** Kilometers from a point to the lake; 0 on the water. */
function kmToLake(p: Pt, rings: Pt[][]): number {
  if (inRings(p, rings)) return 0;
  const k = 111.32;
  const cos = Math.cos((p[1] * Math.PI) / 180);
  const flat = ([x, y]: Pt): Pt => [(x - p[0]) * k * cos, (y - p[1]) * k];
  let best = Infinity;
  for (const ring of rings) for (let i = 1; i < ring.length; i++) best = Math.min(best, toSegment([0, 0], flat(ring[i - 1]), flat(ring[i])));
  return best;
}

/** Douglas-Peucker. */
function simplify(line: Pt[], tolerance: number): Pt[] {
  let far = 0;
  let at = 0;
  for (let i = 1; i < line.length - 1; i++) {
    const d = toSegment(line[i], line[0], line[line.length - 1]);
    if (d > far) [far, at] = [d, i];
  }
  if (far <= tolerance) return [line[0], line[line.length - 1]];
  return [...simplify(line.slice(0, at + 1), tolerance).slice(0, -1), ...simplify(line.slice(at), tolerance)];
}

/** The shoreline in a box 200 units on its long side, islands left as holes by the even-odd rule. */
function outlineOf(rings: Pt[][]) {
  const [w, s, e, n] = bounds(rings);
  const cos = Math.cos((((s + n) / 2) * Math.PI) / 180);
  const scale = 200 / Math.max((e - w) * cos, n - s);
  const r = (v: number) => Number(v.toFixed(1));
  const d = rings
    .map((ring) => simplify(ring.map(([x, y]): Pt => [(x - w) * cos * scale, (n - y) * scale]), 0.35))
    .filter((ring) => ring.length > 3)
    .map((ring) => `M${ring.slice(0, -1).map(([x, y]) => `${r(x)} ${r(y)}`).join("L")}Z`)
    .join("");
  return { d, width: r((e - w) * cos * scale), height: r((n - s) * scale) };
}

/** A spot well out on the water, to letter the lake's name at: the grid point farthest from any shore. */
function openWater(rings: Pt[][]): Pt {
  const [w, s, e, n] = bounds(rings);
  const steps = 40;
  let best: Pt = [(w + e) / 2, (s + n) / 2];
  let most = -1;
  const flat = (r: Pt[][]) => r.map((ring) => ring.map(([x, y]): Pt => [x * Math.cos((s * Math.PI) / 180), y]));
  const shore = flat([...rings].map((r) => simplify(r, 0.0003)));
  for (let i = 1; i < steps; i++)
    for (let j = 1; j < steps; j++) {
      const p: Pt = [w + ((e - w) * i) / steps, s + ((n - s) * j) / steps];
      if (!inRings(p, rings)) continue;
      const { off } = nearest(flat([[p]])[0][0], shore);
      if (off > most) [best, most] = [p, off];
    }
  return best;
}

/**
 * The lake on the plates' own ground. A plant is filed under a survey section:
 * it goes to the lake's boat launch in that section when the names agree or
 * the DNR calls the site an access site, else to the middle of the section, or
 * the nearest shore if that is dry ground.
 */
async function mapOf(m: ManifestLake, rings: Pt[][], launches: { name: string; carryDown: boolean; at: Pt }[], plants: PlantRow[]): Promise<LakeMap> {
  const ground = JSON.parse(readFileSync("src/data/river-maps.json", "utf8")) as { kmPerUnit: number; origin: { lat: number; lon: number } };
  const fit = toPlate(ground);
  const r = (v: number, places = 4) => Number(v.toFixed(places));
  const shore = rings.map((ring) => ring.map(fit));
  const [x0, y0, x1, y1] = bounds(shore);
  // Ten meters, finer than a screen pixel until well after the drawn shore has faded from the live map.
  const d = shore
    .map((ring) => simplify(ring, 0.01 / ground.kmPerUnit))
    .filter((ring) => ring.length > 3)
    .map((ring) => `M${ring.slice(0, -1).map(([x, y]) => `${r(x)} ${r(y)}`).join("L")}Z`)
    .join("");
  const words = (s: string) => s.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3 && !["lake", "park", "road", "access", "site", "township"].includes(w));
  const mine = plants.filter((p) => !PRIVATE.test(p.Operation ?? ""));
  const { sites, unplaced } = toSites(mine, await fetchSections([...new Set(mine.map(sectionId))]), (section, name) => {
    const here = launches.filter((l) => inRings(l.at, section.rings));
    const launch = here.find((l) => words(l.name).some((w) => words(name).includes(w))) ?? (/\bP\.?A\.?S\b/i.test(name) || /township park/i.test(name) ? here[0] : undefined);
    if (launch) return fit(launch.at);
    const middle = fit(section.center);
    return inRings(middle, shore) ? middle : nearest(middle, shore).at;
  });
  if (unplaced.length) console.log(`${m.id}: no survey section found, left off the map: ${unplaced.join(", ")}`);
  const label = fit(openWater(rings));
  return {
    d,
    box: [r(x0), r(y0), r(x1), r(y1)],
    label: [r(label[0]), r(label[1])],
    launches: launches.map((l) => ({ name: l.name, carryDown: l.carryDown, p: fit(l.at).map((v) => r(v)) as Pt })),
    plants: sites,
  };
}

/* -------------------------------------------------------------- words */

const num = new Intl.NumberFormat("en-US");
const and = (xs: string[]) => (xs.length < 3 ? xs.join(" and ") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
/** "Sixmile Lake", "Six Mile Lake" and "Mile, Lake Six" meet; so do "Saint Clair" and "St. Clair". */
const key = (s: string) =>
  s
    .toLowerCase()
    .replace(/\bsaint\b/g, "st")
    .replace(/\blake\b/g, "")
    .replace(/[^a-z0-9]/g, "");
const slug = (s: string) => s.toLowerCase().replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const countyWords = (cs: string[]) => `${and(cs)} ${cs.length > 1 ? "Counties" : "County"}`;
const countyKey = (s: string) => key(s.replace(/\bcount(y|ies)\b/i, ""));
const roundAcres = (a: number) => (a >= 1000 ? Math.round(a / 100) * 100 : a >= 100 ? Math.round(a / 10) * 10 : Math.round(a));

const LIMITS: Record<string, string> = {
  "5 fish, with no more than 3 trout 15“ or greater. Zero (0) Arctic Grayling.": "5 fish a day, with no more than 3 trout that are 15 in or longer",
  "Three (3) trout and Atlantic salmon, combined and zero (0) Arctic Grayling.": "3 trout and Atlantic salmon a day, combined",
  "One (1) trout and zero (0) Arctic Grayling.": "1 trout a day",
};
const TACKLE: Record<string, string> = {
  "All types of natural bait and artificial lures may be used.": "Lures and natural bait are allowed",
  "Artificial lures and all types of natural bait may be used.": "Lures and natural bait are allowed",
};
const season = (a: string, b: string) => {
  if (/closed/i.test(a)) return "closed";
  if (a === "January 1st" && b === "December 31st") return "open all year";
  const day = (s: string) => s.replace("Apil", "April").replace(/(\d)(st|nd|rd|th)\b/g, "$1").replace(/^Last /, "last ");
  return `${day(a)} to ${day(b)}`;
};
const SIZES: [string, string][] = [
  ["BKT", "brook trout"],
  ["BNT", "brown trout"],
  ["RBT", "rainbow trout"],
  ["SPL", "splake"],
  ["LKT", "lake trout"],
  ["ALS", "Atlantic salmon"],
  ["CHS", "Chinook"],
  ["CNS", "coho"],
  ["PKS", "pink salmon"],
];

/** The layer's trout and salmon rules in words. A phrase we have not read before is quoted as the DNR wrote it. */
function troutRules(a: LakeRow): string[] {
  const fishing = season(a.FSeasonStart, a.FSeasonEnd);
  if (fishing === "closed") return ["Closed to fishing."];
  const keep = season(a.PSeasonStart, a.PSeasonEnd);
  const bySize = new Map<number, string[]>();
  for (const [column, fish] of SIZES) if (a[column]) bySize.set(Number(a[column]), [...(bySize.get(Number(a[column])) ?? []), fish]);
  const sizes =
    bySize.size === 1
      ? `${[...bySize.keys()][0]} in minimum`
      : `Minimum size: ${[...bySize].sort((x, y) => x[0] - y[0]).map(([inches, fish]) => `${and(fish)} ${inches} in`).join("; ")}`;
  const end = (s: string) => (s.endsWith(".") ? s : `${s}.`);
  return [
    [
      `Trout and salmon: ${end(fishing === keep ? fishing : `fishing ${fishing}, keeping fish ${keep}`)}`,
      ...(bySize.size ? [end(sizes)] : []),
      end(LIMITS[a.DPL.trim()] ?? a.DPL.trim().replace(/15“/g, "15 in").replace("Artic ", "Arctic ")),
      end(TACKLE[a.Tackle.trim()] ?? a.Tackle.trim()),
    ].join(" "),
    ...(a.SpawningClosure?.trim() ? [end(a.SpawningClosure.trim())] : []),
  ];
}

/* --------------------------------------------------------------- plants */

function readPlants(rows: PlantRow[]) {
  const counted = new Map<string, Record<string, number>>();
  const priv = new Map<string, { n: number; years: Set<number> }>();
  for (const r of rows) {
    const species = r.SPEC_COMM_Alt.trim();
    const year = new Date(r.stocking_date).getUTCFullYear();
    const n = r.Number_Fish_Stocked ?? 0;
    if (!n) continue;
    if (PRIVATE.test(r.Operation ?? "")) {
      const p = priv.get(species) ?? { n: 0, years: new Set() };
      p.n += n;
      p.years.add(year);
      priv.set(species, p);
    } else {
      const by = counted.get(species) ?? {};
      by[year] = (by[year] ?? 0) + n;
      counted.set(species, by);
    }
  }
  const lastOf = (p: LakePlanting) => Math.max(...Object.keys(p.byYear).map(Number));
  const plantings: LakePlanting[] = [...counted]
    .map(([species, byYear]) => ({ species, byYear }))
    .sort((a, b) => Number(TROUT.test(b.species)) - Number(TROUT.test(a.species)) || lastOf(b) - lastOf(a) || a.species.localeCompare(b.species));
  const privateNote = [...priv].map(([species, p]) => {
    const years = [...p.years].sort((a, b) => a - b);
    return `${num.format(p.n)} ${species.toLowerCase()} (${years[0] === years[years.length - 1] ? years[0] : `${years[0]} to ${years[years.length - 1]}`})`;
  });
  return { plantings, privateNote, lastOf };
}

/* -------------------------------------------------------------- compile */

interface Zone { region: Region; rings: Pt[][] }

async function countiesOf(rings: Pt[][]): Promise<string[]> {
  const found = await inBox<{ NAME: string; STATEFP: string }>(URLS.counties, bounds(rings), "NAME,STATEFP");
  const shore = rings.flat();
  return found
    .filter((c) => c.attributes.STATEFP === "26")
    .map((c) => ({ name: c.attributes.NAME, n: shore.filter((p) => inRings(p, c.geometry?.rings ?? [])).length }))
    // A sliver of shore over the line is the two maps disagreeing.
    .filter((c) => c.n / shore.length > 0.02)
    .sort((a, b) => b.n - a.n)
    .map((c) => c.name);
}

async function compile(m: ManifestLake, manifest: Manifest, zones: Zone[], today: Date) {
  const [found, ...rest] = await arc<LakeRow>(URLS.lakes, { where: `WaterID = ${m.waterId}`, outFields: "*" });
  if (!found?.geometry?.rings || rest.length) throw new Error(`${m.id}: WaterID ${m.waterId} matched ${found ? rest.length + 1 : 0} lakes`);
  const a = found.attributes;
  const rings = found.geometry.rings;
  const box = bounds(rings, 0.01);
  const [counties, deep, launches, plants] = await Promise.all([
    countiesOf(rings),
    inBox<{ MaxDepth: number }>(URLS.depths, box, "MaxDepth"),
    inBox<{ SiteName: string; WaterBody: string | null; CarryDown: string | null }>(URLS.launches, box, "SiteName,WaterBody,CarryDown", { orderByFields: "SiteName" }),
    m.stockingIds.length
      ? arc<PlantRow>(URLS.stocking, {
          where: `waters_id IN (${m.stockingIds.join(",")})`,
          outFields: "SPEC_COMM_Alt,stocking_date,Number_Fish_Stocked,Operation,sitename,town,range,sec",
          orderByFields: "stocking_date ASC,ObjectID ASC",
          returnGeometry: "false",
        })
      : [],
  ]);
  if (!counties.length) throw new Error(`${m.id}: no county found`);

  const shore = rings.flat();
  const votes = zones.map((z) => ({ region: z.region, n: shore.filter((p) => inRings(p, z.rings)).length })).sort((x, y) => y.n - x.n);
  if (!votes[0]?.n) throw new Error(`${m.id}: outside every DNR fishing report zone`);

  const depths = deep.filter((d) => inRings([d.geometry!.x!, d.geometry!.y!], rings)).map((d) => d.attributes.MaxDepth);
  const contourFt = depths.length ? Math.max(...depths) : undefined;
  const maxDepthFt = m.depth?.ft ?? contourFt;
  const atLeast = !m.depth && contourFt !== undefined;
  const acres = roundAcres(a.Shape__Area / 4046.8564224);

  const names = new Set([m.name, a.DNRName, ...(m.aliases ?? [])].map(key));
  const close = launches.filter((l) => kmToLake([l.geometry!.x!, l.geometry!.y!], rings) <= LAUNCH_KM);
  const ours = close.filter((l) => names.has(key(l.attributes.WaterBody ?? "")) || m.launches?.includes(l.attributes.SiteName));
  const notOurs = close.filter((l) => !ours.includes(l)).map((l) => `${l.attributes.SiteName} (${l.attributes.WaterBody})`);
  const sites = ours.map((l) => `${l.attributes.SiteName}${l.attributes.CarryDown === "Yes" ? " (carry-down)" : ""}`);

  const { plantings, privateNote, lastOf } = readPlants(plants.map((p) => p.attributes));
  const trout = plantings.filter((p) => TROUT.test(p.species));
  const year = today.getUTCFullYear();
  const lower = (p: LakePlanting) => p.species.toLowerCase().replace("atlantic", "Atlantic").replace("chinook", "Chinook");
  const recent = trout.filter((p) => lastOf(p) >= year - 4);
  const plantWords = recent.length
    ? `The state's stocking file shows recent plants of ${and(recent.map((p) => `${lower(p)} (last in ${lastOf(p)})`))}.`
    : trout.length
      ? `Trout or salmon were planted here once. The last plant was in ${Math.max(...trout.map(lastOf))}.`
      : plantings.length
        ? `The state's stocking file shows ${and(plantings.map(lower))} here, and no trout or salmon since it starts in 1979.`
        : "We found no plants for this lake in the state's stocking file, which starts in 1979.";

  const system = m.system ? manifest.systems[m.system] : undefined;
  if (m.system && !system) throw new Error(`${m.id}: no system "${m.system}" in the manifest`);
  const read = today.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Detroit" });
  const src = {
    rules: { title: "Michigan DNR: Trout and Salmon Inland Lake Regulations (map layer)", url: URLS.lakes },
    digest: { title: DIGEST.title, url: DIGEST.url, year: DIGEST.year },
  };

  const record: z.input<typeof Lake> = {
    id: m.id,
    name: m.name,
    aliases: [...new Set([...(m.aliases ?? []), a.DNRName, ...(system ? [system.name] : [])])].filter((x) => x !== m.name),
    basis: "dnr-records",
    region: votes[0].region,
    locale: countyWords(counties),
    ...(system ? { system: { id: m.system!, name: system.name } } : {}),
    acres,
    maxDepthFt,
    depthIsFloor: atLeast,
    outline: outlineOf(rings),
    character: `About ${num.format(acres)} acres in ${countyWords(counties)}${maxDepthFt ? `, ${atLeast ? "at least " : ""}${maxDepthFt} feet at the deepest` : ""}. ${plantWords}`,
    facts: [
      { label: "Size", value: `About ${num.format(acres)} acres` },
      { label: "Deepest", value: maxDepthFt ? (atLeast ? `At least ${maxDepthFt} ft, the deepest line on the DNR's map` : `${maxDepthFt} ft`) : "Not in the DNR's depth records" },
      { label: "Trout type", value: /^Type/.test(a.LakeType) ? a.LakeType : a.LakeType === "Unclassified" ? "Not classified" : a.LakeType },
    ],
    plantings,
    plantingsNote:
      `From the DNR's stocking file, which starts in 1979, read ${read}. Counts are fish put in, not fish that lived.` +
      (privateNote.length ? ` Left out of the table, planted under private permits: ${and(privateNote)}.` : ""),
    rules: {
      validThrough: DIGEST.validThrough,
      items: [...troutRules(a), ...(m.extraRules ?? []), "Other fish, and streams that run in or out, have their own rules. They are in the digest."],
      sources: [src.rules, src.digest],
    },
    access: sites.length ? `The DNR's map lists ${sites.length > 1 ? "boat launches" : "a boat launch"} at ${and(sites)}.` : "We found no boat launch for this lake on the DNR's map.",
    riverIds: system?.riverIds ?? [],
    sources: [
      src.rules,
      src.digest,
      { title: "Michigan DNR Fish Stocking Database", url: "https://www.michigandnr.com/fishstock/" },
      ...(m.depth ? [m.depth.source] : contourFt ? [{ title: "Michigan DNR: Lake Deep Points (map layer)", url: URLS.depths }] : []),
      { title: "Michigan DNR: Boat Launches (map layer)", url: URLS.launches },
    ],
  };
  console.log(
    `${m.id.padEnd(22)} ${num.format(acres).padStart(7)} ac  ${String(maxDepthFt ?? "?").padStart(4)} ft  ${counties.join("/")}  [${a.LakeType}]\n` +
    `    plants: ${plantings.map((p) => `${p.species} ${lastOf(p)}`).join(", ") || "none found"}\n` +
    `    launches: ${sites.join(", ") || "none"}${notOurs.length ? `  | near, under another name: ${notOurs.join(", ")}` : ""}`,
  );
  const map = await mapOf(
    m,
    rings,
    ours.map((l) => ({ name: l.attributes.SiteName, carryDown: l.attributes.CarryDown === "Yes", at: [l.geometry!.x!, l.geometry!.y!] as Pt })),
    plants.map((p) => p.attributes),
  );
  console.log(`    planted at: ${map.plants.map((p) => `${p.name} ${p.first}-${p.last}`).join(", ") || "none"}`);
  return { lake: Lake.parse(record), map };
}

/* ------------------------------------------------------------------ add */

async function find(arg: string, manifest: Manifest, system?: string): Promise<ManifestLake> {
  const cut = arg.lastIndexOf(",");
  if (cut < 0) throw new Error(`"${arg}": give the county too, as "Higgins Lake, Roscommon". Michigan reuses its lake names.`);
  const name = arg.slice(0, cut).trim();
  const county = arg.slice(cut + 1).trim();
  const core = name.replace(/\blake\b/gi, "").replace(/\b(saint|st)\b\.?/gi, "").trim();
  const first = core.split(/[^A-Za-z0-9]+/)[0]?.slice(0, 3);
  if (!first) throw new Error(`"${arg}": no lake name to look for`);
  const rows = await arc<{ DNRName: string; WaterID: number }>(URLS.lakes, {
    where: `UPPER(DNRName) LIKE '%${first.toUpperCase()}%' AND isActive = 1`,
    outFields: "DNRName,WaterID",
    returnGeometry: "false",
  });
  const same = rows.filter((r) => key(r.attributes.DNRName) === key(name));
  const here: { id: number; dnrName: string; counties: string[]; center: string }[] = [];
  const elsewhere: string[] = [];
  for (const r of same) {
    const [shape] = await arc<LakeRow>(URLS.lakes, { where: `WaterID = ${r.attributes.WaterID}`, outFields: "WaterID,Shape__Area" });
    const rings = shape?.geometry?.rings;
    if (!rings) continue;
    const counties = await countiesOf(rings);
    const [w, s, e, n] = bounds(rings);
    const hit = { id: r.attributes.WaterID, dnrName: r.attributes.DNRName, counties, center: `${((s + n) / 2).toFixed(4)}, ${((w + e) / 2).toFixed(4)}, ${Math.round(shape.attributes.Shape__Area / 4046.86)} acres` };
    if (counties.some((c) => countyKey(c) === countyKey(county))) here.push(hit);
    else elsewhere.push(...counties);
  }
  if (!here.length) throw new Error(`"${arg}": the DNR has no lake by that name there.${elsewhere.length ? ` It has one in: ${[...new Set(elsewhere)].sort().join(", ")}.` : ""}`);
  if (here.length > 1)
    throw new Error(`"${arg}": ${here.length} lakes share that name in the county. Put the right one in ${MANIFEST} by hand and run pnpm build-lakes:\n${here.map((h) => `  waterId ${h.id}  at ${h.center}`).join("\n")}`);

  const lake = here[0];
  const already = manifest.lakes.find((l) => l.waterId === lake.id);
  if (already) throw new Error(`"${arg}": already in the manifest as ${already.id}`);
  const waters = await arc<{ County_Name: string; Water_Body_Name: string; waters_id: number }>(URLS.stocking, {
    where: `UPPER(Water_Body_Name) LIKE '%${first.toUpperCase()}%'`,
    outFields: "County_Name,Water_Body_Name,waters_id",
    returnDistinctValues: "true",
    returnGeometry: "false",
  });
  const local = waters.map((w) => w.attributes).filter((w) => lake.counties.some((c) => countyKey(c) === countyKey(w.County_Name)));
  const exact = local.filter((w) => /lake/i.test(w.Water_Body_Name) && [key(name), key(lake.dnrName)].includes(key(w.Water_Body_Name)));
  const ids = [...new Set(exact.map((w) => w.waters_id))];
  if (ids.length > 1)
    throw new Error(`"${arg}": the stocking file has ${ids.length} waters by that name in the county (${ids.join(", ")}). Pick one, add the lake to ${MANIFEST} with waterId ${lake.id}, and run pnpm build-lakes.`);
  const near = [...new Set(local.filter((w) => !ids.includes(w.waters_id)).map((w) => `${w.Water_Body_Name.trim()} (${w.waters_id})`))];
  if (near.length) console.log(`${name}: other stocked waters with a similar name, not used: ${near.join(", ")}`);
  if (!ids.length) console.log(`${name}: no plants under this name. If the DNR calls it something else, add its waters_id to stockingIds.`);

  const taken = manifest.lakes.some((l) => l.id === slug(name));
  return {
    id: taken ? `${slug(name)}-${slug(lake.counties[0])}` : slug(name),
    name: taken ? `${name} (${lake.counties[0]} County)` : name,
    waterId: lake.id,
    stockingIds: ids,
    ...(system ? { system } : {}),
  };
}

/** Waters in the stocking file that are no lake to write up, by waters_id. */
const NOT_A_LAKE: Record<number, string> = {
  9596: "St Joseph of the Maumee is a river",
  7584: "Muskegon Lake Outlet is the channel, not the lake",
  6556: "Sportsmen Club Rearing Pond is a club's own",
  9888: "Big Spring is not in the DNR lake layer",
  15017182: "Manistique Quarry Lake is not in the DNR lake layer",
  10523: "Alberta Pond is not in the DNR lake layer",
  10131: "Twin Lake, Luce: the only Twin in its section is West Twin, and nothing says they are the same",
  9751: "Twin Lake #1, Cheboygan: two Twin Lakes lie in its section",
};
/** Read by a person: the lake in the rules layer, where the two files spell it differently, and the name to show. */
const BY_HAND: Record<number, { waterId?: number; name?: string; aliases?: string[] }> = {
  6358: { waterId: 129883 },
  6434: { waterId: 141253 },
  9442: { waterId: 112750 },
  10052: { waterId: 107409, name: "Nineteen Lake", aliases: ["Bear Lake", "Bear (19) Lake"] },
  147892513: { waterId: 138900 },
  10190: { waterId: 138424 },
  10296: { waterId: 121251 },
  10233: { waterId: 129593, name: "Addis Lake", aliases: ["Addis Lakes", "Addis Ponds"] },
  10506: { waterId: 121189 },
  9540: { waterId: 141837, name: "Big Twin Lake", aliases: ["Twin Lake"] },
  9500: { name: "Sand Lake No. 1", aliases: ["Sand Lake #1", "Titus Lake"] },
  9487: { name: "Bright Lake", aliases: ["Alexander Lakes"] },
  8856: { name: "Thumb Lake", aliases: ["Lake Louise"] },
  10171: { name: "Bass Lake", aliases: ["West Bass Lake"] },
  10072: { name: "Violet Lake", aliases: ["Grants Lake"] },
  9969: { name: "Spring Lake" },
};
const STREAM = /river|creek|stream|brook$|branch|drain|\bcr\b|run$|^lake (michigan|huron|superior|erie|st)|^grid/i;

/** Lakes with a state plant of trout or salmon since RECENT_FROM that are not in the manifest: the rule the stream pages follow. Found by name inside the survey section of their own plants. */
async function findStocked(manifest: Manifest): Promise<ManifestLake[]> {
  const rows = await queryStocking<SiteRow & { waters_id: number; Water_Body_Name: string }>(
    STOCKING,
    `stocking_date >= DATE '${RECENT_FROM}-01-01' AND Operation = 'State Plant' AND (${["TROUT", "SALMON", "SPLAKE", "GRAYLING"].map((f) => `UPPER(SPEC_COMM_Alt) LIKE '%${f}%'`).join(" OR ")})`,
    "waters_id,Water_Body_Name,town,range,sec",
  );
  const known = new Set(manifest.lakes.flatMap((l) => l.stockingIds));
  const waters = new Map<number, { name: string; sections: Set<string> }>();
  for (const r of rows) {
    const name = r.Water_Body_Name.trim();
    if (STREAM.test(name) || known.has(r.waters_id) || r.waters_id in NOT_A_LAKE) continue;
    const w = waters.get(r.waters_id) ?? { name, sections: new Set() };
    w.sections.add(sectionId(r));
    waters.set(r.waters_id, w);
  }
  const sections = await fetchSections([...new Set([...waters.values()].flatMap((w) => [...w.sections]))]);
  const found: { stockingId: number; name: string; aliases: string[]; waterId: number; county: string }[] = [];
  const unmatched: string[] = [];
  const queue = [...waters];
  const look = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const [id, w] = job;
      const hand = BY_HAND[id] ?? {};
      const plain = w.name.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
      const names = new Set([w.name, plain, ...[...w.name.matchAll(/\(([^)]*)\)/g)].map((m) => m[1])].map(key).filter(Boolean));
      const near = new Map<number, Feature<LakeRow>>();
      for (const s of w.sections) {
        const rings = sections.get(s)?.rings;
        if (!rings) continue;
        for (const f of await inBox<LakeRow>(URLS.lakes, bounds(rings), "DNRName,WaterID")) if (f.geometry?.rings?.flat().some((p) => inRings(p, rings)) || rings.flat().some((p) => inRings(p, f.geometry?.rings ?? []))) near.set(f.attributes.WaterID, f);
      }
      const hits = [...near.values()].filter((f) => (hand.waterId ? f.attributes.WaterID === hand.waterId : names.has(key(f.attributes.DNRName ?? ""))));
      if (hits.length !== 1) {
        unmatched.push(`${w.name} (${id}): ${hits.length} lakes by that name where it was planted; there: ${[...near.values()].map((f) => `${f.attributes.DNRName} ${f.attributes.WaterID}`).join(", ") || "none"}`);
        continue;
      }
      const [county] = await countiesOf(hits[0].geometry!.rings!);
      found.push({ stockingId: id, name: hand.name ?? plain, aliases: hand.aliases ?? [], waterId: hits[0].attributes.WaterID, county });
    }
  };
  await Promise.all([look(), look(), look(), look()]);
  if (unmatched.length) throw new Error(`Put each of these in BY_HAND or NOT_A_LAKE:\n  ${unmatched.join("\n  ")}`);
  const count = (name: string) => found.filter((f) => f.name === name).length + manifest.lakes.filter((l) => l.name === name || l.id === slug(name)).length;
  return found
    .sort((a, b) => a.name.localeCompare(b.name) || a.county.localeCompare(b.county))
    .filter((f) => {
      const have = manifest.lakes.find((l) => l.waterId === f.waterId);
      if (have) console.log(`${f.name} is already in the manifest as ${have.id}, without stocking id ${f.stockingId}. Add it by hand.`);
      return !have;
    })
    .map((f) => {
      const shared = count(f.name) > 1;
      return { id: shared ? slug(`${f.name} ${f.county}`) : slug(f.name), name: shared ? `${f.name} (${f.county} County)` : f.name, ...(f.aliases.length ? { aliases: f.aliases } : {}), waterId: f.waterId, stockingIds: [f.stockingId] };
    });
}

async function main() {
  const [mode, ...args] = process.argv.slice(2);
  const manifest = JSON.parse(readFileSync(MANIFEST, "utf8")) as Manifest;
  const today = new Date();
  let targets = manifest.lakes;
  let previous: Lake[] = [];
  let mapped: Record<string, LakeMap> = {};
  const adding = mode === "add" || mode === "stocked";
  if (mode === "stocked") {
    targets = await findStocked(manifest);
    manifest.lakes.push(...targets);
    console.log(`${targets.length} lakes to add.`);
  } else if (mode === "add") {
    const flag = args.indexOf("--system");
    const system = flag >= 0 ? args.splice(flag, 2)[1] : undefined;
    if (flag >= 0 && !(system && manifest.systems[system])) throw new Error(`--system must be one of: ${Object.keys(manifest.systems).join(", ")}`);
    if (!args.length) throw new Error('Usage: pnpm add-lake "Higgins Lake, Roscommon" [more lakes] [--system id]');
    targets = [];
    for (const arg of args) {
      const lake = await find(arg, manifest, system);
      manifest.lakes.push(lake);
      targets.push(lake);
    }
  } else if (mode !== "build") throw new Error("Usage: build-lakes.ts build | add <lakes> | stocked");
  if (adding) {
    previous = (JSON.parse(readFileSync(OUT, "utf8")) as { lakes: Lake[] }).lakes;
    mapped = (JSON.parse(readFileSync(MAPS, "utf8")) as { lakes: Record<string, LakeMap> }).lakes;
  }

  const zones = (await arc<{ FishingReportArea: string }>(URLS.zones, { outFields: "FishingReportArea", maxAllowableOffset: "0.002" })).flatMap((z): Zone[] => {
    const region = ZONE_REGION[z.attributes.FishingReportArea];
    return region ? [{ region, rings: z.geometry?.rings ?? [] }] : [];
  });
  const built: Lake[] = [...previous];
  // A few at a time: quick, and easy on the DNR's servers. The order stays the manifest's.
  for (let i = 0; i < targets.length; i += 6)
    for (const { lake, map } of await Promise.all(targets.slice(i, i + 6).map((m) => compile(m, manifest, zones, today)))) {
      built.push(lake);
      mapped[lake.id] = map;
    }

  if (adding) writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  writeFileSync(OUT, JSON.stringify({ lakes: built }, null, 1) + "\n");
  writeFileSync(MAPS, JSON.stringify({ recentFrom: RECENT_FROM, lakes: mapped }) + "\n");
  console.log(`\nWrote ${built.length} lakes to ${OUT} and ${MAPS}.`);
  if (mode === "add") console.log(`Next: look for ${targets.map((t) => t.name).join(", ")} in the digest's muskie, pike and walleye exceptions, and put any in extraRules. Add a sourced depth if you have one. Then pnpm build-lakes && pnpm exec tsx scripts/build-river-terrain.ts --plates && pnpm validate-data && pnpm test.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
