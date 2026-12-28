import { describe, expect, it } from "vitest";
import { flyById, riverById } from "@/data";
import { troutPlants } from "@/lib/lakes";
import { searchSite } from "@/lib/search";
import dnrLakes from "./dnr-lakes.json";
import manifest from "./lake-manifest.json";
import { lakeById, lakes } from "./lakes";

const total = (species: string, lake = "lake-bellaire") =>
  Object.values(lakeById.get(lake)!.plantings.find((p) => p.species === species)!.byYear).reduce((a, b) => a + b, 0);

describe("lakes", () => {
  it("counts each Lake Bellaire plant once across the two DNR records", () => {
    // Kelly 1981 (before 1979) plus the DNR stocking file (1979 on).
    expect(total("Splake")).toBe(199_400 + 335_437);
    expect(total("Brown trout")).toBe(10_000 + 75_041);
    expect(total("Lake trout")).toBe(55_100);
    expect(total("Rainbow trout")).toBe(461 + 15_000);
    expect(total("Walleye")).toBe(943_826);
  });
  it("does not count the 1943 proposal for 3,000 rainbows as a plant", () => {
    expect(lakeById.get("lake-bellaire")!.plantings.find((p) => p.species === "Rainbow trout")!.byYear["1943"]).toBeUndefined();
  });
  it("matches the DNR stocking file's Torch Lake totals for Antrim County", () => {
    expect(total("Atlantic salmon", "torch-lake")).toBe(1_140_496);
    expect(total("Lake trout", "torch-lake")).toBe(395_000);
    expect(total("Brown trout", "torch-lake")).toBe(535_509);
    expect(total("Rainbow trout", "torch-lake")).toBe(349_492);
  });
  it("adds Elk Lake's plants from both counties and leaves out private ones", () => {
    expect(total("Rainbow trout", "elk-lake")).toBe(970_743);
    expect(total("Brown trout", "elk-lake")).toBe(788_197);
    expect(total("Lake trout", "elk-lake")).toBe(140_000);
  });
  it("links only to pages that exist", () => {
    for (const l of lakes) {
      for (const id of l.riverIds) expect(riverById.has(id), id).toBe(true);
      for (const id of l.lakeIds) expect(lakeById.has(id), id).toBe(true);
      for (const id of l.flies?.flyIds ?? []) expect(flyById.has(id), id).toBe(true);
    }
  });
  it("is found by search", () => {
    expect(searchSite("lake bellaire")[0].href).toBe("/lakes/lake-bellaire");
    expect(searchSite("torch lake")[0].href).toBe("/lakes/torch-lake");
    expect(searchSite("elk lake")[0].href).toBe("/lakes/elk-lake");
  });
  it("lists only lakes that were planted with trout or salmon, as the owner asked", () => {
    expect(lakes.filter((l) => !troutPlants(l).length).map((l) => l.id)).toEqual([]);
  });
  it("has a page for every lake in the manifest, once", () => {
    expect(dnrLakes.lakes.map((l) => l.id)).toEqual(manifest.lakes.map((l) => l.id));
    expect(new Set(lakes.map((l) => l.id)).size).toBe(lakes.length);
    expect(new Set(manifest.lakes.map((l) => l.waterId)).size).toBe(manifest.lakes.length);
  });
  it("files the lakes the state still plants under the right water", () => {
    // Same names elsewhere in Michigan; size and county tell them apart.
    expect(lakeById.get("thumb-lake")).toMatchObject({ locale: "Charlevoix County", acres: 510 });
    expect(lakeById.get("green-lake")).toMatchObject({ locale: "Grand Traverse County", acres: 2000 });
    expect(lakeById.get("brocky-lake")).toMatchObject({ locale: "Marquette County", acres: 92 });
    for (const query of ["thumb lake", "brocky lake", "lake louise"]) expect(searchSite(query)[0].href, query).toMatch(/^\/lakes\/(thumb|brocky)-lake$/);
    expect(searchSite("green lake").map((h) => h.href)).toContain("/lakes/green-lake");
  });
  it("lets the hand-written record take over and keeps the compiled size and outline", () => {
    const l = lakeById.get("lake-bellaire")!;
    expect(l.basis).toBe("researched");
    expect(l.notes.length).toBeGreaterThan(0);
    expect(l.acres).toBe(1800);
    expect(l.outline).toBeDefined();
  });
  it("compiles the same Lake Bellaire plants a person read from the DNR file, 1979 on", () => {
    const compiled = dnrLakes.lakes.find((l) => l.id === "lake-bellaire")!.plantings as { species: string; byYear: Record<string, number> }[];
    for (const p of compiled) {
      const hand = lakeById.get("lake-bellaire")!.plantings.find((h) => h.species === p.species)!;
      expect(p.byYear, p.species).toEqual(Object.fromEntries(Object.entries(hand.byYear).filter(([y]) => Number(y) >= 1979)));
    }
  });
});
