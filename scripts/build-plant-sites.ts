/**
 * Find where on each river the DNR has put fish in, for the river maps.
 *
 *   pnpm build-plant-sites                   every river
 *   pnpm build-plant-sites pere-marquette    only these, the rest left as they are
 *
 * Reads every plant since 1979 in the DNR Fish Stocking Database, takes the
 * survey section on each (a mile square; the file has no coordinates), and
 * moves the middle of that section onto the stream the plant was filed under.
 * Where that is a branch the page's line leaves out, the branch is written too,
 * so the map can draw it. A site on no line we have is listed without a mark.
 * Writes src/data/plant-sites.json. Lakes are done by `build-lakes.ts`.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { STOCKING_WATERS } from "../src/data/stocking-waters";
import type { PlantSite } from "../src/lib/plant-sites";
import { plateToLatLon } from "../src/lib/river-plate";
import { RECENT_FROM, SITE_FIELDS, STOCKING, fetchSections, nearest, pathLines, sectionId, toPlate, toSites, type Pt, type SiteRow } from "./plant-sites";
import { queryStocking, stockingWhere } from "./stocking-query";

/** From the middle of a section to its far corner is 0.71 mile; past this the river does not cross it. */
const REACH_KM = 1.2;
/** Closer to the page's own line than this, a site on a named stream is on the river the page draws. */
const SAME_KM = 0.15;

const FLOWLINES = "https://services3.arcgis.com/Jdnp1TjADvSDxMAX/arcgis/rest/services/FISHHydrographyOPENDATA/FeatureServer/2/query";

/** The DNR's own line for a named stream, inside a box of longitude and latitude. */
async function streamLines(name: string, [west, south, east, north]: number[]): Promise<Pt[][]> {
  const out: Pt[][] = [];
  for (let page = 0; ; page++) {
    const body = new URLSearchParams({
      f: "geojson",
      where: `DNRName = '${name.replace(/'/g, "''")}'`,
      geometry: `${west},${south},${east},${north}`,
      geometryType: "esriGeometryEnvelope",
      inSR: "4326",
      outSR: "4326",
      outFields: "OBJECTID",
      orderByFields: "OBJECTID",
      maxAllowableOffset: "0.0002",
      resultOffset: String(page * 1000),
      resultRecordCount: "1000",
    });
    const res = await fetch(FLOWLINES, { method: "POST", headers: { "User-Agent": "Mozilla/5.0" }, body });
    const json = (await res.json()) as { features?: { geometry: { type: string; coordinates: unknown } | null }[]; error?: { message: string } };
    if (!res.ok || json.error) throw new Error(`Stream lines: ${json.error?.message ?? res.status}`);
    for (const f of json.features ?? []) if (f.geometry) out.push(...((f.geometry.type === "LineString" ? [f.geometry.coordinates] : f.geometry.coordinates) as Pt[][]));
    if ((json.features?.length ?? 0) < 1000) return out;
  }
}

/** The stocking file's name for a stream, as the DNR's line layer spells it. */
const streamName = (s: string) => s.replace(/ \(.*\)| - .*/g, "").replace(/\bBr\b/, "Branch").replace(/^St\.? /, "Saint ");

const toPath = (lines: Pt[][]) => lines.map((l) => "M" + l.map(([x, y]) => `${Number(x.toFixed(3))} ${Number(y.toFixed(3))}`).join("L")).join("");

async function main() {
  const maps = JSON.parse(readFileSync("src/data/river-maps.json", "utf8")) as { kmPerUnit: number; origin: { lat: number; lon: number }; rivers: Record<string, { d: string }> };
  const lines = (JSON.parse(readFileSync("src/data/river-lines.json", "utf8")) as { lines: Record<string, string> }).lines;
  const fit = toPlate(maps);
  const km = maps.kmPerUnit;
  // Each water on a page is read by itself, so a plant goes on the stream it was filed under and not on the nearest one.
  const only = new Set(process.argv.slice(2));
  const todo = Object.entries(STOCKING_WATERS).filter(([id]) => !only.size || only.has(id)).flatMap(([id, waters]) => waters.map((water) => ({ id, water, rows: [] as SiteRow[] })));
  const each = async <T,>(items: T[], work: (item: T) => Promise<void>) => {
    const queue = [...items];
    await Promise.all(Array.from({ length: 5 }, async () => { for (let job = queue.shift(); job; job = queue.shift()) await work(job); }));
  };
  await each(todo, async (job) => void (job.rows = await queryStocking<SiteRow>(STOCKING, stockingWhere([job.water]), SITE_FIELDS)));
  const sections = await fetchSections([...new Set(todo.flatMap((j) => j.rows.map(sectionId)))]);

  const kept = only.size ? (JSON.parse(readFileSync("src/data/plant-sites.json", "utf8")) as { rivers: Record<string, PlantSite[]>; branches: Record<string, { name: string; d: string }[]> }) : { rivers: {}, branches: {} };
  const without = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([id]) => !only.has(id)));
  const rivers: Record<string, PlantSite[]> = without(kept.rivers);
  const branches: Record<string, { name: string; d: string }[]> = without(kept.branches);
  const counts = { drawn: 0, branch: 0, off: [] as string[] };
  const unplaced: string[] = [];
  await each(todo, async ({ id, water, rows }) => {
    const centers = [...new Set(rows.map(sectionId))].flatMap((s) => (sections.has(s) ? [sections.get(s)!.center] : []));
    const line = pathLines(lines[id] ?? maps.rivers[id]?.d ?? "");
    let own: Pt[][] = [];
    if (centers.length && centers.some((c) => nearest(fit(c), line).off * km > SAME_KM)) {
      // As far as the page's own line goes too, so a branch is drawn down to where it comes in.
      const drawn = line.flat().map((p) => plateToLatLon(p, maps)).map(({ lat, lon }): Pt => [lon, lat]);
      const [xs, ys] = [[...centers, ...drawn].map((c) => c[0]), [...centers, ...drawn].map((c) => c[1])];
      own = (await streamLines(streamName(water.name), [Math.min(...xs) - 0.05, Math.min(...ys) - 0.04, Math.max(...xs) + 0.05, Math.max(...ys) + 0.04])).map((l) => l.map(fit));
    }
    let onBranch = false;
    const built = toSites(rows, sections, ({ center }, name) => {
      const middle = fit(center);
      const [drawn, mine] = [nearest(middle, line), nearest(middle, own)];
      // The page's own river keeps to the page's own line, if it runs through the section at all.
      const main = water.name === STOCKING_WATERS[id][0].name;
      if (mine.off * km <= REACH_KM && !(main && drawn.off * km <= REACH_KM)) {
        const back = nearest(mine.at, line);
        if (back.off * km > SAME_KM) {
          counts.branch++;
          onBranch = true;
          return mine.at;
        }
      }
      if (drawn.off * km <= REACH_KM) {
        counts.drawn++;
        return drawn.at;
      }
      counts.off.push(`${id}: ${name.trim()} (${water.name})`);
      return null;
    });
    rivers[id] = [...(rivers[id] ?? []), ...built.sites];
    if (onBranch) (branches[id] ??= []).push({ name: water.name, d: toPath(own) });
    unplaced.push(...built.unplaced.map((u) => `${id}: ${u}`));
  });
  const order = <T,>(o: Record<string, T[]>, by: (a: T, b: T) => number) => Object.fromEntries(Object.keys(STOCKING_WATERS).filter((id) => o[id]?.length).map((id) => [id, o[id].sort(by)]));
  writeFileSync(
    "src/data/plant-sites.json",
    JSON.stringify({ source: STOCKING, builtAt: new Date().toISOString().slice(0, 10), recentFrom: RECENT_FROM, rivers: order(rivers, (a, b) => b.last - a.last || a.name.localeCompare(b.name)), branches: order(branches, (a, b) => a.name.localeCompare(b.name)) }) + "\n",
  );
  console.log(`${counts.drawn} sites on the river line, ${counts.branch} on a branch drawn for them, ${counts.off.length} listed without a mark, on no line we have:\n  ${counts.off.join("\n  ")}`);
  console.log(`Branches: ${Object.entries(branches).map(([id, b]) => `${id}: ${b.map((x) => `${x.name} (${x.d.length})`).join(", ")}`).join("\n  ")}`);
  if (unplaced.length) console.log(`No survey section found, left off (${unplaced.length}):\n  ${unplaced.join("\n  ")}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
