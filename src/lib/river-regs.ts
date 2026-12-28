import regs from "@/data/river-regs.json";

/**
 * What a river's stretches allow on a given day, under the Michigan DNR's
 * trout and salmon rules. The stretches and their seasons are built by
 * `scripts/build-river-regs.ts`; this file only does the calendar.
 *
 * It errs toward sending people to the DNR: a season the build could not read,
 * or a day outside the year the rules were printed for, comes back as "check"
 * and never as open.
 */

/** "MM-DD", or one of the two dates the DNR sets by weekday. */
export type RegDate = string;
export interface RegWindow {
  from: RegDate;
  to: RegDate;
}

export interface RegReach {
  /** Short label for the map: "Type 4", "Flies only". */
  type: string;
  /** Where it starts and stops. */
  name: string;
  miles: number;
  /** When you may fish at all. Null when the DNR's wording was not understood. */
  fishing: RegWindow[] | null;
  /** When fish may be kept, by kind of fish. Null as above; no windows means never. */
  keep: { fish: string; windows: RegWindow[] }[] | null;
  /** Days it is shut to all fishing in spite of the season. Null when the wording was not understood. */
  closures: RegWindow[] | null;
  season: string;
  closureText?: string;
  sizes: string;
  limit: string;
  tackle: string;
  /** What to say today where no calendar settles it: a weir that comes and goes, or a season for trout alone. */
  todayNote?: string;
  /** A county's rule on top of the state's, for the full rule. */
  local?: string;
  /** Who may fish it when the season is on, where a county keeps it for some. */
  only?: string;
  /** Plate path, in the units of river-maps.json. */
  d: string;
  /** A point on the stretch, about halfway along. */
  mid: [number, number];
}

export interface RiverRegs {
  /** Miles of the drawn line the DNR layer has nothing on: a headwater under another name. */
  bareMiles: number;
  /** Why, when we know. */
  bareNote?: string;
  /** In order down the river. */
  reaches: RegReach[];
}

export type ReachStatus = "open" | "release" | "closed" | "check";

export interface ReachToday {
  status: ReachStatus;
  /** Fish that must go back today. */
  release: string[];
  /** The stretch's own words, where it is neither simply open nor shut. */
  note?: string;
  /** Kept for some people when its season is on. */
  limited?: boolean;
  /** The next day the status changes, when the printed rules reach that far. */
  change?: { on: Date; to: ReachStatus };
}

interface RegsFile {
  source: { title: string; url: string };
  layerEdited: string | null;
  validFrom: string;
  validThrough: string;
  /** Pages that draw the same river as another, and share its stretches. */
  sameLine: Record<string, string>;
  rivers: Record<string, RiverRegs>;
}
export const RIVER_REGS = regs as unknown as RegsFile;

const DAY_MS = 86_400_000;

/** Michigan's calendar day, as a UTC midnight. Most of the state keeps Detroit time. */
export function michiganDay(now: Date): Date {
  const iso = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Detroit", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return new Date(`${iso}T00:00:00Z`);
}

export function lastSaturdayInApril(year: number): Date {
  const end = new Date(Date.UTC(year, 3, 30));
  return new Date(end.getTime() - ((end.getUTCDay() + 1) % 7) * DAY_MS);
}

function resolve(date: RegDate, year: number): number {
  if (date === "last-sat-apr") return lastSaturdayInApril(year).getTime();
  if (date === "fri-before-last-sat-apr") return lastSaturdayInApril(year).getTime() - DAY_MS;
  const [m, d] = date.split("-").map(Number);
  if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) throw new Error(`Bad rule date ${date}`);
  return Date.UTC(year, m - 1, d);
}

/** Both ends count, and a window may run over the new year. */
export function inWindow({ from, to }: RegWindow, day: Date): boolean {
  const year = day.getUTCFullYear();
  const [a, b, t] = [resolve(from, year), resolve(to, year), day.getTime()];
  return a <= b ? t >= a && t <= b : t >= a || t <= b;
}

type Rules = Pick<RegReach, "fishing" | "keep" | "closures" | "todayNote" | "only"> & { type?: string };

function statusOn(reach: Rules, day: Date): { status: ReachStatus; release: string[] } {
  const on = (windows: RegWindow[]) => windows.some((w) => inWindow(w, day));
  // A closure that is known shuts the water, whatever else is in doubt.
  if (reach.closures && on(reach.closures)) return { status: "closed", release: [] };
  if (!reach.closures || !reach.fishing || !reach.keep) return { status: "check", release: [] };
  if (!on(reach.fishing)) return { status: "closed", release: [] };
  // Open to some is not open.
  if (reach.only) return { status: "check", release: [] };
  const release = reach.keep.filter((k) => !on(k.windows)).map((k) => k.fish);
  return { status: release.length ? "release" : "open", release };
}

/** `day` is a UTC midnight, as `michiganDay` gives. */
export function reachToday(reach: Rules, day: Date, valid: { validFrom: string; validThrough: string } = RIVER_REGS): ReachToday {
  const first = Date.parse(`${valid.validFrom}T00:00:00Z`);
  const last = Date.parse(`${valid.validThrough}T00:00:00Z`);
  if (day.getTime() < first || day.getTime() > last) return { status: "check", release: [] };
  const now: ReachToday = statusOn(reach, day);
  const note = reach.only ?? reach.todayNote ?? (reach.type === "Lake" ? "Lake rules apply here." : undefined);
  if (now.status === "check" && note) now.note = note;
  if (reach.only) now.limited = true;
  for (let t = day.getTime() + DAY_MS; t <= last; t += DAY_MS) {
    const { status } = statusOn(reach, new Date(t));
    if (status !== now.status) return { ...now, change: { on: new Date(t), to: status } };
  }
  return now;
}

const DAY = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
const CHANGE_WORDS: Record<ReachStatus, string> = {
  open: "All trout and salmon may be kept from",
  release: "Opens, with some fish to go back, on",
  closed: "Closes on",
  check: "Check the guide from",
};

/** Today's rule for a stretch in a sentence or two. */
export function describeToday({ status, release, note, limited, change }: ReachToday): string {
  if (note) return note;
  const list = release.join(" and ");
  const now = {
    open: "Open.",
    release: `Open. ${list.charAt(0).toUpperCase()}${list.slice(1)} must go back.`,
    closed: "Closed to fishing.",
    check: "Check the DNR guide.",
  }[status];
  if (!change) return now;
  // Open water that turns to part release has not "opened".
  const words = change.to === "release" && status === "open" ? "Some fish must go back from" : change.to === "check" && limited ? "Opens, to some people only, on" : CHANGE_WORDS[change.to];
  return `${now} ${words} ${DAY.format(change.on)}.`;
}

export function getRiverRegs(riverId: string): RiverRegs | undefined {
  return RIVER_REGS.rivers[RIVER_REGS.sameLine[riverId] ?? riverId];
}
