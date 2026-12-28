import { expect, it } from "vitest";
import { lakes } from "@/data";
import { buildHitShape, hitTest } from "./atlas-geometry";
import { buildAtlasData, buildLakeAtlasData } from "./river-atlas-data";

const data = buildLakeAtlasData();

it("puts every lake on the lake map, and no rivers", () => {
  expect(data.rivers.map((l) => l.id).sort()).toEqual(lakes.map((l) => l.id).sort());
  expect(buildAtlasData(null).rivers.some((r) => r.lake)).toBe(false);
});

it("filters by fish planted lately, and lists the older ones on the card", () => {
  const bellaire = data.rivers.find((l) => l.id === "lake-bellaire")!;
  expect(bellaire.fish.map((f) => f.species)).not.toContain("splake");
  expect(bellaire.lake!.plants.find((p) => p.fish === "Splake")).toMatchObject({ recent: false });
  expect(data.rivers.find((l) => l.id === "thumb-lake")!.fish.map((f) => f.species)).toContain("splake");
});

it("picks the lake under a tap anywhere on its water", () => {
  const shapes = data.rivers.map((l) => buildHitShape(l.id, l.d, l.dot, false, data.shapeGrid, true));
  for (const l of data.rivers) expect(hitTest(shapes, l.dot, 0.0001)[0]?.id).toBe(l.id);
  const [x, y] = data.rivers.find((l) => l.id === "torch-lake")!.dot;
  expect(hitTest(shapes, [x, y + 0.4], 0.0001).map((h) => h.id)).toEqual(["torch-lake"]);
  // Dry ground between Torch and Elk.
  expect(hitTest(shapes, [x - 0.9, y], 0.0001).map((h) => h.id)).not.toContain("torch-lake");
});
