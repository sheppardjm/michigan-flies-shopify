import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ConditionsPanel } from "@/components/conditions-panel";
import { EvidenceBadge } from "@/components/evidence-badge";
import { FlyCard } from "@/components/fly-card";
import { PlateReveal } from "@/components/wall/plate-reveal";
import { ResultsLoading } from "@/components/results-loading";
import { InsectThumb } from "@/components/insect-photo";
import { StatusBadge } from "@/components/status-badge";
import { getHatchHero } from "@/lib/photos";
import { REGION_LABELS, REGULATION_LABELS, SpeciesId, TECHNIQUE_LABELS, riverById, speciesById, type River } from "@/data";
import { getRiverConditions } from "@/lib/conditions";
import { PRESENCE_EVIDENCE } from "@/lib/presence-evidence";
import { ANY_FISH, describeSetup, parseSetup, recommendMulti, resolveSpecies, serializeSetup, type Setup } from "@/lib/recommend";
import { closureWarning } from "@/lib/open-today";
import { formatDate, formatPeak, formatWindow, parseIsoDate, toUtcDay } from "@/lib/season";
import { getProductsByHandles } from "@/lib/shopify/products";

export const metadata: Metadata = { title: "Your flies" };

function parseParams(sp: Record<string, string | string[] | undefined>) {
  const river = typeof sp.river === "string" ? riverById.get(sp.river) : undefined;
  const setup = parseSetup(sp.setup);
  if (!river || !setup) return null;
  const date = parseIsoDate(typeof sp.date === "string" ? sp.date : undefined);
  const { ids: speciesIds, any } = resolveSpecies(sp.species, river, date);
  if (!speciesIds.length) return null;
  return { river, speciesIds, setup, date, any };
}

export default async function ResultsPage({ searchParams }: PageProps<"/quiz/results">) {
  const sp = await searchParams;
  const parsed = parseParams(sp);
  if (!parsed) notFound();
  const { river, speciesIds, setup, date, any } = parsed;
  const speciesNames = speciesIds.map((id) => speciesById.get(id)?.name ?? id);

  const closure = closureWarning(river, date);

  // Live conditions only help when the trip is within the forecast horizon.
  const daysOut = Math.round((date.getTime() - toUtcDay(new Date()).getTime()) / 86_400_000);
  const useLive = daysOut >= -1 && daysOut <= 7;

  const editHref = `/quiz?${new URLSearchParams({ river: river.id, date: date.toISOString().slice(0, 10), species: any ? ANY_FISH : speciesIds.join(","), setup: serializeSetup(setup) })}`;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 lg:px-8 py-8 sm:py-12">
      <div className="page-head mb-10 flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-3xl space-y-3">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
            <Link href="/quiz" className="hover:underline">
              Fly finder
            </Link>
            {" / "}
            <span aria-current="page">Results</span>
          </nav>
          <h1 className="display display-page">
            <span className="block">
              {any ? "Whatever’s in" : joinNames(speciesNames)}
              <span className="sr-only">, </span>
            </span>
            <span className="block">{river.name}</span>
          </h1>
          <p className="text-muted-foreground">
            {formatDate(date)} · {describeSetup(setup, TECHNIQUE_LABELS)} · {REGION_LABELS[river.region]}
            {any ? ` · fish in the river this month: ${joinNames(speciesNames)}` : ""}
            {river.offsetDays !== 0 ? ` · hatch timing ${river.offsetDays > 0 ? "+" : ""}${river.offsetDays} days vs. Au Sable` : ""}
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href={editHref}>Change answers</Link>
        </Button>
      </div>

      {closure ? (
        <Alert variant="destructive" className="mb-8">
          <AlertTitle>Fishing season</AlertTitle>
          <AlertDescription>
            <p>
              {closure}{" "}
              <Link href={`/rivers/${river.id}`}>Rules for this river</Link>
            </p>
          </AlertDescription>
        </Alert>
      ) : null}

      <Suspense fallback={<ResultsLoading river={river.name} live={useLive} />}>
        <Results river={river} speciesIds={speciesIds} setup={setup} date={date} useLive={useLive} />
      </Suspense>
    </div>
  );
}

async function Results({
  river,
  speciesIds,
  setup,
  date,
  useLive,
}: {
  river: River;
  speciesIds: SpeciesId[];
  setup: Setup;
  date: Date;
  useLive: boolean;
}) {
  const conditions = useLive ? await getRiverConditions(river) : null;
  const result = recommendMulti({
    riverId: river.id,
    date,
    speciesIds,
    setup,
    conditions: conditions ? { waterTempF: conditions.waterTempF, agdd50: conditions.gdd?.current[50] ?? null } : undefined,
  });
  const products = await getProductsByHandles(result.recommendations.map((r) => r.fly.shopifyHandle ?? r.fly.id)).catch(() => new Map());
  const multi = result.speciesList.length > 1;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-8">
        {result.warnings.map((w) => (
          <Alert key={w}>
            <AlertTitle>Heads up</AlertTitle>
            <AlertDescription>{w}</AlertDescription>
          </Alert>
        ))}

        <section className="plate space-y-5 p-4 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-1">
            <h2 className="plate-title text-[1.5rem] sm:text-[1.75rem]">Top flies</h2>
            <p className="text-[0.8125rem] text-cream-dim">
              Ranked by hatch, egg, and forage timing for this river and your setup{multi ? "; flies that serve more than one species rank higher" : ""}
            </p>
          </div>
          {result.recommendations.length ? (
            <PlateReveal>
              <div className="grid gap-4 sm:grid-cols-2">
                {result.recommendations.map((r, i) => (
                  <FlyCard
                    key={r.fly.id}
                    fly={r.fly}
                    reasons={r.reasons}
                    score={r.score}
                    rank={i + 1}
                    product={products.get(r.fly.shopifyHandle ?? r.fly.id) ?? null}
                    tags={multi ? r.forSpecies.map((id) => speciesById.get(id)?.name ?? id) : undefined}
                  />
                ))}
              </div>
            </PlateReveal>
          ) : (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">Nothing matches. Try a different setup.</CardContent>
            </Card>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="display display-sm">What is happening on the river</h2>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Hatches</CardTitle>
              <CardDescription>Windows shifted for {river.name}. Where we have a local chart, we use that instead.</CardDescription>
            </CardHeader>
            <CardContent>
              {result.hatches.length ? (
                <ul className="divide-y divide-border">
                  {result.hatches.map((h) => (
                    <li key={h.hatch.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                      <div className="flex items-center gap-2">
                        {getHatchHero(h.hatch.id) ? (
                          <InsectThumb photo={getHatchHero(h.hatch.id)!} alt={h.hatch.commonName} className="size-9" sizes="36px" />
                        ) : null}
                        <StatusBadge status={h.status} />
                        <Link href={`/hatches/${h.hatch.id}`} className="font-medium hover:underline">
                          {h.hatch.commonName}
                        </Link>
                        <span className="text-muted-foreground">
                          #{Math.min(...h.hatch.hookSizes)}–{Math.max(...h.hatch.hookSizes)}
                        </span>
                        <EvidenceBadge evidence={h.hatch.evidence} />
                      </div>
                      <span className="font-mono text-xs text-muted-foreground">
                        {formatWindow(h.window, h.offsetDays)}
                        {formatPeak(h.window, h.offsetDays) ? ` · peak ${formatPeak(h.window, h.offsetDays)}` : ""}
                        {h.overridden ? " · local chart" : ""}
                      </span>
                      {h.gateNote ? <p className="w-full text-xs text-muted-foreground">{h.gateNote}</p> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No insect hatches in the calendar for this date. It happens a good deal.</p>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-3 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Eggs in the drift</CardTitle>
              </CardHeader>
              <CardContent>
                {result.eggs.length ? (
                  <ul className="space-y-2 text-sm">
                    {result.eggs.map((e) => (
                      <li key={e.egg.id} className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{e.egg.name}</span>
                          {e.peak ? <Badge>Peak</Badge> : null}
                          {!e.spawnerPresent ? <Badge variant="outline">Spawner not documented here this month</Badge> : null}
                          <EvidenceBadge evidence={e.egg.evidence} />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {e.egg.eggDiameterMm ? `${e.egg.eggDiameterMm[0]}–${e.egg.eggDiameterMm[1]} mm · ` : ""}
                          {e.egg.freshColors.join(", ")}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">None of these fish are dropping eggs here this month.</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Forage in season</CardTitle>
              </CardHeader>
              <CardContent>
                {result.forage.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {result.forage.map((f) => (
                      <Badge key={f.id} variant="secondary">
                        {f.name}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Nothing worth naming besides insects.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </section>
      </div>

      <aside className="space-y-4">
        {conditions ? (
          <ConditionsPanel conditions={conditions} />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Live conditions</CardTitle>
              <CardDescription>
                Your date is outside the seven-day forecast window, so this is the calendar and the regional offsets and nothing more. Come back the week of your trip. We will have water temperature and degree days by then, and they may disagree.
              </CardDescription>
            </CardHeader>
          </Card>
        )}
        {result.perSpecies.map((r) => (
          <Card key={r.species.id}>
            <CardHeader>
              <CardTitle className="text-base">{r.species.name} here</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>
                {r.speciesPresence.present ? (r.speciesPresence.peak ? "Peak month for this river." : "Present this month.") : "Not typical this month."}
                {r.speciesPresence.confidence ? <span className="ml-1 text-xs text-muted-foreground">Evidence: {PRESENCE_EVIDENCE[r.speciesPresence.confidence].replace(/^[AI]/, (c) => c.toLowerCase())}</span> : null}
              </p>
              {r.speciesPresence.note ? <p className="text-muted-foreground">{r.speciesPresence.note}</p> : null}
              <Separator />
              <p className="line-clamp-4 text-muted-foreground">{r.species.dietSummary}</p>
              <Link href={`/species/${r.species.id}`} className="text-primary underline-offset-4 hover:underline">
                About {r.species.name.toLowerCase()}
              </Link>
            </CardContent>
          </Card>
        ))}
        {river.sections.length ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Gear rules on this water</CardTitle>
              <CardDescription>From the 2026 digest. Verify with the DNR.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                {river.sections.map((s) => (
                  <li key={`${s.name}|${s.season ?? ""}`}>
                    <p className="font-medium">{s.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {REGULATION_LABELS[s.regulation]}
                      {s.catchAndRelease ? " · catch and release" : ""}
                      {s.season ? ` · ${s.season}` : s.openAllYear ? " · open all year" : ""}
                    </p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}
        <Button asChild variant="outline" className="w-full">
          <Link href={`/rivers/${river.id}`}>River profile</Link>
        </Button>
      </aside>
    </div>
  );
}

function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

