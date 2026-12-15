import { describe, expect, it } from "vitest";
import { deriveTrend, failureNote, fullDays, michiganToday, type TrendPoint } from "./river-trends";
import { parseDailyFeatures } from "./usgs";

const days = (values: (number | null)[], from = "2026-12-01"): TrendPoint[] =>
  values.map((value, i) => ({ date: new Date(Date.parse(`${from}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10), value }));

describe("parseDailyFeatures", () => {
  const row = (time: string, statistic_id: string, value: string | null, extra: Record<string, unknown> = {}) => ({
    properties: { time, statistic_id, value, parameter_code: "00010", unit_of_measure: "degC", approval_status: "Provisional", qualifier: null, ...extra },
  });

  it("groups statistics by day and keeps an empty value missing, never zero", () => {
    const s = parseDailyFeatures("04126195", "00010", [
      row("2026-12-02", "00003", "6.1"),
      row("2026-12-02", "00001", "7.0"),
      row("2026-12-01", "00003", ""),
      row("2026-12-01", "00002", null),
    ]);
    expect(s.unit).toBe("degC");
    expect(s.days.map((d) => d.date)).toEqual(["2026-12-01", "2026-12-02"]);
    expect(s.days[0]).toMatchObject({ mean: null, min: null });
    expect(s.days[1]).toMatchObject({ mean: 6.1, max: 7, min: null, provisional: true });
  });

  it("keeps USGS qualifiers and ignores rows for another parameter or statistic", () => {
    const s = parseDailyFeatures("04045500", "00060", [
      { properties: { time: "2026-01-05", statistic_id: "00003", value: "410", parameter_code: "00060", approval_status: "Approved", qualifier: ["ESTIMATED"] } },
      { properties: { time: "2026-01-05", statistic_id: "00003", value: "5", parameter_code: "00010" } },
      { properties: { time: "2026-01-05", statistic_id: "00011", value: "9", parameter_code: "00060" } },
    ]);
    expect(s.days).toEqual([{ date: "2026-01-05", mean: 410, max: null, min: null, provisional: false, qualifiers: ["ESTIMATED"] }]);
  });
});

describe("fullDays", () => {
  it("lays out every full day before today and leaves gaps as nulls", () => {
    const pts = fullDays(
      [
        { date: "2026-12-10", value: 600 },
        { date: "2026-12-12", value: 570 },
        { date: "2026-12-14", value: 550 }, // today's running value: left off
      ],
      "2026-12-10",
      "2026-12-14",
    );
    expect(pts).toEqual([
      { date: "2026-12-10", value: 600 },
      { date: "2026-12-11", value: null },
      { date: "2026-12-12", value: 570 },
      { date: "2026-12-13", value: null },
    ]);
  });
});

describe("deriveTrend", () => {
  it("reads a flow down 13% in three days as falling, with the window's high", () => {
    const t = deriveTrend(days([540, 688, 646, 601, 576, 563]), "flow");
    expect(t.latest).toEqual({ date: "2026-12-06", value: 563 });
    expect(t.before).toEqual({ date: "2026-12-03", value: 646 });
    expect(t.change?.abs).toBe(-83);
    expect(t.change?.pct).toBeCloseTo(-12.85, 1);
    expect(t.direction).toBe("falling");
    expect(t.high).toEqual({ date: "2026-12-02", value: 688 });
    expect(t.low).toEqual({ date: "2026-12-01", value: 540 });
    expect(t.missing).toBe(0);
  });

  it("calls a flow change under 10% steady", () => {
    expect(deriveTrend(days([500, 510, 520, 540]), "flow").direction).toBe("steady");
  });

  it("measures no change when the day three back is missing, and never interpolates", () => {
    const t = deriveTrend(days([500, null, 520, 530, 600]), "flow");
    expect(t.latest?.value).toBe(600);
    expect(t.before).toBeNull();
    expect(t.change).toBeNull();
    expect(t.direction).toBeNull();
    expect(t.missing).toBe(1);
  });

  it("reads the last day with a value when the newest days are missing", () => {
    const t = deriveTrend(days([400, 410, 420, 430, null, null]), "flow");
    expect(t.latest).toEqual({ date: "2026-12-04", value: 430 });
    expect(t.before).toEqual({ date: "2026-12-01", value: 400 });
  });

  it("has no percent change from a zero base", () => {
    const t = deriveTrend(days([0, 1, 2, 3]), "flow");
    expect(t.change).toEqual({ abs: 3, pct: null });
    expect(t.direction).toBeNull();
  });

  it("uses a two-degree band for water temperature", () => {
    expect(deriveTrend(days([40, 40, 41, 42]), "temp").direction).toBe("rising");
    expect(deriveTrend(days([40, 40, 41, 41.5]), "temp").direction).toBe("steady");
    expect(deriveTrend(days([44, 43, 43, 42]), "temp").direction).toBe("falling");
  });

  it("returns nothing to read from an empty window", () => {
    expect(deriveTrend(days([null, null]), "temp")).toMatchObject({ latest: null, high: null, low: null, missing: 2 });
  });
});

describe("michiganToday", () => {
  it("keeps a day running until it has ended in Central time", () => {
    // 00:30 Eastern on December 15 is 23:30 Central on December 14.
    expect(michiganToday(new Date("2026-12-15T05:30:00Z"))).toBe("2026-12-14");
    expect(michiganToday(new Date("2026-12-15T06:30:00Z"))).toBe("2026-12-15");
  });
});

describe("failureNote", () => {
  it("says nothing when every request loaded", () => {
    expect(failureNote([])).toEqual([]);
  });

  it("names each gauge once, in one sentence, and says when USGS is rate limiting", () => {
    const note = failureNote([
      { siteName: "Muskegon River near Croton", status: 429 },
      { siteName: "Muskegon River near Croton", status: 429 },
      { siteName: "Muskegon River near Oxbow", status: 429 },
      { siteName: "Little Muskegon River near Oak Grove", status: null },
    ]);
    expect(note).toHaveLength(1);
    expect(note[0]).toBe(
      "The last 30 days did not load for Muskegon River near Croton, Muskegon River near Oxbow and Little Muskegon River near Oak Grove: USGS is turning away requests for the moment. The page asks USGS again when it next refreshes.",
    );
    expect(note[0]).not.toMatch(/\d{3}/);
  });

  it("does not blame a rate limit for an outage", () => {
    expect(failureNote([{ siteName: "Au Sable River near Red Oak", status: 503 }])[0]).not.toMatch(/turning away/);
  });
});
