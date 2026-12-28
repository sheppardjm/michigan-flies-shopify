/**
 * Shared by the builders that put plant sites on the maps: turns rows of the
 * DNR stocking file into one site per survey section, and finds the middle of
 * each section in the DNR's Public Land Survey layer.
 */
import { siteName, type PlantSite } from "../src/lib/plant-sites";

export type Pt = [number, number];
/** Same window as `fetch-stocking.ts`: this year and the four before it. */
export const RECENT_FROM = new Date().getUTCFullYear() - 4;

export const STOCKING = "https://utility.arcgis.com/usrsvcs/servers/fc7739be5f5247e7bf7f2c6bc9471140/rest/services/DNR/FishStockingReportGISAGO/MapServer/0";
const SECTIONS = "https://services3.arcgis.com/Jdnp1TjADvSDxMAX/arcgis/rest/services/DNRPublicLandSurveySystemOPENDATA/FeatureServer/1";

export interface SiteRow {
  SPEC_COMM_Alt: string;
  stocking_date: number;
  Number_Fish_Stocked: number | null;
  sitename: string | null;
  town: string | null;
  range: string | null;
  sec: string | null;
}
export const SITE_FIELDS = "SPEC_COMM_Alt,stocking_date,Number_Fish_Stocked,sitename,town,range,sec";

export interface Section {
  center: Pt;
  rings: Pt[][];
}

export const sectionId = (r: SiteRow) => [r.town, r.range, r.sec].map((s) => (s ?? "").trim()).join("");

/** Longitude and latitude to the plates' map units: the inverse of `plateToLatLon`. */
export function toPlate(ground: { kmPerUnit: number; origin: { lat: number; lon: number } }) {
  const perDegree = 111.2 / ground.kmPerUnit;
  const cos = Math.cos((45 * Math.PI) / 180);
  return ([lon, lat]: Pt): Pt => [(lon - ground.origin.lon) * cos * perDegree, (ground.origin.lat - lat) * perDegree];
}

export async function fetchSections(ids: string[]): Promise<Map<string, Section>> {
  const out = new Map<string, Section>();
  for (let i = 0; i < ids.length; i += 60) {
    const res = await fetch(`${SECTIONS}/query`, {
      method: "POST",
      headers: { "User-Agent": "michiganflies.com plant sites" },
      body: new URLSearchParams({ f: "json", where: `GeoID IN (${ids.slice(i, i + 60).map((s) => `'${s.replace(/'/g, "''")}'`).join(",")})`, outFields: "GeoID", outSR: "4326", returnCentroid: "true", maxAllowableOffset: "0.0001" }),
    });
    const json = (await res.json()) as { features?: { attributes: { GeoID: string }; geometry?: { rings: Pt[][] }; centroid?: { x: number; y: number } }[]; error?: { message: string } };
    if (!res.ok || json.error) throw new Error(`Survey sections: ${json.error?.message ?? res.status}`);
    for (const f of json.features ?? []) if (f.centroid && f.geometry) out.set(f.attributes.GeoID, { center: [f.centroid.x, f.centroid.y], rings: f.geometry.rings });
  }
  return out;
}

/** One site per section, under the name the DNR used last. `place` puts its section on the water, in map units. */
export function toSites(rows: SiteRow[], sections: Map<string, Section>, place: (section: Section, name: string) => Pt | null): { sites: PlantSite[]; unplaced: string[] } {
  const bySection = new Map<string, SiteRow[]>();
  for (const r of rows) if (r.Number_Fish_Stocked) bySection.set(sectionId(r), [...(bySection.get(sectionId(r)) ?? []), r]);
  const sites: PlantSite[] = [];
  const unplaced: string[] = [];
  for (const [id, list] of bySection) {
    const latest = list.sort((a, b) => b.stocking_date - a.stocking_date);
    const raw = latest.find((r) => r.sitename?.trim())?.sitename ?? "";
    const section = sections.get(id);
    if (!section) {
      unplaced.push(`${raw.trim()} (${id})`);
      continue;
    }
    const years = latest.map((r) => new Date(r.stocking_date).getUTCFullYear());
    const at = place(section, raw);
    sites.push({
      name: siteName(raw) || "Unnamed site",
      ...(at ? { p: [Number(at[0].toFixed(3)), Number(at[1].toFixed(3))] as Pt } : {}),
      first: years[years.length - 1],
      last: years[0],
      fish: [...new Set(latest.map((r) => r.SPEC_COMM_Alt.trim()))],
    });
  }
  return { sites: sites.sort((a, b) => b.last - a.last || a.name.localeCompare(b.name)), unplaced };
}

/** The nearest point to `p` on a set of lines, and how far off it is, in the lines' own units. */
export function nearest(p: Pt, lines: Pt[][]): { at: Pt; off: number } {
  let best: { at: Pt; off: number } = { at: p, off: Infinity };
  for (const line of lines)
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const len = dx * dx + dy * dy;
      const t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len)) : 0;
      const at: Pt = [a[0] + t * dx, a[1] + t * dy];
      const off = Math.hypot(p[0] - at[0], p[1] - at[1]);
      if (off < best.off) best = { at, off };
    }
  return best;
}

/** Every subpath of an M/L path. */
export const pathLines = (d: string): Pt[][] =>
  d
    .split("M")
    .slice(1)
    .map((part) => (part.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number).reduce<Pt[]>((pts, n, i, all) => (i % 2 ? pts : [...pts, [n, all[i + 1]]]), []));
