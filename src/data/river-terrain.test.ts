import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import maps from "./river-maps.json";

it("has a terrain photograph for every river plate (run scripts/build-river-terrain.ts)", () => {
  expect(Object.keys(maps.rivers).filter((id) => !existsSync(`public/photos/terrain/${id}.webp`))).toEqual([]);
});
