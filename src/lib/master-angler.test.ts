import { expect, it } from "vitest";
import data from "@/data/master-angler.json";
import { lakeById, riverById, rivers } from "@/data";
import { eggSourcesForRiver } from "./recommend";
import { lakeMasterCatches, masterByFish, riverMasterCatches } from "./master-angler";

const all = [...Object.values(data.rivers), ...Object.values(data.lakes)].flat();

it("belongs to pages we have, in the years it says", () => {
  expect(Object.keys(data.rivers).filter((id) => !riverById.has(id))).toEqual([]);
  expect(Object.keys(data.lakes).filter((id) => !lakeById.has(id))).toEqual([]);
  for (const c of all) {
    expect(Number(c.date.slice(0, 4))).toBeGreaterThanOrEqual(data.from);
    expect(c.fish).toMatch(/trout|salmon|splake|grayling/i);
    expect(c.inches).toBeGreaterThan(10);
    expect(c.inches).toBeLessThan(50);
  }
});

it("holds no angler's name and no spot", () => {
  const keys = new Set(all.flatMap((c) => Object.keys(c)));
  expect([...keys].filter((k) => !["date", "fish", "inches", "how", "at"].includes(k))).toEqual([]);
});

it("puts a catch on the right reach", () => {
  // Kings can't pass Tippy or Foote.
  for (const id of ["manistee-upper", "au-sable-holy-waters", "au-sable-below-mio"]) expect(riverMasterCatches(id).filter((c) => /Chinook|Coho/.test(c.fish))).toEqual([]);
  expect(riverMasterCatches("manistee-below-tippy").length).toBeGreaterThan(100);
  expect(lakeMasterCatches("lake-bellaire")).toContainEqual(expect.objectContaining({ date: "2024-07-30", fish: "Brown trout", inches: 27 }));
});

it("sums up each fish", () => {
  const c = (date: string, inches: number, how = "Trolling") => ({ date, inches, how, fish: "Splake" });
  expect(masterByFish([c("2023-01-01", 26, "Fly fishing"), c("2024-01-01", 25)])).toMatchObject([{ count: 2, onFly: 1, longest: { inches: 26 }, latest: { inches: 25 } }]);
});

it("lists every fish caught on a river's chart, lake trout aside", () => {
  const ids: Record<string, string[]> = { "Brown trout": ["brown-trout"], "Brook trout": ["brook-trout"], "Rainbow trout or steelhead": ["steelhead", "rainbow-trout"], "Chinook salmon": ["chinook"], "Coho salmon": ["coho"], "Pink salmon": ["pink-salmon"], "Atlantic salmon": ["atlantic-salmon"], "Lake trout": [] };
  const missing = rivers.flatMap((r) => masterByFish(riverMasterCatches(r.id)).filter((f) => ids[f.fish].length && !r.species.some((s) => ids[f.fish].includes(s.speciesId))).map((f) => `${r.id}: ${f.fish}`));
  expect(missing).toEqual([]);
});

it("does not take one big fish for a spawning run", () => {
  expect(eggSourcesForRiver(riverById.get("huron-se")!).map((e) => e.speciesId)).not.toContain("chinook");
});
