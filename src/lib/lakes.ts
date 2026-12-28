import type { Lake, LakePlanting } from "@/data";

/** Fish of the trout family by the DNR's names: what puts a lake on the site. */
export const SALMONID = /trout|salmon|splake|grayling/i;

export const lastPlanted = (p: LakePlanting) => Math.max(...Object.keys(p.byYear).map(Number));

/** Trout and salmon plants, newest first. */
export function troutPlants(lake: Lake): { species: string; last: number }[] {
  return lake.plantings
    .filter((p) => SALMONID.test(p.species) && Object.keys(p.byYear).length)
    .map((p) => ({ species: p.species, last: lastPlanted(p) }))
    .sort((a, b) => b.last - a.last);
}

/** Lakes under the chain they belong to, biggest first; lakes in no chain come last, under no name. */
export function lakeGroups(list: Lake[]): { id: string; name: string | null; lakes: Lake[] }[] {
  const groups = new Map<string, { id: string; name: string | null; lakes: Lake[] }>();
  for (const l of [...list].sort((a, b) => (b.acres ?? 0) - (a.acres ?? 0))) {
    const id = l.system?.id ?? "";
    const g = groups.get(id) ?? { id, name: l.system?.name ?? null, lakes: [] };
    g.lakes.push(l);
    groups.set(id, g);
  }
  return [...groups.values()].sort((a, b) => Number(!a.name) - Number(!b.name) || (a.name ?? "").localeCompare(b.name ?? ""));
}
