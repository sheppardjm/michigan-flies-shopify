import { describe, expect, it } from "vitest";
import { riverById, rivers } from "@/data";
import maps from "@/data/river-maps.json";
import { RIVER_REGS, describeToday, getRiverRegs, inWindow, lastSaturdayInApril, michiganDay, reachToday, type RegReach } from "./river-regs";

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const reach = (river: string, name: string): RegReach => {
  const found = getRiverRegs(river)!.reaches.filter((r) => r.name.startsWith(name));
  expect(found, `${river}: ${name}`).toHaveLength(1);
  return found[0];
};
const status = (r: RegReach, iso: string) => reachToday(r, day(iso)).status;

describe("the calendar", () => {
  it("finds the last Saturday in April", () => {
    expect([2022, 2023, 2024, 2025, 2026, 2027].map((y) => lastSaturdayInApril(y).toISOString().slice(0, 10))).toEqual(["2022-04-30", "2023-04-29", "2024-04-27", "2025-04-26", "2026-04-25", "2027-04-24"]);
  });
  it("counts both ends of a window, over the new year too", () => {
    const winter = { from: "09-01", to: "fri-before-last-sat-apr" };
    expect(["2026-08-31", "2026-09-01", "2026-12-31", "2027-01-01", "2027-04-23", "2027-04-24"].map((d) => inWindow(winter, day(d)))).toEqual([false, true, true, true, true, false]);
  });
  it("keeps Michigan's day, not the server's", () => {
    expect(michiganDay(new Date("2026-10-01T03:59:00Z")).toISOString().slice(0, 10)).toBe("2026-09-30");
    expect(michiganDay(new Date("2026-10-01T04:00:00Z")).toISOString().slice(0, 10)).toBe("2026-10-01");
    expect(michiganDay(new Date("2027-01-01T04:59:00Z")).toISOString().slice(0, 10)).toBe("2026-12-31");
  });
});

describe("stretches", () => {
  it("opens Type 1 on the opener and shuts it after September 30", () => {
    const r = reach("north-branch-pentwater-river", "Upstream of Oceana");
    expect(["2026-04-24", "2026-04-25", "2026-09-30", "2026-10-01", "2026-12-25"].map((d) => status(r, d))).toEqual(["closed", "open", "open", "closed", "closed"]);
  });
  it("sends browns back on Type 4 out of season", () => {
    const r = reach("pentwater-river", "Hart Dam");
    expect(["2026-04-24", "2026-04-25", "2026-09-30", "2026-10-01"].map((d) => status(r, d))).toEqual(["release", "open", "open", "release"]);
    expect(describeToday(reachToday(r, day("2026-12-25")))).toBe("Open. Brook trout, brown trout and Atlantic salmon must go back.");
    expect(describeToday(reachToday(r, day("2026-09-01")))).toBe("Open. Some fish must go back from October 1.");
  });
  it("keeps the Little Manistee's closures", () => {
    const above = reach("little-manistee", "Johnson's Bridge");
    const flies = reach("little-manistee", "Spencer's Bridge");
    const below = reach("little-manistee", "300 feet below");
    const weir = reach("little-manistee", "Within 300 feet");
    for (const r of [above, flies]) expect(["2026-12-31", "2027-01-01", "2027-03-31", "2026-04-01"].map((d) => status(r, d))).toEqual(["release", "closed", "closed", "release"]);
    expect(["2026-08-31", "2026-09-01", "2026-11-14", "2026-11-15", "2026-12-31", "2027-01-01"].map((d) => status(below, d))).toEqual(["open", "closed", "closed", "release", "release", "closed"]);
    expect(["2026-04-01", "2026-07-04", "2026-12-25"].map((d) => status(weir, d))).toEqual(["closed", "closed", "closed"]);
    expect(describeToday(reachToday(above, day("2026-12-25")))).toBe("Open. Brook trout, brown trout and Atlantic salmon must go back. Closes on January 1.");
  });
  it("splits the Two Hearted at High Bridge", () => {
    expect(getRiverRegs("two-hearted")!.reaches.map((r) => [r.type, status(r, "2026-12-25"), status(r, "2026-07-04")])).toEqual([
      ["Type 1", "closed", "open"],
      ["Type 1", "closed", "open"],
      ["Type 4", "release", "open"],
    ]);
  });
  it("sends every trout back on the Holy Waters, and shuts the Foote Dam apron", () => {
    const holy = reach("au-sable-holy-waters", "Burton's Landing");
    expect(["2026-04-25", "2026-07-04", "2026-12-25"].map((d) => status(holy, d))).toEqual(["release", "release", "release"]);
    expect(reachToday(holy, day("2026-07-04")).release).toEqual(["all trout"]);
    expect(status(reach("au-sable-holy-waters", "Foote Dam"), "2026-07-04")).toBe("closed");
  });
});

describe("special water", () => {
  const on = (river: string, name: string, days: string[]) => days.map((d) => status(reach(river, name), d));
  it("closes for the spring and fall runs", () => {
    expect(on("black-lp", "Kleber Dam", ["2026-04-01", "2026-06-15", "2026-06-16"])).toEqual(["closed", "closed", "open"]);
    expect(on("black-lp", "Alverno Dam", ["2026-05-14", "2026-05-15"])).toEqual(["closed", "open"]);
    expect(on("sturgeon-up", "Prickett Dam", ["2026-06-30", "2026-07-01"])).toEqual(["closed", "open"]);
    expect(on("ontonagon", "West Branch, Victoria Dam", ["2026-06-10", "2026-06-11"])).toEqual(["closed", "open"]);
    expect(on("rock-river", "The dam", ["2026-06-30", "2026-07-01"])).toEqual(["closed", "open"]);
    expect(on("east-branch-au-gres-river", "Between Legget", ["2026-11-30", "2026-12-01", "2026-04-24", "2026-04-25"])).toEqual(["open", "closed", "closed", "open"]);
    expect(on("platte", "US-31 bridge", ["2026-12-31", "2027-01-01", "2027-03-31"])).toEqual(["release", "closed", "closed"]);
    expect(on("betsie", "Within 300 feet", ["2026-07-31", "2026-08-01", "2026-11-15", "2026-11-16"])).toEqual(["open", "closed", "closed", "release"]);
    expect(on("betsie", "Within 100 feet", ["2026-07-31", "2026-08-01", "2026-12-25"])).toEqual(["closed", "closed", "closed"]);
  });
  it("closes the lower Salmon-Trout on August 15", () => {
    expect(on("salmon-trout", "Lower Falls", ["2026-04-24", "2026-04-25", "2026-08-14", "2026-08-15", "2026-09-30", "2026-12-25"])).toEqual(["closed", "open", "open", "closed", "closed", "closed"]);
  });
  it("joins the two rule sets on the flies-only winter water", () => {
    expect(on("fox", "Fox River State Forest", ["2026-04-24", "2026-04-25", "2026-09-30", "2026-10-01"])).toEqual(["release", "open", "open", "release"]);
    expect(on("paint-river", "South Branch, Cooks Run", ["2026-07-04", "2026-12-25"])).toEqual(["open", "release"]);
    expect(on("huron-se", "50 yards", ["2026-04-01", "2026-04-25", "2026-09-30", "2026-10-01", "2027-03-31"])).toEqual(["release", "open", "open", "closed", "closed"]);
    expect(on("pere-marquette", "Gleason's Landing", ["2026-04-25", "2026-08-31", "2026-09-01", "2026-12-25"])).toEqual(["open", "open", "release", "release"]);
  });
  it("shuts the upper Brule and the Hunt Creek research water", () => {
    expect(on("brule-river", "Upstream", ["2026-04-25", "2026-10-01"])).toEqual(["open", "closed"]);
    expect(on("hunt-creek", "The DNR research", ["2026-07-04", "2026-12-25"])).toEqual(["closed", "closed"]);
  });
  it("keeps hook rules that cover part of a stretch", () => {
    for (const [river, name] of [["bear-river", "Walloon"], ["boyne-river", "Boyne USA Dam to"], ["swan-creek", "109th"], ["rapid-river-kalkaska", "Antrim"]]) expect(reach(river, name).tackle, river).toMatch(/single-pointed/);
  });
});

describe("doubt", () => {
  const r = { fishing: [{ from: "01-01", to: "12-31" }], keep: [], closures: [] };
  it("never calls water open when a rule was not understood", () => {
    expect(reachToday({ ...r, fishing: null }, day("2026-07-04")).status).toBe("check");
    expect(reachToday({ ...r, keep: null }, day("2026-07-04")).status).toBe("check");
    expect(reachToday({ ...r, closures: null }, day("2026-07-04")).status).toBe("check");
    for (const { reaches } of Object.values(RIVER_REGS.rivers)) for (const lake of reaches.filter((x) => x.type === "Lake")) expect(status(lake, "2026-07-04")).toBe("check");
  });
  it("stops when the digest runs out", () => {
    expect(["2026-03-31", "2026-04-01", "2027-03-31", "2027-04-01"].map((d) => reachToday(r, day(d)).status)).toEqual(["check", "open", "open", "check"]);
  });
});

describe("the data", () => {
  // A headwater may run a mile past the drawn line; 0.3 units is about 1.2 miles.
  it("belongs to real rivers and lies on their maps", () => {
    for (const [id, { reaches }] of Object.entries(RIVER_REGS.rivers)) {
      expect(riverById.has(id), id).toBe(true);
      const [x0, y0, x1, y1] = (maps.rivers as unknown as Record<string, { box: number[] }>)[id].box;
      for (const r of reaches) {
        const n = (r.d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
        expect(n.every((v, i) => (i % 2 ? v > y0 - 0.3 && v < y1 + 0.3 : v > x0 - 0.3 && v < x1 + 0.3)), `${id}: ${r.name}`).toBe(true);
      }
    }
  });
  it("covers every river on the site", () => {
    expect(rivers.filter((r) => !getRiverRegs(r.id)?.reaches.length).map((r) => r.id)).toEqual([]);
    for (const [page, same] of Object.entries(RIVER_REGS.sameLine)) expect(getRiverRegs(page)).toBe(RIVER_REGS.rivers[same]);
  });
  it("names every stretch", () => {
    for (const [id, { reaches }] of Object.entries(RIVER_REGS.rivers)) for (const r of reaches) expect(r.name.length > 2 && !/undefined|null/.test(`${r.name} ${r.sizes} ${r.limit} ${r.tackle}`), `${id}: ${r.name}`).toBe(true);
  });
  // Weirs that go in and out, boundary water where the layer and the digest differ, and a river that is not an inland stream.
  it("keeps the county's part of Finch Creek for the people it names", () => {
    const [above, all, some] = RIVER_REGS.rivers["finch-creek"].reaches;
    const [june, april] = ["2026-06-15", "2026-04-10"].map((d) => new Date(`${d}T00:00:00Z`));
    expect([above, all, some].map((r) => reachToday(r, june).status)).toEqual(["open", "open", "check"]);
    expect(describeToday(reachToday(some, june))).toMatch(/^Open only to children 10 and under/);
    expect(describeToday(reachToday(some, april))).toBe("Closed to fishing. Opens, to some people only, on April 25.");
    // "Approximately 2000 feet" in the ordinance.
    expect(all.miles * 5280).toBeGreaterThan(1700);
    expect(all.miles * 5280).toBeLessThan(2300);
  });
  it("leaves only these stretches off the calendar, each with its own words", () => {
    const unread = Object.entries(RIVER_REGS.rivers).flatMap(([id, { reaches }]) => reaches.filter((r) => r.type !== "Lake" && !(r.fishing && r.keep && r.closures)).map((r) => (expect(r.todayNote, id).toBeTruthy(), `${id}: ${r.name}`)));
    expect(unread).toEqual([
      "boardman: Front Street Bridge to the pedestrian bridge by the weir",
      "brule-river: US-2 bridge to the Menominee River",
      "menominee-river: Above the first dam",
      "platte: Within 300 feet above the upper (hatchery) weir",
      "platte: Within 300 feet below the upper (hatchery) weir",
      "platte: Within 300 feet of the lower weir",
    ]);
  });
});
