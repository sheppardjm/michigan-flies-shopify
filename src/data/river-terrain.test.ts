import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import lines from "./river-lines.json";
import maps from "./river-maps.json";

const missing = (file: (id: string) => string) => Object.keys(maps.rivers).filter((id) => !existsSync(`public/photos/terrain/${file(id)}`));

it("has a terrain photograph for every river's card and page plate (run scripts/build-river-terrain.ts)", () => {
  expect(missing((id) => `${id}.webp`)).toEqual([]);
  expect(missing((id) => `plates/${id}.avif`)).toEqual([]);
  expect(missing((id) => `plates/${id}-phone.avif`)).toEqual([]);
});

it("has a full-detail line for every river its card draws (run scripts/build-river-maps.ts --lines)", () => {
  const drawn = Object.entries(maps.rivers).filter(([, r]) => r.d);
  expect(drawn.filter(([id]) => !(id in lines.lines)).map(([id]) => id)).toEqual([]);
});
