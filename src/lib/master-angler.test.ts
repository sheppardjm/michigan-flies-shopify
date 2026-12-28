import { expect, it } from "vitest";
import data from "@/data/master-angler.json";
import { lakeById, lakes, riverById, rivers } from "@/data";
import { lakesHolding } from "./lakes";
import { eggSourcesForRiver, recommend } from "./recommend";
import { MASTER_FISH, lakeMasterCatches, masterByFish, masterLongest, masterState, masterWaters, riverMasterCatches } from "./master-angler";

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

it("lists every fish caught on a river's chart", () => {
  const ids: Record<string, string[]> = { "Brown trout": ["brown-trout"], "Brook trout": ["brook-trout"], "Rainbow trout or steelhead": ["steelhead", "rainbow-trout"], "Chinook salmon": ["chinook"], "Coho salmon": ["coho"], "Pink salmon": ["pink-salmon"], "Atlantic salmon": ["atlantic-salmon"], "Lake trout": ["lake-trout"], Splake: ["splake"] };
  const missing = rivers.flatMap((r) => masterByFish(riverMasterCatches(r.id)).filter((f) => ids[f.fish].length && !r.species.some((s) => ids[f.fish].includes(s.speciesId))).map((f) => `${r.id}: ${f.fish}`));
  expect(missing).toEqual([]);
});

it("does not take one big fish for a spawning run", () => {
  expect(eggSourcesForRiver(riverById.get("huron-se")!).map((e) => e.speciesId)).not.toContain("chinook");
});

it("keeps lake trout to rivers where one was caught, and finds flies for them there", () => {
  expect(rivers.filter((r) => r.species.some((s) => s.speciesId === "lake-trout")).map((r) => r.id).sort()).toEqual(["black-river-south-haven", "elk-river", "grand-sixth-street", "manistee-below-tippy", "thunder-bay-river"]);
  const out = recommend({ riverId: "elk-river", date: new Date(Date.UTC(2026, 9, 25)), speciesId: "lake-trout", setup: { techniques: ["streamer"], other: false } });
  expect(out.speciesPresence.present).toBe(true);
  expect(out.recommendations.map((r) => r.fly.id)).toContain("clouser-minnow");
});

it("lists lakes with lake trout now, not the ones that lost them", () => {
  const ids = lakesHolding(lakes, "Lake trout", 2022).map((l) => l.id);
  expect(ids).toEqual(expect.arrayContaining(["elk-lake", "torch-lake", "higgins-lake"]));
  expect(ids).not.toContain("lake-bellaire");
  const splake = lakesHolding(lakes, "Splake", 2022).map((l) => l.id);
  expect(splake).toContain("avalon-lake");
  expect(splake).not.toContain("lake-bellaire");
});

it("counts each catch once on its fish's page, and no more than the state has", () => {
  for (const fish of new Set(Object.values(MASTER_FISH))) {
    const onPages = [...rivers.map((r) => riverMasterCatches(r.id)), ...lakes.map((l) => lakeMasterCatches(l.id))].flat().filter((c) => c.fish === fish);
    const waters = masterWaters(fish);
    expect(waters.reduce((n, w) => n + w.count, 0)).toBe(onPages.length);
    expect(masterState(fish)!.count).toBeGreaterThanOrEqual(onPages.length);
    expect(masterLongest(fish, 1)[0].inches).toBe(Math.max(...onPages.map((c) => c.inches)));
    expect(masterState(fish)!.longest.inches).toBeGreaterThanOrEqual(masterLongest(fish, 1)[0].inches);
  }
});
