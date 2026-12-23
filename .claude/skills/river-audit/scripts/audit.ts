/**
 * Gather agency evidence for two questions about the river pages:
 *
 *   pages     which fish do agency records put in a river that its page does not list?
 *   missing   which Michigan trout streams have no page?
 *   bulletin  what does a DNR weekly report say about a river?
 *
 *   pnpm exec tsx .claude/skills/river-audit/scripts/audit.ts pages   --out DIR [riverId ...]
 *   pnpm exec tsx .claude/skills/river-audit/scripts/audit.ts missing --out DIR [--top 60]
 *   pnpm exec tsx .claude/skills/river-audit/scripts/audit.ts bulletin "Elk River" URL_OR_ID ...
 *
 * It only reads: the site's data, and public DNR services. It writes a Markdown
 * and a JSON report to DIR and caches downloads in DIR/cache (delete to refresh).
 * What it prints are leads. A name match can be the wrong stream and an old
 * survey can be out of date, so each one is checked by hand before it is used.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { rivers, type River } from "../../../../src/data";
import riverMaps from "../../../../src/data/river-maps.json";
import stocking from "../../../../src/data/stocking.json";
import { STOCKING_WATERS } from "../../../../src/data/stocking-waters";

const HERE = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const flags = new Map<string, string>();
const rest: string[] = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith("--")) flags.set(argv[i].slice(2), argv[++i]);
  else rest.push(argv[i]);
}
const [mode, ...names] = rest;
const OUT = flags.get("out") ?? join(tmpdir(), "river-audit");
const CACHE = join(OUT, "cache");
mkdirSync(CACHE, { recursive: true });

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140.0 Safari/537.36";
const DNR = "https://services3.arcgis.com/Jdnp1TjADvSDxMAX/arcgis/rest/services";
const URLS = {
  stocking: "https://utility.arcgis.com/usrsvcs/servers/fc7739be5f5247e7bf7f2c6bc9471140/rest/services/DNR/FishStockingReportGISAGO/MapServer/0/query",
  atlas: `${DNR}/DNRFisheriesDataOPENDATA/FeatureServer/0/query`,
  blueRibbon: `${DNR}/DNRFisheriesDataOPENDATA/FeatureServer/2/query`,
  regs: `${DNR}/DNRFisheriesTroutRegsOPENDATA/FeatureServer/0/query`,
  trails: `${DNR}/TroutTrailPointsOpenData/FeatureServer/0/query`,
  betterWaters: "https://www.michigan.gov/dnr/things-to-do/fishing/where/better-fishing-waters",
};

type Row = Record<string, string | number | null>;
type Feature = { attributes: Row; geometry?: { paths?: [number, number][][] } };
const str = (v: unknown) => String(v ?? "").trim();

/* ---------------- fetching ---------------- */

/** curl, because michigan.gov refuses some other clients. */
const curl = (args: string[]) => execFileSync("curl", ["-sSfL", "-m", "90", "--retry", "2", "-A", UA, ...args], { maxBuffer: 1 << 29 }).toString();
function cached<T>(name: string, make: () => T): T {
  const file = join(CACHE, `${name}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8")) as T;
  const value = make();
  writeFileSync(file, JSON.stringify(value));
  return value;
}
function ask(url: string, params: Record<string, string>): { features: Feature[]; exceededTransferLimit?: boolean } {
  const body = Object.entries({ ...params, f: "json" }).flatMap(([k, v]) => ["--data-urlencode", `${k}=${v}`]);
  const d = JSON.parse(curl([url, ...body])) as { features: Feature[]; exceededTransferLimit?: boolean; error?: unknown };
  if (d.error) throw new Error(`${url}: ${JSON.stringify(d.error)}`);
  return d;
}
function pages(url: string, params: Record<string, string>): Feature[] {
  const all: Feature[] = [];
  for (;;) {
    const d = ask(url, { orderByFields: "OBJECTID", resultRecordCount: "2000", ...params, resultOffset: String(all.length) });
    all.push(...d.features);
    if (!d.exceededTransferLimit || !d.features.length) return all;
  }
}

const FISH = ["Brown trout", "Rainbow trout", "Brook trout", "Chinook salmon", "Coho salmon", "Atlantic salmon", "Pink salmon", "Lake trout", "Splake", "Tiger trout", "Arctic grayling"];
const inList = (xs: string[]) => `(${xs.map((x) => `'${x}'`).join(",")})`;

interface Plant { watersId: number; water: string; county: string; fish: string; strain: string; by: string; isPrivate: boolean; plants: number; count: number; first: number; last: number }
const plants = () =>
  cached<Plant[]>("plants", () => {
    const stat = (t: string, f: string, n: string) => ({ statisticType: t, onStatisticField: f, outStatisticFieldName: n });
    const outStatistics = JSON.stringify([stat("count", "ObjectID", "n"), stat("sum", "Number_Fish_Stocked", "fish"), stat("min", "stocking_date", "a"), stat("max", "stocking_date", "b")]);
    // The service cuts grouped answers at 2,000 rows without paging them, so halve the id range until each part fits.
    const range = (lo: number, hi: number): Feature[] => {
      const d = ask(URLS.stocking, {
        where: `waters_id>=${lo} AND waters_id<${hi} AND SPEC_COMM_Alt IN ${inList(FISH)}`,
        groupByFieldsForStatistics: "waters_id,Water_Body_Name,County_Name,SPEC_COMM_Alt,str_comm,Operation",
        outStatistics,
      });
      if (!d.exceededTransferLimit && d.features.length < 2000) return d.features;
      if (hi - lo < 2) throw new Error(`DNR water ${lo}: too many rows`);
      const mid = Math.floor((lo + hi) / 2);
      return [...range(lo, mid), ...range(mid, hi)];
    };
    const year = (ms: unknown) => new Date(Number(ms)).getUTCFullYear();
    return range(0, 1 << 20).map(({ attributes: r }) => ({
      watersId: Number(r.waters_id), water: str(r.Water_Body_Name), county: str(r.County_Name), fish: str(r.SPEC_COMM_Alt), strain: str(r.str_comm),
      by: str(r.Operation), isPrivate: /private/i.test(str(r.Operation)), plants: Number(r.n), count: Number(r.fish ?? 0), first: year(r.a), last: year(r.b),
    }));
  });

interface Survey { fish: string; name: string | null; county: string; year: number; lat: number; lon: number; place: string; source: string }
const surveys = () =>
  cached<Survey[]>("surveys", () => {
    const rows = pages(URLS.atlas, {
      where: `Water='stm' AND CommonName IN ${inList(FISH)}`,
      outFields: "CommonName,Location,County,Year,Latitude,Longitude,Source",
      returnGeometry: "false",
    }).map(({ attributes: r }) => ({
      fish: str(r.CommonName), name: streamInText(str(r.Location)), county: str(r.County), year: Number(r.Year ?? 0),
      lat: Number(r.Latitude), lon: Number(r.Longitude), place: str(r.Location), source: str(r.Source),
    })).filter((r) => r.lat > 41 && r.lat < 49 && !/rearing|feeding station|hatchery/i.test(r.place));
    const placed = rows.filter((r) => r.county);
    // Some records carry a point but no county: take the nearest record's.
    for (const r of rows) if (!r.county) r.county = nearest(placed, r)?.county ?? "";
    return rows;
  });

interface Trail { place: string; name: string; county: string; lat: number; lon: number; fish: string[]; text: string }
/** Access points the DNR's biologists wrote up. The species boxes hold errors, so the fish are read from the description. */
const trails = () =>
  cached<Trail[]>("trails", () =>
    pages(URLS.trails, { where: "1=1", outFields: "locationname,locationcounty,speciesdescription,latitude2,longitude2", returnGeometry: "false" }).flatMap(({ attributes: r }) => {
      const place = str(r.locationname);
      const name = place.match(/^.*?\b(?:River|Creek|Brook)\b/i)?.[0];
      const text = str(r.speciesdescription).replace(/\s+/g, " ");
      const words: [RegExp, string][] = [[/brook ?trout|\bbrook\b/i, "Brook trout"], [/\bbrowns?\b/i, "Brown trout"], [/rainbow/i, "Rainbow trout"], [/steelhead/i, "Steelhead"], [/chinook/i, "Chinook salmon"], [/coho/i, "Coho salmon"], [/pink salmon/i, "Pink salmon"], [/atlantic/i, "Atlantic salmon"], [/splake/i, "Splake"], [/lake trout/i, "Lake trout"]];
      return name ? [{ place, name, county: str(r.locationcounty), lat: Number(r.latitude2), lon: Number(r.longitude2), fish: words.filter(([re]) => re.test(text)).map(([, f]) => f), text }] : [];
    }));

interface Listed { county: string; water: string; fish: string[] }
const betterWaters = () =>
  cached<Listed[]>("better-waters", () => {
    const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&#39;|&rsquo;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
    const rows = [...curl([URLS.betterWaters]).matchAll(/<tr[\s\S]*?<\/tr>/g)]
      .map((m) => [...m[0].matchAll(/<td[\s\S]*?<\/td>/g)].map((c) => text(c[0])))
      .filter((c) => c.length === 4)
      .map(([, county, water, fish]) => ({ county, water, fish: fish.split(",").map((f) => f.trim()).filter(Boolean) }));
    if (rows.length < 500) throw new Error(`Better Fishing Waters: read only ${rows.length} rows; the page may have changed`);
    return rows;
  });

/** The Blue Ribbon layer misspells some counties ("Ostego", "Cheybogan"): match on the letters, allowing one missing or extra. */
function countyName(text: string): string {
  const known = [...new Set(plants().map((p) => p.county))];
  if (!text || known.includes(text)) return text;
  const gap = (a: string, b: string) => { const left = [...b.toLowerCase()]; let extra = 0; for (const ch of a.toLowerCase()) { const i = left.indexOf(ch); if (i < 0) extra++; else left.splice(i, 1); } return extra + left.length; };
  return known.find((k) => k[0] === text[0] && gap(k, text) <= 1) ?? text;
}

interface Mark { name: string; county: string; kind: "blue-ribbon" | "gear"; detail: string; lat?: number; lon?: number }
const marks = () =>
  cached<Mark[]>("marks", () => {
    const blue = pages(URLS.blueRibbon, { where: "1=1", outFields: "GNISName,BlueRibbonTroutStreamDescriptio,SetMiles", returnGeometry: "false" }).flatMap(({ attributes: r }): Mark[] => {
      const label = str(r.BlueRibbonTroutStreamDescriptio);
      const counties = (label.split(";")[1] ?? "").replace(/Co\..*/, "").split(/,|&| and /).map((c) => countyName(c.trim())).filter(Boolean);
      return counties.map((county) => ({ name: str(r.GNISName), county, kind: "blue-ribbon", detail: label }));
    });
    const placed = surveys();
    const gear = pages(URLS.regs, {
      where: "GearRestriction IS NOT NULL OR StreamType LIKE 'Type 2%' OR StreamType LIKE '%RBT%' OR StreamType LIKE '%BTRA%'",
      outFields: "DNRName,StreamType,GRTackle", outSR: "4326", geometryPrecision: "4", maxAllowableOffset: "0.01",
    }).flatMap((f): Mark[] => {
      const p = f.geometry?.paths?.[0]?.[0];
      if (!p || !str(f.attributes.DNRName)) return [];
      const at = { lon: p[0], lat: p[1] };
      return [{ name: str(f.attributes.DNRName), county: nearest(placed, at)?.county ?? "", kind: "gear", detail: str(f.attributes.GRTackle) || str(f.attributes.StreamType), ...at }];
    });
    return [...new Map([...blue, ...gear].map((m) => [`${m.name}|${m.county}|${m.detail}`, m])).values()];
  });

/* ---------------- places and names ---------------- */

type Spot = { lat: number; lon: number };
const COS = Math.cos((45 * Math.PI) / 180);
const km = (a: Spot, b: Spot) => 111.2 * Math.hypot((a.lon - b.lon) * COS, a.lat - b.lat);
function nearest<T extends Spot>(xs: T[], at: Spot): T | undefined {
  let best: T | undefined;
  let d = Infinity;
  for (const x of xs) { const v = km(x, at); if (v < d) { d = v; best = x; } }
  return best;
}

const KIND: Record<string, string> = { r: "river", river: "river", cr: "creek", crk: "creek", creek: "creek", brook: "brook", outlet: "outlet", drain: "drain", branch: "branch", br: "branch" };
const SIDE: Record<string, string> = { n: "north", s: "south", e: "east", w: "west", m: "middle", north: "north", south: "south", east: "east", west: "west", middle: "middle", mid: "middle", little: "little", big: "big" };
/** One spelling per stream: "N Br AuSable R." and "North Branch Au Sable River" both give "north branch|ausable|river". */
export function nameKey(name: string): string | null {
  const words = name.toLowerCase().replace(/\(.*?\)/g, " ").replace(/[.'’]/g, "").replace(/\bst\b|\bsainte?\b|\bste\b/g, "st").replace(/[^a-z0-9]+/g, " ").trim().split(" ");
  const kind = KIND[words.at(-1) ?? ""];
  if (!kind) return null;
  words.pop();
  let branch = "";
  const at = words.findIndex((w) => w === "branch" || w === "br");
  if (at > 0 && SIDE[words[at - 1]]) { branch = `${SIDE[words[at - 1]]} branch`; words.splice(at - 1, 2); }
  if (kind === "branch") return SIDE[words.at(-1) ?? ""] ? `${SIDE[words.pop()!]} branch|${words.join("")}|river` : `|${words.join("")}|branch`;
  return words.length ? `${branch}|${words.join("")}|${kind}` : null;
}
/** The stream a survey's free-text location opens with, if it names one. */
function streamInText(text: string): string | null {
  const head = text.replace(/^stream=/i, "").split(/[;,(\d]| at | above | below | near | from | upstream | downstream | trib/i)[0].trim();
  return head.length < 45 && nameKey(head) ? head : null;
}
const STILL = /\b(lakes?|ponds?|reservoir|impoundment|flooding|basin|bay|harbor|net pen|dam|hatchery)\b/i;
const isStream = (n: string) => !STILL.test(n.replace(/\(.*?\)/g, "")) && nameKey(n) !== null;

/* ---------------- the site's rivers ---------------- */

const maps = riverMaps as unknown as { kmPerUnit: number; rivers: Record<string, { d: string; dot: [number, number] }> };
const perUnit = maps.kmPerUnit;
const unit = (p: Spot): [number, number] => [(p.lon * COS * 111.2) / perUnit, (-p.lat * 111.2) / perUnit];
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
// The map file keeps scale but not origin; the dots, drawn at each river's centroid or close to it, give it back.
const shift = [0, 1].map((i) => median(rivers.filter((r) => maps.rivers[r.id]).map((r) => unit(r.centroid)[i] - maps.rivers[r.id].dot[i])));

/** Locales read "Oscoda, Iosco County" on hand-written pages and "Iosco County, near Oscoda" on generated ones. */
function countiesIn(river: River): string[] {
  const text = river.locale.match(/^(.*?) Count(?:y|ies)/)?.[1] ?? "";
  const list = river.basis === "dnr-records" ? text : text.slice(text.indexOf(",") + 1);
  return list.split(/,| and /).map((c) => c.trim()).filter(Boolean);
}

interface Site { river: River; keys: Set<string>; counties: Set<string>; lines: [number, number][][]; dot: [number, number] }
const site: Site[] = rivers.map((river) => {
  const waters = STOCKING_WATERS[river.id] ?? [];
  const plate = maps.rivers[river.id];
  const keys = new Set([river.name.split(/[:,]/)[0], ...waters.map((w) => w.name.split(" - ")[0])].flatMap((n) => nameKey(n) ?? []));
  const counties = new Set([
    ...countiesIn(river),
    ...waters.flatMap((w) => w.counties ?? []),
  ]);
  const lines = (plate?.d ?? "").split("M").filter(Boolean).map((l) => l.split("L").map((p) => p.trim().split(/\s+/).map(Number) as [number, number]));
  return { river, keys, counties, lines, dot: plate?.dot ?? [NaN, NaN] };
});
function kmToRiver(s: Site, at: Spot): number {
  const p = unit(at).map((v, i) => v - shift[i]);
  let best = Math.hypot(p[0] - s.dot[0], p[1] - s.dot[1]);
  for (const l of s.lines) for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1], l[i]];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len)) : 0;
    best = Math.min(best, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy));
  }
  return best * perUnit;
}
/** Pages whose drawn river runs by this point and carries this name. Several pages can share one river. */
const pagesAt = (key: string, at: Spot) => site.filter((s) => s.keys.has(key) && kmToRiver(s, at) < (s.lines.length ? 4 : 12));

const STEELHEAD = /michigan|skamania|chambers|little manistee|ganaraska/i;
/** The site's species id for an agency's fish name, or the plain name where the site has no page for it. */
function speciesOf(fish: string, strains: string[] = []): string[] {
  const f = fish.toLowerCase();
  if (f === "rainbow trout" && strains.length) return [...new Set(strains.map((s) => (STEELHEAD.test(s) ? "steelhead" : "rainbow-trout")))];
  return [({ "brown trout": "brown-trout", "rainbow trout": "rainbow-trout", "brook trout": "brook-trout", steelhead: "steelhead", "chinook salmon": "chinook", "coho salmon": "coho", "atlantic salmon": "atlantic-salmon", "pink salmon": "pink-salmon", "arctic grayling": "arctic-grayling" } as Record<string, string>)[f] ?? f.replace(/ /g, "-")];
}
const NO_PAGE = new Set(["lake-trout", "splake", "tiger-trout", "arctic-grayling"]);
const decisions = JSON.parse(readFileSync(join(HERE, "../references/decisions.json"), "utf8")) as {
  ruledOut: { name: string; counties: string[]; reason: string; date: string }[];
  keptOff: { riverId: string; species: string[]; reason: string; date: string }[];
};
const YEAR = new Date().getFullYear();
const span = (ys: number[]) => { const k = ys.filter(Boolean); if (!k.length) return "undated"; const [a, b] = [Math.min(...k), Math.max(...k)]; return a === b ? `${a}` : `${a}-${b}`; };
const save = (name: string, md: string[], data: unknown) => {
  writeFileSync(join(OUT, `${name}.md`), md.join("\n") + "\n");
  writeFileSync(join(OUT, `${name}.json`), JSON.stringify(data, null, 1));
  console.log(`Wrote ${join(OUT, name)}.md and .json`);
};

/* ---------------- pages ---------------- */

function auditPages(only: string[]) {
  for (const id of only) if (!site.some((s) => s.river.id === id)) throw new Error(`unknown river ${id}`);
  const found = new Map<string, Map<string, { evidence: string[]; weight: number }>>();
  const add = (id: string, species: string, evidence: string, weight: number) => {
    const bySpecies = found.get(id) ?? found.set(id, new Map()).get(id)!;
    const e = bySpecies.get(species) ?? bySpecies.set(species, { evidence: [], weight: 0 }).get(species)!;
    e.evidence.push(evidence);
    e.weight += weight;
  };
  const snapshot = (stocking as unknown as { rivers: Record<string, { species: { species: string; strains: string[]; firstYear: number; lastYear: number; totalAllYears: number; eventsAllYears: number; latest: { operation: string | null } }[] }> }).rivers;
  const planted = (id: string, species: string, p: { first: number; last: number; plants: number; count: number }, more = "") =>
    add(id, species, `planted ${span([p.first, p.last])}: ${p.plants} plant${p.plants === 1 ? "" : "s"}, ${p.count.toLocaleString("en-US")} fish${more}`, p.last >= YEAR - 5 ? 4 : p.last >= YEAR - 15 ? 2 : 1);
  for (const s of site) {
    for (const p of snapshot[s.river.id]?.species ?? []) {
      if (!FISH.includes(p.species) || p.species === "Rainbow trout") continue;
      const by = p.latest.operation ?? "";
      planted(s.river.id, speciesOf(p.species)[0], { first: p.firstYear, last: p.lastYear, plants: p.eventsAllYears, count: p.totalAllYears }, by && by !== "State Plant" ? `; the latest was a ${by.toLowerCase()}` : "");
    }
    // The snapshot sums all rainbows. The strain says which were steelhead, so read those from the full table.
    const waters = STOCKING_WATERS[s.river.id] ?? [];
    const rainbows = plants().filter((p) => p.fish === "Rainbow trout" && waters.some((w) => w.watersId === p.watersId && (!w.counties?.length || w.counties.includes(p.county))));
    const bySite = waters.some((w) => w.siteIncludes?.length || w.siteExcludes?.length) ? "; counts the whole water, though the page covers only some of its plant sites" : "";
    for (const species of ["steelhead", "rainbow-trout"]) {
      const xs = rainbows.filter((p) => p.strain && speciesOf(p.fish, [p.strain])[0] === species);
      if (!xs.length) continue;
      const strains = [...new Set(xs.map((p) => p.strain))].join(", ");
      planted(s.river.id, species, { first: Math.min(...xs.map((p) => p.first)), last: Math.max(...xs.map((p) => p.last)), plants: xs.reduce((n, p) => n + p.plants, 0), count: xs.reduce((n, p) => n + p.count, 0) }, ` (${strains} strain)${xs.every((p) => p.isPrivate) ? "; private plants only" : ""}${bySite}`);
    }
  }
  for (const w of betterWaters()) {
    const key = nameKey(w.water);
    if (!key) continue;
    for (const s of site) if (s.keys.has(key) && s.counties.has(w.county)) for (const f of w.fish) if (/trout|salmon|steelhead|splake/i.test(f)) for (const id of speciesOf(f)) add(s.river.id, id, `on the DNR Better Fishing Waters list for ${w.water}, ${w.county} County`, 3);
  }
  const told = new Map<string, Trail[]>();
  for (const v of trails()) {
    const key = nameKey(v.name);
    const near = key ? pagesAt(key, v) : [];
    if (!near.length) continue;
    const s = near.reduce((a, b) => (km(a.river.centroid, v) <= km(b.river.centroid, v) ? a : b));
    for (const f of v.fish) { const k = `${s.river.id}|${f}`; (told.get(k) ?? told.set(k, []).get(k)!).push(v); }
  }
  for (const [k, vs] of told) {
    const [id, fish] = k.split("|");
    add(id, speciesOf(fish)[0], `described at ${vs.length} DNR Trout Trails access point${vs.length > 1 ? "s" : ""}, e.g. ${vs[0].place}: "${vs[0].text.slice(0, 260)}"`, 4);
  }
  const caught = new Map<string, Survey[]>();
  for (const v of surveys()) {
    const key = v.name && nameKey(v.name);
    if (!key) continue;
    const near = pagesAt(key, v);
    if (!near.length) continue;
    const s = near.reduce((a, b) => (km(a.river.centroid, v) <= km(b.river.centroid, v) ? a : b));
    const k = `${s.river.id}|${v.fish}`;
    (caught.get(k) ?? caught.set(k, []).get(k)!).push(v);
  }
  for (const [k, vs] of caught) {
    const [id, fish] = k.split("|");
    add(id, speciesOf(fish)[0], `${vs.length} Fish Atlas record${vs.length > 1 ? "s" : ""}, ${span(vs.map((v) => v.year))}, nearest ${Math.round(Math.min(...vs.map((v) => km(v, rivers.find((r) => r.id === id)!.centroid))))} km from the page's reach`, vs.some((v) => v.year >= 1990) ? 2 : 1);
  }

  const leads = site.filter((s) => !only.length || only.includes(s.river.id)).flatMap((s) => {
    const listed = new Set<string>(s.river.species.map((x) => x.speciesId));
    const prose = JSON.stringify([s.river.character, s.river.story, s.river.notes, s.river.species.map((x) => x.notes)]).toLowerCase();
    return [...(found.get(s.river.id) ?? [])].flatMap(([species, e]) => {
      if (listed.has(species)) return [];
      // The surveys and old listings say "rainbow" for lake-run fish too.
      if (species === "rainbow-trout" && listed.has("steelhead") && e.evidence.every((x) => /Atlas/.test(x))) return [];
      const kept = decisions.keptOff.find((d) => d.riverId === s.river.id && d.species.includes(species));
      const word = species.replace("-salmon", "").replace(/-/g, " ").replace(" trout", "");
      return [{ riverId: s.river.id, river: s.river.name, basis: s.river.basis, species, weight: e.weight, evidence: e.evidence, inProse: prose.includes(word), noSpeciesPage: NO_PAGE.has(species), decided: kept ? `${kept.date}: ${kept.reason}` : null }];
    });
  }).sort((a, b) => b.weight - a.weight || a.river.localeCompare(b.river));

  const line = (l: (typeof leads)[number]) => `- **${l.river}** (\`${l.riverId}\`${l.basis === "dnr-records" ? ", generated" : ""}): ${l.species}${l.inProse ? " [named in the page's text]" : ""} — ${l.evidence.join("; ")}`;
  const open = leads.filter((l) => !l.decided);
  const group = (title: string, xs: typeof leads) => [`\n## ${title} (${xs.length})\n`, ...xs.map(line)];
  save("pages", [
    "# Fish that agency records put in a river and its page does not list",
    `\n${only.length || rivers.length} pages checked. These are leads to verify, not corrections.`,
    ...group("Strong: planted in the last five years, or on the DNR's current list", open.filter((l) => !l.noSpeciesPage && l.weight >= 3)),
    ...group("Weaker: older plants or surveys only", open.filter((l) => !l.noSpeciesPage && l.weight < 3)),
    ...group("No species page on the site, so a mention in the text at most", open.filter((l) => l.noSpeciesPage)),
    `\n## Already decided (${leads.length - open.length})\n`,
    ...leads.filter((l) => l.decided).map((l) => `${line(l)} — ${l.decided}`),
  ], leads);
  console.log(`${open.length} open leads on ${new Set(open.map((l) => l.riverId)).size} pages`);
}

/* ---------------- missing ---------------- */

interface Candidate { key: string; names: Map<string, number>; counties: Set<string>; ids: Set<number>; plants: Plant[]; surveys: Survey[]; listed: Listed[]; trails: Trail[]; marks: Mark[] }

function auditMissing(top: number) {
  const all: Candidate[] = [];
  const open = (key: string, name: string, county: string, has: (c: Candidate) => boolean = () => false) => {
    let c = all.find((x) => x.key === key && (x.counties.has(county) || has(x)));
    if (!c) all.push((c = { key, names: new Map(), counties: new Set(), ids: new Set(), plants: [], surveys: [], listed: [], trails: [], marks: [] }));
    c.names.set(name, (c.names.get(name) ?? 0) + 1);
    if (county) c.counties.add(county);
    return c;
  };
  for (const p of plants()) if (isStream(p.water)) { const c = open(nameKey(p.water)!, p.water, p.county, (x) => x.ids.has(p.watersId)); c.ids.add(p.watersId); c.plants.push(p); }
  for (const v of surveys()) if (v.name) open(nameKey(v.name)!, v.name, v.county, (x) => x.surveys.some((w) => km(v, w) < 15)).surveys.push(v);
  for (const w of betterWaters()) if (isStream(w.water) && w.fish.some((f) => /trout|salmon|steelhead/i.test(f))) open(nameKey(w.water)!, w.water, w.county).listed.push(w);
  for (const v of trails()) if (isStream(v.name)) open(nameKey(v.name)!, v.name, v.county, (x) => x.surveys.some((w) => km(v, w) < 15)).trails.push(v);
  for (const m of marks()) if (isStream(m.name)) open(nameKey(m.name)!, m.name, m.county, (x) => m.lat !== undefined && x.surveys.some((w) => km(m as Spot, w) < 15)).marks.push(m);

  const siteIds = new Set(Object.values(STOCKING_WATERS).flat().map((w) => w.watersId));
  const onSite = (c: Candidate) =>
    [...c.ids].some((id) => siteIds.has(id)) ||
    site.some((s) => s.keys.has(c.key) && [...c.counties].some((x) => s.counties.has(x))) ||
    c.surveys.some((v) => pagesAt(c.key, v).length > 0) ||
    c.trails.some((v) => pagesAt(c.key, v).length > 0) ||
    c.marks.some((m) => m.lat !== undefined && pagesAt(c.key, m as Spot).length > 0);

  const rows = all.filter((c) => !onSite(c)).map((c) => {
    const state = c.plants.filter((p) => !p.isPrivate && /^(Brown|Rainbow|Brook) trout$/.test(p.fish));
    const total = state.reduce((n, p) => n + p.plants, 0);
    const last = Math.max(0, ...state.map((p) => p.last));
    const wild = c.surveys.filter((v) => v.fish === "Brook trout" || v.fish === "Brown trout");
    const sites = new Set(wild.map((v) => `${v.lat.toFixed(2)},${v.lon.toFixed(2)}`)).size;
    const newest = Math.max(0, ...wild.map((v) => v.year));
    const listed = [...new Set(c.listed.flatMap((l) => l.fish).filter((f) => /trout|salmon|steelhead/i.test(f)))];
    const blue = c.marks.some((m) => m.kind === "blue-ribbon");
    const gear = [...new Set(c.marks.filter((m) => m.kind === "gear").map((m) => m.detail))];
    const score = (blue ? 6 : 0) + (gear.length ? 3 : 0) + (c.trails.length ? 5 : 0) + (listed.length ? 4 : 0) + Math.min(3, total / 10) + (last >= YEAR - 15 ? 1 : 0) + Math.min(3, sites / 3) + (newest >= 1985 ? 1 : 0);
    const name = [...c.names].sort((a, b) => b[1] - a[1])[0][0];
    const stem = c.key.split("|")[1];
    const related = site.filter((s) => s.keys.has(c.key) || (c.key.split("|")[0] && [...s.keys].some((k) => k.split("|")[1] === stem))).map((s) => s.river.id);
    const out = decisions.ruledOut.find((d) => nameKey(d.name) === c.key && d.counties.some((x) => c.counties.has(x)));
    return {
      name, counties: [...c.counties].sort(), score: Number(score.toFixed(1)), watersIds: [...c.ids],
      flyWater: [...(blue ? ["former DNR Blue Ribbon stream"] : []), ...gear],
      betterWaters: listed,
      trails: c.trails.map((v) => `${v.place}: ${v.text}`),
      statePlants: total ? { by: [...new Set(state.map((p) => p.by))], plants: total, first: Math.min(...state.map((p) => p.first)), last, fish: [...new Set(state.map((p) => p.fish))] } : null,
      privatePlantsOnly: !total && c.plants.some((p) => p.isPrivate),
      wildLead: wild.length ? { records: wild.length, sites, years: span(wild.map((v) => v.year)), fish: [...new Set(wild.map((v) => v.fish))], neverPlanted: !c.plants.some((p) => p.fish === "Brook trout" || p.fish === "Brown trout") } : null,
      where: wild[0] ? { lat: wild[0].lat, lon: wild[0].lon } : null,
      related,
      decided: out ? `${out.date}: ${out.reason}` : null,
    };
  }).filter((r) => r.flyWater.length || r.betterWaters.length || r.trails.length || r.statePlants || r.wildLead).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

  const line = (r: (typeof rows)[number]) =>
    `- **${r.name}** (${r.counties.join(", ") || "county unknown"}), score ${r.score}: ${[
      ...r.flyWater,
      r.betterWaters.length ? `DNR list: ${r.betterWaters.join(", ")}` : "",
      r.trails.length ? `${r.trails.length} DNR Trout Trails access point${r.trails.length > 1 ? "s" : ""}: "${r.trails[0].slice(0, 220)}"` : "",
      r.statePlants ? `${r.statePlants.by.map((b) => b.replace(/ Plant$/, "").toLowerCase()).join(" and ")} plants ${r.statePlants.first}-${r.statePlants.last} (${r.statePlants.plants}: ${r.statePlants.fish.join(", ")})` : r.privatePlantsOnly ? "private plants only" : "no trout plants since 1979",
      r.wildLead ? `surveys ${r.wildLead.years}: ${r.wildLead.fish.join(" and ")} at ${r.wildLead.sites} site${r.wildLead.sites > 1 ? "s" : ""}${r.wildLead.neverPlanted ? ", never planted since 1979" : ""}` : "",
    ].filter(Boolean).join("; ")}`;
  const undecided = rows.filter((r) => !r.decided && !r.related.length);
  const related = rows.filter((r) => !r.decided && r.related.length);
  save("missing", [
    "# Michigan trout streams with no page",
    `\n${undecided.length} candidates; the top ${Math.min(top, undecided.length)} are below and all are in missing.json. The score only orders the reading. Surveys and plants are leads: neither shows what lives there now.\n`,
    ...undecided.slice(0, top).map(line),
    `\n## Shares a name with a river that has a page (${related.length}; top 40)\n`,
    "Another county's stretch of the same river, a branch of it, or a different river with the same name. Look at a map before deciding.\n",
    ...related.slice(0, 40).map((r) => `${line(r)} [pages: ${r.related.slice(0, 4).join(", ")}]`),
    "\n## Already ruled out\n",
    ...rows.filter((r) => r.decided).map((r) => `- ${r.name} (${r.counties.join(", ")}) — ${r.decided}`),
  ], rows);
  console.log(`${undecided.length} candidates; ${undecided.filter((r) => r.flyWater.length).length} Blue Ribbon or special-rule; ${undecided.filter((r) => r.betterWaters.length).length} on the DNR list; ${undecided.filter((r) => r.wildLead?.neverPlanted).length} with wild-fish surveys and no plants`);
}

/* ---------------- bulletin ---------------- */

function readBulletins([river, ...urls]: string[]) {
  if (!river || !urls.length) throw new Error('bulletin needs a river name and one or more URLs or GovDelivery ids');
  for (const u of urls) {
    const url = u.startsWith("http") ? u : `https://content.govdelivery.com/accounts/MIDNR/bulletins/${u}`;
    let text: string;
    try { text = curl([url]).replace(/<(script|style)[\s\S]*?<\/\1>/g, "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&rsquo;|&#39;/g, "'").replace(/\s+/g, " "); }
    catch { console.log(`## ${url}\n  could not be fetched`); continue; }
    console.log(`## ${url}\n  ${text.match(/Weekly Fishing Report: ([A-Z][a-z]+ \d+, \d{4})/)?.[1] ?? "date not found: check the page"}`);
    let from = 0;
    let hits = 0;
    for (let at; (at = text.indexOf(river, from)) >= 0; from = at + 350, hits++) console.log(`  - ...${text.slice(Math.max(0, at - 150), at + 400)}...`);
    if (!hits) console.log("  the river is not named");
  }
}

if (mode === "pages") auditPages(names);
else if (mode === "missing") auditMissing(Number(flags.get("top") ?? 60));
else if (mode === "bulletin") readBulletins(names);
else throw new Error("Say pages, missing or bulletin; see the top of this file.");
