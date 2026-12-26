import { describe, expect, it } from "vitest";
import { rivers } from "@/data";
import { verdictWords, riverToday, riverWord, stateMap, thin } from "./open-today";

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

describe("verdictWords", () => {
  it("counts the stretches that can be fished", () => {
    expect(verdictWords(["open", "release", "closed"], false)).toBe("Open on 2 of 3 stretches");
    expect(verdictWords(["open", "release"], false)).toBe("Open on both stretches");
    expect(verdictWords(["closed", "closed", "closed"], false)).toBe("Closed on all 3 stretches");
    expect(verdictWords(["closed"], false)).toBe("Closed");
  });
  it("never counts unread water as open or closed", () => {
    expect(verdictWords([], false)).toBe("Check the DNR guide");
    expect(verdictWords(["check"], true)).toBe("Check the DNR guide");
    expect(verdictWords(["open"], true)).toBe("Open. Check the DNR guide for the part we could not read");
    expect(verdictWords(["closed", "check"], false)).toBe("Closed on 1 of 2 stretches. Check the DNR guide for the part we could not read");
  });
});
