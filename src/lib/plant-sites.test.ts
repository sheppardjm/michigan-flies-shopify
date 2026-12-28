import { expect, it } from "vitest";
import { nearest, pathLines, toPlate } from "../../scripts/plant-sites";
import { fishList, plantYears, siteName } from "./plant-sites";
import { plateToLatLon } from "./river-plate";

it("sets the DNR's site names as names", () => {
  expect(siteName("SKEGMOG LAKE P.A.S.           ")).toBe("Skegmog Lake access site");
  expect(siteName("CHERRY ROAD PAS")).toBe("Cherry Road access site");
  expect(siteName("TOWNSHIP PARK-PARK ROAD")).toBe("Township Park-Park Road");
  expect(siteName("Elk Lake_Upstream of Dam")).toBe("Elk Lake, Upstream of Dam");
  expect(siteName("US 131")).toBe("US 131");
  expect(siteName("ANTHONY ROAD.")).toBe("Anthony Road");
});

it("words years and fish", () => {
  expect(plantYears({ first: 1981, last: 1981 })).toBe("1981");
  expect(plantYears({ first: 1979, last: 2026 })).toBe("1979 to 2026");
  expect(fishList(["Brown trout", "Atlantic salmon", "Rainbow trout"])).toBe("Brown trout, Atlantic salmon, rainbow trout");
});

it("puts coordinates on the plates' ground and back", () => {
  const ground = { kmPerUnit: 6.2941, origin: { lat: 47.48019, lon: -90.41814 } };
  const back = plateToLatLon(toPlate(ground)([-85.3, 44.98]), ground);
  expect(back.lon).toBeCloseTo(-85.3, 6);
  expect(back.lat).toBeCloseTo(44.98, 6);
});

it("finds the nearest point of a line", () => {
  expect(nearest([1, 1], pathLines("M0 0L2 0M5 5L6 6"))).toEqual({ at: [1, 0], off: 1 });
});
