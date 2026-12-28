import type { z } from "zod";
import type { RiverNote, RiverSection, RiverSpecies, Source } from "./schema";

/**
 * Fish that DNR records put in a generated river page's water, beyond what the
 * state has planted there lately. `scripts/build-stocked-streams.ts` lists only
 * recent state plants, so it misses wild fish, fish that run up from the lakes
 * and tribal plants. Kept apart from `stocked-streams.json` so that a rebuild
 * does not lose them. Found with the river-audit skill, December 2026.
 *
 * "Run months are estimated from nearby rivers" is the build script's own rule:
 * the months two thirds of the hand-written rivers in the same region and Great
 * Lake list for that fish.
 */
const W = (title: string, id: string, year: number) => ({ title: `MDNR weekly fishing report, ${title}`, url: `https://content.govdelivery.com/accounts/MIDNR/bulletins/${id}`, year });
export const DNR_SOURCES = {
  regs: { title: "Michigan DNR: Trout and Salmon Inland Stream Regulation Types (map layer)", url: "https://services3.arcgis.com/Jdnp1TjADvSDxMAX/arcgis/rest/services/DNRFisheriesTroutRegsOPENDATA/FeatureServer/0", year: 2026 },
  trails: { title: "MDNR: Trout Trails access points", url: "https://services3.arcgis.com/Jdnp1TjADvSDxMAX/arcgis/rest/services/TroutTrailPointsOpenData/FeatureServer" },
  recommended: { title: "MDNR: Better Fishing Waters", url: "https://www.michigan.gov/dnr/things-to-do/fishing/where/better-fishing-waters", year: 2026 },
  oct28: W("October 28, 2026", "430c1d6", 2026),
  oct21: W("October 21, 2026", "42fea04", 2026),
  oct14: W("October 14, 2026", "42f1ac7", 2026),
  oct7: W("October 7, 2026", "42e51ee", 2026),
  sep30: W("September 30, 2026", "42d38b0", 2026),
  sep23: W("September 23, 2026", "42c1dbe", 2026),
  sep16: W("September 16, 2026", "42aff44", 2026),
  sep17: W("September 17, 2025", "3f30d9c", 2025),
  sep24y25: W("September 24, 2025", "3f41b68", 2025),
  oct1y25: W("October 1, 2025", "3f5314a", 2025),
  nov15y18: W("November 15, 2018", "21b6c74", 2018),
  nov22y17: W("November 22, 2017", "1c6804b", 2017),
  oct8y25: W("October 8, 2025", "3f6328e", 2025),
  may20: W("May 20, 2026", "41827ed", 2026),
  mann: { title: "Michigan DNR Status of the Fishery Resource Report 0074: Mann Creek", url: "https://www2.dnr.state.mi.us/publications/pdfs/DNRFishLibrary/StatusoftheFisheryResourceReports/0074_2001_MannCreek.pdf", year: 2001 },
  tamarack: { title: "Michigan DNR Status of the Fishery Resource Report 0344: Tamarack Creek", url: "https://www2.dnr.state.mi.us/publications/pdfs/DNRFishLibrary/StatusoftheFisheryResourceReports/0344_2020_TamarackCreek.pdf", year: 2020 },
} satisfies Record<string, z.input<typeof Source>>;
const D = DNR_SOURCES;

/** The Pentwater and its North Branch: the volunteer crossing survey, the marsh restoration design, the city's plan and the printed rules. */
const PENTWATER = {
  crossings: { title: "Friends of the Pentwater River Watershed: Road Stream Crossing Inventory, Summary Report", url: "https://static1.squarespace.com/static/5a662e2e29f187d466db3730/t/652d9f5c09badf208cca36b1/1697488734086/Road%2BStream%2BWatershed%2BCrossing%2BInventory.pdf", year: 2023 },
  restoration: { title: "Coastal States Organization: Pentwater River Drowned River Mouth Habitat Restoration, 60% Basis of Design", url: "https://coastalstates.org/wp-content/uploads/2024/10/PentwaterBODReport60Percent-2023-02-28.pdf", year: 2023 },
  hartPlan: { title: "City of Hart: 5-Year Park & Recreation Plan 2025-2029", url: "https://www.cityofhart.org/downloads/82578-city-of-hart-recreational-master-plan/download", year: 2025 },
  digest: { title: "Michigan DNR: 2026 Michigan Fishing Regulations", url: "https://www.michigan.gov/dnr/-/media/Project/Websites/dnr/Documents/LED/digests/2026-Michigan-Fishing-Regulations_web_accessible.pdf", year: 2026 },
} satisfies Record<string, z.input<typeof Source>>;

const WHITEFISH_WSR = { title: "National Wild and Scenic Rivers System: Whitefish River", url: "https://www.fws.gov/rivers/river/whitefish" };

/** Dan Coppersmith's river videos. The owner vouches for him as a source on U.P. rivers. */
export const COPPERSMITH_RIVERS = {
  ford: { title: "Dan Coppersmith, Fly Fishing the Ford River (video)", url: "https://www.youtube.com/watch?v=bMLNKQRA5bM", year: 2021 },
  presqueIsle: { title: "Dan Coppersmith, Fishing the Presque Isle River (video)", url: "https://www.youtube.com/watch?v=FvJaPPu-JW4", year: 2021 },
  iron: { title: "Dan Coppersmith, Fishing the Iron River (video)", url: "https://www.youtube.com/watch?v=PkVsjgFHaMY", year: 2021 },
  paint: { title: "Dan Coppersmith, Fly Fishing the South Branch Paint River (video)", url: "https://www.youtube.com/watch?v=ry4wnnNfc6Y", year: 2021 },
  cooksRun: { title: "Dan Coppersmith, Hot Fishing in Cooks Run (video)", url: "https://www.youtube.com/watch?v=gyJJ4z76tmg", year: 2021 },
  fence: { title: "Dan Coppersmith, Fishing the Fence River (video)", url: "https://www.youtube.com/watch?v=_RJQpwbhQzo", year: 2021 },
  westBranchSturgeon: { title: "Dan Coppersmith, Fishing the West Branch Sturgeon River (video)", url: "https://www.youtube.com/watch?v=b29IoOCyMeY", year: 2021 },
  upperBlack: { title: "Dan Coppersmith, Fishing the Upper Black River (video)", url: "https://www.youtube.com/watch?v=_4WuMM4edUQ", year: 2021 },
  lowerBlack: { title: "Dan Coppersmith, Fishing the Lower Black River (video)", url: "https://www.youtube.com/watch?v=NN05OthdCD0", year: 2021 },
  powderMill: { title: "Dan Coppersmith, Fishing Powder Mill Creek (video)", url: "https://www.youtube.com/watch?v=wM1On7PaBKg", year: 2021 },
  eastBranchPresqueIsle: { title: "Dan Coppersmith, Fishing the East Branch Presque Isle River (video)", url: "https://www.youtube.com/watch?v=tjXkZF3HKMY", year: 2021 },
  eastBranchOntonagon: { title: "Dan Coppersmith, Fishing the East Branch Ontonagon River (video)", url: "https://www.youtube.com/watch?v=Zu0T1l9mDCw", year: 2021 },
  westBranchOtter: { title: "Dan Coppersmith, Fishing West Branch Otter River (video)", url: "https://www.youtube.com/watch?v=U8Dn6HaZxDM", year: 2021 },
  middleBranchEscanaba: { title: "Dan Coppersmith, Fishing the Middle Branch Escanaba River (video)", url: "https://www.youtube.com/watch?v=N0R4s4HIHnY", year: 2021 },
  brule: { title: "Dan Coppersmith, 19 Inch Brule River Brown Trout (video)", url: "https://www.youtube.com/watch?v=VKbp63-cRuE", year: 2016 },
  northBranchOtter: { title: "Dan Coppersmith, Fishing North Branch Otter River (video)", url: "https://www.youtube.com/watch?v=Ej7IAbVRGiI", year: 2022 },
  southBranchPaint2: { title: "Dan Coppersmith, Fishing South Branch Paint River, 2nd Try (video)", url: "https://www.youtube.com/watch?v=Q6d2GE2E-pA", year: 2023 },
  paintMain: { title: "Dan Coppersmith, Fishing the Paint River (video)", url: "https://www.youtube.com/watch?v=Pwq6sH7KO5g", year: 2025 },
  silverCreek: { title: "Dan Coppersmith, Fishing Silver Creek (video)", url: "https://www.youtube.com/watch?v=96OT4rrfQxI", year: 2026 },
  eastBranchTahquamenon: { title: "Dan Coppersmith, Fishing the East Branch Tahquamenon River (video)", url: "https://www.youtube.com/watch?v=0bYNPs5CHy8", year: 2022 },
  manistee: { title: "Dan Coppersmith, Fishing the Manistee River and Hopkins Creek (video)", url: "https://www.youtube.com/watch?v=BAU8QWyJc_0", year: 2022 },
  indian: { title: "Dan Coppersmith, Fly Fishing the Indian River (video)", url: "https://www.youtube.com/watch?v=B93vDZbn3Qo", year: 2022 },
  pineChippewa: { title: "Dan Coppersmith, Fishing the Pine River in Michigan U.P. (video)", url: "https://www.youtube.com/watch?v=A8yIDqhP8O4", year: 2023 },
  northPine: { title: "Dan Coppersmith, Fishing the North Branch Pine River (video)", url: "https://www.youtube.com/watch?v=DYRDxD8H0VA", year: 2023 },
  auTrain: { title: "Dan Coppersmith, Fishing the Au Train River (video)", url: "https://www.youtube.com/watch?v=ZYjhkSD0DRE", year: 2023 },
  auSable: { title: "Dan Coppersmith, Fishing the Au Sable River in Michigan (video)", url: "https://www.youtube.com/watch?v=oyVrpWrmEt0", year: 2023 },
  auSableSouthBranch: { title: "Dan Coppersmith, Fishing the South Branch Au Sable River in Michigan (video)", url: "https://www.youtube.com/watch?v=J66siFf9yKw", year: 2023 },
  littleIndian: { title: "Dan Coppersmith, Fly Fishing the Little Indian River (video)", url: "https://www.youtube.com/watch?v=EKjmEuOZwP0", year: 2025 },
  whitefish: { title: "Dan Coppersmith, Fishing the Whitefish River, Michigan U.P. (video)", url: "https://www.youtube.com/watch?v=dPm0-zk_VMw", year: 2026 },
  rifle: { title: "Dan Coppersmith, Fishing the Rifle River, Michigan (video)", url: "https://www.youtube.com/watch?v=S0FYR24iJQ4", year: 2026 },
  driggs: { title: "Dan Coppersmith, Fishing the Driggs River, Michigan (video)", url: "https://www.youtube.com/watch?v=tSQBF2VlH60", year: 2026 },
  tahquamenon: { title: "Dan Coppersmith, Fly Fishing the Tahquamenon River, Michigan (video)", url: "https://www.youtube.com/watch?v=GoqfQwJFVRY", year: 2026 },
  sturgeonDelta: { title: "Dan Coppersmith, Fishing the Sturgeon River in Michigan U.P. East (video)", url: "https://www.youtube.com/watch?v=v-4rmbf1CXA", year: 2024 },
} satisfies Record<string, z.input<typeof Source>>;
const BLUFFS_INN = { title: "The Bluffs Inn: Fishing (Black and Presque Isle)", url: "https://www.thebluffsinn.com/fishing" };
const BLUE_RIBBON = { title: "Trails to Trout: Blue Ribbon trout streams", url: "https://www.trailstotrout.com/resources/blue-ribbon-trout-streams/" };

interface DnrAddition {
  species: z.input<typeof RiverSpecies>[];
  sources: z.input<typeof Source>[];
  absentEggs?: string[];
  /** Replaces the generated description, once somebody has read more than agency records for the stream. */
  character?: string;
  /** Gear rules for reaches away from the plant sites, listed first. */
  sections?: z.input<typeof RiverSection>[];
  notes?: z.input<typeof RiverNote>[];
}

const FISH_ATLAS = { title: "Michigan DNR Fish Atlas (dated survey records)", url: "https://services3.arcgis.com/Jdnp1TjADvSDxMAX/arcgis/rest/services/DNRFisheriesDataOPENDATA/FeatureServer/0" };
const STOCKING_FILE = { title: "Michigan DNR Fish Stocking Database (plants 1979 to present)", url: "https://www.michigandnr.com/fishstock/", year: 2026 };

export const DNR_ADDITIONS: Record<string, DnrAddition> = {
  "au-train-river": {
    character:
      "A brown trout river that comes out of the Cleveland Cliffs Basin, goes over Au Train Falls and runs down to Au Train Lake and Lake Superior. The browns are wild and planted both. The brook trout are wild. The DNR says the water between the basin and the lake is the only part you can wade. We found no hatch chart for it, so the dates here are regional estimates.",
    notes: [
      {
        title: "Below the falls",
        paragraphs: [
          "Park at the falls overlook. You can fish downstream from there for a few miles. Most of the river is sent around the falls to a power station, and Dan Coppersmith says the fishing begins where the channel from the station meets the main one. He hooked a nice fish there on a June 3. It swam into the fast current and got off.",
          "Most of the browns are 10 to 15 inches, and now and then one goes over 20. The brook trout run 7 to 10. The DNR says there is wood through the whole stretch, hard on light tackle, and some deep holes where the big browns hold. There is another way in at a road crossing downstream, but it looked too deep to wade.",
        ],
        sources: [COPPERSMITH_RIVERS.auTrain, D.trails],
      },
    ],
    species: [
      { speciesId: "brown-trout", months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], origin: "mixed", confidence: "A", notes: "The DNR plants yearlings every year to add to the wild ones. Most are 10 to 15 inches, with some over 20. Open all year on part of the river and for the trout season on the rest; see the gear rules." },
      { speciesId: "brook-trout", months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], origin: "wild", confidence: "B", notes: "A wild population of 7 to 10 inch fish, per the DNR." },
      { speciesId: "steelhead", months: [4, 5], origin: "unknown", confidence: "C", notes: "The DNR describes spawning steelhead in spring. The months are our estimate from that." },
      { speciesId: "chinook", months: [9, 10], peakMonths: [9], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
      { speciesId: "coho", months: [9, 10], peakMonths: [10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
    ],
    sources: [D.trails, D.recommended, COPPERSMITH_RIVERS.auTrain],
  },
  "bear-river": {
    species: [
      { speciesId: "chinook", months: [9, 10], origin: "unknown", confidence: "B", notes: "A few in the river in September 2026, and dark salmon in October, below the dam in Petoskey. The DNR reports catches on flies." },
      { speciesId: "coho", months: [10, 11], peakMonths: [10], origin: "unknown", confidence: "B", notes: "Limited numbers in fall 2025, per the DNR, below the dam in Petoskey. Run months are estimated from nearby rivers." },
      { speciesId: "pink-salmon", months: [9, 10], origin: "unknown", confidence: "C", notes: "Some in the river in the DNR's October 1, 2025 report, below the dam in Petoskey. The months are our estimate from that date." },
    ],
    sources: [D.sep16, D.sep30, D.oct21, D.oct1y25, D.recommended],
  },
  "black-river-gogebic": {
    character:
      "The Black runs 42 miles from the Wisconsin line to Lake Superior, and US-2 cuts it into two rivers. Above the highway there are a lot of small brook trout. Below it there are fewer trout and some very large ones, and then five major waterfalls. The Michigan DNR plants brook trout here: ten state trout plants at two sites since 2022, the latest on May 12, 2026. No hatch chart covers this river, so the hatch calendar is the statewide baseline shifted for latitude.",
    sections: [
      {
        name: "Last stretch before Lake Superior",
        regulation: "general",
        openAllYear: true,
        notes: "Type 3, designated trout stream. Open all year. All tackle allowed, bait included. Minimum size: brook trout 15 in, brown trout 15 in, rainbow trout 10 in.",
      },
    ],
    notes: [
      {
        title: "Above US-2",
        paragraphs: [
          "Go in spring or fall. Dan Coppersmith says the brook trout average 7 to 10 inches then, and the action is good. In summer the water warms and the trout suffer for it. He says they don't live long enough up here to get big.",
          "Most of the land is Gogebic County Forest. Three good gravel roads reach the river, and you can catch fish right off the bridges. It is often deep over sand and gravel, but there is usually a shallow place to cross, and you can usually wade along the bank. The tag alders are thick and not hard to walk through.",
          "Fish the beaver dams. They make the summer water warmer, and they also hold some of the larger trout. He caught his on a Woolly Bugger behind a small spoon.",
        ],
        sources: [COPPERSMITH_RIVERS.upperBlack],
      },
      {
        title: "Below US-2",
        paragraphs: [
          "The river warms in summer here too, and the trout go looking for cold tributaries. Brook trout also spawn in them. Coppersmith's advice is to find a stretch where the fish can swim into a tributary with no waterfall in the way. He lists Powder Mill, Six Mile, Narrows, Reed, Kirby and Sand Island creeks.",
          "He came in late May with the gauge at Bessemer reading 450 cubic feet per second, where 150 is normal for the time of year. It was hard to wade, so he fished near the bank. He caught a 13 inch brook trout on his first cast and a brown on his second. It was a bright, sunny day, and he was using a #8 crystal olive Woolly Bugger with a bead head behind a bright yellow spoon.",
          "He knows of a local angler who took three brook trout of 19 to 20 inches in one evening.",
        ],
        sources: [COPPERSMITH_RIVERS.lowerBlack],
      },
      {
        title: "The falls and the harbor",
        paragraphs: [
          "The lower 14 miles follow a National Scenic Byway, with trails to the five major waterfalls. Rainbow Falls is the last one. Steelhead and salmon run up to it from Lake Superior, and a trail gets you to the water below it. Black River Harbor is known for northern pike, and Coppersmith says 40 inch fish are not uncommon there.",
        ],
        sources: [COPPERSMITH_RIVERS.lowerBlack],
      },
    ],
    species: [
      { speciesId: "steelhead", months: [4, 5, 10, 11, 12], peakMonths: [4, 5], origin: "unknown", confidence: "C", notes: "Below Rainbow Falls, per Dan Coppersmith. Run months are copied from the Presque Isle River, the next river east." },
      { speciesId: "coho", months: [9, 10], peakMonths: [10], origin: "unknown", confidence: "C", notes: "Below Rainbow Falls. Dan Coppersmith says salmon run there, and the Bluffs Inn names coho. Run months are copied from the Presque Isle River." },
      { speciesId: "chinook", months: [8, 9, 10], peakMonths: [9], origin: "unknown", confidence: "C", notes: "Below Rainbow Falls. Dan Coppersmith says salmon run there, and the Bluffs Inn names kings. Run months are copied from the Presque Isle River." },
      { speciesId: "pink-salmon", months: [8, 9], peakMonths: [9], origin: "unknown", confidence: "C", notes: "Below Rainbow Falls. Dan Coppersmith says salmon run there, and the Bluffs Inn names pinks. Run months are copied from the Presque Isle River." },
      { speciesId: "brown-trout", months: [4, 5, 6, 7, 8, 9], origin: "mixed", confidence: "B", notes: "The DNR says the river holds both wild and stocked browns. Its last plant was in 2019. Months are the open season." },
    ],
    sources: [D.trails, COPPERSMITH_RIVERS.upperBlack, COPPERSMITH_RIVERS.lowerBlack, BLUFFS_INN],
  },
  "black-river-south-haven": {
    species: [
      { speciesId: "coho", months: [9, 10], origin: "unknown", confidence: "B", notes: "Reported in the river in September 2026 and October 2025, per the DNR." },
      { speciesId: "lake-trout", months: [11], origin: "unknown", confidence: "B", notes: "Six on the DNR's Master Angler list, 34 to 36 inches, all caught in November from 2022 through 2025. The DNR reported a few in November 2018 too. Its October reports have people trying for them and not getting many." },
    ],
    sources: [D.sep23, D.oct8y25, D.nov15y18, { title: "Michigan DNR: Master Angler entries, map data behind the program's viewer", url: "https://www.michigan.gov/dnr/things-to-do/fishing/master-angler" }],
  },
  "boyne-river": {
    species: [
      { speciesId: "brook-trout", months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], origin: "unknown", confidence: "B", notes: "The DNR lists them at 5 to 6 inches, and recommends the river for them above the Boyne City power dam." },
      { speciesId: "chinook", months: [9, 10], peakMonths: [9], origin: "unknown", confidence: "C", notes: "Adults below the power dam, per the DNR. Run months are estimated from nearby rivers." },
      { speciesId: "coho", months: [10, 11], peakMonths: [10], origin: "unknown", confidence: "C", notes: "Adults, per the DNR's access-point guide. Run months are estimated from nearby rivers." },
    ],
    sources: [D.trails, D.recommended],
  },
  "brandywine-creek": {
    species: [
      { speciesId: "steelhead", months: [1, 2, 3, 4, 5, 10, 11, 12], peakMonths: [3, 4], origin: "wild", confidence: "C", notes: "Wild fish that leave young and return at 7 to 10 pounds. The DNR calls them rare in the open season, with late summer the best chance. Run months are estimated from nearby rivers." },
    ],
    sources: [D.trails],
  },
  "brevoort-river": {
    species: [
      { speciesId: "chinook", months: [9, 10], peakMonths: [9, 10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
    ],
    sources: [D.recommended],
  },
  "carp-river-marquette": {
    species: [
      { speciesId: "brown-trout", months: [10], origin: "unknown", confidence: "B", notes: "Among the most consistent catches in October 2026, per the DNR. We found no report for other months." },
      { speciesId: "coho", months: [10], origin: "unknown", confidence: "B", notes: "Caught here in October 2026, with a surge of fish after rain at mid-month. October is the only month we have a report for." },
    ],
    sources: [D.oct14, D.oct7, D.recommended],
  },
  "cheboygan-river": {
    species: [
      { speciesId: "atlantic-salmon", months: [5], origin: "unknown", confidence: "C", notes: "Caught occasionally in May 2026, per the DNR. May is the only month we have a report for." },
    ],
    sources: [D.may20],
    absentEggs: ["atlantic-salmon-eggs"],
  },
  "chippewa-river": {
    species: [
      { speciesId: "brook-trout", months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given." },
      { speciesId: "rainbow-trout", months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], origin: "unknown", confidence: "C", notes: "The DNR's list names rainbow trout apart from steelhead." },
    ],
    sources: [D.recommended],
  },
  "clam-river": {
    species: [
      { speciesId: "brook-trout", months: [4, 5, 6, 7, 8, 9], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Months are the open season." },
    ],
    sources: [D.recommended],
  },
  "crockery-creek": {
    species: [
      { speciesId: "chinook", months: [9, 10], peakMonths: [9, 10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
      { speciesId: "coho", months: [10, 11], peakMonths: [10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
    ],
    sources: [D.recommended],
  },
  "falls-river": {
    species: [
      { speciesId: "brook-trout", months: [4, 5, 6, 7, 8, 9], origin: "stocked", confidence: "B", notes: "On the DNR's recommended list for this river, with no months given. Planted in tribal stocking nearly every year from 2003 to 2025, about 114,000 fish. Months are the open season." },
      { speciesId: "rainbow-trout", months: [4, 5, 6, 7, 8, 9], origin: "stocked", confidence: "C", notes: "The DNR's list names rainbow trout apart from steelhead. It last planted a resident strain here in 2015. Months are the open season." },
      { speciesId: "pink-salmon", months: [8, 9], peakMonths: [9], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
    ],
    sources: [D.recommended],
  },
  "firesteel-river": {
    species: [
      { speciesId: "brook-trout", months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], origin: "stocked", confidence: "C", notes: "Planted in tribal stocking from 2015 to 2024, 17,000 fish. We found no survey showing how they have done." },
    ],
    sources: [],
  },
  "flat-river": {
    species: [
      { speciesId: "chinook", months: [9, 10], peakMonths: [9, 10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Below King Mill Dam in Lowell. Run months are estimated from nearby rivers." },
      { speciesId: "coho", months: [10, 11], peakMonths: [10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Below King Mill Dam in Lowell. Run months are estimated from nearby rivers." },
    ],
    sources: [D.recommended],
  },
  "ford-river": {
    character:
      "Two rivers with one name. The upper Ford, in Dickinson County, is brook trout water, and 16 miles of it were on the state's Blue Ribbon list. The lower river, in Delta County, is big and warm, and the Michigan DNR plants steelhead there: seven state trout plants at one site since 2022, the latest on May 11, 2026. No hatch chart covers this river, so the hatch calendar is the statewide baseline shifted for latitude.",
    sections: [
      {
        name: "Headwaters to Northland Truck Trail",
        regulation: "general",
        openAllYear: false,
        notes: "Type 1, designated trout stream. Open from the last Saturday in April through September 30. All tackle allowed, bait included. Minimum size: brook trout 7 in, brown trout 8 in, rainbow trout 10 in.",
      },
    ],
    notes: [
      {
        title: "The upper river, around Ralph",
        paragraphs: [
          "Dan Coppersmith calls the upper section strictly brook trout water, with fish to 18 inches possible. At Ralph the river is deep and the banks are brushy, and he says to fish it from a canoe. Turner Road reaches many miles of river above there. So does a railroad grade, which he says only looks abandoned. The bottom is sand and the water is still deep, but you can wade it in places, and he likes it for the larger brook trout.",
          "Farther up, in the Copper Country State Forest, the river gets shallow and steep and runs over gravel and cobble.",
          "The Ford gets warm in summer. The brook trout leave for the headwaters and the small tributaries, and you should look for them there.",
        ],
        sources: [COPPERSMITH_RIVERS.ford, BLUE_RIBBON],
      },
      {
        title: "One evening in early June",
        paragraphs: [
          "Coppersmith fished it on a June 5 and saw nobody. The fish turned on at 6 p.m., to a #14 Copper John and a #14 wet fly fished together. Caddis came off at 7, brook trout started rising, and he changed to a #16 Elk Hair Caddis and took the best fish of the video.",
        ],
        sources: [COPPERSMITH_RIVERS.ford],
      },
    ],
    species: [
      { speciesId: "brook-trout", months: [4, 5, 6, 7, 8, 9], origin: "unknown", confidence: "B", notes: "In the upper river in Dickinson County, to 18 inches, per Dan Coppersmith. They move to the headwaters and small tributaries when the river warms in summer. Months are the open season." },
      { speciesId: "chinook", months: [9, 10], peakMonths: [9, 10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. The DNR last planted them here in 2014. Run months are estimated from nearby rivers." },
    ],
    sources: [D.recommended, COPPERSMITH_RIVERS.ford, BLUE_RIBBON],
  },
  "grand-lansing-lyons": {
    species: [
      { speciesId: "chinook", months: [9, 10], peakMonths: [9, 10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Listed for Ionia County. The DNR last planted them at Lyons in 1998. Run months are estimated from nearby rivers." },
    ],
    sources: [D.recommended],
  },
  "haymeadow-creek": {
    species: [
      { speciesId: "rainbow-trout", months: [4, 5, 6, 7, 8, 9], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. These may be young steelhead: the list says \"rainbow trout\" for nearly every stream in Delta County. Months are the open season." },
    ],
    sources: [D.recommended],
  },
  "indian-river": {
    character:
      "A brown trout river that runs through the Hiawatha National Forest to Indian Lake and the Manistique. It is a Wild and Scenic River and a popular canoe route. The DNR has planted small browns every year since 1979, and some get very big. We found no hatch chart for it, so the dates here are regional estimates.",
    sections: [
      {
        name: "Below the trout water, about where the river reaches Indian Lake",
        regulation: "general",
        openAllYear: true,
        notes: "Not classified as trout water on the DNR's map layer, and open all year. Minimum size: brook trout 7 in, brown trout 8 in, rainbow trout 8 in.",
      },
    ],
    notes: [
      {
        title: "Where the big browns are",
        paragraphs: [
          "Dan Coppersmith says the best of it runs from the mouth of the Little Indian down to the County Road 449 bridge. There are springs, deep holes and a lot of wood, and big browns live there. He says some go over 24 inches, and that catching one takes more skill than he has. The DNR says most browns run to 12 inches at the Forest Service campground and the mouth of Delias Run, with some to 20.",
          "You can wade it, but the depth makes trouble in places. A canoe would cover more water, and parts of the river are cleared regularly for canoes. It is not known for fast fishing. He went on a June 2 and never moved a big one, but he saw a lot of the little planted browns.",
        ],
        sources: [COPPERSMITH_RIVERS.indian, D.trails],
      },
      {
        title: "The Little Indian",
        paragraphs: [
          "The Little Indian comes in through the national forest. It is mostly brook trout, with a few browns. Coppersmith says most of the brook trout are small, and now and then there is a better one. The water is clean and tannin stained, and it runs over sand with a lot of wood in it.",
          "The branches in the stream make casting hard, but the woods along it are easy to walk through. He fished it on a June 1 near where it meets the Indian, and he caught a brook trout. The DNR's map makes it a Type 1 trout stream, open from the last Saturday in April through September 30.",
        ],
        sources: [COPPERSMITH_RIVERS.littleIndian, D.regs],
      },
    ],
    species: [
      { speciesId: "brook-trout", months: [4, 5, 6, 7, 8, 9], origin: "unknown", confidence: "B", notes: "The DNR describes them at five access points, up to 11 inches. Months are the open season." },
    ],
    sources: [D.trails, D.recommended, COPPERSMITH_RIVERS.indian, COPPERSMITH_RIVERS.littleIndian],
  },
  "kearsley-creek": {
    species: [
      { speciesId: "brook-trout", months: [4, 5, 6, 7, 8, 9], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Months are the open season." },
    ],
    sources: [D.recommended],
  },
  "manistique-river": {
    species: [
      { speciesId: "pink-salmon", months: [9, 10], peakMonths: [9], origin: "unknown", confidence: "B", notes: "The DNR called them plentiful in the river on September 30, 2026, and still had them there on October 7." },
      { speciesId: "brown-trout", months: [10], origin: "stocked", confidence: "C", notes: "A few caught with the steelhead in late October 2026. The DNR planted browns here from 2005 to 2018. October is the only month we have a report for." },
    ],
    sources: [D.oct7, D.sep30, D.oct28],
  },
  "mann-creek": {
    species: [
      { speciesId: "brook-trout", months: [4, 5, 6, 7, 8, 9], origin: "wild", confidence: "B", notes: "A 2001 DNR report called them self-sustaining. The state stopped planting them in 1993. Months are the open season." },
    ],
    sources: [D.mann],
  },
  "mccoy-creek": {
    species: [
      { speciesId: "steelhead", months: [1, 2, 3, 4, 5, 10, 11, 12], peakMonths: [3, 4], origin: "wild", confidence: "C", notes: "Wild fish that leave young and return at 7 to 10 pounds. The DNR calls them rare in the open season, with late summer the best chance. Run months are estimated from nearby rivers." },
    ],
    sources: [D.trails],
  },
  "mill-creek-berrien": {
    species: [
      { speciesId: "steelhead", months: [1, 2, 3, 4, 5, 10, 11, 12], peakMonths: [3, 4], origin: "wild", confidence: "C", notes: "Wild fish that leave young and return at 7 to 10 pounds. The DNR calls them rare in the open season, with late summer the best chance. Run months are estimated from nearby rivers." },
      { speciesId: "chinook", months: [9, 10], peakMonths: [9, 10], origin: "unknown", confidence: "C", notes: "The DNR notes that salmon are hard to land in a stream this small. Run months are estimated from nearby rivers." },
      { speciesId: "coho", months: [10, 11], peakMonths: [10], origin: "unknown", confidence: "C", notes: "The DNR notes that salmon are hard to land in a stream this small. Run months are estimated from nearby rivers." },
    ],
    sources: [D.trails],
  },
  "north-branch-pentwater-river": {
    character:
      "The open branch of the Pentwater. It starts near Woodruff Lake in Mason County and meets the rest of the river in the marsh above Pentwater Lake. A 2023 volunteer survey found nothing blocking fish on the main stem, so a steelhead can keep going. The bottom is sand with some gravel. The DNR calls it a cold stream and has planted steelhead here every spring since 2022. We found no hatch chart for it, so the dates here are regional estimates.",
    sections: [
      {
        name: "Oceana Drive downstream to the main Pentwater",
        regulation: "general",
        openAllYear: true,
        notes: "Type 4 designated trout stream. Possession season for brook trout, brown trout and Atlantic salmon: last Saturday in April to September 30. Other trout and salmon: all year. Minimum size: brook trout 7 in, brown trout 10 in, rainbow trout 10 in. Special artificial lure regulations apply Aug. 1 to Nov. 15.",
      },
    ],
    notes: [
      {
        title: "The river and its creeks",
        paragraphs: [
          "Volunteers from the Friends of the Pentwater River Watershed looked at the road crossings in spring 2023. At Sippy Road the river was 12 feet wide, a foot deep and 49°F. At Monroe Road it was 30 feet wide, 5 feet deep and 48°F. Those are single readings from one spring. They don't tell you what is there today, and a road crossing is not always a legal place to get in.",
          "They saw two steelhead spawning in Dumaw Creek at Washington Road. A small beaver dam above there cut off the upper half of the creek. They called Cedar Creek one of the nicest in the watershed. Crystal Creek runs into it, and the Crystal Valley Dam keeps fish out of the upper half of that one. Perched culverts block the upper 30% of Mud Creek and half of Watson Creek.",
          "If you see fish on gravel, leave them alone and walk around the redds.",
        ],
        sources: [PENTWATER.crossings],
      },
    ],
    species: [
      { speciesId: "brown-trout", months: [4, 5, 6, 7, 8, 9], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. The DNR planted browns here from 1979 to 2000. Months are the open season." },
      { speciesId: "chinook", months: [9, 10], peakMonths: [9], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
    ],
    sources: [D.recommended, PENTWATER.crossings, PENTWATER.digest],
  },
  "ocqueoc-river": {
    species: [
      { speciesId: "chinook", months: [9, 10], peakMonths: [9, 10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
    ],
    sources: [D.recommended],
  },
  "paw-paw-river": {
    species: [
      { speciesId: "chinook", months: [9, 10], peakMonths: [9, 10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
      { speciesId: "coho", months: [10, 11], peakMonths: [10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. The DNR last planted them here in 2018. Run months are estimated from nearby rivers." },
    ],
    sources: [D.recommended],
  },
  "pentwater-river": {
    character:
      "This is the river from Hart Dam down to Pentwater Lake. The dam stops every fish that comes up from Lake Michigan. The DNR plants steelhead below it and has done so every spring since 2022. It calls the water a warm transitional stream. Some maps and reports call this the South Branch. The North Branch comes in at the marsh and has no dam on its main stem, so the run splits, and not every fish ends up under the dam. We found no hatch chart for it, so the dates here are regional estimates.",
    sections: [
      {
        name: "South Branch, above Hart Lake",
        regulation: "general",
        notes: "Above the dam, so no lake-run fish. Type 1 designated trout stream. Fishing season: last Saturday in April to September 30. Minimum size: brook trout 7 in, brown trout 8 in, rainbow trout 10 in.",
      },
    ],
    notes: [
      {
        title: "Hart Dam",
        paragraphs: [
          "The dam makes electricity for the city of Hart and holds back Hart Lake, about 240 acres. A 2023 survey by the Friends of the Pentwater River Watershed says it stops all fish migration to the other 90% of the South Branch watershed. That means Russell, Chippewa, Huftile and Donaldson creeks too.",
          "Fish can pile up below a dam. We don't know how many stop below this one, or how well they bite. We have no report from the water right under it.",
          "We found no public fishing access listed at the dam. The city's 2025-2029 recreation plan has new access and parking for fishermen at Hydroelectric Park as a thing it wants to build. Check with the city and read the signs before you walk in. Stay away from the spillway and the powerhouse. The dam controls the flow.",
        ],
        sources: [PENTWATER.crossings, PENTWATER.restoration, PENTWATER.hartPlan],
      },
      {
        title: "Down to the marsh",
        paragraphs: [
          "Lambricks Creek comes in just west of US-31. The 2023 survey called it excellent, except that the crossing at Harrison Road cuts off the upper 40%. Farther down is Big Sandy Bend, a bare bank 30 feet high that drops about 34 tons of sand a year into the river. A 2023 report drew up plans to hold it in place. We don't know if the work was done. The bend and the marsh below it are in the Pentwater State Game Area.",
          "At Longbridge Road, where the river meets Pentwater Lake, the survey found it 130 feet wide, 8 feet deep and 51°F over sand. That was one reading in spring 2023.",
        ],
        sources: [PENTWATER.crossings, PENTWATER.restoration],
      },
    ],
    species: [
      { speciesId: "chinook", months: [9, 10], origin: "unknown", confidence: "B", notes: "In the river in October 2026, a mix of dark and fresh fish. In 2025 salmon began to enter in mid-September." },
      { speciesId: "brown-trout", months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], origin: "stocked", confidence: "C", notes: "On the DNR's recommended list for both branches. It planted browns in the Pentwater channel from 1996 to 2018." },
    ],
    sources: [D.oct14, D.sep17, D.recommended, PENTWATER.crossings, PENTWATER.restoration, PENTWATER.hartPlan, PENTWATER.digest],
  },
  "powder-mill-creek": {
    character:
      "A cold creek that joins the Black River near Bessemer, and a place the Black's trout go when their own river gets warm. The Michigan DNR plants brook trout here: eight state trout plants at four sites since 2022, the latest on May 23, 2023. No hatch chart covers this creek, so the hatch calendar is the statewide baseline shifted for latitude.",
    notes: [
      {
        title: "Fish from the Black River",
        paragraphs: [
          "Dan Coppersmith says the creek has a good population of brook trout that live there. Larger ones come up from the Black in summer to get out of the warm water, and again in fall to spawn. They can go about a mile and a half, and then a large waterfall stops them. There is a public park at the falls.",
          "The fishing stays good for several more miles above that. Upstream of US-2 the creek is narrow and hard to cast in. On a May 30 he took brook trout from small deep spots on a little Woolly Bugger and a little Woolly Worm.",
        ],
        sources: [COPPERSMITH_RIVERS.powderMill],
      },
    ],
    species: [],
    sources: [COPPERSMITH_RIVERS.powderMill],
  },
  "prairie-creek": {
    species: [
      { speciesId: "coho", months: [10, 11], peakMonths: [10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
    ],
    sources: [D.recommended],
  },
  "rabbit-river": {
    species: [
      { speciesId: "coho", months: [10, 11], peakMonths: [10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
    ],
    sources: [D.recommended],
  },
  "south-branch-galien-river": {
    species: [
      { speciesId: "steelhead", months: [1, 2, 3, 4, 5, 10, 11, 12], peakMonths: [3, 4], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
      { speciesId: "chinook", months: [9, 10], peakMonths: [9, 10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
      { speciesId: "coho", months: [10, 11], peakMonths: [10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
    ],
    sources: [D.recommended],
  },
  "sturgeon-river-delta": {
    character:
      "A big, tea-colored stream that runs south through the Hiawatha National Forest to Big Bay de Noc. The DNR describes the middle river as shallow riffles and rapids over bedrock and boulders, about 65 feet wide, with few pools over 4 feet deep. The DNR plants brown trout every year. Steelhead and salmon come up from Lake Michigan. There are several Sturgeon Rivers in Michigan, and this is the Delta County one. We found no hatch chart for it, so the dates here are regional estimates.",
    sections: [
      {
        name: "County Road 442 bridge upstream, about 10 miles",
        regulation: "general",
        notes: "Type 1 on the DNR's map layer. Open from the last Saturday in April through September 30. All tackle allowed, bait included. Minimum size: brook trout 7 in, brown trout 8 in, rainbow trout 10 in. The distance is ours, in a straight line.",
      },
    ],
    notes: [
      {
        title: "Room to cast",
        paragraphs: [
          "Dan Coppersmith says this is a great place to cast a 9 foot 5 weight. The river is big, there are a number of access points, and the fishing pressure is usually low. He was there on a May 31.",
          "The river gets a bit warm in summer. He thinks the trout go up into the small tributaries to get cool, and there are many of them. Mormon Creek is one, and it is known for brook trout. The DNR says some brook trout hold near Eighteen Mile Creek.",
          "The DNR says most of the browns run 7 to 10 inches at the Flowing Well campground, with some to 13. Up at County Road 442 a few go 12 to 16.",
        ],
        sources: [COPPERSMITH_RIVERS.sturgeonDelta, D.trails],
      },
    ],
    species: [
      { speciesId: "steelhead", months: [4, 5, 10, 11, 12], peakMonths: [4, 5], origin: "unknown", confidence: "C", notes: "Adults at two access points, per the DNR. Run months are estimated from nearby rivers." },
      { speciesId: "brook-trout", months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], origin: "unknown", confidence: "C", notes: "Some near Eighteen Mile Creek, per the DNR." },
      { speciesId: "chinook", months: [9, 10], peakMonths: [9, 10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
    ],
    sources: [D.trails, D.recommended, COPPERSMITH_RIVERS.sturgeonDelta],
  },
  "swan-creek": {
    species: [
      { speciesId: "steelhead", months: [1, 2, 3, 4, 5, 10, 11, 12], peakMonths: [3, 4], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
      { speciesId: "chinook", months: [9, 10], peakMonths: [9, 10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
      { speciesId: "coho", months: [10, 11], peakMonths: [10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
    ],
    sources: [D.recommended],
  },
  "tamarack-creek": {
    species: [
      { speciesId: "brook-trout", months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], origin: "wild", confidence: "C", notes: "A few in a 2019 DNR survey, all wild. The state last planted them in 1961." },
    ],
    sources: [D.tamarack],
  },
  "tawas-river": {
    species: [
      { speciesId: "chinook", months: [9, 10], origin: "unknown", confidence: "B", notes: "Reported in the river in fall 2025 and fall 2026, per the DNR." },
      { speciesId: "coho", months: [9, 10], origin: "unknown", confidence: "B", notes: "Reported in the river in fall 2025 and fall 2026, per the DNR." },
    ],
    sources: [D.oct21, D.oct7, D.sep30, D.sep24y25],
  },
  "thunder-bay-river": {
    species: [
      { speciesId: "chinook", months: [9, 10], peakMonths: [9, 10], origin: "unknown", confidence: "B", notes: "Reported near the 9th Street Dam in Alpena through September and October 2026. By late October they were dark and past spawning." },
      { speciesId: "lake-trout", months: [11], origin: "unknown", confidence: "B", notes: "In the river at Alpena, below the Ninth Street Dam, in the DNR's November reports for 2017 and 2018. We found none newer." },
    ],
    sources: [D.nov15y18, D.nov22y17, D.sep23, D.oct14, D.oct28, D.recommended],
  },
  "driggs-river": {
    character:
      "A brook trout river that runs from Driggs Lake to the Manistique, a lot of it through state forest. The middle is the part to fish. The DNR plants brook trout every year. We found no hatch chart for it, so the dates here are regional estimates.",
    sections: [
      {
        name: "Below the trout water, from about 8 miles west of Seney to the Manistique",
        regulation: "general",
        openAllYear: true,
        notes: "Not classified as trout water on the DNR's map layer, and open all year. So is the first half mile or so below Driggs Lake. Minimum size: brook trout 7 in, brown trout 8 in, rainbow trout 8 in. The distance is ours, in a straight line.",
      },
    ],
    notes: [
      {
        title: "Fish the middle",
        paragraphs: [
          "Dan Coppersmith says the top end gets too warm for trout in summer, and the bottom end has smallmouth. In between there are a lot of miles that hold brook trout consistently. The river gets bigger fast where Ross Creek comes in, and he calls that a good trout stream too.",
          "He fished it on a May 19. It was 60 degrees when he started and 45 half an hour later. Bring a coat. He caught a brook trout that he was very happy about.",
        ],
        sources: [COPPERSMITH_RIVERS.driggs],
      },
    ],
    species: [],
    sources: [COPPERSMITH_RIVERS.driggs],
  },
  "east-branch-whitefish-river": {
    character:
      "A brook trout and steelhead stream that starts in cold springs and runs south through remote national forest to meet the West Branch. The DNR plants both fish. Wild Chinook run up the Whitefish in fall. We found no hatch chart for it, so the dates here are regional estimates.",
    notes: [
      {
        title: "Getting to it",
        paragraphs: [
          "The East Branch starts in a number of cold springs, and Dan Coppersmith calls the brook trout fishing good. Most of it runs through national forest, with few roads or trails near it. He tried the logging roads on a June 4 and says it was like being lost in a maze. Without four wheel drive he would have been stuck in the mud.",
          "He caught a rainbow. Steelhead and salmon come up from Lake Michigan into both branches. The DNR says to fish where the riffles drop into the pools at County Road 38.",
        ],
        sources: [COPPERSMITH_RIVERS.whitefish, D.trails],
      },
      {
        title: "Below the forks",
        paragraphs: [
          "The main Whitefish runs about 12 miles from the forks to Lake Michigan. Coppersmith says it holds only a limited number of resident trout, and most of them spend part of their time in the tributaries. The federal page lists smallmouth, pike and walleye in the lower river.",
        ],
        sources: [COPPERSMITH_RIVERS.whitefish, WHITEFISH_WSR],
      },
    ],
    species: [
      { speciesId: "chinook", months: [9, 10], peakMonths: [9, 10], origin: "wild", confidence: "C", notes: "The federal Wild and Scenic Rivers page gives the Whitefish a significant run of wild Chinook, and Dan Coppersmith says salmon run up both branches. Run months are copied from the Escanaba River." },
    ],
    sources: [D.trails, WHITEFISH_WSR, COPPERSMITH_RIVERS.whitefish],
  },
  "west-branch-whitefish-river": {
    character:
      "The longer branch of the Whitefish. It is brook trout water with small spring creeks feeding it, and the DNR plants more brook trout every year. Steelhead and wild Chinook come up from Lake Michigan. We found no hatch chart for it, so the dates here are regional estimates.",
    notes: [
      {
        title: "Spring and fall",
        paragraphs: [
          "Dan Coppersmith says to fish the West Branch in spring and fall, when the brook trout are in the main stream. In summer they may go up into the small spring-fed tributaries to get cool. Spring and fall are also when there is enough water to float it. The federal Wild and Scenic Rivers page says much of the river is too shallow for a canoe in summer.",
          "This is remote country. He was there on a June 4.",
        ],
        sources: [COPPERSMITH_RIVERS.whitefish, WHITEFISH_WSR],
      },
      {
        title: "Below the forks",
        paragraphs: [
          "The main Whitefish runs about 12 miles from the forks to Lake Michigan. Coppersmith says it holds only a limited number of resident trout, and most of them spend part of their time in the tributaries. The federal page lists smallmouth, pike and walleye in the lower river.",
        ],
        sources: [COPPERSMITH_RIVERS.whitefish, WHITEFISH_WSR],
      },
    ],
    species: [
      { speciesId: "steelhead", months: [4, 5, 10, 11, 12], peakMonths: [4, 5], origin: "unknown", confidence: "C", notes: "Adults, and young fish up to about 10 inches, per the DNR. Run months are estimated from nearby rivers." },
      { speciesId: "chinook", months: [9, 10], peakMonths: [9, 10], origin: "wild", confidence: "C", notes: "The federal Wild and Scenic Rivers page gives the Whitefish a significant run of wild Chinook, and Dan Coppersmith says salmon run up both branches. Run months are copied from the Escanaba River." },
    ],
    sources: [D.trails, WHITEFISH_WSR, COPPERSMITH_RIVERS.whitefish],
  },
  "pine-river-isabella": {
    notes: [{
      title: "Pony Creek",
      paragraphs: [
        "Pony Creek comes in from the north, less than a mile from the Blanchard Road plant site and upstream of it. The lowest three miles or so are designated trout water, Type 1, under the same rules as the Pine here. Above that the DNR does not designate it as trout water.",
        "The proof is thin and old. The only trout we found on record in the creek are brook trout collected in 1927. In 1992 brook and brown trout turned up in the Pine about a third of a mile below its mouth. The state's stocking file, which starts in 1979, shows no plants in the creek. There may be wild brook trout in it still. We found no recent survey that says so, and no public access, so ask before you cross anybody's land.",
      ],
      sources: [D.regs, FISH_ATLAS, STOCKING_FILE],
    }],
    species: [],
    sources: [FISH_ATLAS],
  },
};
