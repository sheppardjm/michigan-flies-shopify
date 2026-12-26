/**
 * Build `src/data/river-regs.json`: the stretches of a river's page map that
 * carry different trout and salmon rules, from the Michigan DNR's regulation
 * layer. `pnpm build-river-regs [riverId ...]`, or no ids for every river
 * listed in RIVERS below.
 *
 * To add a river: give its DNR name here, run the script, and it prints every
 * stretch with its ends. Name each one from the printed digest, upstream first
 * within its type, and run it again. It writes nothing for a river whose names
 * do not match its stretches.
 *
 * Seasons are matched whole against the DNR's own phrases. A phrase that is
 * not listed becomes null, and the page says to check the DNR guide.
 *
 * When a new digest comes out: read its dates, change VALID, and rebuild.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { RegReach, RegWindow, RiverRegs } from "../src/lib/river-regs";

const LAYER = "https://services3.arcgis.com/Jdnp1TjADvSDxMAX/arcgis/rest/services/DNRFisheriesTroutRegsOPENDATA/FeatureServer/0";
const DATA = path.join(__dirname, "../src/data");
const OUT = path.join(DATA, "river-regs.json");
/** Cover of the 2026 digest: "Rules apply from April 1, 2026 – March 31, 2027". */
const VALID = { validFrom: "2026-04-01", validThrough: "2027-03-31" };

type Pt = [number, number];

/** Still water on the river's line. The stream layer calls it unclassified and open; lakes have rules of their own, so the page says to check. */
interface Lake {
  lake: string;
}
type Name = string | Lake;

/**
 * Names by rule: a list runs in order down the river, one name to a stretch;
 * a lone name covers every piece, for a stretch the layer cuts up around
 * islands. `branches` are streams under other names that our line follows to
 * its source; their rules are listed as "Branch name: rule". `up` is the end the river flows from. Ends are the 2026 digest's.
 */
const RIVERS: Record<string, { dnr: string; branches?: string[]; up: "north" | "south" | "east" | "west"; names: Record<string, Name | Name[]> }> = {
  "pentwater-river": { dnr: "Pentwater River", up: "south", names: { "Type 4": "Hart Dam to Pentwater Lake (Longbridge Road)" } },
  "north-branch-pentwater-river": {
    dnr: "North Branch Pentwater River",
    up: "east",
    names: { "Type 1": "Upstream of Oceana Drive", "Type 4": "Oceana Drive to the main Pentwater" },
  },
  "little-manistee": {
    dnr: "Little Manistee River",
    up: "east",
    names: {
      // The layer types a last bit of channel past the power line; the digest calls the power line the edge of the lake.
      "Type 1": ["Upstream of Spencer's Bridge (North Peacock Trail)", { lake: "Below the power line at Stronach, where Manistee Lake begins" }],
      "GR13 / Closed to fishing January 1 - March 31: From 300 feet upstream of DNR weir to Spencers Bridge.": ["Spencer's Bridge (North Peacock Trail) to Johnson's Bridge (Johnson Road)"],
      "Type 4 - RBT1 / Closed to fishing January 1 - March 31: From 300 feet upstream of DNR weir to Spencers Bridge.": ["Johnson's Bridge (Johnson Road) to 300 feet above the DNR weir"],
      "Closed to fishing year round within 300 feet of DNR weir.": "Within 300 feet of the DNR weir",
      "Type 4 - RBT1 / Closed to fishing September 1 - November 14 and January 1 - March 31: From 300 feet downstream of the DNR weir to the boundary with Manistee Lake (power line crossing downstream of Stronach Road Bridge).": [
        "300 feet below the DNR weir to the power line below Stronach Road Bridge",
      ],
      Unclassified: [{ lake: "Manistee Lake" }],
    },
  },
  "two-hearted": {
    dnr: "Two Hearted River",
    branches: ["West Branch Two Hearted River"],
    up: "west",
    names: {
      "West Branch Two Hearted River: Type 1": ["The West Branch"],
      "Type 1": ["Foot of the West Branch to High Bridge (County Road 407)"],
      "Type 4": ["High Bridge (County Road 407) to Lake Superior"],
    },
  },
  "au-sable-holy-waters": {
    dnr: "Au Sable River",
    up: "west",
    names: {
      "Type 1": ["Upstream of Business Loop 75 (James Street) in Grayling"],
      "Type 2": ["Business Loop 75 (James Street) in Grayling to Burton's Landing", "McKinley Bridge (Evans Road) to 4001 Bridge"],
      GR1: ["Burton's Landing to Wakeley Bridge (the Holy Waters)"],
      GR2: ["Wakeley Bridge to McMasters Bridge"],
      GR3: ["Mio power line to McKinley Bridge (Evans Road)"],
      "Type 4": ["McMasters Bridge to the Rainbow Bend power line and Mio Pond", "Mio Dam to the Mio power line", "Alcona Dam to the South Branch River"],
      "Type 3": ["End of the Foote Dam apron to Lake Huron"],
      "Closed to fishing year round: Foote Dam to the downstream edge of the dam apron.": "Foote Dam to the end of the dam apron",
      Unclassified: [{ lake: "Mio Pond" }, { lake: "Alcona Pond" }, { lake: "South Branch River to Foote Dam, mostly ponds behind the dams" }],
    },
  },
};

const ALL: RegWindow[] = [{ from: "01-01", to: "12-31" }];
const TROUT: RegWindow[] = [{ from: "last-sat-apr", to: "09-30" }];

/** Fishing season, "start | end". */
const FISHING: Record<string, { windows: RegWindow[]; words: string }> = {
  "January 1st | December 31st": { windows: ALL, words: "Open to fishing all year" },
  "Last Saturday in April | September 30th": { windows: TROUT, words: "Open to fishing from the last Saturday in April to September 30" },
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
  "Closed to fishing year round within 300 feet of DNR weir.": ALL,
  "Closed to fishing year round: Foote Dam to the downstream edge of the dam apron.": ALL,
};

type Attrs = Record<string, string | number | null>;
const text = (v: string | number | null | undefined) =>
  String(v ?? "")
    .replace(/[“”]/g, '"')
    .replace(/[’]/g, "'")
    .replace(/\s+/g, " ")
    .replace(/Artifical/g, "Artificial")
    .replace(/limt/g, "limit")
    .trim();
/** The layer mixes "September 30" with "September 30th". */
const phrase = (a: unknown, b: unknown) => `${text(a as string)} | ${text(b as string)}`.replace(/\b30(?!th)\b/g, "30th");

const km = (a: Pt, b: Pt) => Math.hypot((a[0] - b[0]) * 111.2 * Math.cos((a[1] * Math.PI) / 180), (a[1] - b[1]) * 111.2);
const lengthKm = (l: Pt[]) => l.slice(1).reduce((s, p, i) => s + km(l[i], p), 0);

function perp(p: Pt, a: Pt, b: Pt): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

interface Piece {
  rule: string;
  attrs: Attrs;
  lines: Pt[][];
}

/** Join lines whose ends meet, so one stretch is one piece however the layer cut it. */
function clusters(lines: Pt[][]): Pt[][][] {
  const rest = [...lines];
  const out: Pt[][][] = [];
  while (rest.length) {
    const group = [rest.shift()!];
    for (let grew = true; grew; ) {
      grew = false;
      for (let i = rest.length - 1; i >= 0; i--) {
        if (group.some((g) => g.some((p) => km(p, rest[i][0]) < 0.3 || km(p, rest[i][rest[i].length - 1]) < 0.3))) {
          group.push(...rest.splice(i, 1));
          grew = true;
        }
      }
    }
    out.push(group);
  }
  return out;
}

async function main() {
  const maps = JSON.parse(readFileSync(path.join(DATA, "river-maps.json"), "utf8")) as { kmPerUnit: number; origin: { lat: number; lon: number } };
  const drawn = JSON.parse(readFileSync(path.join(DATA, "river-lines.json"), "utf8")).lines as Record<string, string>;
  const places = JSON.parse(readFileSync(path.join(DATA, "atlas-places.json"), "utf8")) as { towns: { name: string; p: Pt }[] };
  const perDegree = 111.2 / maps.kmPerUnit;
  const fit = ([lon, lat]: Pt): Pt => [(lon - maps.origin.lon) * Math.SQRT1_2 * perDegree, (maps.origin.lat - lat) * perDegree];
  const round = (p: Pt): Pt => [Number(p[0].toFixed(3)), Number(p[1].toFixed(3))];

  const meta = (await (await fetch(`${LAYER}?f=json`)).json()) as { editingInfo?: { dataLastEditDate?: number; lastEditDate?: number } };
  const edited = meta.editingInfo?.dataLastEditDate ?? meta.editingInfo?.lastEditDate;
  const file = existsSync(OUT) ? (JSON.parse(readFileSync(OUT, "utf8")) as { rivers: Record<string, RiverRegs> }) : { rivers: {} };
  const only = process.argv.slice(2);
  let refused = 0;

  for (const id of only.length ? only : Object.keys(RIVERS)) {
    const river = RIVERS[id];
    if (!river) throw new Error(`${id} is not listed in RIVERS`);
    const params = new URLSearchParams({ f: "json", where: `DNRName IN (${[river.dnr, ...(river.branches ?? [])].map((n) => `'${n.replace(/'/g, "''")}'`).join(",")}) AND isActive = 1`, outFields: "*", outSR: "4326", maxAllowableOffset: "0.0001" });
    const res = (await (await fetch(`${LAYER}/query?${params}`)).json()) as { features?: { attributes: Attrs; geometry?: { paths: Pt[][] } }[]; exceededTransferLimit?: boolean; error?: { message: string } };
    if (res.error || !res.features?.length || res.exceededTransferLimit) throw new Error(`${id}: ${res.error?.message ?? "no stretches, or too many for one page"}`);

    const base = drawn[id]
      .split("M")
      .slice(1)
      .map((l) => l.split("L").map((p) => p.trim().split(" ").map(Number) as Pt));
    const segments = base.flatMap((l) => l.slice(1).map((p, i) => [l[i], p] as const));
    const offLine = (p: Pt) => Math.min(...segments.map(([a, b]) => perp(fit(p), a, b))) * maps.kmPerUnit;

    const byRule = new Map<string, Piece>();
    for (const { attributes: a, geometry } of res.features) {
      const closure = text(a.SpawningClosure);
      // Namesakes and arms the page does not draw stay off it.
      const lines = (geometry?.paths ?? []).filter((l) => l.filter((p) => offLine(p) < 0.25).length > l.length / 2);
      if (!lines.length || (!closure && lines.reduce((s, l) => s + lengthKm(l), 0) < 0.05)) continue;
      // Water shut all year is one stretch, whatever type it would have been.
      const branch = a.DNRName === river.dnr ? "" : `${a.DNRName}: `;
      const rule = CLOSURES[closure] === ALL ? closure : branch + `${text(a.GearRestriction) || text(a.StreamType)}${closure ? ` / ${closure}` : ""}`;
      const seen = byRule.get(rule);
      if (seen) seen.lines.push(...lines);
      else byRule.set(rule, { rule, attrs: a, lines });
    }

    const at = (p: Pt) => ({ north: -p[1], south: p[1], east: -p[0], west: p[0] })[river.up];
    const nearest = (p: Pt) => {
      const [t] = places.towns.map((x) => ({ n: x.name, d: Math.hypot(x.p[0] - fit(p)[0], x.p[1] - fit(p)[1]) * maps.kmPerUnit })).sort((a, b) => a.d - b.d);
      return `${p[1].toFixed(4)},${p[0].toFixed(4)} (${t.d.toFixed(1)} km from ${t.n})`;
    };
    const reaches: RegReach[] = [];
    const wrong: string[] = [];
    console.log(`\n${id}`);
    for (const { rule, attrs: a, lines } of byRule.values()) {
      const given = river.names[rule] ?? [];
      const names = Array.isArray(given) ? given : [given];
      const groups = (Array.isArray(given) ? clusters(lines) : [lines])
        .map((g) => ({ g, order: Math.min(...g.flat().map(at)) }))
        .sort((x, y) => x.order - y.order);
      if (names.length !== groups.length) wrong.push(`${rule}: ${groups.length} stretch(es), ${names.length} name(s)`);
      groups.forEach(({ g }, i) => {
        const pts = g.flat().sort((x, y) => at(x) - at(y));
        const kms = g.reduce((s, l) => s + lengthKm(l), 0);
        console.log(`  [${rule.slice(0, 60)}] ${i} ${(kms * 0.6214).toFixed(1)} mi  ${nearest(pts[0])} -> ${nearest(pts[pts.length - 1])}  ${JSON.stringify(names[i]) ?? "UNNAMED"}`);
        const name = names[i] ?? "";
        const lake = typeof name === "object";
        const gear = text(a.GearRestriction);
        const closure = text(a.SpawningClosure);
        const fishing = gear ? FISHING[phrase(a.GRFSeasonStart, a.GRFSeasonEnd)] : FISHING[phrase(a.FSeasonStart, a.FSeasonEnd)];
        const keep = gear ? KEEP[phrase(a.GRPSeasonStart, a.GRPSeasonEnd)] : KEEP[phrase(a.PSeasonStart, a.PSeasonEnd)];
        const closures = closure ? (CLOSURES[closure] ?? null) : [];
        if (!fishing || !keep || !closures) console.log(`    not understood, page will say to check: ${JSON.stringify([gear ? phrase(a.GRFSeasonStart, a.GRFSeasonEnd) : phrase(a.FSeasonStart, a.FSeasonEnd), gear ? phrase(a.GRPSeasonStart, a.GRPSeasonEnd) : phrase(a.PSeasonStart, a.PSeasonEnd), closure])}`);
        const tackle = text(gear ? a.GRTackle : a.Tackle);
        const longest = g.toSorted((x, y) => lengthKm(y) - lengthKm(x))[0];
        let left = lengthKm(longest) / 2;
        const mid = longest.find((p, j) => j > 0 && (left -= km(longest[j - 1], p)) <= 0) ?? longest[0];
        const line = { miles: Number((kms * 0.6214).toFixed(kms < 1 ? 2 : 1)), d: g.map((l) => `M${l.map((p) => round(fit(p)).join(" ")).join("L")}`).join(""), mid: round(fit(mid)) };
        if (lake) {
          reaches.push({ type: "Lake", name: name.lake, ...line, fishing: null, keep: null, closures: null, season: "", sizes: "", limit: "", tackle: "" });
          return;
        }
        if (closures === ALL) {
          reaches.push({ type: "Closed all year", name, ...line, fishing: ALL, keep: [], closures, season: "", closureText: `${closure.replace(/\.$/, "")}.`, sizes: "", limit: "", tackle: "" });
          return;
        }
        const type = gear ? (/flies only/i.test(tackle) ? "Flies only" : "Lures only") : /^Type \d/.test(text(a.StreamType)) ? text(a.StreamType).slice(0, 6) : "No type";
        reaches.push({
          type,
          name,
          ...line,
          fishing: fishing?.windows ?? null,
          keep: keep?.keep ?? null,
          closures,
          season: fishing && keep ? `${fishing.words}. ${keep.words}.` : "",
          ...(closure ? { closureText: `${closure.replace(/\.$/, "")}.` } : {}),
          sizes: gear ? text(a.GRSL) : `Minimum size: brook trout ${a.BKT} in, brown trout ${a.BNT} in, rainbow trout and steelhead ${a.RBT} in, Chinook and coho ${a.CHS} in`,
          limit: text(gear ? a.GRDPL : a.DPL),
          tackle,
        });
      });
    }
    // Drawn river that no stretch covers would look open by omission, so say how much there is.
    const covers = reaches.flatMap((r) => r.d.split("M").slice(1).map((l) => l.split("L").map((p) => p.split(" ").map(Number) as Pt))).flatMap((l) => l.slice(1).map((p, i) => [l[i], p] as const));
    const bare = segments.filter(([a, b]) => Math.min(...covers.map(([c, d]) => perp([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c, d))) * maps.kmPerUnit > 0.25);
    const bareMiles = Number((bare.reduce((s, [a, b]) => s + Math.hypot(a[0] - b[0], a[1] - b[1]), 0) * maps.kmPerUnit * 0.6214).toFixed(1));
    console.log(`  drawn river with no rule on it: ${bareMiles} mi${bare.length ? `, near ${JSON.stringify(bare[Math.floor(bare.length / 2)][0])}` : ""}`);
    if (wrong.length) {
      refused++;
      console.log(`  NOT WRITTEN. Names needed:\n    ${wrong.join("\n    ")}`);
      continue;
    }
    const start = (r: RegReach) => {
      const n = (r.d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
      const v = n.filter((_, i) => i % 2 === (river.up === "east" || river.up === "west" ? 0 : 1));
      return river.up === "east" || river.up === "south" ? -Math.max(...v) : Math.min(...v);
    };
    file.rivers[id] = { bareMiles, reaches: reaches.sort((a, b) => start(a) - start(b)) };
  }

  writeFileSync(
    OUT,
    JSON.stringify(
      {
        source: { title: "Michigan DNR: Trout and Salmon Inland Stream Regulation Types (map layer)", url: LAYER },
        layerEdited: edited ? new Date(edited).toISOString().slice(0, 10) : null,
        ...VALID,
        rivers: Object.fromEntries(Object.entries(file.rivers).sort(([a], [b]) => a.localeCompare(b))),
      },
      null,
      1,
    ) + "\n",
  );
  if (refused) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
