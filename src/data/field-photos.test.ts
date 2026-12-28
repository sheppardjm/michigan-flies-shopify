import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rivers } from "@/data";
import { fieldPhotos } from "./field-photos";

describe("field photographs", () => {
  it.each(fieldPhotos.map((p) => [p.id, p] as const))("%s keeps its day to itself", (_, p) => {
    for (const text of [p.id, p.file, p.caption, p.alt]) {
      expect(text).not.toMatch(/\d{4}-?\d{2}-?\d{2}/);
      expect(text).not.toMatch(/\b(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}\b/);
    }
  });
  it("has a file behind every record", () => {
    for (const p of fieldPhotos) expect(existsSync(`public${p.file}`), p.file).toBe(true);
  });
  it("keeps the day out of what the river pages say about our photographs", () => {
    const text = JSON.stringify(rivers);
    expect(text).not.toMatch(/\b[Oo]ur [A-Z][a-z]+ \d{1,2}(, \d{4})? photograph/);
  });
});
