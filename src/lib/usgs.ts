/**
 * USGS Water Data clients.
 *
 * - Instantaneous values (latest water temperature and discharge) from the
 *   legacy NWIS IV service, which still returns the most recent reading in one call.
 * - Daily statistics from the new OGC API (api.waterdata.usgs.gov/ogcapi/v1),
 *   used for water degree-days and the river pages' last-30-days traces.
 *
 * Parameter codes: 00010 water temperature (°C), 00060 discharge (cfs).
 * All USGS real-time data are provisional and subject to revision.
 */

import { celsiusToF } from "./gdd";
import { withUpstreamTimeout } from "./upstream";

export interface GaugeConditions {
  siteId: string;
  siteName: string;
  waterTempF: number | null;
  waterTempC: number | null;
  dischargeCfs: number | null;
  observedAt: string | null;
  url: string;
}

export interface DailyWaterTemp {
  date: string;
  meanC: number | null;
  maxC: number | null;
  minC: number | null;
}

const REVALIDATE_IV = 30 * 60; // 30 minutes
const REVALIDATE_DAILY = 6 * 60 * 60;

type IvResponse = {
  value: {
    timeSeries: Array<{
      sourceInfo: { siteName: string; siteCode: Array<{ value: string }> };
      variable: { variableCode: Array<{ value: string }> };
      values: Array<{ value: Array<{ value: string; dateTime: string }> }>;
    }>;
  };
};

export function gaugeUrl(siteId: string): string {
  return `https://waterdata.usgs.gov/monitoring-location/USGS-${siteId}/`;
}

export async function fetchLatestConditions(siteIds: string[]): Promise<Map<string, GaugeConditions>> {
  const out = new Map<string, GaugeConditions>();
  if (siteIds.length === 0) return out;
  const params = new URLSearchParams({
    format: "json",
    sites: siteIds.join(","),
    parameterCd: "00010,00060",
    siteStatus: "all",
  });
  const json = await withUpstreamTimeout(async (signal) => {
    const res = await fetch(`https://waterservices.usgs.gov/nwis/iv/?${params}`, {
      next: { revalidate: REVALIDATE_IV },
      signal,
    } as RequestInit);
    if (!res.ok) throw new Error(`USGS IV request failed: ${res.status}`);
    return (await res.json()) as IvResponse;
  });
  for (const ts of json.value.timeSeries) {
    const siteId = ts.sourceInfo.siteCode[0]?.value;
    if (!siteId) continue;
    const code = ts.variable.variableCode[0]?.value;
    const latest = ts.values[0]?.value?.at(-1);
    const entry: GaugeConditions = out.get(siteId) ?? {
      siteId,
      siteName: ts.sourceInfo.siteName,
      waterTempF: null,
      waterTempC: null,
      dischargeCfs: null,
      observedAt: null,
      url: gaugeUrl(siteId),
    };
    if (latest) {
      const v = Number(latest.value);
      // USGS uses -999999 for missing.
      if (Number.isFinite(v) && v > -999) {
        if (code === "00010") {
          entry.waterTempC = Math.round(v * 10) / 10;
          entry.waterTempF = Math.round(celsiusToF(v) * 10) / 10;
        } else if (code === "00060") {
          entry.dischargeCfs = Math.round(v);
        }
        if (!entry.observedAt || latest.dateTime > entry.observedAt) entry.observedAt = latest.dateTime;
      }
    }
    out.set(siteId, entry);
  }
  return out;
}

type OgcDailyFeature = {
  properties: {
    time: string;
    value: string | null;
    statistic_id: string;
    parameter_code: string;
    unit_of_measure?: string | null;
    /** A string ("Provisional", "Approved"); older USGS examples show an array. */
    approval_status?: string | string[] | null;
    qualifier?: string[] | string | null;
  };
};
type OgcDaily = { features: OgcDailyFeature[]; links?: Array<{ rel: string; href: string }> };

const OGC_DAILY = "https://api.waterdata.usgs.gov/ogcapi/v1/collections/daily/items";
/** USGS statistic codes for the daily collection. */
const STATISTIC: Record<string, "mean" | "max" | "min"> = { "00003": "mean", "00001": "max", "00002": "min" };
/** A month of daily rows for three statistics fits one page; the cap only guards a runaway `next` chain. */
const MAX_PAGES = 5;

/** One day's statistics at a gauge, on the station's own local day. */
export interface DailyValue {
  date: string;
  mean: number | null;
  max: number | null;
  min: number | null;
  /** Not yet reviewed by USGS (true for nearly all recent data). */
  provisional: boolean;
  /** USGS qualifiers as given, e.g. ESTIMATED for ice-affected winter flow. */
  qualifiers: string[];
}

export interface DailySeries {
  siteId: string;
  parameterCode: string;
  /** As USGS gives it, e.g. "ft^3/s" or "degC"; null if no rows came back. */
  unit: string | null;
  days: DailyValue[];
}

/** A daily value: a number, or null when USGS sent none. An empty string is missing, never zero. */
function parseValue(v: string | null): number | null {
  if (v === null || v.trim() === "") return null;
  const n = Number(v);
  // USGS has used -999999 for missing.
  return Number.isFinite(n) && n > -999 ? n : null;
}

/** Group the OGC rows into one entry per day; exported for tests. */
export function parseDailyFeatures(siteId: string, parameterCode: string, features: OgcDailyFeature[]): DailySeries {
  const byDate = new Map<string, DailyValue>();
  let unit: string | null = null;
  for (const f of features) {
    const p = f.properties;
    if (p.parameter_code && p.parameter_code !== parameterCode) continue;
    const stat = STATISTIC[p.statistic_id];
    if (!stat) continue;
    unit ??= p.unit_of_measure ?? null;
    const day = byDate.get(p.time) ?? { date: p.time, mean: null, max: null, min: null, provisional: false, qualifiers: [] };
    day[stat] = parseValue(p.value);
    const approval = Array.isArray(p.approval_status) ? p.approval_status : p.approval_status ? [p.approval_status] : [];
    if (approval.some((a) => a !== "Approved")) day.provisional = true;
    const q = Array.isArray(p.qualifier) ? p.qualifier : p.qualifier ? [p.qualifier] : [];
    for (const one of q) if (!day.qualifiers.includes(one)) day.qualifiers.push(one);
    byDate.set(p.time, day);
  }
  return { siteId, parameterCode, unit, days: [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)) };
}

/** A USGS answer other than 200, kept with its status so callers can tell a rate limit (429) from an outage. */
export class UsgsHttpError extends Error {
  constructor(
    readonly status: number,
    what: string,
  ) {
    super(`USGS ${what} request failed: ${status}`);
  }
}

/**
 * The API key from api.data.gov, if the deployment has one: it raises the
 * hourly limit past what an unkeyed address gets. Sent as the X-Api-Key
 * header, as USGS documents (api.waterdata.usgs.gov/docs/ogcapi/keys/).
 */
function ogcHeaders(): HeadersInit {
  const key = process.env.USGS_API_KEY;
  return key ? { "X-Api-Key": key } : {};
}

/**
 * Daily statistics for one parameter at one gauge, `start` to `end`
 * inclusive (YYYY-MM-DD), following the API's `next` links.
 */
export async function fetchDailySeries(siteId: string, parameterCode: string, start: string, end: string): Promise<DailySeries> {
  const params = new URLSearchParams({
    f: "json",
    monitoring_location_id: `USGS-${siteId}`,
    parameter_code: parameterCode,
    time: `${start}/${end}`,
    limit: "2000",
  });
  const features: OgcDailyFeature[] = [];
  let url: string | null = `${OGC_DAILY}?${params}`;
  for (let page = 0; url && page < MAX_PAGES; page++) {
    const res: Response = await fetch(url, {
      headers: ogcHeaders(),
      next: { revalidate: REVALIDATE_DAILY },
      signal: AbortSignal.timeout(15_000),
    } as RequestInit);
    if (!res.ok) throw new UsgsHttpError(res.status, "daily");
    const json = (await res.json()) as OgcDaily;
    features.push(...json.features);
    url = json.links?.find((l) => l.rel === "next")?.href ?? null;
  }
  return parseDailyFeatures(siteId, parameterCode, features);
}

/** Daily mean discharge in cubic feet per second. */
export function fetchDailyDischarge(siteId: string, start: string, end: string): Promise<DailySeries> {
  return fetchDailySeries(siteId, "00060", start, end);
}

export async function fetchDailyWaterTemps(siteId: string, start: string, end: string): Promise<DailyWaterTemp[]> {
  const series = await fetchDailySeries(siteId, "00010", start, end);
  return series.days.map((d) => ({ date: d.date, meanC: d.mean, maxC: d.max, minC: d.min }));
}

/**
 * Water degree-days above a Celsius base (Hexagenia literature uses 10 °C),
 * accumulated from the first record. Uses mean if present, else (max+min)/2.
 */
export function waterDegreeDays(days: DailyWaterTemp[], baseC = 10): { date: string; dd: number; add: number }[] {
  let running = 0;
  const out: { date: string; dd: number; add: number }[] = [];
  for (const d of days) {
    const t = d.meanC ?? (d.maxC !== null && d.minC !== null ? (d.maxC + d.minC) / 2 : null);
    if (t === null) continue;
    const dd = Math.max(0, t - baseC);
    running += dd;
    out.push({ date: d.date, dd: Math.round(dd * 10) / 10, add: Math.round(running * 10) / 10 });
  }
  return out;
}
