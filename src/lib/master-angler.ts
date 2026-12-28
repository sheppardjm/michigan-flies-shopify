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

export interface MasterFish {
  fish: string;
  count: number;
  onFly: number;
  longest: MasterCatch;
  latest: MasterCatch;
}

const FILE = data as { from: number; through: number; rivers: Record<string, MasterCatch[]>; lakes: Record<string, MasterCatch[]> };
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
