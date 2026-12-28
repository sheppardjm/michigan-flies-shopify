import { describe, expect, it } from "vitest";
import { flyById, riverById } from ".";
import { collections } from "./collections";

describe("fly boxes", () => {
  for (const c of collections) {
    it(`${c.title} holds a dozen or two, of flies we list`, () => {
      expect([12, 24]).toContain(c.flies.reduce((n, f) => n + f.count, 0));
      if (c.riverId) expect(riverById.has(c.riverId)).toBe(true);
      for (const f of c.flies) {
        const fly = flyById.get(f.flyId);
        expect(fly, f.flyId).toBeDefined();
        for (const s of f.forSpecies) expect(fly!.species, `${f.flyId} for ${s}`).toContain(s);
      }
    });
  }
});
