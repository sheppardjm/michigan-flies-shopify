import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { EvidenceBadge } from "@/components/evidence-badge";
import { InsectThumb } from "@/components/insect-photo";
import { PlateReveal } from "@/components/wall/plate-reveal";
import { CounterCard, type CounterRiver } from "@/components/wall/counter-card";
import { HatchBoard } from "@/components/wall/hatch-board";
import { OpenStateMap, TodayMark } from "@/components/wall/open-state-map";
import { OxbowRiver } from "@/components/brand/oxbow";
import { FlyMark } from "@/components/brand/fly-mark";
import { CATEGORY_LABELS, FlyCategory, REGION_LABELS, Region, TECHNIQUE_LABELS, Technique, eggSourceById, flies, flyById, forageById, hatchById, rivers, species, speciesById } from "@/data";
import { collectionById } from "@/data/collections";
import { fieldPhotoById, fieldPhotosFor } from "@/data/field-photos";
import { FieldGallery } from "@/components/field-gallery";
import { FlyPlaceholder } from "@/components/fly-placeholder";
import { flyPhotoSrc, getFlyReferenceHero } from "@/lib/fly-photos";
import { getHatchHero } from "@/lib/photos";
import { RIVER_TODAY_WORDS, riverToday, type RiverToday } from "@/lib/open-today";
import { formatUsd, priceFor } from "@/lib/pricing";
import { michiganDay } from "@/lib/river-regs";
import { formatDate, toIsoDate } from "@/lib/season";

export const revalidate = 1800;

const REGION_ORDER: Region[] = ["northwest-lp", "northeast-lp", "southwest-lp", "southeast-lp", "upper-peninsula"];
const WORDS: RiverToday[] = ["open", "part", "closed", "special", "check"];

export default function HomePage() {
  const now = new Date();
  // The day turns over at midnight in Michigan, not in Greenwich.
  const rulesDay = michiganDay(now);
  const riverOptions: CounterRiver[] = rivers.map((r) => ({ id: r.id, name: r.name, region: r.region, speciesIds: r.species.map((s) => s.speciesId) }));
  const speciesOptions = species.map((s) => ({ id: s.id, label: s.name.replace(" (resident)", "") }));
  const techniqueOptions = Technique.options.map((t) => ({ id: t, label: TECHNIQUE_LABELS[t] }));
  const batch = collectionById.get("two-hearted-first-batch");
  const popular = (batch?.flies ?? []).slice(0, 8).map((f) => flyById.get(f.flyId)).filter((f): f is NonNullable<typeof f> => Boolean(f));
  const word = new Map(rivers.map((r) => [r.id, riverToday(r.id, rulesDay)]));
  const count = (w: RiverToday) => rivers.filter((r) => word.get(r.id) === w).length;
  const hero = fieldPhotoById.get("steelhead-kyped-buck");
  const prints = fieldPhotosFor({ role: "home" });

  return (
    <>
      {/* The question, the finder, and a fish */}
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-field">
          <OxbowRiver className="hero-river" />
          <div className="hero-copy">
            <h1 id="hero-title" className="display display-xl">
              What should be on the end of my line?
            </h1>
            <p className="hero-line">Tell us the river and the day. You get a ranked box and the reasons. The fish may see it differently.</p>
            <CounterCard rivers={riverOptions} species={speciesOptions} techniques={techniqueOptions} regionLabels={REGION_LABELS} today={toIsoDate(rulesDay)} />
          </div>
        </div>
        {hero ? (
          <figure className="hero-photo">
            <Image src={hero.file} alt={hero.alt} fill priority sizes="(min-width: 1024px) 46vw, 100vw" className="object-cover" />
            <figcaption>{hero.caption} Two Hearted River, on a fly we tied.</figcaption>
          </figure>
        ) : null}
      </section>

      {/* What the rules allow today, on the whole state */}
      <section className="open-band" aria-labelledby="open-title">
        <div className="band open-grid">
          <div className="open-map-wrap">
            <h2 id="open-title" className="display display-lg">
              What’s open today
            </h2>
            <p className="mt-4 max-w-xl text-lg font-medium">
              {formatDate(rulesDay)}. Of the {rivers.length} rivers and streams on this site, {count("open")} are open on every stretch, {count("part")} are open on some, and {count("closed")} are closed to fishing.
              {count("special") ? ` ${count("special")} ${count("special") === 1 ? "has" : "have"} special rules.` : ""}
              {count("check") ? ` For ${count("check")}, check the DNR guide.` : ""}
            </p>
            <Link href="/rivers/map" className="mt-6 block" aria-label="Open the river map">
              <OpenStateMap day={rulesDay} title="Michigan drawn by its trout and salmon rivers, each stretch marked for what the rules allow today" />
            </Link>
            <ul className="open-key">
              <li>
                <span className="line-key line-key-open" /> Open
              </li>
              <li>
                <span className="line-key line-key-release" /> Open, some fish must go back
              </li>
              <li>
                <span className="line-key line-key-closed" /> Closed to fishing
              </li>
            </ul>
            <p className="mt-3 max-w-xl text-sm">
              Trout and salmon rules only, from the 2026 Michigan Fishing Regulations. Each river page lists its stretches and limits. Confirm with the DNR guide before you fish.
            </p>
          </div>

          <div className="open-list">
            <ul className="open-marks" aria-label="Key to the list">
              {WORDS.filter((w) => count(w)).map((w) => (
                <li key={w}>
                  <TodayMark word={w} /> {RIVER_TODAY_WORDS[w]}
                </li>
              ))}
            </ul>
            {REGION_ORDER.map((region) => {
              // The reaches profiled by hand; the streams built from DNR records are on the rivers page.
              const all = rivers.filter((r) => r.region === region);
              const list = all.filter((r) => r.basis === "researched");
              return (
                <section key={region} aria-label={REGION_LABELS[region]}>
                  {/* Folded on a phone; always laid open on a wide screen (globals.css). */}
                  <details className="open-region">
                    <summary>
                      <h3 className="display display-sm">{REGION_LABELS[region]}</h3>
                    </summary>
                    <ul>
                      {list.map((r) => {
                        const w = word.get(r.id) ?? "check";
                        return (
                          <li key={r.id}>
                            <Link href={`/rivers/${r.id}`}>
                              <TodayMark word={w} />
                              <span>
                                {r.name}
                                <span className="sr-only">: {RIVER_TODAY_WORDS[w]}</span>
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                  {all.length > list.length ? (
                    <Link href={`/rivers#${region}`} className="open-all">
                      All {all.length} rivers and streams
                    </Link>
                  ) : null}
                </section>
              );
            })}
          </div>
        </div>
      </section>

      <Suspense fallback={<div className="hatch-band min-h-[44rem]" />}>
        <PlateReveal>
          <HatchBoard today={rulesDay} />
        </PlateReveal>
      </Suspense>

      {/* Our own fish, edge to edge */}
      <section className="catch-wall" aria-labelledby="catch-title">
        <div className="catch-words">
          <h2 id="catch-title" className="display display-lg">
            Caught on our flies
          </h2>
          <p>Every fish here came out of the Two Hearted on a pattern tied at our bench. The fish that didn&apos;t are not pictured. It doesn&apos;t work every day. Nothing does.</p>
          <Link href="/rivers/two-hearted" className="arrow-link">
            Fish the Two Hearted
          </Link>
        </div>
        <FieldGallery photos={prints.slice(0, 3)} listClassName="catch-prints" sizes="(min-width: 1024px) 25vw, (min-width: 640px) 34vw, 80vw" />
      </section>

      {/* The first batch */}
      <section className="py-16 sm:py-24" aria-labelledby="popular-title">
        <div className="band">
          <div className="grid gap-4 lg:grid-cols-2 lg:items-end">
            <h2 id="popular-title" className="display display-lg">
              First off the bench
            </h2>
            <p className="max-w-lg text-muted-foreground">
              These come from the Two Hearted box, our first batch. Each fly is shown with the natural it imitates and a grade for the evidence behind it. The order is ours for now. Once checkout opens, sales will tell us we were wrong.
            </p>
          </div>
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {popular.map((fly) => {
            const photo = getFlyReferenceHero(fly.id);
            const natural = fly.hatchIds.map((id) => hatchById.get(id)).find(Boolean);
            const naturalPhoto = natural ? getHatchHero(natural.id) : null;
            const naturalLabel =
              natural?.commonName ??
              forageById.get(fly.forageIds[0] ?? "")?.name ??
              eggSourceById.get(fly.eggSourceIds[0] ?? "")?.name ??
              `${CATEGORY_LABELS[fly.category]}, no single natural`;
            return (
              <li key={fly.id} className="group">
                <Link href={`/shop/${fly.id}`} className="block">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-wash">
                    {photo ? (
                      <>
                        <Image src={flyPhotoSrc(photo, "thumb")} alt={`${fly.name} (reference photo)`} fill sizes="(min-width: 1280px) 320px, (min-width: 1024px) 25vw, 50vw" className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 motion-reduce:transform-none" />
                        <span className="absolute left-2 top-2 rounded-sm bg-paper/95 px-1.5 py-1 text-[0.75rem] font-medium leading-none text-ink-2">
                          Reference photo, not our tie
                        </span>
                      </>
                    ) : (
                      <FlyPlaceholder category={fly.category} name={fly.name} />
                    )}
                  </div>
                  <div className="pt-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="display display-xs decoration-2 underline-offset-[0.15em] group-hover:underline">{fly.name}</h3>
                      <EvidenceBadge evidence={fly.evidence} />
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                      {fly.species
                        .slice(0, 3)
                        .map((s) => speciesById.get(s)?.name.split(" ")[0])
                        .join(" · ")}
                      {fly.species.length > 3 ? ` · +${fly.species.length - 3}` : ""}
                    </p>
                    <div className="mt-1.5 flex h-6 items-center gap-1.5 text-xs text-muted-foreground">
                      {naturalPhoto && natural ? <InsectThumb photo={naturalPhoto} alt="" className="size-6 shrink-0 rounded-sm border border-rule" sizes="24px" /> : null}
                      <span className="line-clamp-1">
                        <span className="text-ink">{naturalLabel}</span>
                        {natural || fly.forageIds.length || fly.eggSourceIds.length ? " · the natural" : ""}
                      </span>
                    </div>
                    <p className="mt-3 text-sm tabular-nums">
                      <span className="text-base font-bold text-ink">{formatUsd(priceFor(fly))}</span> <span className="text-muted-foreground">each, provisional</span>
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
          <p className="mt-12">
            <Link href="/collections/two-hearted-first-batch" className="solid-link">
              See the whole Two Hearted box
            </Link>
          </p>
        </div>
      </section>

      {/* Every kind of fly */}
      <section className="kinds-band" aria-labelledby="kinds-title">
        <div className="band">
          <div className="band-head">
            <h2 id="kinds-title" className="display display-lg">
              {flies.length} patterns
            </h2>
            <Link href="/flies" className="arrow-link">
              See them all
            </Link>
          </div>
          <ul className="kinds">
            {FlyCategory.options.filter((c) => flies.some((f) => f.category === c)).map((c) => (
              <li key={c}>
                <Link href={`/shop#${c}`}>
                  <FlyMark category={c} />
                  <span>{CATEGORY_LABELS[c]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* How to read the grades */}
      <section className="py-16 sm:py-24" aria-labelledby="evidence-title">
        <div className="band grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <h2 id="evidence-title" className="display display-lg">
              How much to trust each line
            </h2>
            <p className="mt-5 max-w-md text-muted-foreground">
              Water temperatures are USGS provisional readings. The calendar shifts by river region, and within a week of your date the water temperature gets the last word.{" "}
              <Link href="/about-the-data" className="underline">
                About the data
              </Link>
              .
            </p>
          </div>
          <dl className="trust">
            <div>
              <EvidenceBadge evidence="S" />
              <dt>Scientific or agency</dt>
              <dd>
                Peer-reviewed papers, Michigan DNR reports and weir counts, university checklists, USGS gauges. For hatches the pile is thin: Hex degree days, Michigan caddis being date-driven, a steelhead movement model, two DNR diet studies.
              </dd>
            </div>
            <div>
              <EvidenceBadge evidence="A" />
              <dt>Angler consensus</dt>
              <dd>Fly shop hatch charts, guides, magazines. Most Michigan-specific dates rest here. We say so and don&apos;t dress it up.</dd>
            </div>
            <div>
              <EvidenceBadge evidence="I" />
              <dt>Inferred</dt>
              <dd>No source spoke to Michigan, so we reasoned our way there. It is marked. Weigh it yourself.</dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  );
}
