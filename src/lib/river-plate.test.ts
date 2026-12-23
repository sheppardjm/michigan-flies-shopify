import { describe, expect, it } from "vitest";
import { rivers } from "@/data";
import maps from "@/data/river-maps.json";
import { googleMapsUrl, plateToLatLon } from "./river-plate";

const plates = maps.rivers as unknown as Record<string, { dot: [number, number] }>;

describe("plateToLatLon", () => {
  it("puts every plate's dot back beside its river's centroid", () => {
    const km = rivers.map((r) => {
      const at = plateToLatLon(plates[r.id].dot, maps);
      return Math.hypot((at.lat - r.centroid.lat) * 111.2, (at.lon - r.centroid.lon) * 111.2 * Math.cos((r.centroid.lat * Math.PI) / 180));
    });
    // The dot is the centroid moved onto the drawn line, so most barely move and none goes far.
    expect(km.toSorted((a, b) => a - b)[Math.floor(km.length / 2)]).toBeLessThan(0.5);
    expect(Math.max(...km)).toBeLessThan(12);
  });
});

describe("googleMapsUrl", () => {
  it("pins the coordinates", () => {
    expect(googleMapsUrl({ lat: 43.9, lon: -85.8 })).toBe("https://www.google.com/maps/search/?api=1&query=43.90000%2C-85.80000");
  });
});
