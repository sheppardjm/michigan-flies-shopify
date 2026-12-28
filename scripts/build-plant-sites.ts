/**
 * Find where on each river the DNR has put fish in, for the river maps.
 *
 *   pnpm build-plant-sites
 *
 * Reads every plant since 1979 in the DNR Fish Stocking Database, takes the
 * survey section on each (a mile square; the file has no coordinates), and
 * moves the middle of that section onto the nearest point of the river line
 * the page draws. A section the line does not cross keeps its own middle: the
 * plant was in a tributary, a side channel or water the line leaves out.
 * Writes src/data/plant-sites.json. Lakes are done by `build-lakes.ts`.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { STOCKING_WATERS } from "../src/data/stocking-waters";
import type { PlantSite } from "../src/lib/plant-sites";
import { RECENT_FROM, SITE_FIELDS, STOCKING, fetchSections, nearest, pathLines, sectionId, toPlate, toSites, type SiteRow } from "./plant-sites";
import { queryStocking, stockingWhere } from "./stocking-query";

/** From the middle of a section to its far corner is 0.71 mile; past this the river does not cross it. */
const REACH_KM = 1.2;

async function main() {
  const maps = JSON.parse(readFileSync("src/data/river-maps.json", "utf8")) as { kmPerUnit: number; origin: { lat: number; lon: number }; rivers: Record<string, { d: string }> };
  const lines = (JSON.parse(readFileSync("src/data/river-lines.json", "utf8")) as { lines: Record<string, string> }).lines;
  const fit = toPlate(maps);
  const todo = Object.entries(STOCKING_WATERS).filter(([, waters]) => waters.length);
  const rows = new Map<string, SiteRow[]>();
  const queue = [...todo];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) rows.set(job[0], await queryStocking<SiteRow>(STOCKING, stockingWhere(job[1]), SITE_FIELDS));
    }),
  );
  const sections = await fetchSections([...new Set([...rows.values()].flat().map(sectionId))]);
  const rivers: Record<string, PlantSite[]> = {};
  let on = 0;
  let off = 0;
  const unplaced: string[] = [];
  for (const [id] of todo) {
    const line = pathLines(lines[id] ?? maps.rivers[id]?.d ?? "");
    const built = toSites(rows.get(id)!, sections, ({ center }) => {
      const middle = fit(center);
      const hit = nearest(middle, line);
      const close = hit.off * maps.kmPerUnit <= REACH_KM;
      if (close) on++;
      else off++;
      return close ? hit.at : middle;
    });
    if (built.sites.length) rivers[id] = built.sites;
    unplaced.push(...built.unplaced.map((u) => `${id}: ${u}`));
  }
  writeFileSync("src/data/plant-sites.json", JSON.stringify({ source: STOCKING, builtAt: new Date().toISOString().slice(0, 10), recentFrom: RECENT_FROM, rivers }) + "\n");
  console.log(`${Object.keys(rivers).length} rivers: ${on} sites moved onto the river line, ${off} left at the middle of their section.`);
  if (unplaced.length) console.log(`No survey section found, left off (${unplaced.length}):\n  ${unplaced.join("\n  ")}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
