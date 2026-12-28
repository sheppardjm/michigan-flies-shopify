import {
  eggSources,
  flies,
  forage,
  hatches,
  riverById,
  speciesById,
  type EggSource,
  type Fly,
  type Forage,
  type Hatch,
  type River,
  type SeasonWindow,
  type Species,
  SpeciesId,
  Technique,
  type WaterClarity,
  flyBoxTechnique,
} from "@/data";
import { evaluateWindow, monthOf, type WindowEvaluation, type WindowStatus } from "./season";

/**
 * Recommendation engine.
 *
 * Inputs mirror the quiz: where (river), when (date), target species, and
 * setup (technique). Optional live conditions from the GDD pipeline and USGS
 * gauges refine the calendar-based answer.
 *
 * The model is three thermal processes, following the research report:
 *   1. Insect emergence: a calendar window shifted by the river's offset, gated
 *      by water temperature when a gauge is available.
 *   2. Egg availability: which spawners are dropping eggs this month on this river.
 *   3. Forage: seasonal baitfish, crustaceans, terrestrials, and mice weighted
 *      by the target species' feeding model.
 */

export interface Conditions {
  waterTempF?: number | null;
  clarity?: WaterClarity;
  /** Accumulated GDD base 50 °F at the river's grid cell. */
  agdd50?: number | null;
}

/**
 * How the angler is rigged. Several techniques may be picked; `other` means
 * "something not on the list" and weights neutrally: it never excludes a fly
 * and never adds or removes points, so with `other` alone the ranking is
 * pure hatch, egg and forage timing.
 */
export interface Setup {
  techniques: Technique[];
  other: boolean;
}

export const OTHER_SETUP = "other";

/** The species value meaning "whatever is in this river on this date". */
export const ANY_FISH = "whatever";

/**
 * Turn the species query into target ids. "whatever" expands to every
 * species documented in the river for the trip's month (peak months first),
 * or every species in the river if none is documented for that month, so
 * the engine always has real fish to rank against.
 */
export function resolveSpecies(raw: string | string[] | undefined, river: River, date: Date): { ids: SpeciesId[]; any: boolean } {
  const text = Array.isArray(raw) ? raw.join(",") : (raw ?? "");
  const tokens = text.split(",").map((t) => t.trim()).filter(Boolean);
  const any = tokens.includes(ANY_FISH);
  const chosen = [...new Set(tokens.flatMap((t) => (SpeciesId.safeParse(t).success ? [t as SpeciesId] : [])))];
  if (!any) return { ids: chosen, any: false };
  const month = monthOf(date);
  const inMonth = river.species.filter((s) => s.months.includes(month));
  const pool = (inMonth.length ? inMonth : river.species)
    .slice()
    .sort((a, b) => Number(b.peakMonths.includes(month)) - Number(a.peakMonths.includes(month)));
  const ids = [...new Set([...chosen, ...pool.map((s) => s.speciesId)])];
  return { ids, any: true };
}

/** Parse a `setup` query value such as "dry-fly,streamer,other". Returns null when nothing valid was given. */
export function parseSetup(raw: string | string[] | undefined): Setup | null {
  const text = Array.isArray(raw) ? raw.join(",") : (raw ?? "");
  const tokens = text.split(",").map((t) => t.trim()).filter(Boolean);
  const techniques = [...new Set(tokens.flatMap((t) => (Technique.safeParse(t).success ? [t as Technique] : [])))];
  const other = tokens.includes(OTHER_SETUP);
  if (!techniques.length && !other) return null;
  return { techniques, other };
}

export function serializeSetup(setup: Setup): string {
  return [...setup.techniques, ...(setup.other ? [OTHER_SETUP] : [])].join(",");
}

/** Human label for the header line: "Dry fly, streamer and other". */
export function describeSetup(setup: Setup, labels: Record<Technique, string>): string {
  // "Other" by itself ranks by timing alone, which the home page calls any setup.
  if (!setup.techniques.length) return "any setup";
  const parts = [...setup.techniques.map((t) => labels[t]), ...(setup.other ? ["other"] : [])];
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

export interface QuizInput {
  riverId: string;
  date: Date;
  speciesId: SpeciesId;
  setup: Setup;
  conditions?: Conditions;
}

export interface HatchStatus {
  hatch: Hatch;
  evaluation: WindowEvaluation;
  /** Effective status after any water-temperature gating. */
  status: WindowStatus;
  /** Window used (river override or offset baseline). */
  window: SeasonWindow;
  offsetDays: number;
  overridden: boolean;
  gateNote?: string;
}

export interface EggStatus {
  egg: EggSource;
  peak: boolean;
  /** Whether the spawner is documented on this river this month. */
  spawnerPresent: boolean;
}

export interface Recommendation {
  fly: Fly;
  score: number;
  reasons: string[];
}

export interface QuizResult {
  river: River;
  species: Species;
  setup: Setup;
  date: Date;
  speciesPresence: { present: boolean; peak: boolean; note?: string; confidence?: "A" | "B" | "C" };
  hatches: HatchStatus[];
  eggs: EggStatus[];
  forage: Forage[];
  recommendations: Recommendation[];
  warnings: string[];
}

/** Techniques whose fly boxes overlap enough to share recommendations. */
const TECHNIQUE_COMPAT: Record<Technique, Technique[]> = {
  "dry-fly": ["dry-fly"],
  "nymph-indicator": ["nymph-indicator", "euro-nymph", "chuck-and-duck"],
  "euro-nymph": ["euro-nymph", "nymph-indicator"],
  streamer: ["streamer", "swing-spey"],
  "swing-spey": ["swing-spey", "streamer"],
  "chuck-and-duck": ["chuck-and-duck", "nymph-indicator"],
  // Never looked up: recommend() resolves float to nymph-indicator first. Kept equal to it so the map stays total.
  float: ["nymph-indicator", "euro-nymph", "chuck-and-duck"],
  mousing: ["mousing"],
};

const STATUS_POINTS: Record<WindowStatus, number> = {
  peak: 40,
  active: 26,
  approaching: 8,
  off: 0,
};

export function hatchStatusesForRiver(river: River, date: Date, conditions?: Conditions): HatchStatus[] {
  const overrides = new Map(river.hatchOverrides.map((o) => [o.hatchId, o.window]));
  const absent = new Set(river.absentHatches);
  const out: HatchStatus[] = [];
  for (const hatch of hatches) {
    if (absent.has(hatch.id)) continue;
    if (hatch.regions.length && !hatch.regions.includes(river.region)) continue;
    const override = overrides.get(hatch.id);
    const window = override ?? hatch.window;
    const offsetDays = override ? 0 : river.offsetDays;
    const evaluation = evaluateWindow(window, date, offsetDays);
    let status = evaluation.status;
    let gateNote: string | undefined;
    const waterF = conditions?.waterTempF ?? null;
    const gate = hatch.trigger.waterTempF;
    if (waterF !== null && gate && !hatch.trigger.dateDriven) {
      const [lo, hi] = gate;
      if (status !== "off" && waterF < lo - 3) {
        status = status === "peak" || status === "active" ? "approaching" : status;
        gateNote = `Water is ${waterF.toFixed(0)} °F, below the ${lo} °F emergence threshold. Expect this hatch to run behind the calendar.`;
      } else if (status !== "off" && waterF > hi + 8) {
        gateNote = `Water is ${waterF.toFixed(0)} °F, well above the ${lo}–${hi} °F range. The hatch may be finishing early.`;
      }
    }
    out.push({ hatch, evaluation, status, window, offsetDays, overridden: Boolean(override), gateNote });
  }
  const order: WindowStatus[] = ["peak", "active", "approaching", "off"];
  out.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || a.evaluation.daysToStart - b.evaluation.daysToStart);
  return out;
}

/** Species that only reach a river from a Great Lake; any one of them means the reach is open to the lake. */
const LAKE_RUN_SPECIES: SpeciesId[] = ["steelhead", "chinook", "coho", "pink-salmon", "atlantic-salmon"];

/** Egg sources that can drift on this river at some point in the year. */
export function eggSourcesForRiver(river: River): EggSource[] {
  const openToLake = !river.inlandLakeRun && river.species.some((s) => LAKE_RUN_SPECIES.includes(s.speciesId));
  return eggSources.filter((egg) => {
    if (river.absentEggs.includes(egg.id)) return false;
    if (egg.regions.length && !egg.regions.includes(river.region)) return false;
    if (egg.speciesId) return river.species.some((s) => s.speciesId === egg.speciesId);
    return !egg.lakeRun || openToLake;
  });
}

/** The months an egg drifts on this river: its Great Lake's own calendar when the source gives one, else the statewide one. */
export function eggMonthsOn(egg: EggSource, river: River): number[] {
  const months = egg.basinMonths[river.basin] ?? egg.months;
  if (!river.inlandLakeRun || !egg.speciesId || !LAKE_RUN_SPECIES.includes(egg.speciesId)) return months;
  // The calendars describe Great Lakes runs, which hold over the winter; an inland-lake run brings eggs only while it is in the river.
  const present = river.species.find((s) => s.speciesId === egg.speciesId)?.months ?? [];
  return months.filter((m) => present.includes(m));
}

export function eggStatusesForRiver(river: River, date: Date, speciesId?: SpeciesId): EggStatus[] {
  const month = monthOf(date);
  const out: EggStatus[] = [];
  for (const egg of eggSourcesForRiver(river)) {
    if (!eggMonthsOn(egg, river).includes(month)) continue;
    if (speciesId && !egg.eatenBy.includes(speciesId)) continue;
    const entry = egg.speciesId ? river.species.find((s) => s.speciesId === egg.speciesId) : undefined;
    const spawnerPresent = !entry || entry.months.includes(month);
    out.push({ egg, peak: egg.peakMonths.includes(month), spawnerPresent });
  }
  out.sort((a, b) => Number(b.peak) - Number(a.peak) || Number(b.spawnerPresent) - Number(a.spawnerPresent));
  return out;
}

export function forageForMonth(date: Date, speciesId?: SpeciesId): Forage[] {
  const month = monthOf(date);
  return forage.filter((f) => f.months.includes(month) && (!speciesId || f.eatenBy.includes(speciesId)));
}

function feedingWeight(species: Species, fly: Fly): { factor: number; reason?: string } {
  const models = [species.feedingModel, species.secondaryFeedingModel].filter(Boolean);
  const primary = species.feedingModel;
  const isDryish = fly.category === "dry" || fly.category === "emerger" || fly.category === "terrestrial";
  const isSub = fly.category === "nymph" || fly.category === "larva" || fly.category === "wet";
  switch (primary) {
    case "piscivore":
      if (fly.category === "streamer" || fly.category === "mouse") return { factor: 1.35, reason: `${species.name} over ${species.id === "splake" ? 15 : 12} inches are mostly fish eaters` };
      if (isDryish && models.includes("hatch-matcher")) return { factor: 1.0 };
      return { factor: 0.9 };
    case "hatch-matcher":
      if (isDryish || isSub) return { factor: 1.25, reason: `${species.name} feed heavily on insects` };
      if (fly.category === "streamer") return { factor: 0.85 };
      return { factor: 1.0 };
    case "egg-nymph-feeder":
      if (fly.category === "egg") return { factor: 1.4, reason: `${species.name} key on drifting eggs` };
      if (isSub || fly.category === "worm") return { factor: 1.2, reason: `${species.name} eat nymphs and larvae between egg drops` };
      if (fly.category === "streamer" && models.includes("piscivore")) return { factor: 1.05 };
      if (isDryish) return { factor: 0.4 };
      return { factor: 1.0 };
    case "aggression-striker":
      if (fly.category === "attractor" || fly.category === "streamer" || fly.category === "egg" || fly.category === "wet")
        return { factor: 1.3, reason: `${species.name} stop feeding in the river and strike because they are angry` };
      if (isDryish) return { factor: 0.3 };
      return { factor: 0.9 };
    case "in-river-feeder":
      return { factor: 1.1 };
  }
}

export function recommend(input: QuizInput, limit = 12): QuizResult {
  const river = riverById.get(input.riverId);
  if (!river) throw new Error(`Unknown river ${input.riverId}`);
  const species = speciesById.get(input.speciesId);
  if (!species) throw new Error(`Unknown species ${input.speciesId}`);
  const month = monthOf(input.date);
  const warnings: string[] = [];

  const presenceEntry = river.species.find((s) => s.speciesId === input.speciesId);
  const speciesPresence = {
    present: Boolean(presenceEntry && presenceEntry.months.includes(month)),
    peak: Boolean(presenceEntry && presenceEntry.peakMonths.includes(month)),
    note: presenceEntry?.notes,
    confidence: presenceEntry?.confidence,
  };
  if (!presenceEntry) {
    warnings.push(`${species.name} are not documented in the ${river.name}. What follows assumes general Michigan behavior.`);
  } else if (!speciesPresence.present) {
    warnings.push(`${species.name} are not usually in the ${river.name} in ${monthName(month)}; typical months are ${presenceEntry.months.map(monthName).join(", ")}.`);
  }

  const hatchStatuses = hatchStatusesForRiver(river, input.date, input.conditions);
  const hatchById = new Map(hatchStatuses.map((h) => [h.hatch.id, h]));
  const eggStatuses = eggStatusesForRiver(river, input.date, input.speciesId);
  const eggById = new Map(eggStatuses.map((e) => [e.egg.id, e]));
  const forageNow = forageForMonth(input.date, input.speciesId);
  const forageIds = new Set(forageNow.map((f) => f.id));
  const selected = [...new Set(input.setup.techniques.map(flyBoxTechnique))];
  const neutral = input.setup.other || selected.length === 0;
  const compat = new Set(selected.flatMap((t) => TECHNIQUE_COMPAT[t]));

  const recommendations: Recommendation[] = [];
  for (const fly of flies) {
    if (!fly.species.includes(input.speciesId)) continue;
    const exactTechnique = fly.techniques.some((t) => selected.includes(t));
    const compatible = exactTechnique || fly.techniques.some((t) => compat.has(t));
    if (!compatible && !neutral) continue;
    const reasons: string[] = [];
    let score = fly.priority * 6;
    // Setup: a fly tied for a chosen technique earns points, a merely compatible one loses a few, and "other" is neutral.
    if (exactTechnique) score += 6;
    else if (compatible) score -= 4;

    // 1. Hatch links
    let bestHatch: HatchStatus | undefined;
    for (const id of fly.hatchIds) {
      const hs = hatchById.get(id);
      if (!hs) continue;
      if (!bestHatch || STATUS_POINTS[hs.status] > STATUS_POINTS[bestHatch.status]) bestHatch = hs;
    }
    if (fly.hatchIds.length) {
      if (bestHatch && bestHatch.status !== "off") {
        score += STATUS_POINTS[bestHatch.status];
        reasons.push(
          bestHatch.status === "peak"
            ? `${bestHatch.hatch.commonName} is at peak on this river now`
            : bestHatch.status === "active"
              ? `${bestHatch.hatch.commonName} is hatching on this river`
              : `${bestHatch.hatch.commonName} should start within two weeks`,
        );
        if (bestHatch.gateNote) reasons.push(bestHatch.gateNote);
      } else {
        score -= 20;
      }
    }

    // 2. Egg links
    let bestEgg: EggStatus | undefined;
    for (const id of fly.eggSourceIds) {
      const es = eggById.get(id);
      if (!es) continue;
      if (!bestEgg || (es.peak && !bestEgg.peak) || (es.spawnerPresent && !bestEgg.spawnerPresent)) bestEgg = es;
    }
    if (fly.eggSourceIds.length) {
      if (bestEgg) {
        score += bestEgg.peak ? 42 : 30;
        if (!bestEgg.spawnerPresent) score -= 12;
        reasons.push(
          !bestEgg.spawnerPresent
            ? `Leftover ${bestEgg.egg.name.toLowerCase()} can still be in the drift in ${monthName(month)}, though the spawners have moved on`
            : bestEgg.peak
              ? `${bestEgg.egg.name} are at peak drift in ${monthName(month)}`
              : `${bestEgg.egg.name} are in the drift in ${monthName(month)}`,
        );
      } else {
        score -= 25;
      }
    }

    // 3. Forage links
    const forageHits = fly.forageIds.filter((id) => forageIds.has(id));
    if (fly.forageIds.length) {
      if (forageHits.length) {
        score += 18 + Math.min(forageHits.length, 3) * 3;
        const names = forageHits.slice(0, 2).map((id) => forageNow.find((f) => f.id === id)?.name ?? id);
        reasons.push(`Imitates ${names.join(" and ")}, in season now`);
      } else {
        score -= 15;
      }
    }

    // 4. Explicit months
    if (fly.months.length) {
      if (fly.months.includes(month)) {
        score += 14;
        if (!fly.hatchIds.length && !fly.eggSourceIds.length && !fly.forageIds.length) reasons.push(`In season in ${monthName(month)}`);
      } else {
        score -= 30;
      }
    } else if (!fly.hatchIds.length && !fly.eggSourceIds.length && !fly.forageIds.length) {
      // Untethered fly: modest all-season credit.
      score += 6;
    }

    // 5. Feeding model
    const fw = feedingWeight(species, fly);
    score *= fw.factor;
    if (fw.reason && fw.factor > 1.15) reasons.push(fw.reason);

    // 6. Clarity
    const clarity = input.conditions?.clarity;
    if (clarity && fly.waterClarity !== "any") {
      if (fly.waterClarity === clarity) {
        score += 10;
        reasons.push(clarity === "stained" ? "Sized and colored for stained water" : "A clear-water pattern");
      } else {
        score -= 15;
      }
    }

    // 7. Region
    if (fly.regions.length && !fly.regions.includes(river.region)) score -= 25;

    // 8. Time of day: an angler rigged only for mousing wants night flies; otherwise ignore.
    if (!neutral && selected.length === 1 && selected[0] === "mousing" && fly.category !== "mouse") score -= 20;

    if (score <= 0) continue;
    recommendations.push({ fly, score: Math.round(score), reasons });
  }

  recommendations.sort((a, b) => b.score - a.score || a.fly.name.localeCompare(b.fly.name));

  if (recommendations.length === 0) {
    warnings.push(`Nothing matched ${species.name} with your setup on this date. Try adding a setup or choosing "other".`);
  }

  return {
    river,
    species,
    setup: input.setup,
    date: input.date,
    speciesPresence,
    hatches: hatchStatuses.filter((h) => h.status !== "off"),
    eggs: eggStatuses,
    forage: forageNow,
    recommendations: recommendations.slice(0, limit),
    warnings,
  };
}

export interface MultiRecommendation extends Recommendation {
  /** Species this fly scored for, best first. */
  forSpecies: SpeciesId[];
}

export interface MultiQuizResult {
  river: River;
  speciesList: Species[];
  setup: Setup;
  date: Date;
  perSpecies: QuizResult[];
  hatches: HatchStatus[];
  eggs: EggStatus[];
  forage: Forage[];
  recommendations: MultiRecommendation[];
  warnings: string[];
}

/**
 * Run the engine for several target species and merge. A fly's merged score is
 * its best single-species score plus a small bonus for every additional species
 * it also serves, so versatile patterns rise when an angler is fishing for more
 * than one fish.
 */
export function recommendMulti(input: Omit<QuizInput, "speciesId"> & { speciesIds: SpeciesId[] }, limit = 12): MultiQuizResult {
  const ids = [...new Set(input.speciesIds)];
  if (!ids.length) throw new Error("At least one species is required");
  const perSpecies = ids.map((speciesId) => recommend({ ...input, speciesId }, 200));
  const merged = new Map<string, MultiRecommendation>();
  for (const result of perSpecies) {
    for (const rec of result.recommendations) {
      const existing = merged.get(rec.fly.id);
      const reasons = ids.length > 1 ? rec.reasons.map((r) => `${result.species.name}: ${r}`) : rec.reasons;
      if (!existing) {
        merged.set(rec.fly.id, { ...rec, reasons, forSpecies: [result.species.id] });
      } else {
        existing.forSpecies.push(result.species.id);
        const best = Math.max(existing.score, rec.score);
        existing.score = best + 8;
        if (rec.score > existing.score - 8) {
          existing.forSpecies.sort((a, b) => (a === result.species.id ? -1 : b === result.species.id ? 1 : 0));
        }
        for (const r of reasons) if (existing.reasons.length < 4 && !existing.reasons.includes(r)) existing.reasons.push(r);
      }
    }
  }
  const recommendations = [...merged.values()].sort((a, b) => b.score - a.score || a.fly.name.localeCompare(b.fly.name)).slice(0, limit);
  const eggs = new Map<string, EggStatus>();
  const forageMap = new Map<string, Forage>();
  const warnings = new Set<string>();
  for (const r of perSpecies) {
    for (const e of r.eggs) if (!eggs.has(e.egg.id)) eggs.set(e.egg.id, e);
    for (const f of r.forage) forageMap.set(f.id, f);
    for (const w of r.warnings) warnings.add(w);
  }
  return {
    river: perSpecies[0].river,
    speciesList: perSpecies.map((r) => r.species),
    setup: input.setup,
    date: input.date,
    perSpecies,
    hatches: perSpecies[0].hatches,
    eggs: [...eggs.values()].sort((a, b) => Number(b.peak) - Number(a.peak) || Number(b.spawnerPresent) - Number(a.spawnerPresent)),
    forage: [...forageMap.values()],
    recommendations,
    warnings: [...warnings],
  };
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export function monthName(m: number): string {
  return MONTHS[m - 1] ?? String(m);
}
