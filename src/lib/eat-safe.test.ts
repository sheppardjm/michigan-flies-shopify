import { describe, expect, it } from "vitest";
import { riverById, rivers } from "@/data";
import { EAT_SAFE, readServings, readSize, riverEating } from "./eat-safe";

const eating = (id: string) => riverEating(riverById.get(id)!);
/** "Brown trout: Do Not Eat" for every line shown for the page's own fish. */
const lines = (id: string) => eating(id)!.blocks.flatMap((b) => b.rows.map((r) => `${b.key} | ${r.fish}: ${r.servings}`));

describe("the tables", () => {
  it("read whole", () => {
    for (const [key, w] of Object.entries(EAT_SAFE)) {
      expect(w.rows.length, key).toBeGreaterThan(0);
      for (const [fish, chemicals, size, servings] of w.rows) {
        expect(() => readServings(servings), `${key} ${fish}`).not.toThrow();
        expect(readSize(size)).toMatch(/^(Any|(Under|Over) \d+ in|\d+ to \d+ in)$/);
        // The guide's own rule (page 8): trimming never doubles a number set for mercury or PFOS.
        if (/mercury|pfos/i.test(chemicals)) expect(servings, `${key} ${fish}`).not.toMatch(/x$/);
      }
    }
  });
  it("keep the guide's 2x mark apart from the number", () => {
    expect(readServings("1x")).toEqual({ servings: "1 a month", cleaned: "2 a month", verdict: "count" });
    expect(readServings("6yx")).toEqual({ servings: "6 a year", cleaned: "12 a year", verdict: "count" });
    expect(readServings("12")).toEqual({ servings: "12 a month", verdict: "count" });
  });
});

describe("a river's advice", () => {
  it("carries every Do Not Eat for a fish on the page", () => {
    expect(lines("rogue")).toEqual(expect.arrayContaining(["rogue-upper | Brown trout: Do Not Eat", "rogue-lower | Brown trout: Do Not Eat"]));
    expect(lines("chocolay")).toContain("chocolay | Brown trout: Do Not Eat");
    expect(lines("kalamazoo")).toEqual(expect.arrayContaining(["kalamazoo-below-allegan | Steelhead: Do Not Eat", "kalamazoo-below-allegan | Chinook salmon: Limited"]));
    expect(lines("au-sable-below-foote-dam")).toEqual(expect.arrayContaining(["au-sable-below-foote | Atlantic salmon: Do Not Eat", "au-sable-below-foote | Brook trout: Do Not Eat", "au-sable-below-foote | Steelhead: 6 a year"]));
    expect(lines("huron-se")).toContain("huron-1 | Rainbow trout: Do Not Eat");
    expect(lines("portage-creek")).toContain("portage-lower | Brown trout: Do Not Eat");
  });
  it("never sets a looser lake number beside a river's own", () => {
    for (const id of ["chocolay", "kalamazoo", "au-sable-below-foote-dam", "swan-creek"]) expect(eating(id)!.blocks.filter((b) => b.kind === "lake").flatMap((b) => b.rows.map((r) => r.fish)).filter((f) => eating(id)!.blocks.some((b) => b.kind !== "lake" && b.rows.some((r) => r.fish === f))), id).toEqual([]);
  });
  it("uses the lake below the first dam and not above it", () => {
    expect(lines("big-sable-below-hamlin")).toEqual(["lake-michigan | Chinook salmon: 6 a year", "lake-michigan | Coho salmon: 1 a month", "lake-michigan | Steelhead: 1 a month"]);
    expect(eating("big-sable-above-hamlin")).toMatchObject({ blocks: [], statewideBrown: "everywhere", noNumber: ["Brook trout"] });
    expect(eating("big-sable-above-hamlin")!.browns).toBeUndefined();
  });
  it("reads the lake for the water below a river's last table", () => {
    expect(lines("huron-se")).toEqual(expect.arrayContaining(["huron-4 | Steelhead: Do Not Eat", "lake-erie | Steelhead: Limited"]));
    expect(lines("boyne-river")).toEqual(expect.arrayContaining(["boyne | Brown trout: 12 a month", "lake-michigan | Brown trout: Limited"]));
  });
  it("keeps the river's own number upstream, even for a fish from the lake", () => {
    const overlap = (id: string) => eating(id)!.blocks.find((b) => b.kind === "lake")?.overlap;
    expect(overlap("huron-se")).toEqual({ fish: expect.arrayContaining(["Steelhead"]), rule: "upstream" });
    expect(overlap("pere-marquette")).toEqual({ fish: ["Brown trout"], rule: "near" });
    // Nowhere else may a Do Not Eat sit beside a looser lake number unexplained.
    for (const r of rivers) for (const b of riverEating(r)?.blocks ?? []) if (b.overlap?.rule === "near") for (const f of b.overlap.fish) expect(riverEating(r)!.blocks.some((o) => o.kind === "own" && o.rows.some((x) => x.fish === f && x.verdict === "do-not-eat")), `${r.id} ${f}`).toBe(false);
  });
  it("says so where a river's own table warns off one trout and is silent on another", () => {
    expect(eating("rogue")!.caution).toEqual({ fish: ["Brown trout"], silent: expect.arrayContaining(["Rainbow trout", "Brook trout"]) });
    expect(eating("baldwin-river")!.caution).toBeUndefined();
  });
  it("gives a stream the larger river's numbers", () => {
    expect(lines("swan-creek")).toContain("kalamazoo-below-allegan | Brown trout: Do Not Eat");
    expect(eating("swan-creek")!.statewideBrown).toBe("cut-off");
  });
  it("accounts for every fish on every page", () => {
    for (const r of rivers) {
      const e = riverEating(r);
      if (!e) continue;
      expect(e.sources.length, r.id).toBeGreaterThan(0);
      const said = new Set([...e.blocks.flatMap((b) => b.rows.map((x) => x.fish)), ...e.noNumber, ...(e.statewideBrown ? ["Brown trout"] : [])]);
      expect(said.size, r.id).toBe(new Set(r.species.map((s) => s.speciesId)).size);
    }
  });
});
