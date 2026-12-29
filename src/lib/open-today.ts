import maps from "@/data/river-maps.json";
import { RIVER_REGS, getRiverRegs, reachToday, type ReachStatus, type RiverRegs } from "@/lib/river-regs";

/**
 * Today's rules for the whole state at once: every stretch on the river pages,
 * joined into one line for each status and thinned to what shows at statewide
 * size, and one word for each river.
 */

/** "part" is open on some stretches and closed on others. "special" has a stretch no calendar settles. "check" is for when the printed rules have run out. */
export type RiverToday = "open" | "part" | "closed" | "special" | "check";

export const RIVER_TODAY_WORDS: Record<RiverToday, string> = {
  open: "Open",
  part: "Part open, part closed",
  closed: "Closed to fishing",
  special: "Special rules",
  check: "Check the DNR guide",
};

/** One word from the stretches' own. Anything unread keeps the river from being called open or closed. */
export function riverWord(statuses: ReachStatus[]): Exclude<RiverToday, "special"> {
  const fishable = statuses.some((s) => s === "open" || s === "release");
  const closed = statuses.includes("closed");
  if (fishable && closed) return "part";
  if (!statuses.length || statuses.includes("check")) return "check";
  return closed ? "closed" : "open";
}

export function riverToday(riverId: string, day: Date): RiverToday {
  // Lakes on the line have rules of their own, which this data does not carry.
  const reaches = getRiverRegs(riverId)?.reaches.filter((r) => r.type !== "Lake") ?? [];
  const word = riverWord(reaches.map((r) => reachToday(r, day).status));
  return word === "check" && reaches.length && rulesInForce(day) ? "special" : word;
}

function rulesInForce(day: Date): boolean {
  return day >= new Date(`${RIVER_REGS.validFrom}T00:00:00Z`) && day <= new Date(`${RIVER_REGS.validThrough}T00:00:00Z`);
}

/** How many of a river's stretches can be fished, in words. Stretches with special rules, and line the DNR's map has no rule on, are never counted as open or closed. */
export function verdictWords(statuses: ReachStatus[], unread: boolean): string {
  const total = statuses.length;
  const fishable = statuses.filter((s) => s === "open" || s === "release").length;
  const unknown = statuses.filter((s) => s === "check").length;
  if (!total) return "No rule shown on the DNR’s map";
  if (unknown === total) return "Special rules, listed below";
  const rest = `${unread ? ", where the DNR’s map shows a rule" : ""}${unknown ? ". Special rules on the rest" : ""}`;
  const known = total - unknown;
  if (known === 1 && total === 1) return `${fishable ? "Open" : "Closed"}${rest}`;
  if (fishable === total) return `Open on ${total === 2 ? "both" : `all ${total}`} stretches${rest}`;
  if (!fishable) return known === total ? `Closed on ${total === 2 ? "both" : `all ${total}`} stretches${rest}` : `Closed on ${known} of ${total} stretches${rest}`;
  return `Open on ${fishable} of ${total} stretches${rest}`;
}

export function stretchVerdict(regs: RiverRegs, day: Date): string {
  if (!rulesInForce(day)) return "These rules have run out. The DNR has a new guide";
  return verdictWords(regs.reaches.filter((r) => r.type !== "Lake").map((r) => reachToday(r, day).status), !!regs.bareMiles);
}

type Point = [number, number];

/** Douglas-Peucker. */
export function thin(points: Point[], tolerance: number): Point[] {
  if (points.length < 3) return points;
  const [ax, ay] = points[0];
  const [bx, by] = points[points.length - 1];
  const length = Math.hypot(bx - ax, by - ay);
  let far = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const off = length ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length : Math.hypot(x - ax, y - ay);
    if (off > far) [far, index] = [off, i];
  }
  if (far <= tolerance) return [points[0], points[points.length - 1]];
  return [...thin(points.slice(0, index + 1), tolerance).slice(0, -1), ...thin(points.slice(index), tolerance)];
}

/** Thins every run of an "M x yL x y" path, dropping runs too small to see. */
function thinPath(d: string, tolerance: number): string {
  return d
    .split("M")
    .filter(Boolean)
    .map((run) => thin(run.replace(/Z/g, "").split("L").map((p) => p.trim().split(/[ ,]+/).map(Number) as Point), tolerance))
    .filter((run) => run.length > 2 || Math.hypot(run[0][0] - run[run.length - 1][0], run[0][1] - run[run.length - 1][1]) > tolerance)
    .map((run) => `M${run.map(([x, y]) => `${+x.toFixed(2)} ${+y.toFixed(2)}`).join("L")}`)
    .join("");
}

const TOLERANCE = 0.09;
let land: string | undefined;
const thinned = new Map<string, string>();

export function stateMap(day: Date): { width: number; height: number; land: string; lines: Record<ReachStatus, string> } {
  land ??= thinPath(maps.outline, 0.06);
  const lines: Record<ReachStatus, string> = { open: "", release: "", closed: "", check: "" };
  const drawn = new Set<string>();
  for (const { reaches } of Object.values(RIVER_REGS.rivers)) {
    for (const reach of reaches) {
      if (reach.type === "Lake" || drawn.has(reach.d)) continue;
      drawn.add(reach.d);
      let d = thinned.get(reach.d);
      if (d === undefined) thinned.set(reach.d, (d = thinPath(reach.d, TOLERANCE)));
      lines[reachToday(reach, day).status] += d;
    }
  }
  return { width: maps.width, height: maps.height, land, lines };
}

/** What the fly finder says before it recommends anything on this date, or nothing when the whole river is open. */
export function closureWarning(river: { id: string; name: string }, day: Date): string | undefined {
  const on = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(day);
  const name = /Creek$/.test(river.name) ? river.name : `the ${river.name}`;
  const start = name[0].toUpperCase() + name.slice(1);
  switch (riverToday(river.id, day)) {
    case "closed":
      return getRiverRegs(river.id)?.bareMiles
        ? `${start} is closed to fishing on ${on} everywhere the DNR’s map shows a rule. Do not fish it then. The river page has the open dates.`
        : `${start} is closed to fishing on ${on}. Do not fish it then. The river page has the open dates.`;
    case "part":
      return `Part of ${name} is closed to fishing on ${on}. The river page shows which stretches are open.`;
    case "special":
      return `Special rules apply on ${name}. Read them on the river page before you fish.`;
    case "check":
      return `We can’t say whether ${name} is open to fishing on ${on}. Check the current DNR fishing guide before you go.`;
    default:
      return undefined;
  }
}
