import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EvidenceBadge } from "@/components/evidence-badge";
import { FishPhotos } from "@/components/fish-photos";
import { FieldGallery } from "@/components/field-gallery";
import { fieldPhotosFor } from "@/data/field-photos";
import { FlyCard } from "@/components/fly-card";
import { MasterAnglerFish } from "@/components/master-angler-fish";
import { MonthGrid } from "@/components/month-grid";
import { RowTable } from "@/components/row-table";
import { SourceList } from "@/components/source-list";
import { SpeciesId, eggSources, flies, lakes, riverById, rivers, species, speciesById } from "@/data";
import { lakesHolding } from "@/lib/lakes";
import { STOCKING_RECENT_FROM } from "@/lib/stocking";
import { getSpeciesPhotos } from "@/lib/photos";
import { monthName } from "@/lib/recommend";

/** Fish of the lakes that turn up in rivers. What is said of their food and flies is hedged, and their lakes are listed. */
const LAKE_FISH: Partial<Record<SpeciesId, { flies: ReactNode }>> = {
  "lake-trout": {
    flies: (
      <>
        Clousers and Deceivers are what a <cite>Fly Fisherman</cite> writer and a Lake Huron guide throw at them, mostly in lakes and harbors. The other baitfish are our pick, for what the fish eat. So are the egg flies, because so many river fish
        come on spawn and beads.
      </>
    ),
  },
  splake: {
    flies: "All of these are our guess. Nobody we read says what fly to throw. The baitfish are for the smelt and spoons they get caught on, the egg flies are for the spawn, and a Woolly Bugger has fooled dumber and smarter fish than this.",
  },
};

export function generateStaticParams() {
  return species.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: PageProps<"/species/[id]">): Promise<Metadata> {
  const { id } = await params;
  const s = speciesById.get(id as SpeciesId);
  if (!s) return {};
  return { title: s.name, description: s.description };
}

export default async function SpeciesPage({ params }: PageProps<"/species/[id]">) {
  const { id } = await params;
  const parsed = SpeciesId.safeParse(id);
  const s = parsed.success ? speciesById.get(parsed.data) : undefined;
  if (!s) notFound();
  const topFlies = flies.filter((f) => f.species.includes(s.id)).sort((a, b) => b.priority - a.priority).slice(0, 8);
  const where = rivers.filter((r) => r.species.some((x) => x.speciesId === s.id));
  const eggsEaten = eggSources.filter((e) => e.eatenBy.includes(s.id));
  const photos = getSpeciesPhotos(s.id);
  const lakeFish = LAKE_FISH[s.id];
  const inLakes = lakeFish ? lakesHolding(lakes, s.name, STOCKING_RECENT_FROM) : [];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-4 lg:px-8 py-8 sm:py-12">
      <div className="page-head page-head-teal space-y-3">
        <p className="text-sm text-muted-foreground">
          <Link href="/species" className="hover:underline">
            Fish
          </Link>
        </p>
        <h1 className="display display-page">{s.name}</h1>
        <p className="italic text-muted-foreground">{s.scientificName}</p>
        <p className="max-w-3xl">{s.description}</p>
        <div className="flex flex-wrap gap-1.5">
          <Badge>{s.feedingModel.replace(/-/g, " ")}</Badge>
          {s.secondaryFeedingModel ? <Badge variant="secondary">{s.secondaryFeedingModel.replace(/-/g, " ")}</Badge> : null}
        </div>
        <Button asChild>
          <Link href={`/quiz?species=${s.id}`}>Find flies for {s.name.toLowerCase()}</Link>
        </Button>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-8">
          <section>
            {(() => {
              const ours = fieldPhotosFor({ speciesId: s.id, role: "species" }).slice(0, 8);
              if (!ours.length) return null;
              const waters = [...new Set(ours.map((p) => (riverById.get(p.riverId)?.name ?? p.riverId).replace(/\s*\(.*\)$/, "")))];
              const from = waters.length > 1 ? `${waters.slice(0, -1).join(", ")} and the ${waters[waters.length - 1]}` : waters[0];
              return (
                <div className="mb-6 space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Ours, from the {from}.{ours.every((p) => p.tookOurFly) ? (ours.length === 1 ? " It took a fly we tied." : " Each took a fly we tied.") : ""}
                  </p>
                  <FieldGallery photos={ours} listClassName="grid grid-cols-2 gap-4 sm:max-w-md" sizes="(min-width: 640px) 220px, 45vw" />
                </div>
              );
            })()}
            <FishPhotos name={s.name} adults={photos.adults} juveniles={photos.juveniles} />
          </section>

          <section className="space-y-3">
            <h2 className="display display-sm">{lakeFish ? "What they eat, and what they take" : "What they eat in the river"}</h2>
            <p className="text-sm text-muted-foreground">{s.dietSummary}</p>
            <RowTable
              titleLabel="Food"
              stripLabel="Months"
              factLabels={["Evidence"]}
              rows={s.diet.map((d, i) => ({
                key: String(i),
                title: <span className="text-sm">{d.items.join(", ")}</span>,
                strip: <MonthGrid active={d.months} compact />,
                facts: [{ label: "Evidence", value: <EvidenceBadge evidence={d.evidence} /> }],
              }))}
            />
          </section>

          <section className="space-y-3">
            <h2 className="display display-sm">Runs and spawn</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {s.runs.map((r, i) => (
                <Card key={i}>
                  <CardHeader>
                    <CardTitle className="text-sm capitalize">{r.type} run</CardTitle>
                    <CardDescription>{r.notes}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-1">
                    <MonthGrid active={r.months} peak={r.peakMonths} compact />
                    <EvidenceBadge evidence={r.evidence} />
                  </CardContent>
                </Card>
              ))}
              {s.spawn ? (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Spawning</CardTitle>
                    <CardDescription>
                      {s.spawn.months.map(monthName).join(", ")}
                      {s.spawn.waterTempF ? ` · ${s.spawn.waterTempF[0]}–${s.spawn.waterTempF[1]} °F` : ""}
                      {s.spawn.eggDiameterMm ? ` · eggs ${s.spawn.eggDiameterMm[0]}–${s.spawn.eggDiameterMm[1]} mm` : ""}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <MonthGrid active={s.spawn.months} compact />
                    {s.spawn.eggColors.length ? <p className="text-xs text-muted-foreground">Egg colors: {s.spawn.eggColors.join(", ")}</p> : null}
                    {s.spawn.notes ? <p className="text-xs text-muted-foreground">{s.spawn.notes}</p> : null}
                    <EvidenceBadge evidence={s.spawn.evidence} />
                  </CardContent>
                </Card>
              ) : null}
            </div>
            {s.regulationsNote ? <p className="text-sm text-muted-foreground">{s.regulationsNote}</p> : null}
          </section>

          <MasterAnglerFish species={s} />

          <section className="space-y-3">
            <h2 className="display display-sm">{lakeFish ? "Flies to try" : "Staple flies"}</h2>
            {lakeFish ? <p className="text-sm text-muted-foreground">{lakeFish.flies}</p> : null}
            <div className="grid gap-4 sm:grid-cols-2">
              {topFlies.map((f) => (
                <FlyCard key={f.id} fly={f} />
              ))}
            </div>
            <Button asChild variant="outline">
              <Link href={`/flies?species=${s.id}`}>All {s.name.toLowerCase()} flies</Link>
            </Button>
          </section>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Where to find them</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="columns-2 space-y-1 text-sm">
                {where.map((r) => (
                  <li key={r.id}>
                    <Link href={`/rivers/${r.id}`} className="underline-offset-4 hover:underline">
                      {r.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
          {inLakes.length ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Inland lakes that have them</CardTitle>
                <CardDescription>Planted or caught since {STOCKING_RECENT_FROM}{s.id === "splake" ? "" : ", or wild"}.</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="columns-2 space-y-1 text-sm">
                  {inLakes.map((l) => (
                    <li key={l.id}>
                      <Link href={`/lakes/${l.id}`} className="underline-offset-4 hover:underline">
                        {l.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
          {eggsEaten.length ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{lakeFish ? "Eggs they may take" : "Eggs they key on"}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  {eggsEaten.map((e) => (
                    <li key={e.id}>
                      <p className="font-medium">{e.name}</p>
                      <MonthGrid active={e.months} peak={e.peakMonths} compact />
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
          <SourceList sources={s.sources} />
        </aside>
      </div>
    </div>
  );
}
