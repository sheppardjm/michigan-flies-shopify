import { TyingSheet, type Source } from "./schema";

/**
 * Spawn (real salmon and trout eggs as bait): the sac recipe, the waters where
 * bait is and is not legal, and the sources behind the /spawn page.
 *
 * Provenance. The regulation rows were checked against the text of the 2026
 * Michigan Fishing Regulations guide and Fisheries Orders 200.25, 202.26 and
 * 218.26 (downloaded November 2026). The angler sources were opened and the
 * figures attributed to each writer were matched to the page text; anything
 * the page prints inside quotation marks was matched word for word. Research
 * notes: reports/Spawn sacs for Michigan steelhead.md.
 *
 * Two shop decisions, made by the owner and not stated in any rule text:
 *   - Roe is treated like any other bait you collect yourself and stays on
 *     the water it came from. The guide's same-water rule names "baitfish or
 *     fish collected for personal use as bait"; whether roe counts is not
 *     spelled out, so we take the cautious reading.
 *   - Hook gap is given as 1/2 inch single, 3/8 inch treble, the figures in
 *     FO-218.26 and the guide.
 */

const SRC = {
  guide: {
    title: "Michigan DNR: 2026 Michigan Fishing Regulations",
    url: "https://www.michigan.gov/dnr/-/media/Project/Websites/dnr/Documents/LED/digests/2026-Michigan-Fishing-Regulations_web_accessible.pdf",
    year: 2026,
  },
  fo200: {
    title: "Michigan Fisheries Order 200.25: Statewide trout, salmon, whitefish, cisco, grayling and smelt regulations",
    url: "https://www.michigan.gov/dnr/-/media/Project/Websites/dnr/Documents/Orders/Fish-Orders/FO_200.pdf",
  },
  fo202: {
    title: "Michigan Fisheries Order 202.26: Special hook size regulations",
    url: "https://www.michigan.gov/dnr/-/media/Project/Websites/dnr/Documents/Orders/Fish-Orders/FO_202.pdf",
    year: 2026,
  },
  fo218: {
    title: "Michigan Fisheries Order 218.26: Gear restrictions for fishing",
    url: "https://www.michigan.gov/dnr/-/media/Project/Websites/dnr/Documents/Orders/Fish-Orders/FO_218.pdf",
    year: 2026,
  },
  dnrTip: {
    title: "Michigan DNR weekly fishing report and tip: fall steelhead with spawn bags",
    url: "https://content.govdelivery.com/accounts/MIDNR/bulletins/1246bdd",
  },
  dnrReport: {
    title: "Michigan DNR weekly fishing report: steelhead on floating spawn",
    url: "https://content.govdelivery.com/accounts/MIDNR/bulletins/59b896",
  },
  bain: {
    title: "Ontario OUT of DOORS: Make your own roe bags (Jason Bain)",
    url: "https://www.ofah.org/oodonline/fishing/trout/make-your-own-roe-bags",
  },
  deRose: {
    title: "MidWest Outdoors: Curing trout and salmon eggs made easy (Luigi De Rose)",
    url: "https://midwestoutdoors.com/fishing/curing-trout-salmon-eggs-made-easy",
  },
  robson: {
    title: "Great Lakes Angler: Floating fundamentals (Dan Robson)",
    url: "https://www.glangler.com/blogs/articles/floating-fundamentals-by-dan-robson",
  },
  strawFloat: {
    title: "Game & Fish: Tempt tributary steelhead with a float rig (Matt Straw)",
    url: "https://www.gameandfishmag.com/editorial/tempt-tributary-steelheads-with-float-rig/460502",
  },
  strawBags: {
    title: "Game & Fish: Care tips for preserving and rigging spawn bags (Matt Straw)",
    url: "https://www.gameandfishmag.com/editorial/care-tips-for-preserving-rigging-spawn-bags/387317",
  },
  strawSkein: {
    title: "In-Fisherman: King salmon on skein, Big Manistee with guide Mark Chmura (Matt Straw)",
    url: "https://in-fisherman.com/editorial/king-salmon-kong-bait/153659",
  },
  betts: {
    title: "Betts Guide Service river reports: floats and spawn (Newaygo)",
    url: "https://michiganflyfishingreports.blogspot.com/search/label/Floats%20and%20Spawn",
  },
  mccRig: {
    title: "Pautzke blog (cure maker): float rigging for Great Lakes steelhead (Kyle McClelland)",
    url: "https://pautzke.com/?p=16506",
  },
  mccPrespawn: {
    title: "Pautzke blog (cure maker): Techniques for Great Lakes pre-spawn steelhead (Kyle McClelland)",
    url: "https://pautzke.com/techniques-for-great-lakes-pre-spawn-steelhead/",
  },
  mccBags: {
    title: "Pautzke blog (cure maker): The ultimate Great Lakes spawn bags (Kyle McClelland)",
    url: "https://pautzke.com/learn-to-make-the-ultimate-great-lakes-spawn-bags/",
  },
  buckSacks: {
    title: "Pautzke blog (cure maker): Making the ultimate spawn sack (Kyle Buck, Muskegon)",
    url: "https://www.pautzke.com/making-the-ultimate-spawn-sack-learning-to-cure-fresh-spawn/",
  },
  buckSkein: {
    title: "Pautzke blog (cure maker): Get the most of egg skeins (Kyle Buck, Muskegon)",
    url: "https://www.pautzke.com/great-lakes-guide-tip-get-the-most-of-egg-skeins/",
  },
  choronzey: {
    title: "Pautzke blog (cure maker): Curing and tying steelhead eggs (Josh Choronzey, Ontario)",
    url: "https://pautzke.com/?p=15829",
  },
  swearingenSack: {
    title: "Pautzke blog (cure maker): Spring spawn sack 101 (James Swearingen)",
    url: "https://pautzke.com/from-the-bait-lab-spring-spawn-sack-101/",
  },
  swearingenPro: {
    title: "Pautzke blog (cure maker): A pro's guide to tying spawn sacs (James Swearingen)",
    url: "https://pautzke.com/a-pros-guide-to-tying-spawn-sacs/",
  },
  swearingenTrout: {
    title: "Pautzke blog (cure maker): Natural trout eggs for Great Lakes steelhead (James Swearingen)",
    url: "https://pautzke.com/why-natural-trout-eggs-are-perfect-for-great-lakes-steelhead/",
  },
  kellyFreeze: {
    title: "Pautzke blog (cure maker): Freezing spawn sacks (Brian Kelly)",
    url: "https://pautzke.com/?p=12864",
  },
} satisfies Record<string, Source>;

export const SPAWN_SRC = SRC;

/** Regulation text, then independent writers, then guides writing on a cure maker's blog. */
export const spawnSources: { regulations: Source[]; independent: Source[]; vendor: Source[] } = {
  regulations: [SRC.guide, SRC.fo200, SRC.fo202, SRC.fo218, SRC.dnrTip, SRC.dnrReport],
  independent: [SRC.bain, SRC.deRose, SRC.robson, SRC.strawFloat, SRC.strawBags, SRC.strawSkein, SRC.betts],
  vendor: [
    SRC.mccRig,
    SRC.mccPrespawn,
    SRC.mccBags,
    SRC.buckSacks,
    SRC.buckSkein,
    SRC.choronzey,
    SRC.swearingenSack,
    SRC.swearingenPro,
    SRC.swearingenTrout,
    SRC.kellyFreeze,
  ],
};

/**
 * The sac recipe in the tying-sheet shape, so the page can render it with the
 * same component as a fly. It is not a fly and is not in the tying-sheet list.
 * Where the writers disagree the step gives each figure with its name.
 */
export const spawnSacSheet: TyingSheet = TyingSheet.parse({
  flyId: "spawn-sac",
  title: "Spawn sac",
  summary: "A dime-size cluster of loose eggs in nylon netting, for steelhead and salmon under a float or on the bottom.",
  materials: [
    {
      part: "Eggs",
      material: "Loose steelhead, trout or salmon eggs, scraped from the skein",
      note: "From a fish you are legally keeping. Michigan does not allow taking a fish only for its eggs.",
    },
    {
      part: "Cure",
      material: "Plain borax or a borax-based egg cure",
      note: "Matt Straw ties his eggs raw. Use less cure for clear water and more for dirty water (Kyle Buck).",
      optional: true,
    },
    {
      part: "Netting",
      material: "Pre-cut nylon spawn netting, 3 or 4 inch squares",
      note: "Jason Bain advises against scarf material and other mesh as too bulky in the water.",
    },
    {
      part: "Netting color",
      material: "White, chartreuse or pink",
      note: "Kyle McClelland's three most productive colors. He also fishes blue in clear water, and peach, red, orange and yellow at times.",
    },
    {
      part: "Thread",
      material: "Stretch thread made for sacs: Magic Thread or Spider Thread",
      note: "It locks when pulled tight, so no knot is needed.",
    },
    {
      part: "Floaters",
      material: "Small foam floaters",
      note: "For bottom rigs only, to lift the sac off the bottom. Leave them out under a float (Buck, Bain).",
      optional: true,
    },
    {
      part: "Scent",
      material: "A teaspoon of sugar; krill powder in dirty water",
      note: "Buck adds these to the cure for steelhead.",
      optional: true,
    },
    {
      part: "Tools",
      material: "Plastic spoon or quarter-inch hardware screen, paper towels, rubber gloves, sharp scissors, glass jars",
      note: "Buck clamps a cheap fly-tying vise upside down and slides the thread spool over the post so it spins freely.",
    },
  ],
  steps: [
    "Bleed the fish as soon as you keep it by cutting the gills. Kyle McClelland holds the fish on a stringer in the current for at least an hour; Josh Choronzey bleeds it immediately. Blood left in the fish darkens the eggs.",
    "Take out both skeins and keep them cold. Choronzey keeps water off them entirely.",
    "Free the eggs from the membrane. Either scrape with a plastic spoon, starting at the tail end and working up with short, gentle strokes (McClelland), or rub the skein over a quarter-inch hardware screen set on a container lined with paper towels (Kyle Buck).",
    "Blot the eggs. Roll them around on paper napkins or towels until they are dry (Jason Bain).",
    "Cure lightly, or skip it. Sprinkle on plain borax or a borax-based cure and roll the eggs so all are coated. How long to wait varies by writer: Buck ties right away; Choronzey air-dries until the eggs are no longer sticky, normally about 20 minutes and up to an hour; Luigi De Rose rests them a few hours in the fridge; Bain dries them in the fridge for a couple of days. Matt Straw uses no cure at all.",
    "Lay out the netting squares and spoon eggs onto the middle of each. Bain uses a dime to penny size cluster, and nickel size for big water or muddy conditions. McClelland counts about a dozen winter steelhead eggs for a dime size sac. James Swearingen uses 15 to 20 trout eggs in low clear water and 25 to 35 in muddy water.",
    "Add floaters only if the sac is going on a bottom rig.",
    "Pinch the four corners together and twist until the sac is snug, not tight. The thread does the tightening (McClelland).",
    "Wrap the twisted neck with stretch thread and pull until it locks. Buck and McClelland make three wraps, pull tight, make three more, then pull until the thread breaks. Bain makes about half a dozen turns. Swearingen makes 10 to 12.",
    "Trim the extra netting and thread above the wraps. Do not cut too close to the wraps or the sac can burst on the cast (Swearingen).",
    "Store them cold. Buck keeps sacs in the fridge if he will fish them within a week, and freezes the rest. To freeze, Brian Kelly air-dries the sacs on paper towel for 30 to 60 minutes, freezes them on a wax-paper-lined sheet without touching for about an hour, then vacuum seals and labels the bag. Thaw slowly in the fridge.",
    "To fish one, push a single hook once through the netting on the side opposite the thread (Swearingen).",
  ],
  comments: [
    "Fish the eggs on the river they came from. The fishing guide requires that for bait you collect yourself, and we treat roe the same way.",
    "Tie a few sizes. Swearingen ties dime, nickel and quarter size sacs and changes size when a run does not produce. McClelland goes to dime size or smaller in winter.",
    "If you rinse eggs at all, use river water. De Rose flushes fresh eggs with river water a few times and says never to use tap water.",
    "Raw sacs keep in the freezer under mineral oil. Straw jars uncured sacs, covers them with mineral oil and freezes them; he says they last for years.",
    "Skein is for kings. Buck says most Great Lakes guides fish skein chunks for salmon and loose eggs in sacs for steelhead. He cures skein three days in the fridge, then dusts it with a borax cure to toughen it.",
    "Most of the step detail comes from guides writing on a cure maker's blog, so their recipes name that maker's products. Plain borax appears in the independent sources (Bain, De Rose).",
  ],
  source: { author: "Jason Bain", title: SRC.bain.title, url: SRC.bain.url },
  moreSources: [
    { author: "Kyle McClelland", title: "The ultimate Great Lakes spawn bags", url: SRC.mccBags.url },
    { author: "Kyle Buck", title: "Making the ultimate spawn sack", url: SRC.buckSacks.url },
    { author: "Josh Choronzey", title: "Curing and tying steelhead eggs", url: SRC.choronzey.url },
    { author: "James Swearingen", title: "A pro's guide to tying spawn sacs", url: SRC.swearingenPro.url },
    { author: "Luigi De Rose", title: "Curing trout and salmon eggs made easy", url: SRC.deRose.url },
    { author: "Matt Straw", title: "Preserving and rigging spawn bags", url: SRC.strawBags.url },
    { author: "Brian Kelly", title: "Freezing spawn sacks", url: SRC.kellyFreeze.url },
  ],
  license: "own",
  evidence: "A",
});

export interface SpawnWater {
  key: string;
  /** Reach as the fishing guide names it. */
  reach: string;
  /** River page to link, when the site covers the water. */
  riverId?: string;
  /** Whether real eggs may be fished on the hook. */
  bait: "allowed" | "seasonal" | "banned";
  rule: string;
  /** Applies the August 1 to November 15 single-hook rule of FO-202.26. */
  salmonHookRule?: boolean;
  note?: string;
}

/** Reaches of the rivers this site covers. Checked against the 2026 guide; not every reach of every river is listed. */
export const spawnWaters: SpawnWater[] = [
  { key: "big-sable", reach: "Big Sable River, Hamlin Lake Dam to Lake Michigan", riverId: "big-sable-below-hamlin", bait: "allowed", rule: "Bait allowed all year", salmonHookRule: true },
  { key: "pm-flies", reach: "Pere Marquette River, M-37 to Gleason's Landing", riverId: "pere-marquette", bait: "banned", rule: "Flies only all year. No bait, scent or beads, and no bait in your possession.", salmonHookRule: true },
  {
    key: "pm-seasonal",
    reach: "Pere Marquette River, Gleason's Landing to Rainbow Rapids",
    riverId: "pere-marquette",
    bait: "seasonal",
    rule: "Bait allowed September 1 to the Friday before the last Saturday in April. Artificial lures only from the last Saturday in April to August 31.",
    salmonHookRule: true,
  },
  { key: "pm-lower", reach: "Pere Marquette River, below Rainbow Rapids", riverId: "pere-marquette", bait: "allowed", rule: "Bait allowed all year", salmonHookRule: true },
  { key: "manistee-tippy", reach: "Manistee River, Tippy Dam to the railroad bridge below M-55", riverId: "manistee-below-tippy", bait: "allowed", rule: "Bait allowed all year", salmonHookRule: true },
  { key: "manistee-upper-lures", reach: "Manistee River, County Road 612 to M-72", riverId: "manistee-upper", bait: "banned", rule: "Artificial lures only. No bait in your possession." },
  { key: "manistee-upper-flies", reach: "Manistee River, M-72 to the CCC Bridge", riverId: "manistee-upper", bait: "banned", rule: "Flies only. No bait, scent or beads, and no bait in your possession." },
  { key: "lm-flies", reach: "Little Manistee River, Spencer's Bridge to Johnson's Bridge", riverId: "little-manistee", bait: "banned", rule: "Flies only, open April 1 to December 31.", salmonHookRule: true },
  { key: "lm-lower", reach: "Little Manistee River, Johnson's Bridge to Manistee Lake", riverId: "little-manistee", bait: "allowed", rule: "Bait allowed when open", salmonHookRule: true, note: "Closed near the DNR weir all year, with seasonal closures above and below it." },
  { key: "muskegon", reach: "Muskegon River, below Croton Dam", riverId: "muskegon-below-croton", bait: "allowed", rule: "Bait allowed all year", salmonHookRule: true },
  { key: "betsie", reach: "Betsie River", riverId: "betsie", bait: "allowed", rule: "Bait allowed", salmonHookRule: true, note: "Closures apply near Homestead Dam." },
  { key: "white", reach: "White River, below Hesperia Dam, and the North Branch", riverId: "white", bait: "allowed", rule: "Bait allowed", salmonHookRule: true },
  { key: "platte", reach: "Platte River", riverId: "platte", bait: "allowed", rule: "Bait allowed where open, on one single unweighted hook of 1/2 inch or less, all year", note: "Closures apply near the weirs." },
  { key: "au-sable-flies", reach: "Au Sable River, Burton's Landing to Wakeley Bridge", riverId: "au-sable-holy-waters", bait: "banned", rule: "Flies only all year. No bait, scent or beads, and no bait in your possession." },
  { key: "au-sable-lures", reach: "Au Sable River, Wakeley Bridge to McMasters Bridge", riverId: "au-sable-holy-waters", bait: "banned", rule: "Artificial lures only. No bait in your possession." },
  { key: "au-sable-branches", reach: "Au Sable North Branch below Sheep Ranch, and South Branch from Chase Bridge to Lower High Banks", bait: "banned", rule: "Flies only. No bait, scent or beads, and no bait in your possession." },
  { key: "au-sable-mio", reach: "Au Sable River, Mio power line to McKinley Bridge", riverId: "au-sable-below-mio", bait: "banned", rule: "Artificial lures only. No bait in your possession." },
  { key: "au-sable-foote", reach: "Au Sable River, below Foote Dam", riverId: "au-sable-below-foote-dam", bait: "allowed", rule: "Bait allowed", note: "Closed all year from the dam to the downstream edge of its apron." },
  { key: "boardman", reach: "Boardman River, lower river", riverId: "boardman", bait: "allowed", rule: "Bait allowed", note: "Closures apply near the Traverse City weir." },
  { key: "rogue", reach: "Rogue River", riverId: "rogue", bait: "allowed", rule: "Bait allowed" },
  { key: "st-joseph", reach: "St. Joseph River", riverId: "st-joseph-berrien-springs", bait: "allowed", rule: "Bait allowed" },
  { key: "grand", reach: "Grand River at Sixth Street Dam", riverId: "grand-sixth-street", bait: "allowed", rule: "Bait allowed", note: "It is unlawful to fish in a fish ladder." },
  { key: "two-hearted", reach: "Two Hearted River", riverId: "two-hearted", bait: "allowed", rule: "Bait allowed" },
  { key: "st-marys", reach: "St. Marys River", riverId: "st-marys-rapids", bait: "allowed", rule: "Bait allowed", note: "Exempt from the statewide hook-gap rule. Ontario rules apply on the Canadian side." },
];
