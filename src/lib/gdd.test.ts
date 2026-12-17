import { afterEach, describe, expect, it, vi } from "vitest";
import { accumulate, buildGddSeries, dailyGdd, dateThresholdReached, kelvinToF, unpackGridmetKelvin, type DailyTemp, type GddSeries } from "./gdd";

describe("gdd math", () => {
  it("unpacks gridMET packed shorts (scale 0.1, offset 220 K)", () => {
    expect(unpackGridmetKelvin(721)).toBeCloseTo(292.1, 5);
    expect(unpackGridmetKelvin(292.1)).toBeCloseTo(292.1, 5);
    expect(kelvinToF(unpackGridmetKelvin(721))).toBeCloseTo(66.1, 1);
  });

  it("computes simple-average GDD with a zero floor", () => {
    expect(dailyGdd(70, 50, 50)).toBe(10);
    expect(dailyGdd(45, 30, 50)).toBe(0);
    expect(dailyGdd(95, 70, 50, { capF: 86 })).toBe(28);
  });

  it("accumulates per base", () => {
    const days = accumulate([
      { date: "2026-05-01", tmaxF: 60, tminF: 40, forecast: false },
      { date: "2026-05-02", tmaxF: 70, tminF: 50, forecast: false },
    ]);
    expect(days[0].gdd[32]).toBe(18);
    expect(days[0].gdd[50]).toBe(0);
    expect(days[1].agdd[32]).toBe(46);
    expect(days[1].agdd[42]).toBe(26);
    expect(days[1].agdd[50]).toBe(10);
  });

  it("finds the threshold date including forecast days", () => {
    const days = accumulate([
      { date: "2026-05-01", tmaxF: 70, tminF: 50, forecast: false },
      { date: "2026-05-02", tmaxF: 70, tminF: 50, forecast: true },
    ]);
    const series: GddSeries = {
      lat: 0,
      lon: 0,
      year: 2026,
      days,
      observedThrough: "2026-05-01",
      current: days[0].agdd,
      forecastEnd: days[1].agdd,
    };
    expect(dateThresholdReached(series, 50, 15)).toEqual({ date: "2026-05-02", forecast: true });
    expect(dateThresholdReached(series, 50, 100)).toBeNull();
  });
});

describe("buildGddSeries", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("requests gridMET without waiting for the forecast, then appends the forecast days", async () => {
    // Two observed days in gridMET's packed CSV: 721 is 292.1 K (66.1 F), 650 is 285 K (53.3 F).
    const csv = (packed: number) => `time,lat,lon,value\n2026-12-13T00:00:00Z,44.03,-86.49,${packed}\n2026-12-14T00:00:00Z,44.03,-86.49,${packed}\n`;
    const fetchMock = vi.fn(async (url: string) => new Response(csv(url.includes("tmmx") ? 721 : 650)));
    vi.stubGlobal("fetch", fetchMock);

    let release!: (days: DailyTemp[]) => void;
    const forecast = new Promise<DailyTemp[]>((resolve) => {
      release = resolve;
    });
    const series = buildGddSeries(44.03, -86.49, new Date("2026-12-14T12:00:00Z"), forecast);

    // Both gridMET requests go out while the forecast is still pending.
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    release([
      { date: "2026-12-14", tmaxF: 10, tminF: 0, forecast: true },
      { date: "2026-12-15", tmaxF: 40, tminF: 30, forecast: true },
    ]);

    const s = await series;
    expect(s.observedThrough).toBe("2026-12-14");
    // The forecast day that overlaps an observed day is dropped; the next one is appended.
    expect(s.days.map((d) => [d.date, d.forecast])).toEqual([
      ["2026-12-13", false],
      ["2026-12-14", false],
      ["2026-12-15", true],
    ]);
  });
});
