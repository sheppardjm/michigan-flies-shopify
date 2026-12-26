import { describe, expect, it } from "vitest";
import { rivers } from "@/data";
import { riverToday, riverWord, stateMap, thin } from "./open-today";

describe("the state today", () => {
  it("never calls a river open while a stretch is closed or unread", () => {
    expect(riverWord(["open", "release"])).toBe("open");
    expect(riverWord(["open", "closed"])).toBe("part");
    expect(riverWord(["open", "closed", "check"])).toBe("part");
    expect(riverWord(["open", "check"])).toBe("check");
    expect(riverWord(["closed", "check"])).toBe("check");
    expect(riverWord(["closed"])).toBe("closed");
    expect(riverWord([])).toBe("check");
  });
  it("says check for every river once the digest runs out", () => {
    const day = new Date("2027-04-01T00:00:00Z");
    expect(rivers.every((r) => riverToday(r.id, day) === "check")).toBe(true);
  });
  it("draws open water in July and closed water in winter", () => {
    expect(stateMap(new Date("2026-07-15T00:00:00Z")).lines.open).not.toBe("");
    expect(stateMap(new Date("2026-12-25T00:00:00Z")).lines.closed).not.toBe("");
  });
  it("thins a line and keeps its ends and corners", () => {
    expect(thin([[0, 0], [1, 0.01], [2, 0], [2, 5]], 0.1)).toEqual([[0, 0], [2, 0], [2, 5]]);
  });
});
