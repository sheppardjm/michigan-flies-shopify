import { describe, expect, it } from "vitest";
import { rivers } from "@/data";
import { searchOptions } from "./option-search";

const options = rivers.map((r) => ({ label: r.name }));
const find = (q: string) => searchOptions(options, q).map((o) => o.label);

describe("searchOptions", () => {
  it("finds the Big Sable and nothing else for 'big sable'", () => {
    const hits = find("big sable");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((h) => h.startsWith("Big Sable"))).toBe(true);
  });
  it("finds a name partway through being typed", () => {
    expect(find("big sa")).toEqual(find("big sable"));
  });
  it("takes words in any order, and run together", () => {
    expect(find("mason sable")).toEqual(["Au Sable River, South Branch (Mason Tract)"]);
    expect(find("ausable")).toEqual(find("au sable"));
  });
  it("puts names that begin with the words first", () => {
    expect(searchOptions([{ label: "Little Pine Creek" }, { label: "Pine River" }], "pine").map((o) => o.label)).toEqual(["Pine River", "Little Pine Creek"]);
  });
  it("returns everything for nothing typed, and nothing for nonsense", () => {
    expect(find("  ")).toHaveLength(options.length);
    expect(find("zzz")).toEqual([]);
  });
  it("finds hook sizes with or without the sign", () => {
    const sizes = ["#8", "#10", "#18"].map((label) => ({ label }));
    expect(searchOptions(sizes, "#8")).toEqual([{ label: "#8" }]);
    expect(searchOptions(sizes, "1").map((o) => o.label)).toEqual(["#10", "#18"]);
  });
});
