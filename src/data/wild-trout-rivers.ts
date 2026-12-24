import type { z } from "zod";
import { COPPERSMITH_RIVERS, DNR_SOURCES } from "./dnr-additions";
import type { River, Source } from "./schema";

/**
 * Trout rivers the state no longer plants, or barely does, which is why
 * `scripts/build-stocked-streams.ts` never saw them. Written by hand in
 * December 2026 from the river-audit skill's list of missing rivers. Each one
 * was a state Blue Ribbon stream, or has wild trout the DNR describes at an
 * access point or in a survey report. No hatch chart was found for any of them.
 */
type Src = z.input<typeof Source>;

const LIB = "https://www2.dnr.state.mi.us/publications/pdfs/DNRFishLibrary";
const TRAIL = "https://www2.dnr.state.mi.us/publications/pdfs/ArcGISOnline/StoryMaps/fish_troutTrails/PDFs";
const status = (n: string, file: string, title: string, year: number): Src => ({ title: `Michigan DNR Status of the Fishery Resource Report ${n}: ${title}`, url: `${LIB}/StatusoftheFisheryResourceReports/${file}.pdf`, year });
const trail = (id: string, title: string): Src => ({ title: `MDNR Trout Trails: ${title}`, url: `${TRAIL}/${id}.pdf` });
const weekly = (date: string, id: string): Src => ({ title: `MDNR weekly fishing report, ${date}`, url: `https://content.govdelivery.com/accounts/MIDNR/bulletins/${id}`, year: Number(date.slice(-4)) });

const bbt = (date: string, path: string): Src => ({ title: `Baldwin Bait and Tackle fishing report, ${date}`, url: `https://fishbaldwin.com/${path}/`, year: Number(date.slice(-4)) });
export const FISH_BALDWIN_COHO: Src[] = [
  bbt("October 21, 2026", "2026/10/21/october-21-2026"),
  bbt("November 19, 2025", "2025/11/19/november-19-2025"),
  bbt("November 3, 2025", "2025/11/03/november-3-2025"),
  bbt("September 14, 2025", "2025/09/14/september-14-2025"),
];
export const SANBORN_CREEK: Src = status("0290", "0290_2016_SanbornCreek", "Sanborn Creek", 2016);

const S = {
  regs: { title: "MDNR: trout stream regulation map layer", url: "https://services3.arcgis.com/Jdnp1TjADvSDxMAX/arcgis/rest/services/DNRFisheriesTroutRegsOPENDATA/FeatureServer/0" },
  waters: { title: "MDNR: Better Fishing Waters", url: "https://www.michigan.gov/dnr/things-to-do/fishing/where/better-fishing-waters" },
  stocking: { title: "Michigan DNR Fish Stocking Database (plants 1979 to present)", url: "https://www.michigandnr.com/fishstock/", year: 2026 },
  blueRibbon: { title: "Trails to Trout: Blue Ribbon trout streams", url: "https://www.trailstotrout.com/resources/blue-ribbon-trout-streams/" },
  troutPlan: { title: "Michigan DNR Fisheries Report 30: management of inland trout in Michigan", url: `${LIB}/FisheriesReports/FR030.pdf` },
  paint: status("0347", "0347_2018_SouthBranchPaintRiver", "South Branch Paint River", 2018),
  paintTrail: trail("TT2015093", "Paint River"),
  paintRivers: { title: "National Wild and Scenic Rivers System: Paint River", url: "https://rivers.gov/river/paint" },
  bruleM189: trail("TT2015014", "Brule River, M-189 bridge"),
  bruleM73: trail("TT2015015", "Brule River, M-73 bridge"),
  bruleIron: { title: "Michigan Research Report 1674: Fish collections in the Brule-Iron River system", url: `${LIB}/ResearchReports/RR1601-RR1700/RR1674.pdf` },
  maple: status("0244", "0244_2014_MapleRiver", "Maple River", 2014),
  mapleWest: status("0467", "0467_2026_West_Branch_Maple_River", "West Branch Maple River", 2026),
  canada: trail("TT2015020", "Canada Creek, M-33 county line access"),
  bear: status("0262", "0262_2014_BearCreek", "Bear Creek, Manistee County", 2014),
  bigMiddle: status("0452", "0452_2025_Middle_Branch_Big_Creek", "Middle Branch Big Creek", 2025),
  hunt: { title: "Michigan DNR Research Report 2101: effects of introducing steelhead on resident brook and brown trout in Hunt Creek", url: `${LIB}/ResearchReports/RR2001-RR2101/RR2101.pdf` },
  baldwinPlants: { title: "Michigan Research Report 1538: Investigations of brown trout in a part of Baldwin River, Lake County", url: `${LIB}/ResearchReports/RR1501-RR1600/RR1538.pdf` },
  sanborn: SANBORN_CREEK,
  bbtOct6: bbt("October 6, 2026", "2026/10/06/october-6-2026"),
  bbtMar23: bbt("March 21, 2023", "2023/03/22/march-21-2023"),
  deqPM: { title: "Michigan DEQ: biological survey of the Lincoln and Pere Marquette river watersheds, 2010", url: "https://www.michigan.gov/documents/deq/wrd-monitoring-report-2010-lincoln-pere-marquette-watershed_606823_7.pdf" },
  rock: trail("TT2016018", "Rock River, Rock River Road bridge"),
  suckerTrail: trail("TT2016020", "Sucker River, Old Seney Road bridge"),
  sucker1975: { title: "Michigan DNR Fisheries Technical Report 75-5: The Sucker River (Trout Streams of Michigan No. 17), William J. Gruhn", url: `${LIB}/TechnicalReports/TR75-5.pdf`, year: 1975 },
  silver: { title: "Michigan DNR Status of the Fishery Resource Report 0169: Silver Creek, Luce County (James R. Waybrant)", url: "https://www.midnr.com/publications/pdfs/DNRFishLibrary/StatusoftheFisheryResourceReports/0169_2010_SilverCreek.pdf", year: 2010 },
  otterTrail: trail("TT2017055", "West Branch Otter River"),
  otter1973: { title: "Michigan DNR Fisheries Technical Report 73-20: The Otter River (Trout Streams of Michigan No. 8), Raymond P. Juetten", url: `${LIB}/TechnicalReports/TR73-20.pdf`, year: 1973 },
  cedar: { title: "MDNR: Cedars for the Cedar, Gladwin County trout benefit from partnership", url: "https://content.govdelivery.com/accounts/MIDNR/bulletins/b9c405", year: 2014 },
  pineTrail: trail("TT2017111", "Upper West Branch Pine River"),
  trails: { title: "MDNR: Trout Trails access points", url: "https://services3.arcgis.com/Jdnp1TjADvSDxMAX/arcgis/rest/services/TroutTrailPointsOpenData/FeatureServer" },
  wkOct28: weekly("October 28, 2026", "430c1d6"),
  wkOct21: weekly("October 21, 2026", "42fea04"),
  wkOct14: weekly("October 14, 2026", "42f1ac7"),
  wkOct7: weekly("October 7, 2026", "42e51ee"),
  wkSep30: weekly("September 30, 2026", "42d38b0"),
} satisfies Record<string, Src>;

const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
/** Last Saturday in April through September 30: the fish are there all year, but the water is closed. */
const OPEN = [4, 5, 6, 7, 8, 9];
const TYPE1 = "Type 1. All tackle allowed, bait included.";
const TYPE4 = "Type 4. All tackle allowed. Brook trout, brown trout and Atlantic salmon may be kept only from the last Saturday in April through September 30.";
const NO_CHART = "No hatch chart covers this river, so the dates here are regional estimates.";
const BLANK = { gauges: [], signatureHatches: [], hatchOverrides: [], absentHatches: [], localShops: [], rulesFrom: "dnr-map" as const };

export const wildTroutRivers: z.input<typeof River>[] = [
  {
    ...BLANK,
    id: "paint-river",
    name: "Paint River",
    system: "Paint",
    region: "upper-peninsula",
    basin: "lake-michigan",
    thermalClass: "mixed",
    offsetDays: 21,
    centroid: { lat: 46.2071, lon: -88.7573 },
    locale: "Iron River and Gibbs City, Iron County",
    character: `The South Branch is the trout water: 42 miles, cold at the top, with wild brook trout throughout and wild browns in the lower river. It is swift, wide and shallow below Cooks Run, where most anglers fish. The main river below the forks warms in summer and holds more smallmouth than trout. ${NO_CHART}`,
    notes: [
      {
        title: "Where to look",
        paragraphs: [
          "The DNR says most anglers fish between Cooks Run and lower Goldmine Road. It points out the Uno Dam stretch, between the upper and lower Goldmine Road crossings, where the remains of a logging dam sit among rock outcrops above a deep hole.",
          "Deep water is what the river lacks. The DNR has added logs to parts of it, but calls much of it still wide and shallow.",
        ],
        sources: [S.paint],
      },
      {
        title: "Wading the South Branch",
        paragraphs: [
          "Dan Coppersmith counts 18 miles of Blue Ribbon water, from the North Branch up to the Forest Highway 149 bridge. There are about a half dozen places to get in, and the wading is generally easy the whole way. He says the lower river holds a steadier level than most U.P. streams and has a good mix of insects. Most of the trout are average, and there are a few very big ones of both kinds.",
          "By the Highway 16 bridge the stream has lost much of its size. It still has trout.",
          "Thunderstorms chased him off the first time without a fish. He went back six years later, on a June 16, to the lower half, with a 7 and a half foot 4 weight. He caught a bunch of trout, and he credits a red Copper John. There was a little red stonefly on the water that may explain it. Then the thunderstorms came back.",
        ],
        sources: [COPPERSMITH_RIVERS.paint, COPPERSMITH_RIVERS.southBranchPaint2],
      },
      {
        title: "The main river",
        paragraphs: [
          "The Paint proper starts where the North and South branches meet and runs 45 miles, mostly through forest. Coppersmith says the top of it is brown trout water, and it turns into warm water with smallmouth, pike and musky. A musky has sometimes been found in the upper part, and trout fishermen worry about how many trout one can eat.",
          "It is wide and usually shallow enough to wade, though a canoe may be better. He saw stoneflies and small minnows on a June 14 and caught nothing. He thinks the trout may have had too much else to eat.",
        ],
        sources: [COPPERSMITH_RIVERS.paintMain],
      },
      {
        title: "Cooks Run",
        paragraphs: [
          "Cooks Run feeds the South Branch, and Coppersmith calls it one of the few spring creeks in the U.P. The six miles from US-2 down to the river were Blue Ribbon water. You can reach it from US-2, Highway 16 and Basswood Road. The DNR says its brook and brown trout are all wild, with brook trout to 12 inches and browns past 20.",
          "The upper part is narrow for a fly rod, and Coppersmith kept hanging his in the trees. The lower part is wider and deeper. Cress bugs, which are sowbugs, crawl on the bottom where you can see them. He says the brook trout are plentiful. On a June 8 he also landed a 16 inch brown there, on a borrowed spinning rod, and let it go.",
        ],
        sources: [COPPERSMITH_RIVERS.cooksRun, DNR_SOURCES.trails],
      },
      {
        title: "The other branches",
        paragraphs: ["The North Branch gets little groundwater and runs warm in summer. Trout there depend on cold tributaries such as 33 Creek and Golden Creek. The main river below the forks is trout water only in the cool months of spring and fall, though the trout in it tend to be larger. The state planted browns there until 1997."],
        sources: [S.paintRivers, S.stocking],
      },
    ],
    sections: [
      { name: "South Branch above Cooks Run, and the North Branch", regulation: "general", notes: TYPE1 },
      { name: "South Branch, Cooks Run to the North Branch", regulation: "general", openAllYear: true, notes: "Type 2, with a 7 in minimum for brook trout and 12 in for browns. From October 1 to the last Saturday in April it is artificial flies only, and trout must be released. Children under 12 may keep one of 8 to 12 in." },
      { name: "Cooks Run above Forest Highway 16", regulation: "general", notes: TYPE1 },
      { name: "Cooks Run, Forest Highway 16 to the South Branch", regulation: "general", openAllYear: true, notes: "Type 2, with a 7 in minimum for brook trout and 12 in for browns. From October 1 to the last Saturday in April it is artificial flies only, and trout must be released. Children under 12 may keep one of 8 to 12 in." },
      { name: "Main river below the forks", regulation: "general", openAllYear: true, notes: "Type 1 for a short reach at the forks, then not classified as trout water, and open all year." },
    ],
    species: [
      { speciesId: "brook-trout", months: ALL, origin: "wild", confidence: "A", notes: "Throughout the South Branch, reaching about 12 inches. The state last planted them there in 1985." },
      { speciesId: "brown-trout", months: ALL, origin: "wild", confidence: "A", notes: "South Branch below Basswood, and often over 20 inches, per the DNR. A 2017 survey found fewer than in 2011 at one of its two stations." },
    ],
    sources: [S.paint, S.paintTrail, S.paintRivers, S.stocking, S.regs, S.waters, S.blueRibbon, DNR_SOURCES.trails, COPPERSMITH_RIVERS.paint, COPPERSMITH_RIVERS.southBranchPaint2, COPPERSMITH_RIVERS.paintMain, COPPERSMITH_RIVERS.cooksRun],
  },
  {
    ...BLANK,
    id: "brule-river",
    name: "Brule River (Iron County)",
    system: "Brule",
    region: "upper-peninsula",
    basin: "lake-michigan",
    thermalClass: "mixed",
    offsetDays: 21,
    centroid: { lat: 46.0046, lon: -88.6126 },
    locale: "Iron River, Iron County, on the Wisconsin line",
    character: `The Brule is the state line between Iron County and Wisconsin, and a trout river from Brule Lake down to about US-2. The DNR says most of its trout are wild, with brook trout to 14 to 18 inches and browns to 20 to 24. It is shallow enough to wade and gentle enough to float. This is not Wisconsin's Bois Brule, which runs to Lake Superior. ${NO_CHART}`,
    notes: [
      {
        title: "Floating it",
        paragraphs: ["The DNR gives 15 miles from the M-73 bridge to M-189, and another 8 from M-189 to Scott Lake. Expect to drag over rocks in low water. Trees have been dropped into both stretches as cover for adult trout."],
        sources: [S.bruleM73, S.bruleM189],
      },
      {
        title: "A 19 inch brown",
        paragraphs: [
          "Dan Coppersmith had a slow spring morning here, and then he hooked a 19 inch brown near the bank. He had two flies on. The fish ate the soft hackle and left the Woolly Bugger alone. It ran, it wrapped the line around him and swam between his legs, and he landed it anyway and put it back where he caught it.",
        ],
        sources: [COPPERSMITH_RIVERS.brule],
      },
    ],
    sections: [
      { name: "Brule Lake to US-2", regulation: "general", notes: "Type 1 water under the Michigan-Wisconsin boundary rules, open for trout from the last Saturday in April through September 30. Check the boundary-water pages of the current Michigan digest before you keep a fish." },
      { name: "Below US-2", regulation: "general", openAllYear: true, notes: "Mostly warmwater fish. Boundary rules apply, and some reaches are open for trout all year." },
    ],
    species: [
      { speciesId: "brook-trout", months: OPEN, origin: "wild", confidence: "B", notes: "To 14 to 18 inches, per the DNR, and mostly wild. The state planted them in 1979 and 2000. Months are the open season." },
      { speciesId: "brown-trout", months: OPEN, origin: "wild", confidence: "B", notes: "To 20 to 24 inches, per the DNR, and mostly wild. Months are the open season." },
    ],
    sources: [S.bruleM73, S.bruleM189, S.bruleIron, S.stocking, S.regs, S.waters, S.blueRibbon, COPPERSMITH_RIVERS.brule],
  },
  {
    ...BLANK,
    id: "iron-river",
    name: "Iron River (Iron County)",
    system: "Iron",
    region: "upper-peninsula",
    basin: "lake-michigan",
    thermalClass: "mixed",
    offsetDays: 21,
    centroid: { lat: 46.11, lon: -88.68 },
    locale: "Iron River, Iron County",
    character: `The Brule's largest tributary, and a brook trout stream above the town of Iron River. The 12 and a half miles from Raft Lake to town were once on the state's Blue Ribbon list, and the DNR still recommends the river for brook trout. We found no recent survey of it. ${NO_CHART}`,
    notes: [
      {
        title: "Mine water below town",
        paragraphs: ["Iron mines around the town pumped acid water into the lower river. In the 1960s the state called the Iron an excellent brook trout stream above that point, and reported mostly mediocre trout fishing in the Brule below its mouth. We found no recent DNR account of the trout in the lower river."],
        sources: [S.bruleIron],
      },
      {
        title: "Fishing it",
        paragraphs: [
          "Dan Coppersmith calls it a very good brook trout stream. Bridge crossings are common and get you to much of it. Fish both above and below any beaver dam. Leave the South Branch alone, because it has little water and few fish.",
          "Below town, he says, the brook trout are fewer and larger, and a few brown trout turn up near the Brule. He fished on a windy May 23, left the fly rod behind, and caught brook trout on a spinning rod with a #14 Henryville Special.",
        ],
        sources: [COPPERSMITH_RIVERS.iron],
      },
    ],
    sections: [{ name: "Iron River and its North Branch", regulation: "general", notes: TYPE1 }],
    species: [
      { speciesId: "brook-trout", months: OPEN, origin: "wild", confidence: "B", notes: "On the DNR's recommended list, and the main trout in its 1960s collections. We found no state plants since 1979. Months are the open season." },
      { speciesId: "brown-trout", months: OPEN, origin: "unknown", confidence: "C", notes: "A few near the Brule, per Dan Coppersmith. Months are the open season." },
    ],
    sources: [S.bruleIron, S.stocking, S.regs, S.waters, S.blueRibbon, COPPERSMITH_RIVERS.iron],
  },
  {
    ...BLANK,
    id: "fence-river",
    name: "Fence River",
    system: "Fence",
    region: "upper-peninsula",
    basin: "lake-michigan",
    thermalClass: "mixed",
    offsetDays: 21,
    centroid: { lat: 46.2917, lon: -88.167 },
    locale: "North of Crystal Falls, Iron County",
    character: `A remote brook trout river in the Michigamme drainage, formed by an East and a West Branch. Twelve miles below the East Branch were once on the state's Blue Ribbon list. The DNR's own note on it is "early season," and it also lists pike, walleye and smallmouth, so expect the lower river to warm. We found no survey report on it. ${NO_CHART}`,
    notes: [
      {
        title: "Getting in, and where they are",
        paragraphs: [
          "Dan Coppersmith says there are many big brook trout between the forks and the Michigamme Reservoir. It is wild, remote country with a few long dirt roads, and some of them may want four-wheel drive. All of them want more signs. Bring your maps.",
          "The trout tend to hold in the rapids and just below them. When you come to a long slow stretch, he says to walk past it to the next rapids. Creek chubs live there too, and now and then a smallmouth.",
          "He and a partner fished it on a September 23. They put one brook trout at 16 inches, bigger than either had ever caught, and he says there are larger ones.",
        ],
        sources: [COPPERSMITH_RIVERS.fence],
      },
    ],
    sections: [
      { name: "Upper river, the East Branch and the lower West Branch", regulation: "general", notes: TYPE1 },
      { name: "Lowest reach of the main river, and the upper West Branch", regulation: "general", openAllYear: true, notes: "Not classified as trout water, and open all year." },
    ],
    species: [{ speciesId: "brook-trout", months: ALL, peakMonths: [4, 5, 6], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for the main river and the West Branch, marked \"early season.\" The peak months are our reading of that. The last state plant we found was in 1979. Dan Coppersmith also found them in late September, some of them big." }],
    sources: [{ title: "MDNR: Fishing waters, Northern Lake Michigan Management Unit", url: "https://www.michigan.gov/-/media/Project/Websites/dnr/Documents/Fisheries/Mgt/FishingWatersNLMMU.pdf" }, S.waters, S.stocking, S.regs, S.blueRibbon, COPPERSMITH_RIVERS.fence],
  },
  {
    ...BLANK,
    id: "maple-river",
    name: "Maple River (Emmet County)",
    system: "Maple",
    region: "northwest-lp",
    basin: "lake-huron",
    thermalClass: "groundwater",
    offsetDays: 10,
    centroid: { lat: 45.529, lon: -84.7753 },
    locale: "Pellston, Emmet County",
    character: `Two rivers in one. The West Branch is a cold, wild brook trout stream near Pellston. The main river below the forks is brown trout water that runs about seven miles to Burt Lake, with big browns and rainbows coming up from the lake. The dam between them came out in 2018, and the water below it has run colder since. ${NO_CHART}`,
    story: {
      title: "The grayling eggs of 2025",
      paragraphs: [
        "Arctic grayling had been gone from the Lower Peninsula for more than a century when the Little Traverse Bay Bands of Odawa Indians put about 171,000 viable grayling eggs into the West Branch in 2025.",
        "Earlier efforts released young fish. This time the eggs hatch in floating incubators in the stream itself. The state raised the parent fish, and the tribe tends the incubators, as part of a partnership of almost 50 groups.",
        "Follow-up surveys will show whether it worked. If you catch a fish with a tall, sail-like fin, let it go and tell the DNR.",
      ],
      sources: [S.mapleWest],
    },
    notes: [
      {
        title: "After the dam",
        paragraphs: [
          "The dam that made Lake Kathleen could warm the river below it by more than 5 F in July. By 2020, two reaches the DNR had called marginal for trout in 2010 rated as cold.",
          "Taking it out also let browns and rainbows into the West Branch. In August 2025 one West Branch station held an estimated 113 brook trout, 179 browns and 187 rainbows per acre. The same station had held 683 to 2,225 brook trout per acre in surveys from 2002 to 2019. High water cut the 2025 survey short, so treat its numbers with care.",
        ],
        sources: [S.maple, S.mapleWest],
      },
    ],
    sections: [
      { name: "West Branch and lower East Branch", regulation: "general", notes: TYPE1 },
      { name: "Main river, below the old dam to Burt Lake", regulation: "general", openAllYear: true, notes: TYPE4 },
    ],
    inlandLakeRun: true,
    species: [
      { speciesId: "brook-trout", months: ALL, origin: "wild", confidence: "A", notes: "Mostly the West Branch, where the state stopped planting them in 1966. The season there is closed from October to late April." },
      { speciesId: "brown-trout", months: ALL, origin: "wild", confidence: "A", notes: "The main trout of the lower river, joined by lake-run browns from Burt Lake. A 2025 survey of the West Branch turned up browns to 22 inches." },
      { speciesId: "rainbow-trout", months: ALL, origin: "wild", confidence: "B", notes: "Young fish to 8 inches in the 2025 West Branch survey. Some are likely the offspring of lake-run fish." },
      { speciesId: "steelhead", months: [3, 4, 5], origin: "wild", confidence: "C", notes: "Lake-run rainbows from Burt Lake, not Great Lakes fish. The months are our estimate from the usual spring run." },
    ],
    sources: [S.maple, S.mapleWest, S.regs, S.waters, S.blueRibbon],
  },
  {
    ...BLANK,
    id: "canada-creek",
    name: "Canada Creek",
    system: "Black (LP)",
    region: "northeast-lp",
    basin: "lake-huron",
    thermalClass: "mixed",
    offsetDays: 10,
    centroid: { lat: 45.1987, lon: -84.2021 },
    locale: "Atlanta and Onaway, Montmorency and Presque Isle Counties",
    character: `A brook-trout-only tributary of the Black River, known locally as "the Canada." It turns into good trout water around Montague Creek, inside the private Canada Creek Ranch, so public fishing starts downstream near M-33. The DNR says you can fly fish all of it. Brook trout from the lower Black may move in to escape summer heat. ${NO_CHART}`,
    notes: [{
      title: "Getting in",
      paragraphs: ["The DNR's M-33 access is near the Montmorency and Presque Isle county line. The turn has an electric substation with a No Trespassing sign, but the two-track past it is public and ends at a parking area with stairs to the creek. Stay off private land if you fish upstream."],
      sources: [S.canada],
    }],
    sections: [{ name: "Canada Creek", regulation: "general", notes: TYPE1 }],
    species: [{ speciesId: "brook-trout", months: OPEN, origin: "wild", confidence: "B", notes: "Mostly under 10 inches near M-33, with a larger one now and then. We found no state plants since 1979. Private groups planted rainbows and browns from 2008 to 2013, but the DNR calls this a brook-trout-only stream. Months are the open season." }],
    sources: [S.canada, S.trails, S.stocking, S.regs, S.waters, S.blueRibbon],
  },
  {
    ...BLANK,
    id: "bear-creek-manistee",
    name: "Bear Creek (Manistee County)",
    system: "Manistee",
    region: "northwest-lp",
    basin: "lake-michigan",
    thermalClass: "mixed",
    offsetDays: 0,
    centroid: { lat: 44.3386, lon: -86.0391 },
    locale: "Brethren and Copemish, Manistee County",
    character: `A 27-mile tributary of the Manistee below Tippy Dam, with five kinds of trout and salmon that all sustain themselves. The DNR calls it extremely popular for salmon in fall and steelhead in spring. Resident brook and brown trout are better in the upper creek. It rises fast and muddies after rain. ${NO_CHART}`,
    notes: [
      {
        title: "Salmon nobody plants",
        paragraphs: ["The state put 394,760 coho into the Bear Creek watershed in 1966 and nearly 750,000 more in 1967, then never again. They have spawned here on their own ever since. Chinook were never planted in the creek at all. They strayed in from the Manistee and stayed."],
        sources: [S.bear],
      },
      {
        title: "Public water is scarce",
        paragraphs: ["The best salmon and steelhead water, from 13 Mile Road to Coates Highway, is mostly private. The DNR names two places to get on it: a 20-acre state parcel on Nine Mile Road, and the Spirit of the Woods Conservation Club, which lets the public park and fish. Access is good on state forest upstream and on national forest along the lowest six and a half miles, a National Scenic River."],
        sources: [S.bear],
      },
    ],
    sections: [
      { name: "Above 13 Mile Road, and the tributaries", regulation: "general", notes: TYPE1 },
      { name: "13 Mile Road to the Manistee River", regulation: "hook-rules", openAllYear: true, notes: "Type 3, with a 15 in minimum for brook trout and browns and a limit of one rainbow. Bait is legal. From August 1 to November 15, limits on hook size apply." },
    ],
    species: [
      { speciesId: "brown-trout", months: ALL, origin: "wild", confidence: "A", notes: "Self-sustaining. Fish of 2 to 19 inches turned up in the DNR's 2014 survey, but at lower numbers than in the Little Manistee or Pere Marquette." },
      { speciesId: "brook-trout", months: ALL, origin: "wild", confidence: "A", notes: "The upper creek. They are abundant at Leffew Road and rare near Spirit of the Woods. The season above 13 Mile Road is closed from October to late April." },
      { speciesId: "steelhead", months: [3, 4, 5], origin: "wild", confidence: "B", notes: "Self-sustaining and best known in spring, per the DNR. The months are our estimate from that; we found no report on fall or winter fish in the creek." },
      { speciesId: "chinook", months: [9, 10], origin: "wild", confidence: "B", notes: "Self-sustaining. Adults were in the creek during the DNR's survey in mid-September 2014. October is our estimate from the fall run." },
      { speciesId: "coho", months: [9, 10], origin: "wild", confidence: "B", notes: "Self-sustaining since the 1966 and 1967 plants. Adults were in the creek in mid-September 2014. October is our estimate from the fall run." },
    ],
    sources: [S.bear, S.regs, S.waters, S.blueRibbon],
  },
  {
    ...BLANK,
    id: "big-creek-crawford",
    name: "Big Creek (Crawford County)",
    system: "Au Sable",
    region: "northeast-lp",
    basin: "lake-huron",
    thermalClass: "groundwater",
    offsetDays: 0,
    centroid: { lat: 44.7718, lon: -84.39 },
    locale: "Lovells, Crawford County",
    character: `Three small branches in the state forest east of Lovells that join just before the North Branch Au Sable. All three hold wild brook and brown trout, and parts of the East and West branches were on the state's Blue Ribbon list. Another Big Creek joins the main Au Sable near Luzerne; this is the northern one. ${NO_CHART}`,
    notes: [{
      title: "Fish the Middle Branch below the dam",
      paragraphs: [
        "In July 2024 the DNR found no trout at a Middle Branch station above the Big Creek Impoundment. Below the dam it found brook trout to 10 inches and browns to 14, with several ages of each.",
        "The state forest is open to walk in, but there are few marked access points, and the banks are brushy and wet.",
      ],
      sources: [S.bigMiddle],
    }],
    sections: [{ name: "East, Middle and West branches", regulation: "general", notes: `${TYPE1} The impoundment on the Middle Branch has its own rules.` }],
    species: [
      { speciesId: "brook-trout", months: OPEN, origin: "wild", confidence: "A", notes: "In all three branches, per the DNR. The 2024 survey below the dam had fish from 2.5 to 10.1 inches. Months are the open season." },
      { speciesId: "brown-trout", months: OPEN, origin: "wild", confidence: "A", notes: "In all three branches, per the DNR. The 2024 survey below the dam had fish from 2.9 to 14.1 inches. Months are the open season." },
    ],
    sources: [S.bigMiddle, S.regs, S.waters, S.blueRibbon],
  },
  {
    ...BLANK,
    id: "big-creek-oscoda",
    name: "Big Creek (Oscoda County)",
    system: "Au Sable",
    region: "northeast-lp",
    basin: "lake-huron",
    thermalClass: "groundwater",
    offsetDays: 0,
    centroid: { lat: 44.6386, lon: -84.2628 },
    locale: "Luzerne, Oscoda County",
    character: `A West and an East Branch that meet near Luzerne and run a few miles north to the main Au Sable. The DNR recommends the creek and both branches for brook and brown trout, and all three were on the state's Blue Ribbon list. Another Big Creek joins the North Branch near Lovells; this is the southern one. ${NO_CHART}`,
    sections: [{ name: "Big Creek and its East and West branches", regulation: "general", notes: TYPE1 }],
    species: [
      { speciesId: "brook-trout", months: OPEN, origin: "wild", confidence: "B", notes: "On the DNR's recommended list for the creek and both branches, and we found no state plants since 1979. Months are the open season." },
      { speciesId: "brown-trout", months: OPEN, origin: "wild", confidence: "B", notes: "On the DNR's recommended list for the creek and both branches, and we found no state plants since 1979. Months are the open season." },
    ],
    sources: [S.waters, S.stocking, S.regs, S.blueRibbon],
  },
  {
    ...BLANK,
    id: "gilchrist-creek",
    name: "Gilchrist Creek",
    system: "Thunder Bay",
    region: "northeast-lp",
    basin: "lake-huron",
    thermalClass: "groundwater",
    offsetDays: 10,
    centroid: { lat: 44.9106, lon: -84.0455 },
    locale: "Hillman, Montmorency County",
    character: `A cold, steady brown trout creek that feeds the upper Thunder Bay River. The reach the state studied averages 26 feet wide, and its water averaged about 61 F in July from 1995 to 2008. The lower eight miles were on the state's Blue Ribbon list. ${NO_CHART}`,
    story: {
      title: "The creek behind the hatchery browns",
      paragraphs: [
        "In the 1990s the state took wild brown trout from Gilchrist Creek to start a hatchery line. The Gilchrist Creek strain is still one of the browns Michigan raises, so a stocked brown in another river may trace back to this one.",
      ],
      sources: [S.troutPlan],
    },
    sections: [{ name: "Gilchrist Creek", regulation: "general", notes: TYPE1 }],
    species: [
      { speciesId: "brown-trout", months: OPEN, origin: "wild", confidence: "A", notes: "The main fish, and wild. The DNR counted them every year from 1995 to 2008. Months are the open season." },
      { speciesId: "brook-trout", months: OPEN, origin: "wild", confidence: "C", notes: "Present, and few in the reach the DNR studied. Months are the open season." },
    ],
    sources: [S.hunt, S.troutPlan, S.regs, S.waters, S.blueRibbon],
  },
  {
    ...BLANK,
    id: "hunt-creek",
    name: "Hunt Creek",
    system: "Thunder Bay",
    region: "northeast-lp",
    basin: "lake-huron",
    thermalClass: "groundwater",
    offsetDays: 10,
    centroid: { lat: 44.915, lon: -84.0837 },
    locale: "Lewiston and Hillman, Montmorency County",
    character: `One of the most studied trout streams in Michigan, because the state ran a research station on it. Wild browns dominate the lower creek, and the stream averages 22 feet wide where the DNR measured it. Its water averaged about 61 F in July from 1995 to 2008. The headwater research reach is closed to fishing. ${NO_CHART}`,
    story: {
      title: "What the closed water taught",
      paragraphs: [
        "From 1949 to 1965 anglers could fish the research reach and keep brook trout over 7 inches. From 1966 to 1992 nobody could fish it. The state found no difference in the number of young trout between the two periods.",
        "Then came steelhead. Each spring from 1998 to 2003 the DNR released 80 pairs into a lower reach that lake-run fish cannot get to. Browns a year old and up fell to about half their former number while young steelhead shared the water. The brook trout showed no change.",
      ],
      sources: [S.troutPlan, S.hunt],
    },
    sections: [{ name: "Below the research area to the Thunder Bay River", regulation: "general", notes: `${TYPE1} The research area upstream is closed to all fishing.` }],
    species: [
      { speciesId: "brown-trout", months: OPEN, origin: "wild", confidence: "A", notes: "The main fish of the lower creek, and wild. Months are the open season." },
      { speciesId: "brook-trout", months: OPEN, origin: "wild", confidence: "B", notes: "Only about 1% of the trout in the lower reach the DNR studied. Months are the open season." },
    ],
    sources: [S.hunt, S.troutPlan, S.regs, S.waters, S.blueRibbon],
  },
  {
    ...BLANK,
    id: "baldwin-river",
    name: "Baldwin River",
    system: "Pere Marquette",
    region: "northwest-lp",
    basin: "lake-michigan",
    thermalClass: "groundwater",
    offsetDays: -8,
    centroid: { lat: 43.9308, lon: -85.7987 },
    locale: "Baldwin, Lake County",
    character: `The Pere Marquette tributary where brown trout got their start in American public water, in 1884. It is still wild brown trout water, and steelhead and coho use it to reach their spawning streams. Twelve miles below 24th Street were on the state's Blue Ribbon list. The season is closed for most of the salmon and steelhead runs. ${NO_CHART}`,
    story: {
      title: "April 11, 1884",
      paragraphs: [
        "On that day a batch of brown trout fry, hatched from German eggs, went into the Baldwin River. The DNR calls it the first time brown trout were stocked in a public water in North America.",
        "Accounts differ on how many fish there were, and on whether some went into nearby creeks as well.",
      ],
      sources: [S.troutPlan],
    },
    notes: [{
      title: "Planted browns did not catch on",
      paragraphs: ["Local anglers in the 1950s thought hatchery browns might do better here than elsewhere, so the state tested it. Of 1,481 fingerlings released near Baldwin in October 1953, a crew working the site the next August caught 23, along with 245 wild browns."],
      sources: [S.baldwinPlants],
    },
    {
      title: "What about kings?",
      paragraphs: [
        "Chinook are not in the table because no source we found names one in the Baldwin. They are likely. The DNR thinks they spawn in Sanborn Creek, which fish can reach only through the Baldwin, though its 2015 survey caught none. In October 2026 the fly shop in town reported kings spawning throughout the Pere Marquette system.",
        "Fishing for them is another matter. The Baldwin closes on September 30, and stays closed until the last Saturday in April. The fall runs are fished on the Pere Marquette below M-37.",
      ],
      sources: [S.sanborn, S.bbtOct6, S.bbtMar23, S.regs],
    }],
    sections: [{ name: "Baldwin River", regulation: "general", notes: TYPE1 }],
    species: [
      { speciesId: "brown-trout", months: OPEN, origin: "wild", confidence: "B", notes: "The fish the DNR recommends the river for. Months are the open season." },
      { speciesId: "steelhead", months: [4, 5], origin: "wild", confidence: "C", notes: "Young rainbows the DNR takes for steelhead turned up in 2015 in Sanborn Creek, which adults can reach only through the Baldwin. The months are the end of the usual spring run, once the season opens." },
      { speciesId: "coho", months: [9], origin: "wild", confidence: "C", notes: "Young coho were in Sanborn Creek in 2015, so adults pass through the Baldwin. The season closes on September 30, before most of the run." },
    ],
    absentEggs: ["coho-eggs"],
    sources: [S.troutPlan, S.baldwinPlants, S.sanborn, S.deqPM, S.regs, S.waters, S.blueRibbon],
  },
  {
    ...BLANK,
    id: "rock-river",
    name: "Rock River (Alger County)",
    system: "Rock",
    region: "upper-peninsula",
    basin: "lake-superior",
    thermalClass: "mixed",
    offsetDays: 21,
    centroid: { lat: 46.3992, lon: -86.8957 },
    locale: "Chatham, Alger County",
    character: `A sandy, wood-choked brook trout stream in the national forest west of Munising. The DNR calls its brook trout entirely wild, with good reproduction and excellent growth. Tag alders crowd the banks, so fly casting is tight, and the deeper holes are a walk from the road. ${NO_CHART}`,
    sections: [
      { name: "Upper river", regulation: "general", notes: TYPE1 },
      { name: "Lowest reach to Lake Superior", regulation: "general", openAllYear: true, notes: TYPE4 },
    ],
    species: [
      { speciesId: "brook-trout", months: ALL, origin: "wild", confidence: "A", notes: "Mostly 7 to 10 inches, and up to 15. The season is closed from October to late April." },
      { speciesId: "steelhead", months: [4, 5], origin: "unknown", confidence: "B", notes: "Caught now and then in spring, per the DNR. The months are our estimate from that." },
      { speciesId: "coho", months: [9, 10], peakMonths: [10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river, with no months given. Run months are estimated from nearby rivers." },
    ],
    sources: [S.rock, S.waters, S.regs],
  },
  {
    ...BLANK,
    id: "sucker-river",
    name: "Sucker River (Alger County)",
    system: "Sucker",
    region: "upper-peninsula",
    basin: "lake-superior",
    thermalClass: "runoff",
    offsetDays: 21,
    centroid: { lat: 46.6, lon: -85.9276 },
    locale: "Grand Marais, Alger County",
    character: `A wild brook trout river that reaches Lake Superior at Grand Marais. It grows from an alder-lined creek to about 30 feet of gravel and log jams by the time it nears the lake. Coho and rainbows gather off the mouth in fall. The DNR suggests September. ${NO_CHART}`,
    story: {
      title: "The river that was moved",
      paragraphs: [
        "The Sucker used to enter Lake Superior 11 miles east of Grand Marais. Loggers had to push their timber through a marsh and then raft it back along the open lake.",
        "In the 1870s they dug a cut, blocked the old channel with sand and riprap, and sent the river west instead. It carved a new bed along a ridge until it met Grand Marais Creek, and followed that to the bay. The Blind Sucker River still marks the old way out.",
      ],
      sources: [S.sucker1975],
    },
    notes: [{
      title: "Wading and access",
      paragraphs: ["You can wade the river, but the DNR says not to float it. At the Old Seney Road bridge the land downstream is private, so fish upstream, where there are also more deep holes. The West Branch has brook trout too, behind dense alders."],
      sources: [S.suckerTrail, S.sucker1975],
    }],
    sections: [
      { name: "Upper river and the West Branch", regulation: "general", notes: TYPE1 },
      { name: "Lower river to Lake Superior", regulation: "general", openAllYear: true, notes: TYPE4 },
    ],
    species: [
      { speciesId: "brook-trout", months: ALL, origin: "wild", confidence: "B", notes: "Mostly 7 to 10 inches, and up to about 15. The state last planted them in 2009. The season is closed from October to late April." },
      { speciesId: "steelhead", months: [4, 5, 10], origin: "unknown", confidence: "B", notes: "A good spring run in 1975, per the state. The state planted rainbows until 2001, and in October 2026 the DNR reported rainbow trout at the river mouth. April and May are our estimate from \"spring.\"" },
      { speciesId: "coho", months: [9, 10], peakMonths: [10], origin: "wild", confidence: "B", notes: "Caught at the mouth from late September through October 2026. A 1975 report found young coho in the river, and the state last planted them in 1984." },
    ],
    sources: [S.suckerTrail, S.sucker1975, S.stocking, S.waters, S.wkOct28, S.wkOct21, S.wkOct14, S.wkOct7, S.wkSep30, S.regs],
  },
  {
    ...BLANK,
    id: "otter-river",
    name: "Otter River",
    system: "Sturgeon (UP)",
    region: "upper-peninsula",
    basin: "lake-superior",
    thermalClass: "runoff",
    offsetDays: 21,
    centroid: { lat: 46.8182, lon: -88.7127 },
    locale: "Tapiola and Pelkie, Houghton and Baraga Counties",
    character: `The last river in Michigan with native grayling, and now a brook trout and steelhead river. The West Branch is about 20 feet wide and knee deep, and the DNR calls it ideal for fly fishing. The main river is slower, sandier and open all year. It clouds up and runs hard after rain. ${NO_CHART}`,
    story: {
      title: "The last grayling",
      paragraphs: [
        "Grayling were still fairly common in the Otter in 1925. That year the state netted 130 to raise in a hatchery, and it failed. By 1929 they were scarce, and by 1935 they were gone. Log drives had filled the pools with sand, and people had taken many of the fish with dynamite.",
        "Walter Erickson, who lived his whole life in the valley, caught his last one from the North Branch in 1934. He caught the same 11-inch fish several times that summer before he kept it. He said grayling \"sort of floated up to a fly, delicately dimpled the water in taking the fly.\" Two favorite patterns here were the McGinty and a gray hackle with a red body.",
      ],
      sources: [S.otter1973],
    },
    notes: [
      {
        title: "Wading the West Branch",
        paragraphs: [
          "Dan Coppersmith started near Pike Lake Road. There is room to cast there, but not many holes deep enough to hold fish. He liked it better downstream at Donken-Tapiola Road, where there are plenty of holes and pools. He says it is as easy a stream to wade as you will find.",
          "On a June 9 he caught several rainbows on a Woolly Bugger. Then he found deep water with shade and wood in it, and he cast to it several times with a Woolly Bugger behind a spinner. A brown came out and took it, went under a log, and broke him off. He guessed it at 15 inches. The West Branch is not known for browns.",
        ],
        sources: [COPPERSMITH_RIVERS.westBranchOtter],
      },
      {
        title: "The North Branch",
        paragraphs: [
          "Coppersmith calls the North Branch pristine, and good for brook trout, some wild and some planted. The bottom is mostly gravel with some sand and a lot of riffles. On a September 15 he took a brook trout on a little wet fly. Steelhead and brown trout come up from Lake Superior to spawn, so you may hook a small one of either.",
        ],
        sources: [COPPERSMITH_RIVERS.northBranchOtter],
      },
    ],
    sections: [
      { name: "North and West branches", regulation: "general", notes: TYPE1 },
      { name: "Main river to Otter Lake", regulation: "general", openAllYear: true, notes: "Type 3 (open all year; brook/brown 15 in, others 10 in)." },
    ],
    species: [
      { speciesId: "brook-trout", months: OPEN, origin: "mixed", confidence: "A", notes: "Wild fish in the North and West branches, with tribal plants through 2025 and state plants until 2010. Months are the open season on the branches." },
      { speciesId: "steelhead", months: [4, 5, 10, 11], origin: "unknown", confidence: "C", notes: "The state described fine spring and fall runs in 1973. We found no recent count. The months are our estimate from that." },
      { speciesId: "brown-trout", months: OPEN, origin: "unknown", confidence: "C", notes: "A small population in the North Branch in 1973. Dan Coppersmith hooked one of about 15 inches in the West Branch more recently, and says that branch is not known for them. Months are the open season." },
      { speciesId: "rainbow-trout", months: OPEN, origin: "unknown", confidence: "C", notes: "Dan Coppersmith caught several in the West Branch in June. They may be young steelhead. Months are the open season." },
    ],
    sources: [S.otter1973, S.otterTrail, S.stocking, S.regs, COPPERSMITH_RIVERS.westBranchOtter, COPPERSMITH_RIVERS.northBranchOtter],
  },
  {
    ...BLANK,
    id: "cedar-river-gladwin",
    name: "Cedar River (Clare and Gladwin Counties)",
    system: "Cedar (Gladwin County)",
    region: "southeast-lp",
    basin: "lake-huron",
    thermalClass: "mixed",
    offsetDays: -8,
    centroid: { lat: 44.0419, lon: -84.6209 },
    locale: "North of Gladwin, Clare and Gladwin Counties",
    character: `The DNR calls the Cedar one of the best trout streams in the Saginaw River watershed. The trout water is short: about three and a half miles near the county line were on the state's Blue Ribbon list, fed by a West and a Middle Branch. Below that the river leaves the state's trout classification. ${NO_CHART}`,
    notes: [{
      title: "Cedars for the Cedar",
      paragraphs: ["Beaver flooding killed many of the trees that shaded the river, and the water warmed. In 2014, 75 Gladwin High School botany students, the DNR, the Leon P. Martuch Chapter of Trout Unlimited and the Little Forks Conservancy planted 100 white cedars at two public sites to bring the shade back."],
      sources: [S.cedar],
    }],
    sections: [
      { name: "Upper river, with the West and Middle branches", regulation: "general", notes: TYPE1 },
      { name: "Below the North Branch", regulation: "general", openAllYear: true, notes: "Not classified as trout water, and open all year." },
    ],
    species: [{ speciesId: "brown-trout", months: ALL, origin: "wild", confidence: "B", notes: "On the DNR's recommended list for Clare County. The state last planted them in 1981. The trout water is closed from October to late April." }],
    sources: [S.cedar, S.stocking, S.regs, S.waters, S.blueRibbon],
  },
  {
    ...BLANK,
    id: "pine-river-chippewa",
    name: "Pine River (Chippewa County)",
    system: "Pine (UP)",
    region: "upper-peninsula",
    basin: "lake-huron",
    thermalClass: "runoff",
    offsetDays: 18,
    centroid: { lat: 46.2291, lon: -84.8742 },
    locale: "Raco and Rudyard, Chippewa County",
    character: `A wild brook trout river in the national forest south of Raco that grows into a steelhead and salmon river on its way to Lake Huron. The upper water is 15 to 20 feet wide and 2 to 4 feet deep, full of logs and overhanging brush. Walleye and perch take over near the mouth. ${NO_CHART}`,
    notes: [
      {
        title: "Getting to it",
        paragraphs: [
          "The upper river is hard to fish. Dan Coppersmith tried it on a May 17, in a late spring, and found steelhead still there, too big for the rod he had. Then the brush closed in and the trail quit. His second spot was no better. He drove farther downstream, found room to cast, and lost a nice brook trout.",
          "The forest roads out here are deep sand. He says not to try them without four wheel drive.",
        ],
        sources: [COPPERSMITH_RIVERS.pineChippewa],
      },
      {
        title: "The North Branch",
        paragraphs: [
          "The DNR calls it the North Pine. It is brook trout water in the Hiawatha National Forest, so you can park along a forest road and walk through the woods to it. Coppersmith says the North Branch has a lot of branches in it, and they come from all directions, not just north.",
          "He carried a 6 and a half foot 3 weight spin-fly rod and used it as a spinning rod, because the brush made that easier to cast. He still snagged a lot and lost some flies. Most of it is too deep to wade. That was a May 21, and nothing bit.",
        ],
        sources: [COPPERSMITH_RIVERS.northPine],
      },
    ],
    sections: [
      { name: "Upper river and the North Pine", regulation: "general", notes: TYPE1 },
      { name: "Lower river to Lake Huron", regulation: "general", openAllYear: true, notes: TYPE4 },
    ],
    species: [
      { speciesId: "brook-trout", months: ALL, origin: "wild", confidence: "B", notes: "Wild in the upper river, per the DNR. State plants ended in 1989. The season is closed from October to late April." },
      { speciesId: "brown-trout", months: ALL, origin: "unknown", confidence: "C", notes: "On the DNR's recommended list for this river. We found nothing on where they hold." },
      { speciesId: "steelhead", months: [4, 5], origin: "wild", confidence: "B", notes: "Adults and young fish in the upper river, per the DNR. The months are our estimate from the spring run on nearby rivers." },
      { speciesId: "chinook", months: [9, 10], origin: "unknown", confidence: "C", notes: "On the DNR's recommended list. Run months are estimated from nearby rivers." },
    ],
    sources: [S.pineTrail, COPPERSMITH_RIVERS.pineChippewa, COPPERSMITH_RIVERS.northPine, S.trails, S.stocking, S.regs, S.waters],
  },
  {
    ...BLANK,
    id: "silver-creek-luce",
    name: "Silver Creek (Luce County)",
    system: "Tahquamenon",
    region: "upper-peninsula",
    basin: "lake-superior",
    thermalClass: "groundwater",
    offsetDays: 18,
    centroid: { lat: 46.3917, lon: -85.6309 },
    locale: "Northwest of Newberry, Luce County",
    character: `A small brook trout creek that starts at Silver Creek Pond and runs about 6 miles south to the Tahquamenon. It averages 15 feet wide and 1 to 4 feet deep, nearly all of it over sand, with a lot of wood in it. The DNR calls the trout population modest and says about three miles are open to anglers in practice. There are other Silver Creeks in the U.P.; this is the one by Newberry. ${NO_CHART.replace("river", "creek")}`,
    notes: [
      {
        title: "Fishing in the brush",
        paragraphs: [
          "Dan Coppersmith says to bring a short rod and expect to roll cast a lot. The brush is a real annoyance. The bugs were thick on the May 21 he was there, and he says they are not much of a problem if you dress for them. A small brook trout came up for his fly and missed.",
          "He points out the watercress, which is a good sign of spring water. The birding is good here too.",
        ],
        sources: [COPPERSMITH_RIVERS.silverCreek],
      },
      {
        title: "Where to get on it",
        paragraphs: [
          "Two roads cross the creek. Silver Creek Road is about two and a half miles below the pond, and Camp 6 Road is about a mile below that. Above Silver Creek Road the creek runs through a narrow valley with steep sides. Below it the land goes flat and wet, and the DNR calls the lowest reaches inaccessible.",
          "The DNR shocked 750 feet of creek above the Silver Creek Road bridge in September 2009. It found 44 brook trout from 2 to 10 inches, 57 percent of them legal at 7, and 76 mottled sculpins. The trout were growing slightly faster than the state average. With that many sculpins around, we would try a small Muddler.",
        ],
        sources: [S.silver],
      },
      {
        title: "The ponds",
        paragraphs: [
          "Silver Creek Pond is 11 acres and was dammed in the early 1960s where there had been beaver ponds. Brockies Pond, on a small tributary, is 6. In 2010 the DNR said both were planted with brook trout every year and fished well. Silver Creek Pond last got 450 fish averaging 8.9 inches, on May 21, 2025. A third pond, Buckys, was taken out in 2008.",
          "The creek itself has not been planted since 1964. The DNR thinks few pond trout get down over the dams, which drop 11 to 12 feet.",
        ],
        sources: [S.silver, S.stocking],
      },
    ],
    sections: [{ name: "Silver Creek", regulation: "general", notes: `${TYPE1} Minimum size: brook trout 7 in, brown trout 8 in, rainbow trout 10 in.` }],
    species: [{ speciesId: "brook-trout", months: OPEN, origin: "wild", confidence: "A", notes: "From 2 to 10 inches in the DNR's 2009 survey. Natural reproduction, possibly with a few strays from the planted ponds upstream. Months are the open season." }],
    sources: [S.silver, COPPERSMITH_RIVERS.silverCreek, S.regs, S.stocking],
  },
];
