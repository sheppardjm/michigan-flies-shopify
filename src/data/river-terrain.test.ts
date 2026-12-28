import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import lakeMaps from "./lake-maps.json";
import manifest from "./lake-manifest.json";
import plants from "./plant-sites.json";
import { nearest, pathLines } from "../../scripts/plant-sites";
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

it("has a map and both photographs for every lake (run pnpm build-lakes, then scripts/build-river-terrain.ts)", () => {
  const ids = manifest.lakes.map((l) => l.id);
  expect(Object.keys(lakeMaps.lakes).sort()).toEqual([...ids].sort());
  expect(ids.filter((id) => ["", "-phone"].some((size) => !existsSync(`public/photos/terrain/lakes/${id}${size}.avif`)))).toEqual([]);
});

it("puts plant sites only on rivers and lakes with a map, in order of last plant", () => {
  const sets = [...Object.entries(plants.rivers), ...Object.entries(lakeMaps.lakes).map(([id, l]) => [id, l.plants] as const)];
  expect(Object.keys(plants.rivers).filter((id) => !(id in maps.rivers))).toEqual([]);
  for (const [id, sites] of sets)
    for (const [i, s] of sites.entries()) {
      expect(s.first, `${id}: ${s.name}`).toBeLessThanOrEqual(s.last);
      expect(s.fish.length, `${id}: ${s.name}`).toBeGreaterThan(0);
      if (i) expect(s.last, id).toBeLessThanOrEqual(sites[i - 1].last);
    }
});

it("marks a river's plants only on water the map draws", () => {
  const km = maps.kmPerUnit;
  const off = Object.entries(plants.rivers).flatMap(([id, sites]) => {
    const drawn = [(lines.lines as Record<string, string>)[id] ?? (maps.rivers as Record<string, { d: string }>)[id].d, ...((plants.branches as Record<string, { d: string }[]>)[id] ?? []).map((b) => b.d)].flatMap(pathLines);
    return sites.filter((s) => "p" in s && s.p && nearest(s.p as [number, number], drawn).off * km > 0.05).map((s) => `${id}: ${s.name}`);
  });
  expect(off).toEqual([]);
});
