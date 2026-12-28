/**
 * Puts the DNR's Master Angler entries for trout and salmon on our river and
 * lake pages: `pnpm build-master-angler` writes src/data/master-angler.json.
 *
 * An entry goes on a page when the name the angler gave is that water's name
 * and the pin is within 2.5 km of it as we draw it, or, for a loose pin, when
 * the county agrees too and no other page could be meant. A branch counts for
 * its river's page only where we draw that branch. A river with a page per
 * reach is split at its dams (`REACH`). Everything else is left out: the Great
 * Lakes, bays, and lakes at a river's mouth are other waters.
 *
 * Anglers' names are not requested, and pins are used here and not written.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { lakes, rivers } from "../src/data";
import type { MasterCatch, MasterState } from "../src/lib/master-angler";
import { nearest, pathLines, toPlate, type Pt } from "./plant-sites";

const LAYER = "https://services3.arcgis.com/Jdnp1TjADvSDxMAX/arcgis/rest/services/Master_Angler_20220328/FeatureServer/0";
/** This year and the four before it. */
const FROM = new Date().getUTCFullYear() - 4;
const NEAR_KM = 2.5;
const LOOSE_KM = 10;
const BRANCH_KM = 0.5;

interface Entry {
  DateCaught: number | null;
  Waterbody_Name: string | null;
  County: string | null;
  Latitude: number;
  Longitude: number;
  SpeciesCaught: string;
  FishLength: number | null;
  FishingMethod: string | null;
}

async function fetchEntries(): Promise<Entry[]> {
  const fish = ["rout", "almon", "plake", "teelhead", "rayling"].map((s) => `SpeciesCaught LIKE '%${s}%'`).join(" OR ");
  const out: Entry[] = [];
  for (;;) {
    const body = new URLSearchParams({
      f: "json",
      where: `Year >= ${FROM} AND (${fish})`,
      outFields: "DateCaught,Waterbody_Name,County,Latitude,Longitude,SpeciesCaught,FishLength,FishingMethod",
      returnGeometry: "false",
      orderByFields: "OBJECTID",
      resultOffset: String(out.length),
      resultRecordCount: "2000",
    });
    const res = await fetch(`${LAYER}/query`, { method: "POST", headers: { "User-Agent": "Mozilla/5.0" }, body });
    const json = (await res.json()) as { features?: { attributes: Entry }[]; exceededTransferLimit?: boolean; error?: { message: string } };
    if (!res.ok || json.error) throw new Error(`Master Angler: ${json.error?.message ?? res.status}`);
    out.push(...(json.features ?? []).map((f) => f.attributes));
    if (!json.exceededTransferLimit || !json.features?.length) return out;
  }
}

const SEA_RUN = /Chinook|Coho|Steelhead/;
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/\bsaint\b/g, "st")
    .replace(/['.]/g, "")
    .replace(/\s+/g, " ")
    .trim();
/** "South Branch White River" is branch "south" of "white". */
const BRANCH = /^(?:(?:big|little) )?(north|south|east|west|middle)(?: branch)?(?: of(?: the)?)? (.+)$/;
const riverCore = (s: string) => norm(s).replace(/ river$/, "");
const lakeCore = (s: string) => norm(s).replace(/^lake | lake$/g, "").replace(/^north lake /, "");

/** What anglers write, and the water it is. */
const ALIAS: Record<string, string> = { pm: "pere marquette", "big manistee": "manistee", "tippy dam": "manistee", "tippy dam pond": "manistee", arflein: "arfelin" };

/**
 * Rivers with a page per reach. Longitudes are the dams': fish entered between
 * two pages' reaches go on neither. A king, coho or steelhead from the
 * Manistee at Tippy is a fish from below the dam, whatever side the pin is on,
 * since none can pass it.
 */
const REACH: Record<string, (e: Entry) => string | null> = {
  manistee: (e) => {
    if (e.Longitude < -85.9395 || (SEA_RUN.test(e.SpeciesCaught) && e.Longitude < -85.8)) return "manistee-below-tippy";
    return e.Longitude > -85.3 ? "manistee-upper" : null;
  },
  "au sable": (e) => (e.Longitude < -84.35 ? "au-sable-holy-waters" : e.Longitude > -83.4405 ? "au-sable-below-foote-dam" : e.Longitude > -84.135 && e.Longitude < -83.8 ? "au-sable-below-mio" : null),
  muskegon: (e) => (e.Longitude < -85.6635 ? "muskegon-below-croton" : e.Latitude > 43.6 ? "muskegon-big-rapids" : null),
  grand: (e) => (e.Longitude < -85.3 ? "grand-sixth-street" : "grand-lansing-lyons"),
};

interface Water {
  kind: "rivers" | "lakes";
  id: string;
  /** Names this water answers to. */
  cores: string[];
  locale: string;
  lines: Pt[][];
  dot: Pt;
}

function waters(): { list: Water[]; km: number; at: (p: Pt) => Pt } {
  const map = JSON.parse(readFileSync("src/data/river-maps.json", "utf8"));
  const lakeMap = JSON.parse(readFileSync("src/data/lake-maps.json", "utf8"));
  const list: Water[] = [];
  for (const r of rivers) {
    const shape = map.rivers[r.id];
    if (!shape) continue;
    // "Au Sable River, North Branch" is the North Branch Au Sable; "Clinton River and Paint Creek" is two waters.
    const branch = r.name.match(/^(.+?),? (North|South) Branch/);
    const plain = r.name.replace(/\(.*?\)/g, "").replace(/ (below|above) .*/, "").replace(/, Upper.*/, "").replace(/^Big (Manistee|Huron)/, "$1");
    const cores = branch ? [`${branch[2].toLowerCase()} branch ${riverCore(branch[1])}`] : plain.split(" and ").map(riverCore);
    list.push({ kind: "rivers", id: r.id, cores, locale: r.locale, lines: pathLines(shape.d), dot: shape.dot });
  }
  for (const l of lakes) {
    const shape = lakeMap.lakes[l.id];
    list.push({ kind: "lakes", id: l.id, cores: [lakeCore(l.name)], locale: l.locale, lines: pathLines(shape.d), dot: shape.label });
  }
  return { list, km: map.kmPerUnit, at: toPlate(map) };
}

function inside([x, y]: Pt, lines: Pt[][]): boolean {
  let hit = false;
  for (const l of lines) for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < ((l[j][0] - l[i][0]) * (y - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) hit = !hit;
  return hit;
}

const fishName = (s: string) => (s === "Rainbow Trout (Steelhead)" ? "Rainbow trout or steelhead" : s.charAt(0) + s.slice(1).toLowerCase());
const how = (s: string | null) => (s ? s.charAt(0) + s.slice(1).toLowerCase() : "Not given");
const titled = (s: string) => s.trim().replace(/(^|\s)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase()).replace(/ (Of|The) /g, (m) => m.toLowerCase());

async function main() {
  const { list, km, at } = waters();
  const out = { rivers: {} as Record<string, MasterCatch[]>, lakes: {} as Record<string, MasterCatch[]> };
  /** Every entry by fish, the Great Lakes and all. */
  const state: Record<string, MasterState> = {};
  const loose: string[] = [];
  const missed = new Map<string, number>();
  let bad = 0;
  let through = 0;
  for (const e of await fetchEntries()) {
    if (!e.DateCaught || !e.FishLength || !e.Waterbody_Name) {
      bad++;
      continue;
    }
    const date = new Date(e.DateCaught).toISOString().slice(0, 10);
    through = Math.max(through, Number(date.slice(0, 4)));
    const s = (state[fishName(e.SpeciesCaught)] ??= { count: 0, longest: { date, inches: 0, water: "" } });
    s.count++;
    if (e.FishLength > s.longest.inches) s.longest = { date, inches: e.FishLength, water: titled(e.Waterbody_Name) };
    const p = at([e.Longitude, e.Latitude]);
    const away = (w: Water) => (w.kind === "lakes" && inside(p, w.lines) ? 0 : Math.min(nearest(p, w.lines).off, Math.hypot(p[0] - w.dot[0], p[1] - w.dot[1])) * km);
    const county = (e.County ?? "").trim();
    const raw = norm(e.Waterbody_Name);
    // "Thunder Bay" is not the Thunder Bay River.
    if (/\bbay$/.test(raw)) continue;
    const isLake = /\blake\b|\bpond\b/.test(raw) && !raw.startsWith("tippy");
    const said = isLake ? lakeCore(raw) : riverCore(raw);
    const core = ALIAS[said] ?? said;
    const pool = list.filter((w) => w.kind === (isLake ? "lakes" : "rivers")).map((w) => ({ w, off: away(w) }));

    let named = pool.filter(({ w }) => w.cores.includes(core));
    let branch = false;
    if (!named.length && !isLake) {
      const parent = core.match(BRANCH)?.[2];
      named = parent ? pool.filter(({ w, off }) => w.cores.includes(parent) && off <= BRANCH_KM) : [];
      branch = named.length > 0;
    }
    if (REACH[core]) {
      const id = REACH[core](e);
      named = named.filter(({ w }) => w.id === id);
    }
    const close = named.filter((n) => n.off <= NEAR_KM).sort((a, b) => a.off - b.off);
    const sameCounty = named.filter((n) => n.off <= LOOSE_KM && county && countyIn(n.w.locale, county));
    const hit = close[0] ?? (sameCounty.length === 1 ? sameCounty[0] : undefined);
    if (!hit) {
      const k = `${e.Waterbody_Name}, ${county}`;
      if (!/^lake (michigan|huron|superior|erie)/.test(raw)) missed.set(k, (missed.get(k) ?? 0) + 1);
      continue;
    }
    if (!close.length) loose.push(`${e.Waterbody_Name}, ${county} -> ${hit.w.id} (${hit.off.toFixed(1)} km off)`);
    (out[hit.w.kind][hit.w.id] ??= []).push({
      date,
      fish: fishName(e.SpeciesCaught),
      inches: e.FishLength,
      how: how(e.FishingMethod),
      ...(branch || said.startsWith("tippy") ? { at: said.startsWith("tippy") ? "Tippy Dam" : titled(e.Waterbody_Name) } : {}),
    });
  }
  for (const kind of [out.rivers, out.lakes]) for (const c of Object.values(kind)) c.sort((a, b) => b.date.localeCompare(a.date) || b.inches - a.inches);
  const sorted = (o: Record<string, MasterCatch[]>) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync("src/data/master-angler.json", JSON.stringify({ source: LAYER, builtAt: new Date().toISOString().slice(0, 10), from: FROM, through, state, rivers: sorted(out.rivers), lakes: sorted(out.lakes) }) + "\n");

  const count = (o: Record<string, MasterCatch[]>) => `${Object.values(o).flat().length} on ${Object.keys(o).length}`;
  console.log(`rivers: ${count(out.rivers)}; lakes: ${count(out.lakes)}; no date, length or water: ${bad}`);
  console.log(state);
  console.log(`\nPlaced by name and county, pin loose:\n${loose.join("\n")}`);
  console.log(`\nNot placed:\n${[...missed].sort((a, b) => a[0].localeCompare(b[0])).map(([k, n]) => `${k} ${n}`).join("; ")}`);
}

/** Whether a page's locale names the county. */
function countyIn(locale: string, county: string): boolean {
  return new RegExp(`\\b${county.replace(/\./g, "\\.")}\\b`).test(locale);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
