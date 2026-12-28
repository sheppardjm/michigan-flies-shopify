import stockedStreams from "./stocked-streams.json";

/**
 * Maps each river record to the Michigan DNR Fish Stocking Database water
 * bodies (`waters_id`) that feed it. The DNR table stores one row per county
 * segment of a water body sharing the same waters_id; `counties` narrows a
 * long river to the reach the record describes. Empty counties = all.
 *
 * Source: DNR Fish Stocking Database dashboard (michigandnr.com/fishstock),
 * backed by the FishStockReport table, events January 1979 to present.
 */

export interface DnrWater {
  watersId: number;
  name: string;
  counties?: string[];
  /** Keep only plants whose DNR site name contains one of these (case-insensitive). */
  siteIncludes?: string[];
  /** Drop plants whose DNR site name contains any of these (case-insensitive). */
  siteExcludes?: string[];
}

/** Waters mapped by hand, for the rivers researched by hand in `rivers.ts`. */
export const HAND_STOCKING_WATERS: Record<string, DnrWater[]> = {
  "au-sable-holy-waters": [{ watersId: 6892, name: "Au Sable River", counties: ["Crawford"] }],
  "au-sable-north-branch": [{ watersId: 8320, name: "North Branch Au Sable River" }],
  "au-sable-south-branch": [{ watersId: 9247, name: "South Branch Au Sable River" }],
  "au-sable-below-mio": [
    { watersId: 10728, name: "Au Sable River - Mio to Alcona reach" },
    { watersId: 6892, name: "Au Sable River", counties: ["Oscoda", "Alcona"] },
  ],
  "au-sable-below-foote-dam": [{ watersId: 6892, name: "Au Sable River", counties: ["Iosco"] }],
  "manistee-upper": [{ watersId: 8005, name: "Manistee River", counties: ["Crawford", "Kalkaska", "Missaukee", "Wexford"] }],
  "manistee-below-tippy": [{ watersId: 8005, name: "Manistee River", counties: ["Manistee"] }],
  "little-manistee": [{ watersId: 9266, name: "Little Manistee River" }],
  pine: [{ watersId: 8511, name: "Pine River", counties: ["Wexford"] }],
  boardman: [
    { watersId: 9521, name: "Boardman River" },
    { watersId: 8321, name: "North Branch Boardman River" },
  ],
  "elk-river": [
    { watersId: 6456, name: "Elk River" },
    { watersId: 6001, name: "Elk River Bypass" },
  ],
  "rapid-river-kalkaska": [{ watersId: 9803, name: "Rapid River", counties: ["Kalkaska"] }],
  "cedar-river-antrim": [{ watersId: 6459, name: "Cedar River" }],
  jordan: [{ watersId: 6457, name: "Jordan River" }],
  pigeon: [{ watersId: 8476, name: "Pigeon River", counties: ["Otsego"] }],
  "sturgeon-lp": [
    { watersId: 9121, name: "Sturgeon River", counties: ["Cheboygan", "Otsego"] },
    { watersId: 9122, name: "West Branch Sturgeon River" },
  ],
  "black-lp": [{ watersId: 9123, name: "Black River", counties: ["Cheboygan"] }],
  platte: [
    { watersId: 8516, name: "Platte River" },
    { watersId: 9470, name: "North Branch Platte River" },
  ],
  betsie: [{ watersId: 9473, name: "Betsie River" }],
  rifle: [
    { watersId: 10710, name: "Rifle River" },
    { watersId: 10712, name: "West Branch Rifle River" },
  ],
  "big-sable-above-hamlin": [{ watersId: 7002, name: "Big Sable River", siteExcludes: ["STATE PARK"] }],
  "big-sable-below-hamlin": [{ watersId: 7002, name: "Big Sable River", siteIncludes: ["STATE PARK"] }],
  "pere-marquette": [
    { watersId: 8450, name: "Pere Marquette River" },
    { watersId: 9925, name: "Middle Branch Pere Marquette River" },
    { watersId: 9180, name: "Little South Branch Pere Marquette River" },
    { watersId: 10638, name: "Big South Branch Pere Marquette River" },
  ],
  "muskegon-below-croton": [{ watersId: 8298, name: "Muskegon River", counties: ["Newaygo", "Muskegon"] }],
  white: [
    { watersId: 8949, name: "White River", counties: ["Muskegon"] },
    { watersId: 40757, name: "White River", counties: ["Newaygo", "Oceana"] },
  ],
  rogue: [{ watersId: 9826, name: "Rogue River" }],
  "grand-sixth-street": [
    { watersId: 9820, name: "Grand River", counties: ["Kent", "Ottawa"] },
    { watersId: 32757348, name: "Grand River (Ottawa County)" },
  ],
  "st-joseph-berrien-springs": [
    { watersId: 8412, name: "Saint Joseph River", counties: ["Berrien"] },
    { watersId: 687866295, name: "Saint Joseph River (Benton Harbor)" },
  ],
  kalamazoo: [
    { watersId: 6334, name: "Kalamazoo River", counties: ["Allegan"] },
    { watersId: 9024, name: "Kalamazoo River (Saugatuck)" },
  ],
  dowagiac: [{ watersId: 9043, name: "Dowagiac River" }],
  "huron-se": [{ watersId: 6537, name: "Huron River", counties: ["Wayne", "Oakland", "Livingston"] }],
  clinton: [
    { watersId: 10539, name: "Clinton River" },
    { watersId: 10536, name: "North Branch Clinton River" },
    { watersId: 10703, name: "Paint Creek" },
  ],
  "two-hearted": [
    { watersId: 10366, name: "Two Hearted River" },
    { watersId: 10368, name: "Little Two Hearted River" },
  ],
  "blind-sucker": [{ watersId: 10488, name: "Blind Sucker Flooding" }],
  fox: [{ watersId: 10759, name: "Fox River" }],
  escanaba: [
    { watersId: 7405, name: "Escanaba River" },
    { watersId: 10602, name: "East Branch Escanaba River" },
    { watersId: 10604, name: "Middle Branch Escanaba River" },
  ],
  ontonagon: [
    { watersId: 10717, name: "Ontonagon River" },
    { watersId: 7369, name: "East Branch Ontonagon River" },
    { watersId: 8025, name: "Middle Branch Ontonagon River" },
  ],
  "carp-mackinac": [
    { watersId: 10454, name: "Carp River", counties: ["Mackinac"] },
    { watersId: 10456, name: "South Branch Carp River" },
  ],
  chocolay: [{ watersId: 10618, name: "Chocolay River" }],
  "big-huron-up": [
    { watersId: 11141, name: "Huron River", counties: ["Baraga"] },
    { watersId: 11142, name: "East Branch Huron River" },
    { watersId: 11143, name: "West Branch Huron River" },
  ],
  "yellow-dog": [{ watersId: 10620, name: "Yellow Dog River" }],
  "presque-isle": [{ watersId: 9478, name: "Presque Isle River" }],
  "sturgeon-up": [
    { watersId: 8800, name: "Sturgeon River", counties: ["Baraga", "Houghton"] },
    { watersId: 8930, name: "West Branch Sturgeon River", counties: ["Houghton"] },
  ],
  "st-marys-rapids": [
    { watersId: 9161, name: "St. Marys River" },
    { watersId: 10278, name: "St. Marys River - Little Rapids" },
  ],
  tahquamenon: [{ watersId: 10363, name: "Tahquamenon River" }],
  anna: [{ watersId: 6136, name: "Anna River" }],
  // The Marquette County Salmon Trout (Big Bay) has no DNR stocking record; the Houghton County river of the same name is a different stream.
  "salmon-trout": [],
  "paint-river": [
    { watersId: 9743, name: "Paint River" },
    { watersId: 9745, name: "South Branch Paint River" },
  ],
  "brule-river": [{ watersId: 9737, name: "Brule River" }],
  "fence-river": [{ watersId: 9750, name: "Fence River" }],
  "maple-river": [{ watersId: 8008, name: "Maple River", counties: ["Emmet"] }],
  "canada-creek": [{ watersId: 7092, name: "Canada Creek" }],
  "gilchrist-creek": [{ watersId: 9611, name: "Gilchrist Creek" }],
  "baldwin-river": [{ watersId: 9181, name: "Baldwin River" }],
  "sucker-river": [{ watersId: 8802, name: "Sucker River", counties: ["Alger"] }],
  "otter-river": [
    { watersId: 11076, name: "Otter River" },
    { watersId: 9619, name: "North Branch Otter River" },
    { watersId: 9621, name: "West Branch Otter River" },
  ],
  "cedar-river-gladwin": [{ watersId: 9435, name: "Cedar River" }],
  "pine-river-chippewa": [{ watersId: 8510, name: "Pine River", counties: ["Chippewa"] }],
  // No DNR stocking record was found for these. The DNR's "Rock River" is the one in Baraga County.
  "iron-river": [],
  "bear-creek-manistee": [],
  "big-creek-crawford": [],
  "big-creek-oscoda": [],
  "hunt-creek": [],
  "rock-river": [],
  // The DNR plants Silver Creek Pond (waters_id 10300) at the head of this creek. The creek itself was last planted in 1964 (Report 0169).
  "silver-creek-luce": [],
  // None of the Grass River creeks is in the DNR file, which starts in 1979. Its only Cold Creek plants are private ones in Mackinac County.
  "finch-creek": [],
  "cold-creek-antrim": [],
  "shanty-creek": [],
};

/**
 * Every river's DNR waters: the hand-mapped ones above plus the streams
 * generated by `scripts/build-stocked-streams.ts`, one page per planted stream.
 */
export const STOCKING_WATERS: Record<string, DnrWater[]> = {
  ...HAND_STOCKING_WATERS,
  ...Object.fromEntries((stockedStreams.streams as { river: { id: string }; waters: DnrWater[] }[]).map((s) => [s.river.id, s.waters])),
};
