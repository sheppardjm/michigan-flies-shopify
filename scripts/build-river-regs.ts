/**
 * Build `src/data/river-regs.json`: the stretches of a river's page map that
 * carry different trout and salmon rules, from the Michigan DNR's regulation
 * layer. `pnpm build-river-regs [riverId ...]`, or no ids for every river.
 *
 * It walks each river's drawn line and takes the DNR stream under every step,
 * and the DNR lake where the line crosses one. Steps in a row under one rule
 * are a stretch. Names come from river-reg-names.ts, written from the printed
 * digest; the script prints every stretch with its ends and writes nothing for
 * a river whose names do not match its stretches.
 *
 * Seasons are matched whole against the DNR's own phrases. A phrase that is
 * not listed becomes null, and the page says to check the DNR guide.
 *
 * When a new digest comes out: read its dates, change VALID, and rebuild.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { RegReach, RegWindow, RiverRegs } from "../src/lib/river-regs";
import { withLocalRules } from "./local-regs";
import { NAMES, SAME_LINE } from "./river-reg-names";

const SERVICE = "https://services3.arcgis.com/Jdnp1TjADvSDxMAX/arcgis/rest/services/DNRFisheriesTroutRegsOPENDATA/FeatureServer";
const LAYER = `${SERVICE}/0`;
const LAKES = `${SERVICE}/2`;
const DATA = path.join(__dirname, "../src/data");
const OUT = path.join(DATA, "river-regs.json");
/** Cover of the 2026 digest: "Rules apply from April 1, 2026 – March 31, 2027". */
const VALID = { validFrom: "2026-04-01", validThrough: "2027-03-31" };

type Pt = [number, number];

const ALL: RegWindow[] = [{ from: "01-01", to: "12-31" }];
const TROUT: RegWindow[] = [{ from: "last-sat-apr", to: "09-30" }];

/** Fishing season, "start | end". */
const FISHING: Record<string, { windows: RegWindow[]; words: string }> = {
  "January 1st | December 31st": { windows: ALL, words: "Open to fishing all year" },
  "Last Saturday in April | September 30th": { windows: TROUT, words: "Open to fishing from the last Saturday in April to September 30" },
  // Salmon-Trout River below the Lower Falls: the digest closes it to all fishing from August 15.
  "Last Saturday in April | August 14th for Brook Trout. September 30th for all other Trout and Salmon.": { windows: [{ from: "last-sat-apr", to: "08-14" }], words: "Open to fishing from the last Saturday in April to August 14" },
  "April 1st | December 31st": { windows: [{ from: "04-01", to: "12-31" }], words: "Open to fishing April 1 to December 31" },
};

/** Possession season, "start | end". */
const KEEP: Record<string, { keep: NonNullable<RegReach["keep"]>; words: string }> = {
  "January 1st | December 31st": { keep: [{ fish: "trout and salmon", windows: ALL }], words: "Trout and salmon may be kept all year" },
  "Last Saturday in April | September 30th": { keep: [{ fish: "trout and salmon", windows: TROUT }], words: "Trout and salmon may be kept in that season" },
  "Last Saturday in April for Brook Trout, Brown Trout, and Atlantic Salmon. January 1st for all other Trout and Salmon. | September 30th for Brook Trout, Brown Trout, and Atlantic Salmon. December 31st for all other Trout and Salmon.": {
    keep: [
      { fish: "brook trout, brown trout and Atlantic salmon", windows: TROUT },
      { fish: "other trout and salmon", windows: ALL },
    ],
    words: "Brook trout, brown trout and Atlantic salmon may be kept from the last Saturday in April to September 30, other trout and salmon all year",
  },
  "Last Saturday in April | August 14th for Brook Trout, Brown Trout, and Atlantic Salmon. September 30th for all other Trout and Salmon.": {
    keep: [{ fish: "trout and salmon", windows: [{ from: "last-sat-apr", to: "08-14" }] }],
    words: "Trout and salmon may be kept in that season",
  },
  "Brook Trout: Last Saturday in April. Brown and Rainbow Trout: January 1st | Brook Trout: September 30th. Brown and Rainbow Trout: December 31st": {
    keep: [
      { fish: "brook trout", windows: TROUT },
      { fish: "brown and rainbow trout", windows: ALL },
    ],
    words: "Brook trout may be kept from the last Saturday in April to September 30, brown and rainbow trout all year",
  },
  "Closed; except for children under 12 the possession season is open. | Closed; except for children under 12 the possession season is open.": {
    keep: [{ fish: "all trout", windows: [] }],
    words: "No trout may be kept, except by children under 12",
  },
  "Brook and Brown Trout: Last Saturday in April. Rainbow Trout: January 1st | Brook and Brown Trout: September 30th. Rainbow Trout: December 31st": {
    keep: [
      { fish: "brook and brown trout", windows: TROUT },
      { fish: "rainbow trout", windows: ALL },
    ],
    words: "Brook and brown trout may be kept from the last Saturday in April to September 30, rainbow trout all year",
  },
  "Brook and Brown Trout: Last Saturday in April. All other species of trout and salmon: April 1st | Brook and Brown Trout: September 30th. All other species of trout and salmon: December 31st": {
    keep: [
      { fish: "brook and brown trout", windows: TROUT },
      { fish: "other trout and salmon", windows: [{ from: "04-01", to: "12-31" }] },
    ],
    words: "Brook and brown trout may be kept from the last Saturday in April to September 30, other trout and salmon April 1 to December 31",
  },
};

/** Closures the layer gives as sentences, read against the 2026 digest. */
const CLOSURES: Record<string, RegWindow[]> = {
  "Closed to fishing January 1 - March 31: From 300 feet upstream of DNR weir to Spencers Bridge.": [{ from: "01-01", to: "03-31" }],
  "Closed to fishing September 1 - November 14 and January 1 - March 31: From 300 feet downstream of the DNR weir to the boundary with Manistee Lake (power line crossing downstream of Stronach Road Bridge).": [
    { from: "09-01", to: "11-14" },
    { from: "01-01", to: "03-31" },
  ],
  "Closed to fishing April 1 - June 15: Kleber Dam downstream to Red Bridge.": [{ from: "04-01", to: "06-15" }],
  "Closed to fishing April 1 - May 14: Alverno Dam downstream to Mograin Bridge.": [{ from: "04-01", to: "05-14" }],
  "Closed to fishing from January 1 - March 31: US 31 bridge at Veteran's Park downstream to Platte Lake.": [{ from: "01-01", to: "03-31" }],
  "Closed to fishing August 1 - November 15: Within 300 feet upstream and downstream of lamprey barrier and fish passage facility.": [{ from: "08-01", to: "11-15" }],
  "Closed to fishing March 23 - April 23: Lake James Dam downstream to Houghton Lake.": [{ from: "03-23", to: "04-23" }],
  "Closed to fishing April 1 - June 10: Confluence with tailrace canal upstream to Victoria Dam, including tailrace canal.": [{ from: "04-01", to: "06-10" }],
  "Closed to fishing April 1 - June 30: Prickett Dam downstream to mouth of Clear Creek.": [{ from: "04-01", to: "06-30" }],
  "Closed to fishing April 1 - June 30: Between dam and downstream most foot bridge from M-28.": [{ from: "04-01", to: "06-30" }],
  "Closed to fishing August 15 - Friday before the last Saturday in April: From lower falls to mouth.": [{ from: "08-15", to: "fri-before-last-sat-apr" }],
  "Closed to fishing December 1 - Friday before last Saturday in April: Between DNR lamprey weir and Legget Road.": [{ from: "12-01", to: "fri-before-last-sat-apr" }],
  // The digest: November 16 to July 31 within 100 feet, August 1 to November 15 within 300 feet. Together, all year.
  "Closed to fishing August 1 - July 31: Within 100 feet upstream and downstream of lamprey barrier and fish passage facility.": ALL,
  "Research Area - Closed to All Fishing": ALL,
  // Two closures hang on whether a weir is in place, which no calendar says. They stay unlisted, and those stretches carry WEIR_NOTE instead:
  // the Boardman at Front Street, and the Platte within 300 feet of its weirs.
  "Closed to fishing year round within 300 feet of DNR weir.": ALL,
  "Closed to fishing year round: Foote Dam to the downstream edge of the dam apron.": ALL,
};

/** Water that is a trout type in season and flies only, no kill, in the cold months. The layer carries only the flies half. */
const flies = (type: 1 | 2, from: string, open: string, sizes: string): Partial<RegReach> => ({
  type: `Type ${type} / flies`,
  fishing: [{ from, to: "09-30" }],
  keep: [{ fish: "trout and salmon", windows: TROUT }],
  season: `${open}. From the last Saturday in April to September 30 it is Type ${type} water, and trout and salmon may be kept. The rest of the open season is artificial flies only, and no trout may be kept, except by children under 12.`,
  sizes: `${sizes} in Type ${type} season. In flies-only season, children under 12 may keep one trout from 8 to 12 in`,
  limit: `In Type ${type} season, 5 fish, with no more than 3 trout 15 in or longer. In flies-only season, none, except one trout for children under 12.`,
  tackle: `In Type ${type} season, artificial lures and all types of natural bait. In flies-only season, artificial flies only, and nothing scented in the water or on shore.`,
});
const TYPE_1_SIZES = "Minimum size: brook trout 7 in, brown trout 8 in, other trout and salmon 10 in";
const BOUNDARY = "Michigan-Wisconsin boundary water.";
const WEIR_NOTE = "Closed whenever the weir is in place. When it is out, the season below applies.";
/** The St. Marys, which the layer leaves out. From the 2026 digest, page 18. */
const GREAT_LAKES = {"type": "Great Lakes rules", "fishing": [{"from": "01-01", "to": "12-31"}], "keep": [{"fish": "trout and salmon", "windows": [{"from": "01-01", "to": "12-31"}]}], "closures": [], "season": "Open to fishing all year. Trout and salmon may be kept all year. The St. Marys joins two Great Lakes, so it carries Great Lakes rules and not inland trout stream rules.", "sizes": "Minimum size: trout and salmon 10 in. Lake trout and splake have their own", "limit": "5 trout and salmon, with no more than 3 of any one kind, except that all 5 may be coho, Chinook or pink salmon. 5 more pink salmon from the last Saturday in April to September 30. Lake trout and splake have a limit of their own.", "tackle": ""} satisfies Partial<RegReach>;

/** Rules the layer's columns do not carry whole, or carry wrong. From the 2026 digest, pages 24, 25, 45 and 46. */
const SPECIAL: Record<string, Partial<RegReach>> = {
  GR11: flies(1, "10-01", "Open to fishing all year", TYPE_1_SIZES),
  GR12: flies(1, "04-01", "Open to fishing April 1 to September 30", TYPE_1_SIZES),
  GR17: flies(2, "10-01", "Open to fishing all year", "Minimum size: brook trout 7 in, brown trout 12 in, other trout and salmon 10 in"),
  GR19: {
    type: "Lures / Type 4",
    fishing: ALL,
    keep: [
      { fish: "brook and brown trout", windows: [{ from: "last-sat-apr", to: "08-31" }] },
      { fish: "rainbow trout", windows: ALL },
    ],
    season:
      "Open to fishing all year, under two sets of rules. From the last Saturday in April to August 31, artificial lures only, and trout and salmon may be kept. From September 1 to the Friday before the last Saturday in April, Type 4 rules, but brook and brown trout must go back.",
    sizes: "Minimum size: brook and brown trout 8 in, rainbow trout and salmon 10 in. No brook or brown trout over 14 in and under 18 in may be kept",
    limit:
      "To August 31, 2 trout or salmon, with no more than 1 brown trout 18 in or longer and no more than 1 rainbow trout. From September 1, 1 rainbow trout, 0 brook trout and 0 brown trout; the digest does not say how many salmon.",
    tackle: "To August 31, artificial lures only. From August 1 to November 15, single-pointed hooks and jigs no more than 1/2 in from point to shank, or treble hooks no more than 3/8 in and only on artificial lures.",
  },
  "Type 1 - MWBS": {
    type: "Boundary water",
    season: `${BOUNDARY} Open to fishing from the last Saturday in April to September 30, and shut to all fishing the rest of the year. Trout and salmon may be kept in that season.`,
    sizes: "Minimum size: brook trout 8 in, brown trout 12 in",
    limit: "5 fish.",
  },
  // Trout have a season here and other fish have theirs, so the water is not simply open or shut.
  "Non Designated - MWBS": {
    type: "Boundary water",
    fishing: null,
    keep: null,
    closures: null,
    closureText: undefined,
    season: `${BOUNDARY} Trout and salmon may be kept from the last Saturday in April to September 30. Other fish have seasons of their own.`,
    todayNote: "Trout and salmon season runs from the last Saturday in April to September 30. Other fish have seasons of their own.",
    sizes: "Minimum size: trout and salmon 7 in",
    limit: "5 fish.",
  },
};

/** The layer clips some of its lakes' names. */
const LAKE_NAMES: Record<string, string> = { "Constantine Impoundmen": "Constantine Impoundment", "Three Rivers Imp.": "Three Rivers Impoundment", "Dollarvile Flooding": "Dollarville Flooding", "Boney Falls Dam": "Boney Falls Dam Pond", "Little Bull Dam": "Little Bull Dam Pond", "Portland Municipal Dam": "Portland Municipal Dam Pond", "Lake Saint Helen": "Lake St. Helen", "Bay Lake, East": "East Bay Lake", "No Name": "", "Grayling Electric": "Grayling Electric Pond" };

type Attrs = Record<string, string | number | null>;
const text = (v: string | number | null | undefined) =>
  String(v ?? "")
    .replace(/[“”]/g, '"')
    .replace(/[’]/g, "'")
    .replace(/\s+/g, " ")
    .replace(/Artifical/g, "Artificial")
    .replace(/Mini?mum size lim[i]?t/g, "Minimum size limit")
    .trim();
/** The layer mixes "September 30" with "September 30th". */
const phrase = (a: unknown, b: unknown) => `${text(a as string)} | ${text(b as string)}`.replace(/\b30(?!th)\b/g, "30th");

const maps = JSON.parse(readFileSync(path.join(DATA, "river-maps.json"), "utf8")) as {
  kmPerUnit: number;
  origin: { lat: number; lon: number };
  rivers: Record<string, { d: string; dot: Pt; ends?: { mouth: Pt } }>;
};
const drawn = JSON.parse(readFileSync(path.join(DATA, "river-lines.json"), "utf8")).lines as Record<string, string>;
const places = JSON.parse(readFileSync(path.join(DATA, "atlas-places.json"), "utf8")) as { towns: { name: string; p: Pt }[] };
const perDegree = 111.2 / maps.kmPerUnit;
const fit = ([lon, lat]: Pt): Pt => [(lon - maps.origin.lon) * Math.SQRT1_2 * perDegree, (maps.origin.lat - lat) * perDegree];
const unfit = ([x, y]: Pt): Pt => [maps.origin.lon + x / perDegree / Math.SQRT1_2, maps.origin.lat - y / perDegree];
/** Kilometers between two plate points. */
const km = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]) * maps.kmPerUnit;
const MILE = 1.609344;
const parse = (d: string): Pt[][] =>
  d
    .split("M")
    .slice(1)
    .map((l) => l.split("L").map((p) => p.trim().split(" ").map(Number) as Pt));

/** Kilometers from a point to a segment. */
function perp(p: Pt, a: Pt, b: Pt): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy) * maps.kmPerUnit;
}

function inRings(p: Pt, rings: Pt[][]): boolean {
  let inside = false;
  for (const r of rings)
    for (let i = 0, j = r.length - 1; i < r.length; j = i++)
      if (r[i][1] > p[1] !== r[j][1] > p[1] && p[0] < ((r[j][0] - r[i][0]) * (p[1] - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) inside = !inside;
  return inside;
}

interface Feature {
  attributes: Attrs;
  geometry?: { paths?: Pt[][]; rings?: Pt[][] };
}

/** Everything on a layer within `reach` meters of the points, page by page. */
async function near(layer: string, points: Pt[], reach: number): Promise<Feature[]> {
  const out = new Map<unknown, Feature>();
  for (let i = 0; i < points.length; i += 400) {
    for (let offset = 0, more = true; more; ) {
      const body = new URLSearchParams({
        f: "json",
        where: "isActive = 1",
        geometry: JSON.stringify({ points: points.slice(i, i + 400).map((p) => unfit(p).map((n) => Number(n.toFixed(5)))), spatialReference: { wkid: 4326 } }),
        geometryType: "esriGeometryMultipoint",
        inSR: "4326",
        spatialRel: "esriSpatialRelIntersects",
        ...(reach ? { distance: String(reach), units: "esriSRUnit_Meter" } : {}),
        outFields: "*",
        outSR: "4326",
        maxAllowableOffset: "0.0001",
        orderByFields: "OBJECTID",
        resultOffset: String(offset),
      });
      const ask = async (tries: number): Promise<{ features?: Feature[]; exceededTransferLimit?: boolean; error?: { message: string } }> => {
        try {
          const res = await (await fetch(`${layer}/query`, { method: "POST", body, signal: AbortSignal.timeout(45_000) })).json();
          if (res.error) throw new Error(JSON.stringify(res.error));
          return res;
        } catch (e) {
          if (!tries) throw e;
          await new Promise((r) => setTimeout(r, 1500));
          return ask(tries - 1);
        }
      };
      const { features = [], exceededTransferLimit } = await ask(3);
      for (const f of features) out.set(f.attributes.OBJECTID, f);
      offset += features.length;
      more = !!exceededTransferLimit && features.length > 0;
    }
  }
  return [...out.values()];
}

interface Step {
  a: Pt;
  b: Pt;
  km: number;
  /** Stretch key: "[Branch: ]rule", "lake: Name", or "" for no rule. */
  key: string;
  attrs: Attrs | null;
  /** River kilometers to the mouth. */
  down: number;
  next: number[];
}

/** The rule a DNR stream carries, as river-reg-names.ts spells it. */
function ruleOf(a: Attrs): string {
  const closure = text(a.SpawningClosure);
  // One type on the layer, two seasons in the digest: the Menominee below its first dam is open all year.
  if (text(a.StreamType) === "Non Designated - MWBS" && /^January 1st/.test(text(a.FSeasonStart))) return "Non Designated - MWBS, all year";
  return CLOSURES[closure] === ALL ? closure : `${text(a.GearRestriction) || text(a.StreamType)}${closure ? ` / ${closure}` : ""}`;
}

/** Walk the drawn line in short steps and put the DNR's rule on each. */
async function walk(id: string): Promise<{ steps: Step[]; main: string; typedPonds: string[] }> {
  const lines = parse(drawn[id]);
  const steps: Step[] = [];
  for (const line of lines)
    line.slice(1).forEach((b, i) => {
      const a = line[i];
      const n = Math.max(1, Math.ceil(km(a, b) / 0.1));
      for (let k = 0; k < n; k++) {
        const at = (t: number): Pt => [a[0] + ((b[0] - a[0]) * t) / n, a[1] + ((b[1] - a[1]) * t) / n];
        steps.push({ a: at(k), b: at(k + 1), km: km(a, b) / n, key: "", attrs: null, down: Infinity, next: [] });
      }
    });

  const ask: Pt[] = [];
  let run = Infinity;
  for (const s of steps) {
    if (run >= 0.2) {
      ask.push(s.a);
      run = 0;
    }
    run += s.km;
  }
  const [streams, lakes] = await Promise.all([near(LAYER, ask, 300), near(LAKES, ask, 0)]);

  // Stream segments by grid square, half a kilometer or so on a side.
  const CELL = 0.08;
  const grid = new Map<string, { a: Pt; b: Pt; attrs: Attrs }[]>();
  for (const f of streams)
    for (const p of f.geometry?.paths ?? []) {
      const pts = p.map(fit);
      pts.slice(1).forEach((b, i) => {
        const a = pts[i];
        const [x0, x1, y0, y1] = [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])].map((v) => Math.floor(v / CELL));
        for (let x = x0 - 1; x <= x1 + 1; x++) for (let y = y0 - 1; y <= y1 + 1; y++) grid.set(`${x},${y}`, [...(grid.get(`${x},${y}`) ?? []), { a, b, attrs: f.attributes }]);
      });
    }
  const ponds = lakes.map((l) => ({ name: text(l.attributes.DNRName), rings: (l.geometry?.rings ?? []).map((r) => r.map(fit)) }));

  const named = new Map<string, number>();
  const typedPonds = new Map<string, number>();
  const heading = (s: { a: Pt; b: Pt }) => Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]);
  for (const s of steps) {
    const mid: Pt = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2];
    let best = 0.25;
    for (const c of grid.get(`${Math.floor(mid[0] / CELL)},${Math.floor(mid[1] / CELL)}`) ?? []) {
      // A named river beats the nameless side channel beside it, and a line that runs our way beats a creek that crosses.
      const cost = perp(mid, c.a, c.b) + (c.attrs.DNRName ? 0 : 0.05) + 0.03 * Math.abs(Math.sin(heading(s) - heading(c)));
      if (cost < best) [best, s.attrs] = [cost, c.attrs];
    }
    if (s.attrs?.DNRName) named.set(text(s.attrs.DNRName), (named.get(text(s.attrs.DNRName)) ?? 0) + s.km);
    const pond = ponds.find((l) => inRings(mid, l.rings));
    s.key = s.attrs ? ruleOf(s.attrs) : "";
    // The lake layer still has ponds whose dams are gone, so a stream type wins over one.
    if (pond && (!s.key || s.key === "Unclassified" || NAMES[id]?.lakes?.includes(pond.name))) s.key = `lake: ${LAKE_NAMES[pond.name] ?? pond.name}`;
    else if (pond) typedPonds.set(pond.name, (typedPonds.get(pond.name) ?? 0) + s.km);
  }
  // A closure around a weir is shorter than a step. Any part of a step it touches is closed.
  // Year-round ones go last, so a season's closure around one does not cover it.
  const allYear = (f: Feature) => Number(CLOSURES[text(f.attributes.SpawningClosure)] === ALL);
  for (const f of streams.toSorted((a, b) => allYear(a) - allYear(b))) {
    if (!f.attributes.SpawningClosure) continue;
    const pts = (f.geometry?.paths ?? []).flatMap((p) => p.map(fit));
    if (pts.slice(1).reduce((t, p, i) => t + km(pts[i], p), 0) > 0.5) continue;
    for (const p of pts) {
      const [near] = steps.map((s, i) => ({ i, d: perp(p, s.a, s.b) })).sort((a, b) => a.d - b.d);
      if (near.d < 0.1) [steps[near.i].attrs, steps[near.i].key] = [f.attributes, ruleOf(f.attributes)];
    }
  }
  const main = NAMES[id]?.dnr ?? [...named].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
  const fold = NAMES[id]?.fold;
  for (const s of steps) if (s.attrs?.DNRName && !s.key.startsWith("lake: ") && text(s.attrs.DNRName) !== main && !(fold === true || fold?.includes(text(s.attrs.DNRName))) && !(CLOSURES[text(s.attrs.SpawningClosure)] === ALL)) s.key = `${text(s.attrs.DNRName)}: ${s.key}`;

  // Steps that touch are neighbors; loose pieces join at the nearest step.
  const ends = new Map<string, number[]>();
  const spot = (p: Pt) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`;
  steps.forEach((s, i) => [s.a, s.b].forEach((p) => ends.set(spot(p), [...(ends.get(spot(p)) ?? []), i])));
  steps.forEach((s, i) => (s.next = [...new Set([...ends.get(spot(s.a))!, ...ends.get(spot(s.b))!])].filter((j) => j !== i)));
  const mouth = maps.rivers[id].ends?.mouth ?? steps[steps.length - 1].b;
  const seen = new Set<number>();
  const spread = (from: number, down: number) => {
    const queue = [[down, from]];
    while (queue.length) {
      let least = 0;
      for (let q = 1; q < queue.length; q++) if (queue[q][0] < queue[least][0]) least = q;
      const [[d, i]] = queue.splice(least, 1);
      if (seen.has(i)) continue;
      seen.add(i);
      steps[i].down = d;
      for (const j of steps[i].next) if (!seen.has(j)) queue.push([d + steps[j].km, j]);
    }
  };
  spread(steps.reduce((m, s, i) => (km(s.a, mouth) < km(steps[m].a, mouth) ? i : m), 0), 0);
  while (seen.size < steps.length) {
    let join = { gap: Infinity, from: 0, to: 0 };
    const reached = [...seen];
    steps.forEach((s, i) => {
      // Only a piece's own ends can join another piece.
      if (seen.has(i) || (ends.get(spot(s.a))!.length > 1 && ends.get(spot(s.b))!.length > 1)) return;
      for (const j of reached) {
        const gap = Math.min(km(s.a, steps[j].a), km(s.b, steps[j].a));
        if (gap < join.gap) join = { gap, from: j, to: i };
      }
    });
    if (join.gap === Infinity) {
      steps.forEach((s, i) => {
        if (!seen.has(i)) join = { gap: 0, from: reached[0], to: i };
      });
    }
    if (join.gap < 0.3) {
      steps[join.from].next.push(join.to);
      steps[join.to].next.push(join.from);
    }
    spread(join.to, steps[join.from].down + join.gap);
  }
  return { steps, main, typedPonds: [...typedPonds].filter(([, k]) => k > 0.5).map(([n, k]) => `${n || "unnamed"} ${(k / MILE).toFixed(1)} mi`) };
}

/** Runs of touching steps under one key. */
function runs(steps: Step[]): { key: string; at: number[]; km: number }[] {
  const seen = new Set<number>();
  const out: { key: string; at: number[]; km: number }[] = [];
  steps.forEach((s, i) => {
    if (seen.has(i)) return;
    const at: number[] = [];
    const queue = [i];
    seen.add(i);
    while (queue.length) {
      const j = queue.pop()!;
      at.push(j);
      for (const k of steps[j].next)
        if (!seen.has(k) && steps[k].key === s.key) {
          seen.add(k);
          queue.push(k);
        }
    }
    out.push({ key: s.key, at, km: at.reduce((t, j) => t + steps[j].km, 0) });
  });
  return out;
}

/** Scraps are the layer and the drawn line disagreeing about a bend, not a rule. Closures and gear water stay however short. */
function smooth(steps: Step[], keep: (key: string) => boolean) {
  const LEAST = 0.4;
  for (let pass = 0; pass < 400; pass++) {
    const scraps = runs(steps)
      .filter((r) => r.km < LEAST && !keep(r.key) && !/ \/ |[Cc]losed|GR\d/.test(r.key))
      .sort((a, b) => a.km - b.km);
    let changed = false;
    for (const { key, at } of scraps) {
      const beside = new Map<string, { n: number; attrs: Attrs | null }>();
      for (const i of at) for (const j of steps[i].next) if (steps[j].key !== key && steps[j].key && !/ \/ |[Cc]losed/.test(steps[j].key)) beside.set(steps[j].key, { n: (beside.get(steps[j].key)?.n ?? 0) + 1, attrs: steps[j].attrs });
      const [to] = [...beside].sort((a, b) => b[1].n - a[1].n);
      if (!to) continue;
      for (const i of at) [steps[i].key, steps[i].attrs] = [to[0], to[1].attrs];
      changed = true;
      break;
    }
    if (!changed) return;
  }
}

const NO_NAME = "Lake or pond on the river";

/** Steps back into as few lines as they make. */
function draw(steps: Step[], at: number[]): string {
  const lines: Pt[][] = [];
  for (const i of [...at].sort((a, b) => a - b)) {
    const last = lines[lines.length - 1];
    const { a, b } = steps[i];
    if (last && spotOf(last[last.length - 1]) === spotOf(a)) last.push(b);
    else lines.push([a, b]);
  }
  return lines
    .map((l) => {
      // Points put in for the walk come back out.
      const kept = l.filter((p, i) => i === 0 || i === l.length - 1 || perp(p, l[i - 1], l[i + 1]) > 0.002);
      return `M${kept.map(spotOf).join("L")}`;
    })
    .join("");
}
const spotOf = (p: Pt) => `${Number(p[0].toFixed(3))} ${Number(p[1].toFixed(3))}`;

function build(id: string, steps: Step[], main: string, log: (s: string) => void): RiverRegs | null {
  const aside: { at: number[]; to: string; attrs: Attrs | null }[] = [];
  // Ending a type a few hundred yards from a falls or a dam is the digest's doing when we have a name for it.
  const given = NAMES[id] ?? {};
  smooth(steps, (key) => key === "Type 3" && !!given.names?.[key]);
  for (const [from, to] of Object.entries(given.as ?? {})) {
    const [key, n] = from.split("#");
    const pieces = runs(steps)
      .filter((r) => r.key === key && (n === undefined || r.km >= 0.1))
      .map((r) => ({ ...r, top: Math.max(...r.at.map((i) => steps[i].down)) }))
      .sort((a, b) => b.top - a.top);
    const attrs = steps.find((s) => s.key === to)?.attrs ?? null;
    if (!pieces.length || (to && !attrs)) throw new Error(`"as" does not fit: ${from} -> ${to}`);
    // Counted down the river as first found, so a list of them holds still.
    aside.push(...(n === undefined ? pieces : [pieces[Number(n)]]).map(({ at }) => ({ at, to, attrs })));
  }
  for (const { at, to, attrs } of aside) 
    for (const i of at) {
      // A hook rule is the water's own, whatever type it is moved to.
      const tackle = steps[i].attrs?.Tackle;
      [steps[i].key, steps[i].attrs] = [to, attrs && /unlawful/.test(text(tackle)) ? { ...attrs, Tackle: tackle! } : attrs];
    }
  // What is left of a scrap nobody named is not worth a line in the list, and saying "check" of it is safe.
  const totals = new Map<string, number>();
  for (const s of steps) totals.set(s.key, (totals.get(s.key) ?? 0) + s.km);
  if (given.names) for (const s of steps) if (s.key && !given.names[s.key] && !s.key.startsWith("lake: ") && totals.get(s.key)! < 1 && !/ \/ |[Cc]losed|GR\d/.test(s.key)) [s.key, s.attrs] = ["", null];
  const town = (p: Pt) => {
    const [t] = places.towns.map((x) => ({ n: x.name, d: km(x.p, p) })).sort((a, b) => a.d - b.d);
    const ll = unfit(p);
    return `${ll[1].toFixed(4)},${ll[0].toFixed(4)} (${t.d.toFixed(1)} km ${t.n})`;
  };
  const all = runs(steps);
  const bareMiles = Number((all.filter((r) => !r.key).reduce((s, r) => s + r.km, 0) / MILE).toFixed(1));
  const wants = given.names ?? {};
  const byKey = new Map<string, { at: number[]; km: number; top: number }[]>();
  for (const r of all.filter((r) => r.key && (r.km >= 0.1 || / \/ |[Cc]losed/.test(r.key)))) {
    const top = Math.max(...r.at.map((i) => steps[i].down));
    byKey.set(r.key, [...(byKey.get(r.key) ?? []), { ...r, top }]);
  }
  const typed = [...byKey.keys()].filter((k) => !k.startsWith("lake: "));
  const reaches: (RegReach & { top: number })[] = [];
  const listed = Object.values(wants).flat();
  const wrong: string[] = [];
  for (const [key, pieces] of byKey) {
    pieces.sort((a, b) => b.top - a.top);
    const lake = key.startsWith("lake: ") ? key.slice(6) : null;
    const branch = /^(.+?): (?!From|Foote|US|Lake|Between|Confluence|Within|Down|Kleb|Alv|Pric)/.exec(key)?.[1];
    // One rule on a whole stream needs no digest to name it.
    const plain = lake !== null ? lake || NO_NAME : branch && !typed.some((k) => k !== key && k.startsWith(`${branch}: `)) ? branch : !branch && typed.filter((k) => !/^[^/]+?: /.test(k)).length === 1 && !typed.some((k) => k === `${main}: `) ? "The whole river on this map" : undefined;
    const label = wants[key] ?? plain;
    const groups = Array.isArray(label) ? pieces : [{ at: pieces.flatMap((p) => p.at), km: pieces.reduce((s, p) => s + p.km, 0), top: pieces[0].top }];
    const shown = label === undefined ? pieces : groups;
    if (label === undefined || (Array.isArray(label) && label.length !== pieces.length)) wrong.push(`${key}: ${pieces.length} stretch(es), ${Array.isArray(label) ? label.length : 0} name(s)`);
    shown.forEach((g, i) => {
      const order = [...g.at].sort((a, b) => steps[b].down - steps[a].down);
      const name = Array.isArray(label) ? label[i] : label;
      log(`  [${key.slice(0, 90)}] ${i} ${(g.km / MILE).toFixed(1)} mi ${steps[order[0]].down.toFixed(0)}->${steps[order[order.length - 1]].down.toFixed(0)}  ${town(steps[order[0]].a)} -> ${town(steps[order[order.length - 1]].b)}  ${name ?? "UNNAMED"}`);
      const midStep = steps[order[Math.floor(order.length / 2)]];
      const line = { miles: Number((g.km / MILE).toFixed(g.km < 1 ? 2 : 1)), d: draw(steps, g.at), mid: spotOf(midStep.a).split(" ").map(Number) as Pt, top: g.top };
      if (lake !== null) {
        reaches.push({ type: "Lake", name: name ?? "", ...line, fishing: null, keep: null, closures: null, season: "", sizes: "", limit: "", tackle: "" });
        return;
      }
      reaches.push({ ...rulesFor(order.map((i) => steps[i]), key, log), name: name ?? "", ...line });
    });
  }
  log(`  drawn river with no rule on it: ${bareMiles} mi${bareMiles ? `, near ${all.filter((r) => !r.key).sort((a, b) => b.km - a.km).slice(0, 3).map((r) => `${town(steps[r.at[0]].a)} ${(r.km / MILE).toFixed(1)} mi`).join("; ")}` : ""}`);
  for (const key of Object.keys(wants)) if (!byKey.has(key)) wrong.push(`no such stretch: ${key}`);
  if (wrong.length) {
    log(`  NOT WRITTEN. Names needed:\n    ${wrong.join("\n    ")}`);
    return null;
  }
  reaches.sort((a, b) => b.top - a.top);
  if (given.asListed) reaches.sort((a, b) => listed.indexOf(a.name) - listed.indexOf(b.name));
  // A river of lakes gets one line for them, not a dozen.
  const lakes = reaches.filter((r) => r.type === "Lake");
  if (lakes.length > 3) {
    const longest = lakes.toSorted((a, b) => b.miles - a.miles)[0];
    const names = [...new Set(lakes.map((l) => l.name).filter((n) => n !== NO_NAME))];
    const one = { ...longest, name: `Lakes and ponds on the line: ${names.slice(0, -1).join(", ")} and ${names.at(-1)}`, miles: Number(lakes.reduce((t, l) => t + l.miles, 0).toFixed(1)), d: lakes.map((l) => l.d).join("") };
    reaches.splice(0, reaches.length, ...reaches.filter((r) => r.type !== "Lake"), one);
  }
  // Water the layer leaves out is one stretch under Great Lakes rules. Only the St. Marys is.
  if (!reaches.length) return { bareMiles: 0, reaches: [{ ...GREAT_LAKES, name: "The whole river on this map", miles: Number((steps.reduce((t, s) => t + s.km, 0) / MILE).toFixed(1)), d: draw(steps, steps.map((_, i) => i)), mid: steps[Math.floor(steps.length / 2)].a, }] };
  return { bareMiles, ...(given.bareNote ? { bareNote: given.bareNote } : {}), reaches: reaches.map(({ top: _top, ...r }) => (r.type !== "Lake" && !r.closures && !r.todayNote ? { ...r, todayNote: WEIR_NOTE } : r)) };
}

/**
 * What a column says along a stretch. Hook rules can cover part of one, and
 * must not be lost: the commonest comes first, then the others and where.
 */
function along(steps: Step[], read: (a: Attrs) => string): string {
  const said = new Map<string, { km: number; down: number }>();
  const total = steps.reduce((t, s) => t + s.km, 0);
  for (const s of steps) {
    const words = read(s.attrs!);
    const was = said.get(words) ?? { km: 0, down: 0 };
    said.set(words, { km: was.km + s.km, down: was.down + s.down * s.km });
  }
  const [most, ...rest] = [...said].sort((a, b) => b[1].km - a[1].km);
  const middle = steps.reduce((t, s) => t + s.down * s.km, 0) / total;
  return [most[0], ...rest.filter(([words]) => words).map(([words, v]) => `On ${Math.max(0.1, v.km / MILE).toFixed(1)} miles of it, ${v.down / v.km < middle ? "toward the lower end" : "toward the upper end"}: ${words}`)].join(" ");
}

function rulesFor(steps: Step[], key: string, log: (s: string) => void): Omit<RegReach, "name" | "miles" | "d" | "mid"> {
  const a = steps[0].attrs!;
  const gear = text(a.GearRestriction);
  const closure = text(a.SpawningClosure);
  const closures = closure ? (CLOSURES[closure] ?? null) : [];
  const closureText = closure ? { closureText: `${closure.replace(/\.$/, "")}.` } : {};
  if (closures === ALL) return { type: "Closed all year", fishing: ALL, keep: [], closures, season: "", ...closureText, sizes: "", limit: "", tackle: "" };
  const tackle = along(steps, (x) => text(gear ? x.GRTackle : x.Tackle));
  const streamType = text(a.StreamType);
  // The Menominee below its first dam is open all year, and the layer has that right.
  const special = streamType === "Non Designated - MWBS" && /^January 1st/.test(text(a.FSeasonStart)) ? { type: "Boundary water" } : SPECIAL[gear || streamType];
  const fishing = FISHING[gear ? phrase(a.GRFSeasonStart, a.GRFSeasonEnd) : phrase(a.FSeasonStart, a.FSeasonEnd)];
  const keep = KEEP[gear ? phrase(a.GRPSeasonStart, a.GRPSeasonEnd) : phrase(a.PSeasonStart, a.PSeasonEnd)];
  if (!special && (!fishing || !keep || !closures)) log(`    not understood, page will say to check: ${key} ${JSON.stringify([gear ? phrase(a.GRFSeasonStart, a.GRFSeasonEnd) : phrase(a.FSeasonStart, a.FSeasonEnd), gear ? phrase(a.GRPSeasonStart, a.GRPSeasonEnd) : phrase(a.PSeasonStart, a.PSeasonEnd), closure])}`);
  return {
    type: gear ? (/flies only/i.test(tackle) ? "Flies only" : "Lures only") : /^Type \d/.test(text(a.StreamType)) ? text(a.StreamType).slice(0, 6) : "No type",
    fishing: fishing?.windows ?? null,
    keep: keep?.keep ?? null,
    closures,
    season: fishing && keep ? `${fishing.words}. ${keep.words}.` : "",
    ...closureText,
    sizes: gear ? text(a.GRSL) : along(steps, (x) => `Minimum size: brook trout ${x.BKT} in, brown trout ${x.BNT} in, rainbow trout and steelhead ${x.RBT} in, Chinook and coho ${x.CHS} in`),
    limit: along(steps, (x) => text(gear ? x.GRDPL : x.DPL)),
    tackle,
    ...special,
  };
}

/** A river the page has no line for: its stretches by name, under the plain rules of their type. */
async function unmapped(id: string): Promise<RiverRegs> {
  const reaches: RegReach[] = [];
  for (const { name, type } of NAMES[id].noLine!) {
    const params = new URLSearchParams({ f: "json", where: `StreamType = '${type}' AND GearRestriction IS NULL AND SpawningClosure IS NULL AND isActive = 1`, outFields: "*", returnGeometry: "false", resultRecordCount: "1", orderByFields: "OBJECTID" });
    const { features } = (await (await fetch(`${LAYER}/query?${params}`)).json()) as { features: Feature[] };
    const step: Step = { a: [0, 0], b: [0, 0], km: 1, key: type, attrs: features[0].attributes, down: 0, next: [] };
    reaches.push({ ...rulesFor([step], type, console.log), name, miles: 0, d: "", mid: maps.rivers[id].dot });
  }
  return { bareMiles: 0, reaches };
}

async function main() {
  const meta = (await (await fetch(`${LAYER}?f=json`)).json()) as { editingInfo?: { dataLastEditDate?: number; lastEditDate?: number } };
  const edited = meta.editingInfo?.dataLastEditDate ?? meta.editingInfo?.lastEditDate;
  const file = existsSync(OUT) ? (JSON.parse(readFileSync(OUT, "utf8")) as { rivers: Record<string, RiverRegs> }) : { rivers: {} };
  const only = process.argv.slice(2);
  const ids = (only.length ? only : Object.keys(maps.rivers)).filter((id) => (drawn[id] || NAMES[id]?.noLine) && !SAME_LINE[id]);
  let refused = 0;
  const queue = [...ids];
  const reports = new Map<string, string>();
  // A few at a time, to be fair to the DNR's server.
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let id = queue.shift(); id; id = queue.shift()) {
        const out: string[] = [`\n${id}`];
        try {
          if (!drawn[id]) {
            file.rivers[id] = await unmapped(id);
            reports.set(id, `\n${id}\n  no line; ${file.rivers[id].reaches.length} stretch(es) by name`);
            continue;
          }
          const { steps, main: name, typedPonds } = await walk(id);
          if (typedPonds.length) out.push(`  typed stream through a DNR lake: ${typedPonds.join(", ")}`);
          const built = build(id, steps, name, (s) => out.push(s));
          if (built) file.rivers[id] = withLocalRules(id, built);
          else refused++;
        } catch (e) {
          refused++;
          out.push(`  FAILED ${String(e)}`);
        }
        reports.set(id, out.join("\n"));
      }
    }),
  );
  for (const id of ids) console.log(reports.get(id));
  console.log(`\n${ids.length - refused} built, ${refused} refused`);

  writeFileSync(
    OUT,
    JSON.stringify({
      source: { title: "Michigan DNR: Trout and Salmon Inland Stream Regulation Types (map layer)", url: LAYER },
      layerEdited: edited ? new Date(edited).toISOString().slice(0, 10) : null,
      ...VALID,
      sameLine: SAME_LINE,
      rivers: Object.fromEntries(Object.entries(file.rivers).sort(([a], [b]) => a.localeCompare(b))),
    }) + "\n",
  );
  if (refused) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
