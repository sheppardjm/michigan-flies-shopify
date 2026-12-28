import { z } from "zod";

/**
 * Michigan Flies data model.
 *
 * Every table in this file is seeded from the deep-research report in
 * `reports/Michigan river flies and hatch timing.md`. Every record keeps its
 * source URLs and an evidence class so the UI can show whether a claim rests
 * on science or on guide consensus:
 *   S = scientific / agency source (peer-reviewed, DNR, university)
 *   A = angler source (fly shop hatch chart, guide, magazine)
 *   I = inference made while building this dataset
 */

export const Evidence = z.enum(["S", "A", "I"]);
export type Evidence = z.infer<typeof Evidence>;

/**
 * Regions follow the Michigan DNR weekly fishing report: Southeast, Southwest,
 * Northeast, and Northwest Lower Peninsula, plus the Upper Peninsula. Each
 * river carries its own timing offset; a region holds only a default.
 */
export const Region = z.enum([
  "southeast-lp",
  "southwest-lp",
  "northeast-lp",
  "northwest-lp",
  "upper-peninsula",
]);
export type Region = z.infer<typeof Region>;

export const Basin = z.enum([
  "lake-michigan",
  "lake-huron",
  "lake-superior",
  "lake-erie-st-clair",
]);
export type Basin = z.infer<typeof Basin>;

/** Thermal regime modifies how fast air GDD translates to water temperature. */
export const ThermalClass = z.enum(["groundwater", "tailwater", "runoff", "mixed"]);
export type ThermalClass = z.infer<typeof ThermalClass>;

export const SpeciesId = z.enum([
  "brown-trout",
  "brook-trout",
  "rainbow-trout",
  "steelhead",
  "chinook",
  "coho",
  "pink-salmon",
  "atlantic-salmon",
  "lake-trout",
  "splake",
]);
export type SpeciesId = z.infer<typeof SpeciesId>;

/** How the quiz's "setup" answer maps onto fly selection. */
export const Technique = z.enum([
  "dry-fly",
  "nymph-indicator",
  "euro-nymph",
  "streamer",
  "swing-spey",
  "chuck-and-duck",
  "float",
  "mousing",
]);
export type Technique = z.infer<typeof Technique>;

/**
 * Setups that fish another setup's fly box. Float gear (centerpin or spinning
 * rod) dead-drifts the same eggs and nymphs as an indicator rig, so flies are
 * never tagged "float"; it resolves to "nymph-indicator" wherever a setup is
 * matched against `Fly.techniques`.
 */
const FLY_BOX_ALIAS: Partial<Record<Technique, Technique>> = { float: "nymph-indicator" };

/** The technique whose flies this setup fishes. */
export function flyBoxTechnique(t: Technique): Technique {
  return FLY_BOX_ALIAS[t] ?? t;
}

export const FlyCategory = z.enum([
  "dry",
  "emerger",
  "nymph",
  "larva",
  "wet",
  "streamer",
  "egg",
  "terrestrial",
  "mouse",
  "worm",
  "attractor",
]);
export type FlyCategory = z.infer<typeof FlyCategory>;

export const InsectOrder = z.enum(["mayfly", "caddis", "stonefly", "midge", "other"]);
export type InsectOrder = z.infer<typeof InsectOrder>;

export const LifeStage = z.enum(["nymph", "larva", "pupa", "emerger", "dun", "adult", "spinner"]);
export type LifeStage = z.infer<typeof LifeStage>;

export const TimeOfDay = z.enum(["morning", "midday", "afternoon", "evening", "dusk", "night", "all-day"]);
export type TimeOfDay = z.infer<typeof TimeOfDay>;

export const WaterClarity = z.enum(["clear", "stained", "any"]);
export type WaterClarity = z.infer<typeof WaterClarity>;

export const Month = z.number().int().min(1).max(12);

/** "MM-DD" calendar date without a year. */
export const MonthDay = z.string().regex(/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
export type MonthDay = z.infer<typeof MonthDay>;

/** A seasonal window expressed against the Au Sable / Manistee (northern Lower Peninsula) baseline. */
export const SeasonWindow = z.object({
  start: MonthDay,
  peakStart: MonthDay.optional(),
  peakEnd: MonthDay.optional(),
  end: MonthDay,
});
export type SeasonWindow = z.infer<typeof SeasonWindow>;

export const Source = z.object({
  title: z.string(),
  url: z.string().url(),
  year: z.number().int().optional(),
});
export type Source = z.infer<typeof Source>;

/* ------------------------------------------------------------------ */
/* Tying sheets                                                        */
/* ------------------------------------------------------------------ */

/** One line of a materials list: the part of the fly and what goes there. */
export const TyingMaterial = z.object({
  /** Hook, Thread, Tail, Body, Head, Eyes, Flash, Legs, Other... free text, shown as the row label. */
  part: z.string(),
  material: z.string(),
  /** Alternatives, sizes, or why this material. */
  note: z.string().optional(),
  optional: z.boolean().default(false),
});
export type TyingMaterial = z.infer<typeof TyingMaterial>;

/** What to buy: one purchasable material, deduplicated across the parts of the fly it goes into. */
export const BillItem = z.object({
  item: z.string(),
  kind: z.enum(["hook", "shank", "line", "thread", "eyes", "feather", "fur", "synthetic", "flash", "legs", "adhesive", "other"]),
  /** Quantity for one fly, in the tier's terms: "1", "2 feathers", "5 or 6 strands", "a pinch", "about 6 in". */
  quantity: z.string(),
  /** Size, weight, or color choices. */
  variant: z.string().optional(),
  /** Maker or brand, only when the sheet names one. */
  maker: z.string().optional(),
  /** Parts of the fly this item is used for (matches `TyingMaterial.part`). */
  usedFor: z.array(z.string()).default([]),
  optional: z.boolean().default(false),
  note: z.string().optional(),
});
export type BillItem = z.infer<typeof BillItem>;

/**
 * How a pattern is tied, as published by its originator or a tier we trust:
 * the materials list, the steps in order, and the tier's own comments. One
 * sheet per fly for now; the source is always shown with the sheet. These
 * are the seed for the component breakdown in docs/plans/product-breakdown.md.
 */
export const TyingSheet = z.object({
  flyId: z.string(),
  /** The sheet's own title for the pattern, if it differs from ours. */
  title: z.string().optional(),
  /** One line on what the fly is for, in the tier's words. */
  summary: z.string().optional(),
  materials: z.array(TyingMaterial).min(1),
  steps: z.array(z.string()).min(1),
  /** The tier's comments: how to fish it, color by season, variations. */
  comments: z.array(z.string()).default([]),
  /** The shopping list: each material once, with quantity for one fly. Seed for the component pages in the product-breakdown plan. */
  bill: z.array(BillItem).default([]),
  /** Who wrote the sheet and where it lives. */
  source: Source.extend({ author: z.string() }),
  /** Further recipes or tutorials the sheet was checked against. */
  moreSources: z.array(Source.extend({ author: z.string().optional() })).default([]),
  /** How we may reproduce it: the tier's permission, a public sheet, or our own transcription of a published recipe. */
  license: z.enum(["permission", "published-sheet", "own"]),
  /** Our transcription notes: what we changed or could not read. */
  transcriptionNote: z.string().optional(),
  evidence: Evidence,
});
export type TyingSheet = z.infer<typeof TyingSheet>;
export const TyingSheetList = z.array(TyingSheet);

/* ------------------------------------------------------------------ */
/* Hatches                                                             */
/* ------------------------------------------------------------------ */

export const Hatch = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  commonName: z.string(),
  /** Other angler names, e.g. ["Grannom", "Mother's Day Caddis"]. */
  aliases: z.array(z.string()).default([]),
  scientificName: z.string(),
  order: InsectOrder,
  hookSizes: z.array(z.number().int()),
  /** Colors of the natural, e.g. ["olive-brown body", "slate gray wing"]. */
  colors: z.array(z.string()).default([]),
  /** Baseline window for the northern Lower Peninsula (Au Sable / Manistee). */
  window: SeasonWindow,
  timeOfDay: z.array(TimeOfDay),
  /** Which stages anglers actually fish for this insect. */
  keyStages: z.array(LifeStage),
  trigger: z
    .object({
      /** Water temperature range in °F at which emergence begins. */
      waterTempF: z.tuple([z.number(), z.number()]).optional(),
      /** Degree-day model if one exists. */
      degreeDays: z
        .object({
          baseC: z.number(),
          low: z.number(),
          high: z.number(),
          notes: z.string().optional(),
        })
        .optional(),
      /** Whether calendar date is a better predictor than temperature (Michigan caddis). */
      dateDriven: z.boolean().default(false),
      notes: z.string().optional(),
    })
    .default({ dateDriven: false }),
  /** Evidence class for the timing claim. */
  evidence: Evidence,
  /** Regions where this hatch is significant. Empty = statewide. */
  regions: z.array(Region).default([]),
  description: z.string(),
  sources: z.array(Source),
});
export type Hatch = z.infer<typeof Hatch>;

/* ------------------------------------------------------------------ */
/* Species                                                             */
/* ------------------------------------------------------------------ */

export const FeedingModel = z.enum([
  "hatch-matcher",
  "piscivore",
  "egg-nymph-feeder",
  "aggression-striker",
  "in-river-feeder",
]);
export type FeedingModel = z.infer<typeof FeedingModel>;

export const RunType = z.enum(["fall", "winter", "spring", "summer", "resident"]);
export type RunType = z.infer<typeof RunType>;

export const Species = z.object({
  id: SpeciesId,
  name: z.string(),
  scientificName: z.string(),
  /** Dominant feeding behavior in Michigan rivers; drives fly category weighting. */
  feedingModel: FeedingModel,
  /** Secondary model, e.g. large browns are piscivores but small browns match hatches. */
  secondaryFeedingModel: FeedingModel.optional(),
  dietSummary: z.string(),
  /** What the fish eats in-river by season, with evidence. */
  diet: z.array(
    z.object({
      months: z.array(Month),
      items: z.array(z.string()),
      evidence: Evidence,
    }),
  ),
  spawn: z
    .object({
      months: z.array(Month),
      waterTempF: z.tuple([z.number(), z.number()]).optional(),
      eggDiameterMm: z.tuple([z.number(), z.number()]).optional(),
      /** Fresh egg color names used by fly tiers, e.g. ["Oregon Cheese", "Steelhead Orange"]. */
      eggColors: z.array(z.string()).default([]),
      evidence: Evidence,
      notes: z.string().optional(),
    })
    .optional(),
  runs: z.array(
    z.object({
      type: RunType,
      months: z.array(Month),
      peakMonths: z.array(Month).default([]),
      notes: z.string().optional(),
      evidence: Evidence,
    }),
  ),
  regulationsNote: z.string().optional(),
  description: z.string(),
  sources: z.array(Source),
});
export type Species = z.infer<typeof Species>;

/* ------------------------------------------------------------------ */
/* Egg availability (non-target spawners whose eggs feed trout too)    */
/* ------------------------------------------------------------------ */

export const EggSource = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  /** e.g. "White sucker", "Walleye", "Chinook salmon". */
  name: z.string(),
  /** Target species id if the spawner is one of our eight; otherwise undefined. */
  speciesId: SpeciesId.optional(),
  months: z.array(Month),
  peakMonths: z.array(Month).default([]),
  /**
   * Months that replace `months` on rivers draining to one Great Lake, when a
   * source puts the spawn there on its own calendar (Lake Superior steelhead
   * hold green through the winter while Lake Michigan fish start in December).
   */
  basinMonths: z.partialRecord(Basin, z.array(Month)).default({}),
  waterTempF: z.tuple([z.number(), z.number()]).optional(),
  eggDiameterMm: z.tuple([z.number(), z.number()]).optional(),
  freshColors: z.array(z.string()),
  deadColors: z.array(z.string()).default([]),
  /** Hook sizes that match this egg. */
  hookSizes: z.array(z.number().int()),
  /** Which target species key on these eggs. */
  eatenBy: z.array(SpeciesId),
  regions: z.array(Region).default([]),
  /**
   * The spawner comes up from a Great Lake (walleye, redhorse), so
   * these eggs only drift on reaches open to the lake. Salmonid sources are
   * gated by the river's species list instead.
   */
  lakeRun: z.boolean().default(false),
  evidence: Evidence,
  notes: z.string().optional(),
  sources: z.array(Source),
});
export type EggSource = z.infer<typeof EggSource>;

/* ------------------------------------------------------------------ */
/* Forage (non-insect, non-egg food)                                   */
/* ------------------------------------------------------------------ */

export const Forage = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  kind: z.enum(["baitfish", "crustacean", "annelid", "mammal", "amphibian", "terrestrial-insect", "other"]),
  months: z.array(Month),
  eatenBy: z.array(SpeciesId),
  description: z.string(),
  evidence: Evidence,
  sources: z.array(Source),
});
export type Forage = z.infer<typeof Forage>;

/* ------------------------------------------------------------------ */
/* Fly patterns                                                        */
/* ------------------------------------------------------------------ */

export const Fly = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  category: FlyCategory,
  /** Hatches this pattern imitates (by hatch id). */
  hatchIds: z.array(z.string()).default([]),
  /** Life stages of those hatches it covers. */
  stages: z.array(LifeStage).default([]),
  /** Forage items it imitates (by forage id). */
  forageIds: z.array(z.string()).default([]),
  /** Egg sources it imitates (by egg source id). */
  eggSourceIds: z.array(z.string()).default([]),
  hookSizes: z.array(z.number().int()),
  /** Weights for a pattern sized by weight, not hook (a jig), e.g. ["1/32 oz"]. Shown in place of hook sizes. */
  weights: z.array(z.string()).default([]),
  /** Named color variants to tie/sell, e.g. ["Oregon Cheese", "Chartreuse"]. */
  colors: z.array(z.string()).default([]),
  /** Target species this fly is recommended for. */
  species: z.array(SpeciesId),
  techniques: z.array(Technique),
  /** Months when the fly is in season. Empty = derive from hatch/egg/forage links. */
  months: z.array(Month).default([]),
  waterClarity: WaterClarity.default("any"),
  timeOfDay: z.array(TimeOfDay).default([]),
  regions: z.array(Region).default([]),
  /** Origin, e.g. "Kelly Galloup, Manistee River, mid-1990s". */
  origin: z.string().optional(),
  /** Michigan-specific recommendation strength: 3 = staple every shop lists, 1 = niche. */
  priority: z.number().int().min(1).max(3).default(2),
  evidence: Evidence,
  description: z.string(),
  /** Shopify product handle once the fly is listed for sale. */
  shopifyHandle: z.string().optional(),
  sources: z.array(Source),
});
export type Fly = z.infer<typeof Fly>;

/* ------------------------------------------------------------------ */
/* Rivers                                                              */
/* ------------------------------------------------------------------ */

export const RegulationType = z.enum([
  "flies-only",
  "artificial-lures-only",
  /** On the DNR's gear restricted list: no bait, not even in your possession. */
  "gear-restricted",
  /** Type 3 or 4 water where bait is legal but hook rules apply (the Aug. 1 - Nov. 15 salmon-river rules, or the Platte's single unweighted hook). */
  "hook-rules",
  "general",
]);
export type RegulationType = z.infer<typeof RegulationType>;

export const REGULATION_LABELS: Record<RegulationType, string> = {
  "flies-only": "Flies only",
  "artificial-lures-only": "Artificial lures only",
  "gear-restricted": "Gear restricted",
  "hook-rules": "Bait allowed, hook rules",
  general: "General rules",
};

export const RiverSection = z.object({
  name: z.string(),
  regulation: RegulationType,
  /** Zero possession (catch-and-release) all year. */
  catchAndRelease: z.boolean().default(false),
  /** Open all year vs. traditional trout season (last Sat in April to Sep 30). */
  openAllYear: z.boolean().default(false),
  /** When this rule applies, for a reach whose rules change through the year; shown in place of the open-all-year flag. */
  season: z.string().optional(),
  notes: z.string().optional(),
  /** Flag when the 2026 digest and another source disagree; must be verified with DNR. */
  needsVerification: z.boolean().default(false),
});
export type RiverSection = z.infer<typeof RiverSection>;

export const UsgsGauge = z.object({
  siteId: z.string().regex(/^\d{8,15}$/),
  name: z.string(),
  hasWaterTemp: z.boolean(),
  hasDischarge: z.boolean(),
});
export type UsgsGauge = z.infer<typeof UsgsGauge>;

export const RiverSpecies = z.object({
  speciesId: SpeciesId,
  /** Months the species is realistically present and targetable. */
  months: z.array(Month),
  peakMonths: z.array(Month).default([]),
  origin: z.enum(["wild", "stocked", "mixed", "unknown"]).default("unknown"),
  /** A = strong (DNR weir/stocking data), B = good (multiple angler sources, or our own photographed catches), C = inferred. */
  confidence: z.enum(["A", "B", "C"]),
  notes: z.string().optional(),
});
export type RiverSpecies = z.infer<typeof RiverSpecies>;

/** A titled passage on a river's page, with the sources it rests on. */
export const RiverNote = z.object({
  title: z.string(),
  paragraphs: z.array(z.string()).min(1),
  sources: z.array(Source).min(1),
});
export type RiverNote = z.infer<typeof RiverNote>;

export const River = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  /** Short label for the river system, e.g. "Au Sable" for "Au Sable River (Holy Waters)". */
  system: z.string(),
  region: Region,
  basin: Basin,
  thermalClass: ThermalClass,
  /** Days to shift the northern-LP baseline hatch window; negative = earlier. */
  offsetDays: z.number().int(),
  /** Approximate centroid for GDD grid lookup. */
  centroid: z.object({ lat: z.number(), lon: z.number() }),
  /** Nearest county or town for display. */
  locale: z.string(),
  character: z.string(),
  /** A piece of the river's history worth leading the page with. */
  story: RiverNote.optional(),
  /** Shorter passages for the foot of the page: a tributary without its own page, a contamination notice. */
  notes: z.array(RiverNote).default([]),
  sections: z.array(RiverSection).default([]),
  /** Where a hand-written record's gear rules were read: the printed digest, or the DNR's regulation map layer. */
  rulesFrom: z.enum(["digest", "dnr-map"]).default("digest"),
  gauges: z.array(UsgsGauge).default([]),
  /** USGS site id on a thermally similar river to use when this river has no temperature gauge. */
  proxyTempSiteId: z.string().optional(),
  /** That gauge's name as the page shows it (USGS abbreviates its own station names). */
  proxyTempSiteName: z.string().optional(),
  species: z.array(RiverSpecies),
  /** Its lake-run fish come up from inland lakes behind a dam, so eggs that only Great Lakes runs bring do not drift here, and a run's own eggs drift only in its months. */
  inlandLakeRun: z.boolean().default(false),
  /** Hatch ids this river is known for. */
  signatureHatches: z.array(z.string()).default([]),
  /** Per-river override of a hatch window when a source gives one (already adjusted, not baseline). */
  hatchOverrides: z
    .array(
      z.object({
        hatchId: z.string(),
        window: SeasonWindow,
        source: Source,
      }),
    )
    .default([]),
  /** Hatches that do not occur or do not matter on this river. */
  absentHatches: z.array(z.string()).default([]),
  /** Egg source ids to leave off: the fish turns up here, but not at spawning time as far as any source shows. */
  absentEggs: z.array(z.string()).default([]),
  localShops: z.array(z.object({ name: z.string(), url: z.string().url().optional() })).default([]),
  sources: z.array(Source),
  /**
   * How the record was made. "researched" pages are written by hand from
   * reports, guides and charts. "dnr-records" pages are generated by
   * `scripts/build-stocked-streams.ts` for streams the Michigan DNR plants
   * with trout, from agency data alone: nobody has reviewed a hatch chart or
   * a run calendar for them.
   */
  basis: z.enum(["researched", "dnr-records"]).default("researched"),
  /** Michigan DNR river classification at the plant sites, e.g. "Cold transitional stream". Generated records only. */
  dnrRiverType: z.string().optional(),
});
export type River = z.infer<typeof River>;

/* ------------------------------------------------------------------ */
/* Regional offsets                                                    */
/* ------------------------------------------------------------------ */

export const RegionOffset = z.object({
  region: Region,
  label: z.string(),
  /** Days relative to the northern Lower Peninsula baseline. */
  offsetDays: z.number().int(),
  offsetRangeDays: z.tuple([z.number().int(), z.number().int()]),
  notes: z.string(),
  sources: z.array(Source),
});
export type RegionOffset = z.infer<typeof RegionOffset>;

/* ------------------------------------------------------------------ */
/* Lakes                                                               */
/* ------------------------------------------------------------------ */

/** Fish of one species planted in a lake, by year. Years a source lists without a count go in `uncounted`. */
export const LakePlanting = z.object({
  species: z.string(),
  byYear: z.record(z.string().regex(/^\d{4}$/), z.number().int().positive()),
  uncounted: z.string().optional(),
});
export type LakePlanting = z.infer<typeof LakePlanting>;

/**
 * What the record shows for one fish. A plant proves only that fish were put
 * in; `lastSeen` is the newest catch or survey we could open, and `today`
 * says plainly what that does and does not tell a reader about now.
 */
export const LakeFish = z.object({
  name: z.string(),
  speciesId: SpeciesId.optional(),
  planted: z.string(),
  lastSeen: z.string(),
  today: z.string(),
});
export type LakeFish = z.infer<typeof LakeFish>;

/** A lake's shoreline as an SVG path in its own box, north up. */
export const LakeOutline = z.object({ d: z.string(), width: z.number().positive(), height: z.number().positive() });
export type LakeOutline = z.infer<typeof LakeOutline>;

/** An inland lake. Lakes sit outside the quiz, the hatch calendar and the river map, which are all built on moving water. */
export const Lake = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  aliases: z.array(z.string()).default([]),
  /** "researched" was written by hand in lakes.ts; "dnr-records" was compiled by scripts/build-lakes.ts. */
  basis: z.enum(["researched", "dnr-records"]).default("researched"),
  region: Region,
  locale: z.string(),
  /** The chain or watershed the lake belongs to, from lake-manifest.json. */
  system: z.object({ id: z.string(), name: z.string() }).optional(),
  acres: z.number().positive().optional(),
  maxDepthFt: z.number().positive().optional(),
  /** True when the depth is only the deepest contour on the DNR's map, so the lake is at least that deep. */
  depthIsFloor: z.boolean().default(false),
  outline: LakeOutline.optional(),
  character: z.string(),
  facts: z.array(z.object({ label: z.string(), value: z.string() })),
  coldwaterFish: z.array(LakeFish).default([]),
  plantings: z.array(LakePlanting),
  plantingsNote: z.string(),
  notes: z.array(RiverNote).default([]),
  /** Rules in the digest's own terms, with the season they were read for. */
  rules: z.object({ validThrough: z.string(), items: z.array(z.string()).min(1), sources: z.array(Source).min(1) }),
  /** The state's Eat Safe Fish guidelines, in its own terms. */
  eating: z.object({ items: z.array(z.string()).min(1), sources: z.array(Source).min(1) }).optional(),
  /** Patterns worth trying, with `note` saying what the pick rests on. Left out where no source supports one. */
  flies: z.object({ note: z.string(), flyIds: z.array(z.string()).min(1) }).optional(),
  access: z.string(),
  /** Pages on this site for connected water, by river id. */
  riverIds: z.array(z.string()).default([]),
  /** Connected lakes with a page, by lake id. */
  lakeIds: z.array(z.string()).default([]),
  sources: z.array(Source).min(1),
});
export type Lake = z.infer<typeof Lake>;
export const LakeList = z.array(Lake);

/* ------------------------------------------------------------------ */
/* Collections                                                         */
/* ------------------------------------------------------------------ */

export const HatchList = z.array(Hatch);
export const SpeciesList = z.array(Species);
export const EggSourceList = z.array(EggSource);
export const ForageList = z.array(Forage);
export const FlyList = z.array(Fly);
export const RiverList = z.array(River);
export const RegionOffsetList = z.array(RegionOffset);
