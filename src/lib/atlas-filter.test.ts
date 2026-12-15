import { describe, expect, it } from "vitest";
import { filterParams, isFiltered, matches, monthCounts, NO_FILTER, readFilter } from "./atlas-filter";

const bits = (...months: number[]) => months.reduce((m, month) => m | (1 << (month - 1)), 0);

const springRun = [
  { species: "steelhead" as const, months: bits(3, 4, 5) },
  { species: "brown-trout" as const, months: bits(4, 5, 6, 7, 8, 9) },
];
const fallRun = [{ species: "chinook" as const, months: bits(9, 10) }];

describe("the river map filter", () => {
  it("lets every river through when nothing is chosen", () => {
    expect(isFiltered(NO_FILTER)).toBe(false);
    expect(matches(springRun, NO_FILTER)).toBe(true);
  });

  it("matches a fish in any month, and a fish in one month", () => {
    expect(matches(springRun, { fish: "steelhead", month: null })).toBe(true);
    expect(matches(springRun, { fish: "steelhead", month: 4 })).toBe(true);
    expect(matches(springRun, { fish: "steelhead", month: 9 })).toBe(false);
    expect(matches(fallRun, { fish: "steelhead", month: null })).toBe(false);
  });

  it("matches any fish in a month when no fish is named", () => {
    expect(matches(springRun, { fish: null, month: 8 })).toBe(true);
    expect(matches(fallRun, { fish: null, month: 8 })).toBe(false);
  });

  it("counts the rivers holding a fish each month, out of those that hold it at all", () => {
    const rivers = [{ fish: springRun }, { fish: fallRun }];
    const steelhead = monthCounts(rivers, "steelhead");
    expect(steelhead.of).toBe(1);
    expect(steelhead.counts.slice(2, 6)).toEqual([1, 1, 1, 0]);
    const any = monthCounts(rivers, null);
    expect(any.of).toBe(2);
    expect(any.counts[4]).toBe(1);
    expect(any.counts[8]).toBe(2);
  });

  it("reads and writes the address bar, ignoring what it does not know", () => {
    const species = new Set(["steelhead", "chinook"]);
    expect(readFilter(new URLSearchParams("fish=steelhead&month=Mar"), species)).toEqual({ fish: "steelhead", month: 3 });
    expect(readFilter(new URLSearchParams("fish=walleye&month=13"), species)).toEqual(NO_FILTER);
    expect(filterParams({ fish: "chinook", month: 10 })).toEqual({ fish: "chinook", month: "oct" });
    expect(filterParams(NO_FILTER)).toEqual({ fish: null, month: null });
  });
});
