import { describe, expect, it } from "vitest";
import { buildHitShape, centerIn, encodeRelative, fitBox, hitTest, parsePath, toMap, toScreen, zoomAround, type Pt } from "./atlas-geometry";

describe("path data", () => {
  it("reads absolute paths with explicit and implicit linetos", () => {
    expect(parsePath("M1 2L3 4L5 6")).toEqual([[[1, 2], [3, 4], [5, 6]]]);
    expect(parsePath("M1 2 3 4M10 10 11 11Z")).toEqual([
      [[1, 2], [3, 4]],
      [[10, 10], [11, 11]],
    ]);
  });

  it("reads relative linetos, including negatives written without a separator", () => {
    expect(parsePath("M10 20l2-1-3 4")).toEqual([[[10, 20], [12, 19], [9, 23]]]);
  });

  it("round-trips through the grid encoding within half a grid step", () => {
    const line: Pt[] = [
      [70.67, 45.2],
      [70.7, 45.63],
      [70.78, 45.71],
      [70.75, 45.78],
    ];
    const q = 50;
    const d = encodeRelative([line], q);
    expect(d).toBe("M3534 2260l1 22 4 4-1 3");
    const back = parsePath(d, 1 / q)[0];
    back.forEach((p, i) => {
      expect(Math.abs(p[0] - line[i][0])).toBeLessThanOrEqual(0.5 / q + 1e-9);
      expect(Math.abs(p[1] - line[i][1])).toBeLessThanOrEqual(0.5 / q + 1e-9);
    });
  });

  it("drops points that land on the same grid cell and closes rings when asked", () => {
    expect(encodeRelative([[[1, 1], [1.001, 1.001], [2, 1]]], 50, true)).toBe("M50 50l50 0Z");
  });
});

describe("hit testing", () => {
  const a = buildHitShape("a", "M0 0L10 0", [5, 0], false);
  const b = buildHitShape("b", "M0 3L10 3", [5, 3], false);
  const dotOnly = buildHitShape("dot", "", [20, 20], false);

  it("finds the nearest line first and leaves out lines beyond the tolerance", () => {
    expect(hitTest([a, b], [4, 1], 1.5).map((h) => h.id)).toEqual(["a"]);
    expect(hitTest([a, b], [4, 2], 2.5).map((h) => h.id)).toEqual(["b", "a"]);
    expect(hitTest([a, b], [4, 8], 2)).toEqual([]);
  });

  it("hits a river drawn as a dot only", () => {
    expect(hitTest([a, dotOnly], [20.5, 20], 1)[0]).toMatchObject({ id: "dot" });
  });

  it("prefers a reach profiled by hand over a stream on the same water at a near tie", () => {
    const minor = buildHitShape("minor", "M0 0L10 0", [5, 0], false);
    const major = buildHitShape("major", "M0 0.1L10 0.1", [5, 0.1], true);
    // The minor line is nearer by 0.1, inside the tie slack of a fifth of the tolerance.
    expect(hitTest([minor, major], [5, -0.05], 2)[0].id).toBe("major");
    // Well apart, distance wins over weight.
    const farMajor = buildHitShape("far", "M0 1.9L10 1.9", [5, 1.9], true);
    expect(hitTest([minor, farMajor], [5, 0.2], 2)[0].id).toBe("minor");
  });

  it("gives a tap on a drawn dot to that dot's river, even where another river's line runs through it", () => {
    const upstream = buildHitShape("above", "M0 0L10 0", [2, 0], true);
    const mouth = buildHitShape("below", "M10 0L12 0", [10.05, 0], true);
    expect(hitTest([upstream, mouth], [10.1, 0], 1, 0.3).map((h) => h.id)).toEqual(["below", "above"]);
    // Without the dot rule the line through the point wins.
    expect(hitTest([upstream, mouth], [9.98, 0], 1)[0].id).toBe("above");
  });

  it("reads grid-encoded lines at map scale", () => {
    const s = buildHitShape("g", "M0 0l500 0", [0, 0], false, 50);
    expect(s.bbox).toEqual([0, 0, 10, 0]);
    expect(hitTest([s], [9, 0.5], 1)[0].id).toBe("g");
  });
});

describe("views", () => {
  it("fits a box into the plate and maps it back", () => {
    const v = fitBox([0, 0, 100, 100], 400, 200, undefined, 0);
    expect(v.s).toBe(2);
    expect(toScreen([50, 50], v, 400, 200)).toEqual([200, 100]);
    expect(toMap(200, 100, v, 400, 200)).toEqual([50, 50]);
  });

  it("centers in the part of the plate the card leaves free", () => {
    const v = centerIn([50, 50], 2, 400, 200, { top: 0, right: 100, bottom: 0, left: 0 });
    expect(toScreen([50, 50], v, 400, 200)).toEqual([150, 100]);
  });

  it("zooms about the pointer without moving the point under it", () => {
    const v = fitBox([0, 0, 100, 100], 400, 400, undefined, 0);
    const before = toMap(100, 300, v, 400, 400);
    const after = zoomAround(v, 3, 100, 300, 400, 400);
    const p = toMap(100, 300, after, 400, 400);
    expect(p[0]).toBeCloseTo(before[0], 9);
    expect(p[1]).toBeCloseTo(before[1], 9);
    expect(after.s).toBeCloseTo(v.s * 3, 9);
  });
});
