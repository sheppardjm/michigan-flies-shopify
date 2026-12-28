import { z } from "zod";
import dnrLakes from "./dnr-lakes.json";
import { LakeList, type Lake, type Source } from "./schema";

/**
 * Inland lakes. Every lake in lake-manifest.json has a record compiled from
 * DNR data (`pnpm add-lake "Higgins Lake, Roscommon"`, see
 * scripts/build-lakes.ts). The records in this file were written by hand and
 * take over from the compiled one with the same id, field by field.
 *
 * Each claim was read in the source it cites, December 27, 2026. A plant is
 * not a fish that is there today: keep planted, last seen and today apart.
 * Planting totals join two DNR records that must not overlap: Kelly's 1981
 * appendix (in thousands) for years before 1979, and the DNR stocking
 * database from 1979 on. Kelly's 1979-1981 rows match the database and are
 * left out so no year counts twice.
 */
const src = (title: string, url: string, year?: number): Source => ({ title, url, year });

const S = {
  crowe1943: src("Institute for Fisheries Research Report 117A: Investigation of Lake Bellaire", "https://www2.dnr.state.mi.us/publications/pdfs/DNRFishLibrary/ResearchReports/RR0101-RR0200/RR0117a.pdf", 1943),
  dnr1987: src("Michigan DNR: Status of the Fishery Report for Lake Bellaire (1987 survey)", "https://dspace.nmc.edu/server/api/core/bitstreams/8f07286d-b6c3-4dad-ac97-3130f675d922/content"),
  kelly1981: src("Thomas M. Kelly: A Fish Survey of the Grass River Natural Area, with DNR survey and planting records", "https://dspace.nmc.edu/server/api/core/bitstreams/9a5668b8-e165-45f1-93bb-0e73e21196e5/content", 1981),
  fuller2001: src("Douglas R. Fuller: Fish of the Elk River Chain of Lakes", "https://elk-skegemog.org/documents/Fish%20of%20the%20ERCOL.pdf", 2001),
  plants2013: src("Tip of the Mitt: Lake Bellaire and Clam Lake Aquatic Plant Survey, citing DNR's 2005 and 2012 fish surveys", "https://watershedcouncil.org/wp-content/uploads/2023/04/bellaireclam_aquaticvegetationsurvey2013_report-bellaire-clam.pdf"),
  tipBellaire: src("Tip of the Mitt Watershed Council: Lake Bellaire", "https://watershedcouncil.org/waterbody/lake-bellaire/"),
  creel2009: src("Michigan DNR: Survey Report for Lake Bellaire, Summer 2009", "https://www.michigan.gov/dnr/-/media/Project/Websites/dnr/Documents/Fisheries/Creel-Archive/LakeBellaire-2009.pdf", 2009),
  master2024: src("Michigan DNR: 2024 Master Angler Awards", "https://www.michigan.gov/dnr/-/media/Project/Websites/dnr/Documents/Fisheries/Archive/Master-Angler/MA-Annual-Awards-Report_2024.pdf", 2024),
  masterAngler: src("Michigan DNR: Master Angler entries, map data behind the program's viewer", "https://www.michigan.gov/dnr/things-to-do/fishing/master-angler"),
  muskie2012: src("Michigan DNR: New state record Great Lakes muskellunge caught on Lake Bellaire", "https://content.govdelivery.com/accounts/MIDNR/bulletins/57c49f", 2012),
  stocking: src("Michigan DNR Fish Stocking Database", "https://www.michigandnr.com/fishstock/"),
  digest2026: src("2026 Michigan Fishing Regulations", "https://www.michigan.gov/dnr/-/media/Project/Websites/dnr/Documents/LED/digests/2026-Michigan-Fishing-Regulations_web_accessible.pdf", 2026),
  lakeRegs: src("Michigan DNR: Trout and Salmon Inland Lake Regulations (map layer)", "https://services3.arcgis.com/Jdnp1TjADvSDxMAX/arcgis/rest/services/DNRFisheriesTroutRegsOPENDATA/FeatureServer/2"),
  caroffino2014: src("Michigan DNR Fisheries Report 1: Evaluation of Two Strains of Rainbow Trout Stocked into Inland Lakes in Michigan", "https://www2.dnr.state.mi.us/publications/pdfs/DNRFishLibrary/FisheriesReports/FR001.pdf", 2014),
  eatSafe: src("MDHHS: Eat Safe Fish Guide, Northwest Michigan", "https://www.michigan.gov/mdhhs/-/media/Project/Websites/mdhhs/DEH/Eat-Safe-Fish/Documents/NW_EAT_SAFE_FISH_GUIDE_-_NORTHWEST_MI_WEB.pdf", 2026),
  greeley1931: src("Institute for Fisheries Research Report 88: Investigation of Salmon and Trout Conditions in Torch Lake", "https://www.dnr.state.mi.us/publications/pdfs/DNRFishLibrary/ResearchReports/RR0001-RR0100/RR0088.pdf", 1931),
  johnson2017: src("Michigan DNR Fisheries Report 17: Review of Landlocked Atlantic Salmon", "https://www.michigandnr.com/publications/pdfs/DNRFishLibrary/FisheriesReports/FR017.pdf", 2017),
  elkSkegemog: src("Michigan DNR Fisheries Report 19: Elk and Skegemog lakes", "https://www.michigandnr.com/Publications/PDFS/DNRFishLibrary/FisheriesReports/FR019.pdf"),
  tipTorch: src("Tip of the Mitt Watershed Council: Torch Lake", "https://watershedcouncil.org/waterbody/torch-lake/"),
  betterWaters: src("Michigan DNR: Better Fishing Waters", "https://www.michigan.gov/dnr/things-to-do/fishing/where/better-fishing-waters"),
  woodsWater2023: src("Woods N Water News: Atlantic Salmon", "https://woods-n-waternews.com/2023/06/01/atlantic-salmon/", 2023),
  launches: src("Michigan DNR: Boat Launches (map layer)", "https://services3.arcgis.com/Jdnp1TjADvSDxMAX/arcgis/rest/services/Boat_Launches/FeatureServer/0"),
};

const byHand: z.input<typeof LakeList> = [
  {
    id: "lake-bellaire",
    name: "Lake Bellaire",
    aliases: ["Bellaire", "Grass Lake", "Elk River Chain of Lakes", "Chain of Lakes"],
    region: "northwest-lp",
    locale: "Bellaire, Antrim County",
    character:
      "A deep, cold lake in the Elk River Chain, and for sixty years the state tried to make a trout lake of it. Lake trout went in, then rainbows, splake and browns. The last trout were planted in 1993. The DNR plants walleye now. A 27 inch brown came out in July 2024, so somebody down there didn't get the news.",
    facts: [
      { label: "Size", value: "About 1,800 acres" },
      { label: "Deepest", value: "95 ft" },
      { label: "Comes in", value: "Intermediate River, Grass Creek" },
      { label: "Goes out", value: "Grass River, to Clam Lake and Torch Lake" },
    ],
    coldwaterFish: [
      {
        name: "Brown trout",
        speciesId: "brown-trout",
        planted: "1977 to 1991",
        lastSeen: "A 27 inch fish on July 30, 2024, in the DNR's Master Angler list. Also in the DNR's 2012 survey.",
        today: "Here. How many, nobody has said. We don't know if they spawn or swim in from connected water.",
      },
      {
        name: "Splake",
        planted: "1966 to 1993",
        lastSeen: "The DNR's 1987 survey netted a few. Notes from its 1993 survey mention a fall splake fishery in the Intermediate River.",
        today: "Probably gone. That is our guess, from 33 years without a plant.",
      },
      {
        name: "Lake trout",
        planted: "1932 to 1978, not every year",
        lastSeen: "A number of large ones in the DNR's 1987 survey.",
        today: "Unknown. We found no later record. Torch Lake is connected and has them.",
      },
      {
        name: "Rainbow trout",
        planted: "1933, 1934, 1942 and 1969",
        lastSeen: "A DNR trap net in 1962. The record gives no count.",
        today: "Unknown. We found no catch since, and nothing that shows a steelhead run.",
      },
      {
        name: "Atlantic salmon",
        speciesId: "atlantic-salmon",
        planted: "Never here. The DNR plants them in Torch Lake, downstream, and did in 2026.",
        lastSeen: "Reported in the Intermediate River in 1993. The DNR set trap nets at its mouth for eight nights and caught 99 fish. None was an Atlantic.",
        today: "Not proven. The water is connected, so it could happen. We found no confirmed catch.",
      },
    ],
    plantings: [
      { species: "Lake trout", byYear: { 1961: 2500, 1963: 2500, 1964: 2600, 1965: 22500, 1978: 25000 }, uncounted: "Also planted from 1932. We found no counts before 1961." },
      {
        species: "Splake",
        byYear: {
          1966: 50000, 1968: 5000, 1969: 12000, 1970: 22000, 1971: 22000, 1972: 22000, 1973: 15000, 1974: 22000, 1975: 22000, 1977: 7400,
          1981: 30028, 1982: 31729, 1983: 20070, 1984: 28000, 1985: 22190, 1986: 27400, 1987: 30000, 1988: 26900, 1990: 49200, 1991: 15000, 1992: 29020, 1993: 25900,
        },
      },
      { species: "Rainbow trout", byYear: { 1942: 461, 1969: 15000 }, uncounted: "Adults were also planted in 1933 and 1934. The report gives no count." },
      { species: "Brown trout", byYear: { 1977: 10000, 1979: 15000, 1980: 15000, 1989: 30041, 1991: 15000 } },
      {
        species: "Walleye",
        byYear: { 1992: 68000, 1995: 50300, 1997: 50100, 1999: 66000, 2002: 46392, 2006: 70250, 2011: 77096, 2014: 88429, 2016: 91306, 2018: 82875, 2022: 81507, 2023: 88550, 2026: 83021 },
        uncounted: "Fry were also planted from 1933 to 1938.",
      },
      { species: "Muskellunge", byYear: { 2023: 2660 } },
    ],
    plantingsNote:
      "Counts before 1979 come from DNR records printed in Kelly's 1981 survey, except the 1942 rainbows, which are in the 1943 state report. Counts from 1979 on are from the DNR's stocking file, read December 27, 2026. Some years may be missing.",
    notes: [
      {
        title: "Why they thought trout would work",
        paragraphs: [
          "State men went over the lake in July 1942. From 30 feet down to the bottom it was cold enough, with air enough, to hold trout through midsummer. They wrote that it was better suited to trout and ciscoes than to bass and bluegills. That October, 461 marked adult rainbows went in.",
          "The report asked for 3,000 more the next spring. We found no record that they were planted.",
          "The DNR said much the same after its 1987 survey. It called the lake well suited to coldwater fish and wanted 30,000 splake a year. There was so much smelt and cisco to eat that anglers complained the big fish were hard to catch.",
          "Then in 1993 the plan changed. The DNR called for planting walleye and nothing else, every three years. The last splake went in that same year.",
        ],
        sources: [S.crowe1943, S.dnr1987, S.fuller2001, S.stocking],
      },
      {
        title: "Two dams, and the lakes between",
        paragraphs: [
          "The dam in Bellaire, about a mile up the Intermediate River, stops fish going up. The dam at Elk Rapids stops anything coming in from Lake Michigan. In between, fish can move through Bellaire, Clam, Torch, Skegemog and Elk.",
          "So any steelhead or salmon here started somewhere in this chain, not in Lake Michigan.",
          "The Grass River is slow and warm in summer. A 1981 survey found perch, pike, bass and minnows in it, and no trout. That was one September, and the crew said they couldn't reach the deep water. Shanty Creek, which feeds it, gave up two rainbows in 1974.",
        ],
        sources: [S.dnr1987, S.kelly1981],
      },
      {
        title: "What people catch now",
        paragraphs: [
          "The DNR counted anglers from late April through October 2009. Its estimate was 1,341 walleye kept, 1,369 perch and 344 smallmouth. Trout did not get a line of their own. That count skipped the ice season.",
          "The lake is better known for one fish. On October 13, 2012, Joseph Seeberger was fishing a minnow for bass and caught a Great Lakes muskellunge of 58 pounds. It took nearly two hours to land. The DNR still listed it as the state record in 2024.",
        ],
        sources: [S.creel2009, S.muskie2012, S.master2024],
      },
      {
        title: "About fishing it with a fly",
        paragraphs: [
          "We have no fly to sell you on here. The reports we read talk about trolling, smelt dipping and minnows. None mentions a fly. In 1942 the lake trout fishermen were trolling deep water, and the report credits them with patience and equipment.",
          "If you want trout from this lake, brown trout have the best recent record. If you want Atlantics, Torch Lake is where the state puts them.",
        ],
        sources: [S.crowe1943, S.dnr1987, S.stocking],
      },
    ],
    rules: {
      validThrough: "March 31, 2027",
      items: [
        "Trout and salmon: open all year. 8 in minimum. 5 fish a day, with no more than 3 that are 15 in or longer. Lures and natural bait are allowed.",
        "Muskellunge: 50 in minimum on this lake and its tributaries up to the Bellaire dam. Possession season is the first Saturday in June through March 15. One per angler per license year, and registration is mandatory. Catch and immediate release is allowed all year on waters open to fishing.",
        "Intermediate River: closed to all fishing from the Bellaire dam to the M-88 bridge, April 1 through May 14.",
        "The Intermediate River below the dam and the Grass River are Type 4 trout streams, with their own size limits and seasons.",
      ],
      sources: [S.digest2026, S.lakeRegs],
    },
    eating: {
      items: [
        "Splake, any size: 2 servings a month (mercury).",
        "Walleye: 2 servings a month under 22 in, 1 a month over 22 in (mercury).",
      ],
      sources: [S.eatSafe],
    },
    access: "The DNR's map lists public boat launches at Fisherman's Paradise, Steiner Road and Noteware Landing. Most of the shore is private.",
    riverIds: ["elk-river", "rapid-river-kalkaska", "cedar-river-antrim"],
    lakeIds: ["torch-lake"],
    sources: [S.crowe1943, S.dnr1987, S.kelly1981, S.fuller2001, S.plants2013, S.tipBellaire, S.creel2009, S.master2024, S.muskie2012, S.stocking, S.digest2026, S.lakeRegs, S.eatSafe, S.launches],
  },
  {
    id: "torch-lake",
    name: "Torch Lake",
    aliases: ["Torch", "Elk River Chain of Lakes", "Chain of Lakes", "Alden", "Eastport"],
    region: "northwest-lp",
    locale: "Alden and Eastport, Antrim County",
    character:
      "The deepest inland lake in Michigan, 18 miles long and not rich in anything but water. The state has planted more than a million Atlantic salmon here since 1986, and it still does. In spring they come in close, and the DNR says you can catch them in 4 to 6 feet of water. By summer they have gone deep, where most of us can't follow. Wild lake trout and whitefish live down there all year. A steady 35 mile an hour wind can put up waves of four and a half feet, so look at the forecast first.",
    facts: [
      { label: "Size", value: "About 18,500 acres" },
      { label: "Deepest", value: "302 ft" },
      { label: "Comes in", value: "Clam River, Spencer Creek and others" },
      { label: "Goes out", value: "Torch River, to Lake Skegemog and Elk Lake" },
    ],
    coldwaterFish: [
      {
        name: "Atlantic salmon",
        speciesId: "atlantic-salmon",
        planted: "1986 to 2026, not every year",
        lastSeen: "The DNR's 2017 review calls it a popular fishery, going by what anglers told its managers. Nobody had counted the catch.",
        today: "Here, because the state keeps planting them. The DNR says natural reproduction has never been documented.",
      },
      {
        name: "Lake trout",
        planted: "Mostly 1925 to 1986",
        lastSeen: "A 40 inch fish on August 24, 2022, in the DNR's Master Angler list. The DNR's 1997 survey had them to 38. The DNR lists the lake for them now.",
        today: "Here and wild. They keep themselves going without the state's help.",
      },
      {
        name: "Brown trout",
        speciesId: "brown-trout",
        planted: "1987 to 1996",
        lastSeen: "A 28 inch fish on September 2, 2025, in the DNR's Master Angler list.",
        today: "Here, in unknown numbers. Some may come up from Elk Lake, where the DNR still plants them.",
      },
      {
        name: "Rainbow trout and steelhead",
        speciesId: "steelhead",
        planted: "1991 to 1994. In December 2005 the DNR planted 22,837 of its Michigan steelhead strain. Earlier plants too, without counts we could find.",
        lastSeen: "A state man saw a 7 pound one from the lake in 1931. Lake-run rainbows still go up the Rapid River, below Torch.",
        today: "Likely, in unknown numbers. They are in connected Elk Lake, and most of the ones the DNR caught there were wild. We found no recent count for Torch.",
      },
    ],
    plantings: [
      {
        species: "Atlantic salmon",
        byYear: {
          1986: 14760, 1990: 12490, 1991: 39735, 1992: 40000, 1994: 5799, 1997: 13164, 1998: 52802, 1999: 63147, 2000: 30567, 2001: 31304, 2002: 54957, 2003: 46143,
          2004: 24150, 2005: 39133, 2006: 34075, 2007: 19011, 2008: 22620, 2011: 22747, 2012: 54411, 2013: 49852, 2014: 53029, 2015: 37863, 2016: 41973, 2018: 86401,
          2019: 75655, 2020: 32126, 2022: 64715, 2024: 17198, 2025: 35175, 2026: 25494,
        },
      },
      { species: "Lake trout", byYear: { 1979: 70000, 1980: 50000, 1981: 50000, 1982: 70000, 1983: 65000, 1985: 40000, 1986: 50000 }, uncounted: "Also planted from 1925. We have no counts before 1979." },
      { species: "Brown trout", byYear: { 1987: 65030, 1988: 75000, 1989: 74908, 1990: 74999, 1991: 78099, 1992: 71999, 1995: 50366, 1996: 45108 } },
      { species: "Rainbow trout", byYear: { 1991: 25, 1992: 267046, 1993: 29599, 1994: 29985, 2005: 22837 } },
      { species: "Brook trout", byYear: { 1987: 21880 } },
    ],
    plantingsNote:
      "Counts are from the DNR's stocking file, which starts in 1979, read December 27, 2026. Fuller's 2001 book says Atlantic salmon were first tried here in 1882, and kokanee in 1965 and 1966. There is another Torch Lake in Houghton County. None of its fish are counted here.",
    notes: [
      {
        title: "When they come in close",
        paragraphs: [
          "Spring is the time. The DNR's 2017 review says the Atlantics are near shore then and can be caught in 4 to 6 feet of water. It gets harder in summer and better again in fall, when the top of the lake cools.",
          "In summer the fish are offshore and deep. The review says that fishing is good too, if you have the gear for it. Almost all around the lake a wide sandy shallow runs along the shore and then drops off steeply.",
          "The DNR plants the salmon at Alden and at Torch Lake Village. The spring plants from 2024 to 2026 averaged about 7 to 8 inches, and the limit is 15. If you catch a small one, put it back gently. It just got here.",
        ],
        sources: [S.johnson2017, S.tipTorch, S.stocking],
      },
      {
        title: "The man who said not to",
        paragraphs: [
          "In August 1931 the state sent John Greeley to see whether landlocked salmon would do in Torch Lake. He looked at the creeks and advised against it. Only the Rapid River could raise many young salmon, he wrote, and it was already a good brook trout river.",
          "The state planted them anyway, fifty-five years later. Greeley was right about the creeks. The DNR says neither the Torch River nor the Clam River has the bottom for salmon to spawn. So the fishery comes on a truck.",
        ],
        sources: [S.greeley1931, S.johnson2017],
      },
      {
        title: "What lives in the deep water",
        paragraphs: [
          "Lake trout, whitefish, cisco, burbot and deepwater sculpin. Fuller wrote in 2001 that it was like Lake Michigan before the lampreys and the alewives got in. The lake trout and whitefish are wild.",
          "It is a big, clear, hungry lake and it does not give up large numbers of fish. Nobody should be surprised by a slow day here.",
        ],
        sources: [S.fuller2001, S.tipTorch],
      },
    ],
    rules: {
      validThrough: "March 31, 2027",
      items: [
        "Torch Lake is a Type E trout lake. Trout and salmon: open all year, 3 fish a day in total. Lures and natural bait are allowed.",
        "Minimum size: 15 in for Atlantic salmon, lake trout, brown trout, rainbow trout, brook trout and splake. 10 in for coho, Chinook and pink salmon.",
        "Muskellunge: 50 in minimum on this lake and its tributaries. Possession season is the first Saturday in June through March 15. One per angler per license year, and registration is mandatory. Catch and immediate release is allowed all year on waters open to fishing.",
        "Torch River, from the Crystal Beach Road bridge down to Lake Skegemog, and the Rapid River up to the Aarwood Road bridge: from May 1 to July 1, only one single-pointed unweighted hook, 1/2 in or less from point to shank.",
      ],
      sources: [S.digest2026, S.lakeRegs],
    },
    eating: {
      items: [
        "Lake trout over 28 in: do not eat (dioxins).",
        "Lake trout under 28 in: Limited (dioxins). The state says to avoid them if you are under 15, have health problems such as cancer or diabetes, are pregnant or breastfeeding, or might have children in the next several years. For anyone else it says one or two times a year is usually OK.",
        "Brown trout: 2 servings a month under 20 in, 1 a month over 20 in (PCBs, and toxaphene in the smaller fish).",
        "Lake whitefish, any size: 1 serving a month (dioxins, PCBs).",
        "Atlantic salmon are not listed for this lake. The guide has general advice for fish it doesn't list.",
      ],
      sources: [S.eatSafe],
    },
    flies: {
      note: "The DNR says this lake runs on smelt and cisco, and that the Atlantics are shallow in spring. These are our smelt patterns that list Atlantics. Putting the two together is our idea. The one fly-caught Atlantic from here we found in print took a nymph in October 2010, and Woods N Water News says it was a world record.",
      flyIds: ["st-marys-smelt-streamer", "clouser-minnow", "white-zonker"],
    },
    access:
      "The DNR's map lists public boat launches on the lake at Eastport, Torch River Bridge, Torch Lake and Helena Township, and a carry-down launch at Forest Home Township Park.",
    riverIds: ["rapid-river-kalkaska", "elk-river"],
    lakeIds: ["lake-bellaire", "elk-lake"],
    sources: [S.johnson2017, S.greeley1931, S.fuller2001, S.elkSkegemog, S.tipTorch, S.betterWaters, S.masterAngler, S.stocking, S.digest2026, S.lakeRegs, S.eatSafe, S.launches, S.woodsWater2023],
  },
  {
    id: "elk-lake",
    name: "Elk Lake",
    aliases: ["Elk", "Elk River Chain of Lakes", "Chain of Lakes", "Elk Rapids", "Kewadin"],
    region: "northwest-lp",
    locale: "Elk Rapids, Antrim and Grand Traverse Counties",
    character:
      "The last lake in the chain, and there are wild steelhead in it. They did not come from Lake Michigan. The dam at Elk Rapids stops those. These live in Elk Lake the way the others live in the big lake, and the DNR says some of the streams that feed Elk and Skegemog get a run of them. There are wild lake trout too, and the state has planted brown trout every year since 2018.",
    facts: [
      { label: "Size", value: "About 8,200 acres" },
      { label: "Deepest", value: "179 to 195 ft, depending on the source" },
      { label: "Comes in", value: "Lake Skegemog, Williamsburg Creek, Battle Creek and others" },
      { label: "Goes out", value: "Elk River, over the dam to Grand Traverse Bay" },
    ],
    coldwaterFish: [
      {
        name: "Rainbow trout and steelhead",
        speciesId: "steelhead",
        planted: "1980 to 2008, and 2018. Some were the DNR's Michigan steelhead strain.",
        lastSeen: "42 caught in DNR surveys from 2005 to 2008, and 40 of them were wild. The DNR lists the lake for rainbow trout now.",
        today: "Here and mostly wild, going by those surveys.",
      },
      {
        name: "Lake trout",
        planted: "1894 to 1965, and 1976 to 1983",
        lastSeen: "A 34 inch fish on March 11, 2022, in the DNR's Master Angler list. The DNR's 2017 report has them breeding on their own. It lists the lake for them now.",
        today: "Here and wild.",
      },
      {
        name: "Brown trout",
        speciesId: "brown-trout",
        planted: "1985 to 1997, 2000, and every year from 2018 to 2026",
        lastSeen: "24 in the DNR's April 2008 nets in Elk and Skegemog, the longest 25.9 inches.",
        today: "Here. The DNR planted 37,595 on April 14, 2026, and its 2017 report says some breed on their own.",
      },
      {
        name: "Atlantic salmon",
        speciesId: "atlantic-salmon",
        planted: "Never here, in the records we have. The DNR plants them in Torch Lake, upstream.",
        lastSeen: "One, 10.8 inches long, in those same nets in April 2008.",
        today: "A few. The DNR says they are caught now and then.",
      },
    ],
    plantings: [
      { species: "Rainbow trout", byYear: { 1980: 45000, 1981: 30000, 1982: 30000, 1983: 30000, 1984: 29100, 1985: 30000, 1986: 30000, 1987: 30000, 1988: 28000, 1989: 30000, 1990: 30000, 1991: 24210, 1992: 30000, 1993: 24896, 1994: 35395, 1995: 33298, 1996: 36093, 1997: 32100, 1998: 29310, 1999: 29400, 2000: 38700, 2001: 31000, 2002: 43000, 2003: 34560, 2004: 42972, 2005: 43000, 2006: 33592, 2007: 37418, 2008: 41999, 2018: 7700 } },
      { species: "Brown trout", byYear: { 1985: 30000, 1986: 30000, 1987: 29947, 1988: 30000, 1989: 30000, 1990: 30000, 1991: 30000, 1992: 29300, 1993: 30728, 1994: 30725, 1995: 38923, 1996: 28822, 1997: 36093, 2000: 21263, 2018: 40000, 2019: 39989, 2020: 52993, 2021: 39585, 2022: 39035, 2023: 35999, 2024: 37200, 2025: 40000, 2026: 37595 } },
      { species: "Lake trout", byYear: { 1979: 20000, 1980: 30000, 1981: 30000, 1982: 30000, 1983: 30000 }, uncounted: "Planted before 1979 too, back to 1894. We have no counts for those." },
    ],
    plantingsNote:
      "Counts are from the DNR's stocking file, which starts in 1979, read December 27, 2026. The file lists this lake under both Antrim and Grand Traverse Counties, and we added them together. Private permits put in another 214 brown trout in 2012 and 2013. Counts are fish put in, not fish that lived.",
    notes: [
      {
        title: "How we know about the steelhead",
        paragraphs: [
          "From 2004 to 2008 the DNR planted two kinds of rainbow here every year. One was a hatchery strain called Eagle Lake. The other was the Michigan steelhead, raised from wild parents. There were about 99,000 of each. Every one had a clipped fin, so anybody who caught it would know.",
          "Then the DNR went looking with nets and electric current. It caught 42 rainbows in three years. Two were planted steelhead. None were Eagle Lake. The other 40 had all their fins, and the DNR took them for wild fish.",
          "Nobody can say for certain where they all spawn. The DNR thinks a good share of it happens in the Rapid and Torch rivers, and some in small creeks like Williamsburg and Battle. The wild ones may go back to older plants. The reports call them rainbow trout. A rainbow that lives in a big lake and runs up a river to spawn is what most of us mean by a steelhead.",
        ],
        sources: [S.caroffino2014, S.elkSkegemog, S.stocking],
      },
      {
        title: "Where to look",
        paragraphs: [
          "We found no good account of how to catch the steelhead in the lake itself. In summer the warm water on top usually gives way to cold somewhere between 40 and 70 feet, so expect trout to be down there. That is deep for a fly rod.",
          "Your better chance with a fly is likely the Rapid River in spring, when lake-run rainbows go up it. That is our opinion, and the Rapid has its own page and its own rules.",
        ],
        sources: [S.elkSkegemog],
      },
    ],
    rules: {
      validThrough: "March 31, 2027",
      items: [
        "Elk Lake is a Type E trout lake. Trout and salmon: open all year, 3 fish a day in total. Lures and natural bait are allowed.",
        "Minimum size: 15 in for rainbow trout, brown trout, lake trout, brook trout, splake and Atlantic salmon. 10 in for coho, Chinook and pink salmon.",
        "Muskellunge: 50 in minimum on this lake above the Elk Rapids Dam and on its tributaries. Possession season is the first Saturday in June through March 15. One per angler per license year, and registration is mandatory. Catch and immediate release is allowed all year on waters open to fishing.",
        "Streams that run in or out have their own rules. They are in the digest.",
      ],
      sources: [S.digest2026, S.lakeRegs],
    },
    eating: {
      items: [
        "Lake trout: 2 servings a month under 30 in (mercury, PCBs), 1 a month over 30 in (PCBs).",
        "Northern pike: 2 servings a month under 27 in, 1 a month over 27 in (mercury).",
        "Walleye: 1 serving a month under 24 in, 6 a year over 24 in (mercury).",
        "For any other fish the guide says to use its Lake Michigan advice. That is 1 serving a month for rainbow trout and steelhead (PCBs).",
        "Brown trout, under that same Lake Michigan advice: Limited (PCBs). The state says to avoid them if you are under 15, have health problems such as cancer or diabetes, are pregnant or breastfeeding, or might have children in the next several years. For anyone else it says one or two times a year is usually OK.",
      ],
      sources: [S.eatSafe],
    },
    access: "The DNR's map lists boat launches at Elk Lake, Elk Rapids Village Park and Whitewater Township Park.",
    riverIds: ["rapid-river-kalkaska", "elk-river"],
    lakeIds: ["torch-lake", "lake-bellaire"],
    sources: [S.elkSkegemog, S.caroffino2014, S.fuller2001, S.betterWaters, S.masterAngler, S.stocking, S.digest2026, S.lakeRegs, S.eatSafe, S.launches],
  },
];

const compiled = dnrLakes.lakes as z.input<typeof LakeList>;
const handById = new Map(byHand.map((l) => [l.id, l]));

export const lakes: Lake[] = LakeList.parse([
  ...compiled.map((l) => (handById.has(l.id) ? { ...l, ...handById.get(l.id), basis: "researched" as const } : l)),
  ...byHand.filter((l) => !compiled.some((c) => c.id === l.id)),
]);
export const lakeById = new Map(lakes.map((l) => [l.id, l]));
