import type { River } from "@/data";
import { celsiusToF } from "./gdd";
import { fetchDailyDischarge, fetchDailySeries, gaugeUrl, UsgsHttpError, type DailySeries } from "./usgs";

/**
 * The last 30 days at a river's USGS gauges: daily mean flow and water
 * temperature, and a plain reading of where each stands (the last full day,
 * its change over three days, the window's high and low).
 *
 * Rules kept on purpose:
 * - Only full days count. USGS posts a running value for the current day;
 *   it is left off rather than read as a day's mean.
 * - A missing day stays missing. Nothing is interpolated, and a change is
 *   measured only between two days that both have a value.
 * - A temperature from another river's gauge (the proxy) is labeled as such
 *   and never stands for this river's own flow.
 */

export const TREND_DAYS = 30;

export interface TrendPoint {
  date: string;
  value: number | null;
}

export interface TrendReading {
  date: string;
  value: number;
}

export type Direction = "rising" | "falling" | "steady";

export interface Trend {
  /** The last full day with a value. */
  latest: TrendReading | null;
  /** The same reading three days earlier, if that day has a value. */
  before: TrendReading | null;
  /** Change from `before` to `latest`: absolute, and percent (null from a zero base). */
  change: { abs: number; pct: number | null } | null;
  direction: Direction | null;
  high: TrendReading | null;
  low: TrendReading | null;
  /** Full days in the window without a value. */
  missing: number;
}

/** How big a three-day change must be before it is called rising or falling. These are our own reading rules, not USGS categories. */
export const STEADY_BAND = { flowPct: 10, tempF: 2 };

const DAY = 86_400_000;
const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);

/**
 * Today's date where the earliest Michigan gauge's day is still running: the
 * western Upper Peninsula keeps Central time, so a day is only full once it
 * has ended there too.
 */
export function michiganToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/**
 * One point per full day from `start` to the day before `today`, with nulls
 * where the series has no value, so gaps stay visible.
 */
export function fullDays(series: { date: string; value: number | null }[], start: string, today: string): TrendPoint[] {
  const byDate = new Map(series.map((p) => [p.date, p.value]));
  const out: TrendPoint[] = [];
  for (let d = start; d < today; d = addDays(d, 1)) out.push({ date: d, value: byDate.get(d) ?? null });
  return out;
}

export function deriveTrend(points: TrendPoint[], kind: "flow" | "temp"): Trend {
  const known = points.filter((p): p is TrendReading => p.value !== null);
  const latest = known.at(-1) ?? null;
  const before = latest ? (known.find((p) => p.date === addDays(latest.date, -3)) ?? null) : null;
  let change: Trend["change"] = null;
  let direction: Direction | null = null;
  if (latest && before) {
    const abs = latest.value - before.value;
    const pct = before.value === 0 ? null : (abs / before.value) * 100;
    change = { abs, pct };
    // Flow is read in percent, so a change from zero has no reading.
    const big = kind === "flow" ? (pct === null ? null : Math.abs(pct) >= STEADY_BAND.flowPct) : Math.abs(abs) >= STEADY_BAND.tempF;
    direction = big === null ? null : big ? (abs > 0 ? "rising" : "falling") : "steady";
  }
  // The first of equal highs or lows: the day it was reached.
  const high = known.reduce<TrendReading | null>((m, p) => (!m || p.value > m.value ? p : m), null);
  const low = known.reduce<TrendReading | null>((m, p) => (!m || p.value < m.value ? p : m), null);
  return { latest, before, change, direction, high, low, missing: points.length - known.length };
}

export interface SeriesView {
  /** "cfs" or "°F". */
  unit: "cfs" | "°F";
  points: TrendPoint[];
  trend: Trend;
  /** Any day in the window not yet approved by USGS. */
  provisional: boolean;
  /** Dates USGS marks as estimated (winter flow under ice, as a rule). */
  estimated: string[];
}

export interface GaugeTrend {
  siteId: string;
  siteName: string;
  url: string;
  /** "own": a gauge on this river. "proxy": another river's gauge standing in for water temperature only. */
  relation: "own" | "proxy";
  flow: SeriesView | null;
  temp: SeriesView | null;
}

export interface RiverTrends {
  riverId: string;
  /** First and last full day in the window. */
  start: string;
  through: string;
  gauges: GaugeTrend[];
  /** Gauges asked for that sent no daily values in the window. */
  quiet: { siteId: string; siteName: string; url: string }[];
  /** At most one sentence for the reader, naming what did not load. */
  errors: string[];
}

export interface Failure {
  siteName: string;
  /** HTTP status, or null for a timeout or network failure. */
  status: number | null;
}

const andList = (names: string[]) => (names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** One plain sentence for every request that failed, never one line per request or a bare status code. */
export function failureNote(failures: Failure[]): string[] {
  if (!failures.length) return [];
  const names = andList([...new Set(failures.map((f) => f.siteName))]);
  const limited = failures.some((f) => f.status === 429);
  return [
    `The last ${TREND_DAYS} days did not load for ${names}${limited ? ": USGS is turning away requests for the moment" : ""}. The page asks USGS again when it next refreshes.`,
  ];
}

function toView(series: DailySeries, start: string, today: string, kind: "flow" | "temp"): SeriesView | null {
  const daily = series.days.map((d) => ({
    date: d.date,
    // Flow to the whole cfs; temperature to a tenth of a degree Fahrenheit.
    value: d.mean === null ? null : kind === "flow" ? Math.round(d.mean) : Math.round(celsiusToF(d.mean) * 10) / 10,
  }));
  const points = fullDays(daily, start, today);
  if (!points.some((p) => p.value !== null)) return null;
  const inWindow = series.days.filter((d) => d.date >= start && d.date < today);
  return {
    unit: kind === "flow" ? "cfs" : "°F",
    points,
    trend: deriveTrend(points, kind),
    provisional: inWindow.some((d) => d.provisional),
    estimated: inWindow.filter((d) => d.qualifiers.includes("ESTIMATED")).map((d) => d.date),
  };
}

export async function getRiverTrends(river: River, now: Date = new Date()): Promise<RiverTrends> {
  const today = michiganToday(now);
  const start = addDays(today, -TREND_DAYS);
  const failures: Failure[] = [];
  const quiet: RiverTrends["quiet"] = [];
  const wanted: { siteId: string; siteName: string; relation: GaugeTrend["relation"]; flow: boolean; temp: boolean }[] = river.gauges.map((g) => ({
    siteId: g.siteId,
    siteName: g.name,
    relation: "own",
    flow: g.hasDischarge,
    temp: g.hasWaterTemp,
  }));
  // A proxy only when no gauge on the river reads water temperature, and only for temperature.
  if (river.proxyTempSiteId && !wanted.some((g) => g.temp)) {
    wanted.push({ siteId: river.proxyTempSiteId, siteName: river.proxyTempSiteName ?? `USGS ${river.proxyTempSiteId}`, relation: "proxy", flow: false, temp: true });
  }

  const gauges = await Promise.all(
    wanted.map(async (g): Promise<GaugeTrend | null> => {
      const [flow, temp] = await Promise.allSettled([
        g.flow ? fetchDailyDischarge(g.siteId, start, today) : Promise.resolve(null),
        g.temp ? fetchDailySeries(g.siteId, "00010", start, today) : Promise.resolve(null),
      ]);
      const view = (r: PromiseSettledResult<DailySeries | null>, kind: "flow" | "temp") => {
        if (r.status === "rejected") {
          failures.push({ siteName: g.siteName, status: r.reason instanceof UsgsHttpError ? r.reason.status : null });
          return null;
        }
        return r.value ? toView(r.value, start, today, kind) : null;
      };
      const out: GaugeTrend = { siteId: g.siteId, siteName: g.siteName, url: gaugeUrl(g.siteId), relation: g.relation, flow: view(flow, "flow"), temp: view(temp, "temp") };
      if (out.flow || out.temp) return out;
      // A failed request is named in the failure note; a gauge that answered with nothing is named here.
      if (flow.status === "fulfilled" && temp.status === "fulfilled") quiet.push({ siteId: g.siteId, siteName: g.siteName, url: out.url });
      return null;
    }),
  );

  return { riverId: river.id, start, through: addDays(today, -1), gauges: gauges.filter((g): g is GaugeTrend => g !== null), quiet, errors: failureNote(failures) };
}
