import type { SpeciesId } from "@/data";
import data from "@/data/master-angler.json";

/**
 * Big trout and salmon entered in the DNR's Master Angler program, matched to
 * our rivers and lakes by `scripts/build-master-angler.ts`. The anglers' names
 * and the spots they pinned are never fetched into this repo's data.
 */
export interface MasterCatch {
  /** Day caught, YYYY-MM-DD. */
  date: string;
  fish: string;
  /** As the angler reported it. */
  inches: number;
  how: string;
  /** The water's name on the entry, when it is a branch or a dam on this river. */
  at?: string;
}

/** One fish across every water in the state, whether or not we have a page for it. */
export interface MasterState {
  count: number;
  longest: { date: string; inches: number; water: string };
}

export interface MasterFish {
  fish: string;
  count: number;
  onFly: number;
  longest: MasterCatch;
  latest: MasterCatch;
}

const FILE = data as { from: number; through: number; state: Record<string, MasterState>; rivers: Record<string, MasterCatch[]>; lakes: Record<string, MasterCatch[]> };
export const MASTER_YEARS = { from: FILE.from, through: FILE.through };
export const MASTER_SOURCE = { title: "Michigan DNR Master Angler program", url: "https://www.michigan.gov/dnr/things-to-do/fishing/master-angler" };

/** Newest first. */
export const riverMasterCatches = (id: string): MasterCatch[] => FILE.rivers[id] ?? [];
export const lakeMasterCatches = (id: string): MasterCatch[] => FILE.lakes[id] ?? [];

/** One row per fish, the most often entered first. */
export function masterByFish(catches: MasterCatch[]): MasterFish[] {
  const groups = new Map<string, MasterCatch[]>();
  for (const c of catches) groups.set(c.fish, [...(groups.get(c.fish) ?? []), c]);
  return [...groups]
    .map(([fish, list]) => ({
      fish,
      count: list.length,
      onFly: list.filter((c) => c.how === "Fly fishing").length,
      longest: list.reduce((a, b) => (b.inches > a.inches ? b : a)),
      latest: list.reduce((a, b) => (b.date > a.date ? b : a)),
    }))
    .sort((a, b) => b.count - a.count || a.fish.localeCompare(b.fish));
}

/** The DNR's name for each of our fish. It keeps rainbows and steelhead as one. */
export const MASTER_FISH: Record<SpeciesId, string> = {
  "brown-trout": "Brown trout",
  "brook-trout": "Brook trout",
  "rainbow-trout": "Rainbow trout or steelhead",
  steelhead: "Rainbow trout or steelhead",
  chinook: "Chinook salmon",
  coho: "Coho salmon",
  "pink-salmon": "Pink salmon",
  "atlantic-salmon": "Atlantic salmon",
  "lake-trout": "Lake trout",
  splake: "Splake",
};
export const masterState = (fish: string): MasterState | undefined => FILE.state[fish];

export interface MasterWater extends MasterFish {
  kind: "rivers" | "lakes";
  id: string;
}

/** The rivers and lakes with a page that gave up one fish, the most often entered first. */
export function masterWaters(fish: string): MasterWater[] {
  return (["rivers", "lakes"] as const)
    .flatMap((kind) => Object.entries(FILE[kind]).flatMap(([id, catches]) => masterByFish(catches.filter((c) => c.fish === fish)).map((f) => ({ ...f, kind, id }))))
    .sort((a, b) => b.count - a.count || b.longest.inches - a.longest.inches || a.id.localeCompare(b.id));
}

/** One fish's longest catches from those waters. */
export function masterLongest(fish: string, limit: number): (MasterCatch & { kind: "rivers" | "lakes"; id: string })[] {
  return (["rivers", "lakes"] as const)
    .flatMap((kind) => Object.entries(FILE[kind]).flatMap(([id, catches]) => catches.filter((c) => c.fish === fish).map((c) => ({ ...c, kind, id }))))
    .sort((a, b) => b.inches - a.inches || b.date.localeCompare(a.date))
    .slice(0, limit);
}

/** "Nov 4, 2025" */
export function masterDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
