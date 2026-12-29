import guide from "@/data/eat-safe.json";
import type { River, Source } from "@/data";

/**
 * What the state says about eating the fish on a river's page: the 2026 Eat
 * Safe Fish guides of the Michigan Department of Health and Human Services.
 * `src/data/eat-safe.json` holds the printed tables; this file decides which
 * of them a river reads, by the guides' own rules:
 *
 *   - A water with its own table uses it. "All other species" there covers
 *     every fish the table does not name.
 *   - The Great Lakes tables also cover the rivers that flow into the lake,
 *     up to the first dam.
 *   - Where fish can pass between a tributary and a larger river, the larger
 *     river's numbers come before the statewide ones.
 *   - Otherwise the statewide guidelines (page 9) apply. The only trout or
 *     salmon in them is the brown trout.
 *
 * A fish none of these covers is named as having no number. It is never
 * given another fish's.
 *
 * New guides come out each spring: check every table and page number again.
 */

export type GuideRegion = "NW" | "SW" | "NE" | "SE" | "UP";

interface Water {
  guide: GuideRegion;
  page: string;
  name: string;
  reach?: string;
  /** Fish; chemicals; length in inches (">18", "<18", "18-22", or "" for any); servings: "4" a month, "6y" a year, an "x" where the guide prints 2x, "L" Limited, "N" Do Not Eat. */
  rows: [string, string, string, string][];
}
export const EAT_SAFE = guide.waters as unknown as Record<string, Water>;

const FILE = "https://www.michigan.gov/mdhhs/-/media/Project/Websites/mdhhs/DEH/Eat-Safe-Fish/Documents";
const GUIDES: Record<GuideRegion, Source> = {
  NW: { title: "MDHHS: Eat Safe Fish Guide, Northwest Michigan", url: `${FILE}/NW_EAT_SAFE_FISH_GUIDE_-_NORTHWEST_MI_WEB.pdf`, year: 2026 },
  SW: { title: "MDHHS: Eat Safe Fish Guide, Southwest Michigan", url: `${FILE}/SW_EAT_SAFE_FISH_GUIDE_-_SOUTHWEST_MI_WEB.pdf`, year: 2026 },
  NE: { title: "MDHHS: Eat Safe Fish Guide, Northeast Michigan", url: `${FILE}/NE_EAT_SAFE_FISH_GUIDE_-_NORTHEAST_MI_WEB.pdf`, year: 2026 },
  SE: { title: "MDHHS: Eat Safe Fish Guide, Southeast Michigan", url: `${FILE}/SE_EAT_SAFE_FISH_GUIDE_-_SOUTHEAST_MI_WEB.pdf`, year: 2026 },
  UP: { title: "MDHHS: Eat Safe Fish Guide, Upper Peninsula", url: `${FILE}/UP_EAT_SAFE_FISH_GUIDE_-_UPPER_PENINSULA_WEB.pdf`, year: 2026 },
};

/** The statewide page is the same in all five. A river with no other number cites its own region's. */
const HOME: Record<River["region"], GuideRegion> = { "upper-peninsula": "UP", "northwest-lp": "NW", "northeast-lp": "NE", "southwest-lp": "SW", "southeast-lp": "SE" };

/** Tables for the river itself, in order down it. */
const OWN: Record<string, string[]> = {
  "au-sable-holy-waters": ["au-sable-above-mio"],
  "au-sable-north-branch": ["au-sable-above-mio"],
  "au-sable-south-branch": ["au-sable-south"],
  "au-sable-below-mio": ["au-sable-mio-foote"],
  "au-sable-below-foote-dam": ["au-sable-below-foote"],
  "manistee-upper": ["manistee-above-tippy"],
  "manistee-below-tippy": ["manistee-below-tippy"],
  boardman: ["boardman"],
  "bear-river": ["bear-river"],
  "boyne-river": ["boyne"],
  "maple-river": ["maple"],
  "clam-river": ["clam"],
  "pere-marquette": ["pere-marquette"],
  "baldwin-river": ["pere-marquette"],
  "black-lp": ["black-tower"],
  "cheboygan-river": ["cheboygan"],
  "thunder-bay-river": ["thunder-bay"],
  "tawas-river": ["tawas"],
  rifle: ["rifle"],
  "muskegon-big-rapids": ["muskegon-above-rogers", "muskegon-croton-rogers"],
  "muskegon-below-croton": ["muskegon-below-croton"],
  rogue: ["rogue-upper", "rogue-lower"],
  "flat-river": ["flat-belding", "flat-lowell"],
  "grand-lansing-lyons": ["grand-upper", "grand-lower"],
  "grand-sixth-street": ["grand-lower"],
  "red-cedar-river": ["red-cedar"],
  "st-joseph-berrien-springs": ["st-joseph-above-berrien", "st-joseph-below-berrien"],
  "paw-paw-river": ["paw-paw"],
  "south-branch-paw-paw-river": ["paw-paw"],
  dowagiac: ["dowagiac"],
  "galien-river": ["galien"],
  "black-river-south-haven": ["black-south-haven"],
  kalamazoo: ["kalamazoo-above-allegan", "kalamazoo-below-allegan"],
  "rabbit-river": ["rabbit"],
  "pine-creek": ["pine-creek"],
  "portage-creek": ["portage-upper", "portage-lower"],
  "chippewa-river": ["chippewa"],
  "pine-river-isabella": ["pine-isabella"],
  "kearsley-creek": ["kearsley"],
  clinton: ["paint-creek", "clinton-upper", "clinton-lower"],
  "huron-se": ["huron-1", "huron-3", "huron-4", "huron-5", "huron-6"],
  "belle-river": ["belle"],
  "falls-river": ["falls"],
  "st-marys-rapids": ["st-marys"],
  tahquamenon: ["tahquamenon"],
  escanaba: ["escanaba-branches", "escanaba-upper", "escanaba-boney", "escanaba-dam3", "escanaba-mouth"],
  "warner-creek": ["escanaba-branches"],
  "iron-river": ["iron"],
  "carp-river-marquette": ["carp-marquette"],
  chocolay: ["chocolay"],
  "upper-dead-river": ["dead"],
  "menominee-river": ["menominee-mouth"],
  ontonagon: ["ontonagon"],
  "indian-river": ["indian"],
  "manistique-river": ["manistique-upper", "manistique-lower"],
  "north-branch-stutts-creek": ["stutts"],
  "middle-branch-stutts-creek": ["stutts"],
};

/** Streams that run into water with trout or salmon numbers of its own. */
const RUNS_INTO: Record<string, string> = {
  "swan-creek": "kalamazoo-below-allegan",
  "mann-creek": "kalamazoo-below-allegan",
  "bear-creek": "kalamazoo-below-allegan",
  "rabbit-river": "kalamazoo-below-allegan",
  "gun-river": "kalamazoo-above-allegan",
  "pine-creek": "kalamazoo-above-allegan",
  "mill-creek-washtenaw": "huron-4",
  "silver-creek-luce": "tahquamenon",
  "teaspoon-creek": "tahquamenon",
  "west-branch-teaspoon-creek": "tahquamenon",
};

/** Tables that say to use the lake's numbers near the lake, or that stop at a dam above it, so those are shown for the same fish too. */
const LAKE_BESIDE = new Set(["bear-river", "boyne", "boardman", "pere-marquette", "st-marys", "tahquamenon", "menominee-mouth", "manistique-lower", "thunder-bay", "rifle", "tawas", "galien", "st-joseph-below-berrien"]);

/** Rivers whose Great Lake is not the one their basin names. */
const LAKE: Record<string, string | null> = {
  rifle: "saginaw-bay",
  "chippewa-river": "saginaw-bay",
  "east-branch-au-gres-river": "saginaw-bay",
  "pigeon-river-huron": "saginaw-bay",
  "pinnebog-river": "saginaw-bay",
  "cedar-river-gladwin": "saginaw-bay",
  "north-branch-cedar-river-gladwin": "saginaw-bay",
  "south-branch-tobacco-river": "saginaw-bay",
  "newton-creek": "saginaw-bay",
  "huron-se": "lake-erie",
  // These reach Lake St. Clair or the St. Clair River, whose tables name no trout or salmon.
  clinton: null,
  "belle-river": null,
  "mill-creek-st-clair": null,
};

/** Above a dam that fish from the Great Lakes do not pass. Steelhead here, where there are any, come up from inland lakes. */
const ABOVE_A_DAM = new Set([
  "au-sable-holy-waters", "au-sable-north-branch", "au-sable-south-branch", "au-sable-below-mio", "big-creek-crawford", "big-creek-oscoda",
  "manistee-upper", "pine", "big-sable-above-hamlin", "muskegon-big-rapids", "clam-river", "middle-branch-river", "little-muskegon-river", "tamarack-creek",
  "rapid-river-kalkaska", "cedar-river-antrim", "finch-creek", "cold-creek-antrim", "shanty-creek",
  "pigeon", "sturgeon-lp", "maple-river", "black-lp", "canada-creek", "gilchrist-creek", "hunt-creek",
  "paint-river", "brule-river", "iron-river", "fence-river", "warner-creek", "bryan-creek", "upper-dead-river", "kearsley-creek", "pine-river-isabella",
  "augusta-creek", "battle-creek", "rice-creek", "dickinson-creek", "gun-river", "pine-creek", "sand-creek", "portage-creek",
]);

/** What the tables leave unsaid about one river. */
const NOTES: Record<string, string> = {
  "huron-se":
    "The Do Not Eat water starts at N. Wixom Road. The stocked trout water starts above it, below Proud Lake Dam, and ends just past the road. The guide has no table for the river above the road, so there the statewide number for brown trout applies: 4 servings a month, for mercury. Fish can cross that line.",
  "portage-creek": "The guide has no line for brown trout above Monarch Mill Dam, so there the statewide number applies: 4 servings a month, for mercury.",
  "st-marys-rapids": "Near Lake Superior the guide says to use that lake's numbers: 2 servings a month for steelhead and rainbow trout, 4 a month for coho salmon and 6 a year for Chinook salmon.",
  clinton: "The river runs to Lake St. Clair, and the guide has no steelhead number for that lake. For comparison, steelhead are “Limited” in Lake Erie and 1 serving a month in Lake Huron.",
  "belle-river": "The river runs to the St. Clair River, and the guide has no steelhead number there. For comparison, steelhead are “Limited” in Lake Erie and 1 serving a month in Lake Huron.",
};

const LAKE_RUN = new Set(["steelhead", "chinook", "coho", "atlantic-salmon", "pink-salmon", "lake-trout"]);

/** Fish as the guides name them. */
const GUIDE_NAME: Record<string, string> = {
  "brown-trout": "Brown trout",
  "brook-trout": "Brook trout",
  "rainbow-trout": "Rainbow trout",
  steelhead: "Steelhead",
  chinook: "Chinook salmon",
  coho: "Coho salmon",
  "atlantic-salmon": "Atlantic salmon",
  "pink-salmon": "Pink salmon",
  "lake-trout": "Lake trout",
  splake: "Splake",
};
const ALL = /^All (other )?species$/;

export interface EatingRow {
  fish: string;
  /** The fish has no line of its own: the table's "all other species" covers it. */
  asOther: boolean;
  size: string;
  servings: string;
  /** Servings when the fish is trimmed and cooked the guide's way, where it allows that. */
  cleaned?: string;
  verdict: "do-not-eat" | "limited" | "count";
  chemicals: string;
}

export interface EatingBlock {
  key: string;
  kind: "own" | "larger" | "lake";
  name: string;
  reach?: string;
  /** On a lake's block: fish the river's own tables also cover. `near`: the guide says the lake's number wins near the lake. `upstream`: the river's number holds on the stretches above. */
  overlap?: { fish: string[]; rule: "near" | "upstream" };
  /** Rows for the fish on the river's page. */
  rows: EatingRow[];
  /** The rest of the table. */
  others: EatingRow[];
}

export interface RiverEating {
  blocks: EatingBlock[];
  /** Set when the statewide brown trout guideline applies: above the lake's first dam, everywhere, or only where a dam cuts off the larger river. */
  statewideBrown?: "above-dam" | "everywhere" | "cut-off";
  /** The lake whose brown trout number would apply instead if no dam stands between. */
  browns?: { lake: string; servings: string };
  /** One river's own wrinkle. */
  note?: string;
  /** The river's own table says Do Not Eat for `fish` and has no line for `silent`, which are also on the page. */
  caution?: { fish: string[]; silent: string[] };
  /** Fish on the page that no table covers. */
  noNumber: string[];
  sources: Source[];
}

const count = (n: number, per: string) => `${n} a ${per}`;

export function readServings(s: string): Pick<EatingRow, "servings" | "cleaned" | "verdict"> {
  if (s === "N") return { servings: "Do Not Eat", verdict: "do-not-eat" };
  if (s === "L") return { servings: "Limited", verdict: "limited" };
  const m = /^(\d+)(y?)(x?)$/.exec(s);
  if (!m) throw new Error(`Servings not understood: ${s}`);
  const per = m[2] ? "year" : "month";
  return { servings: count(Number(m[1]), per), ...(m[3] ? { cleaned: count(Number(m[1]) * 2, per) } : {}), verdict: "count" };
}

export function readSize(s: string): string {
  if (!s) return "Any";
  if (s[0] === "<") return `Under ${s.slice(1)} in`;
  if (s[0] === ">") return `Over ${s.slice(1)} in`;
  return `${s.replace("-", " to ")} in`;
}

const toRow = ([fish, chemicals, size, servings]: Water["rows"][number], as?: string): EatingRow => ({ fish: as ?? fish, asOther: !!as, size: readSize(size), chemicals, ...readServings(servings) });

/** The table's lines for one fish: its own, or the line for every fish not named. */
function rowsFor(water: Water, fish: string): EatingRow[] {
  const own = water.rows.filter((r) => r[0] === fish);
  return own.length ? own.map((r) => toRow(r)) : water.rows.filter((r) => ALL.test(r[0])).map((r) => toRow(r, fish));
}

function block(key: string, kind: EatingBlock["kind"], fish: string[]): EatingBlock {
  const water = EAT_SAFE[key];
  if (!water) throw new Error(`No Eat Safe Fish table ${key}`);
  return {
    key,
    kind,
    name: water.name,
    ...(water.reach ? { reach: water.reach } : {}),
    rows: fish.flatMap((f) => rowsFor(water, f)),
    others: kind === "own" ? water.rows.filter((r) => !fish.includes(r[0])).map((r) => toRow(r)) : [],
  };
}

export function riverEating(river: Pick<River, "id" | "basin" | "region" | "species" | "inlandLakeRun">): RiverEating | null {
  const fish = river.species.map((s) => GUIDE_NAME[s.speciesId]).filter((n): n is string => !!n);
  const covered = (blocks: EatingBlock[]) => (f: string) => blocks.some((b) => b.rows.some((r) => r.fish === f));

  const own = (OWN[river.id] ?? []).map((k) => block(k, "own", fish));
  const larger = RUNS_INTO[river.id] ? [block(RUNS_INTO[river.id], "larger", fish)].filter((b) => b.rows.length) : [];

  const lakeKey = river.id in LAKE ? LAKE[river.id] : river.basin === "lake-erie-st-clair" ? null : river.basin;
  const shut = river.inlandLakeRun || ABOVE_A_DAM.has(river.id);
  const open = !shut && river.species.some((s) => LAKE_RUN.has(s.speciesId));
  const beside = own.some((b) => LAKE_BESIDE.has(b.key));
  // The lake's fish reach the lowest stretch, so only that stretch's table can speak for them.
  const settled = covered([...own.slice(-1), ...larger]);
  const lake = open && lakeKey ? [block(lakeKey, "lake", fish.filter((f) => beside || !settled(f)))].filter((b) => b.rows.length) : [];

  for (const b of lake) {
    const twice = [...new Set(b.rows.map((r) => r.fish))].filter(covered(own));
    if (twice.length) b.overlap = { fish: twice, rule: beside ? "near" : "upstream" };
  }

  const blocks = [...own, ...larger, ...lake];
  const known = covered(blocks);
  const out: RiverEating = { blocks, noNumber: [], sources: [], ...(NOTES[river.id] ? { note: NOTES[river.id] } : {}) };
  const never = [...new Set(own.flatMap((b) => b.rows.filter((r) => r.verdict === "do-not-eat" && !r.asOther).map((r) => r.fish)))];
  const silent = fish.filter((f) => !covered(own)(f));
  if (never.length && silent.length) out.caution = { fish: never, silent };

  const brown = "Brown trout";
  if (fish.includes(brown) && !covered(own)(brown)) {
    out.statewideBrown = larger.length ? "cut-off" : lake.length ? "above-dam" : "everywhere";
    if (out.statewideBrown === "everywhere" && !shut && lakeKey) {
      const [row] = rowsFor(EAT_SAFE[lakeKey], brown);
      if (row) out.browns = { lake: EAT_SAFE[lakeKey].name, servings: row.servings };
    }
  }
  out.noNumber = fish.filter((f) => !known(f) && !(f === brown && out.statewideBrown));
  if (!blocks.length && !out.statewideBrown) return null;

  const regions = new Set<GuideRegion>(blocks.map((b) => EAT_SAFE[b.key].guide));
  if (out.statewideBrown && !regions.size) regions.add(HOME[river.region]);
  out.sources = [...regions].map((r) => GUIDES[r]);
  return out;
}
