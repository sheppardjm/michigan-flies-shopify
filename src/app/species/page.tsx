import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InsectThumb } from "@/components/insect-photo";
import { MonthGrid } from "@/components/month-grid";
import { species } from "@/data";
import { getSpeciesPhotos } from "@/lib/photos";

export const metadata: Metadata = {
  title: "Fish",
  description: "How brown trout, brook trout, steelhead, and the salmon feed in Michigan rivers, and when they run and spawn.",
};

export default function SpeciesIndexPage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 lg:px-8 py-8 sm:py-12">
      <div className="page-head page-head-teal space-y-2">
        <h1 className="display display-page">Fish</h1>
        <p className="max-w-2xl text-muted-foreground">
          Eight species, four feeding models. One fish matches the hatch, one hunts sculpins, one keys on eggs, and one is only angry. Which one you are after decides the fly box more than the calendar does.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {species.map((s) => {
          const hero = getSpeciesPhotos(s.id).adults[0];
          return (
            <Link key={s.id} href={`/species/${s.id}`} className="group card-link-wrap">
              <Card className="h-full transition-colors group-hover:bg-muted/40">
                <CardHeader>
                  <div className="flex items-start gap-3">
                    {hero ? <InsectThumb photo={hero} alt={s.name} className="size-16 shrink-0" sizes="64px" /> : <div className="size-16 shrink-0 rounded-lg bg-muted" aria-hidden />}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base">{s.name}</CardTitle>
                        <Badge variant="secondary">{s.feedingModel.replace(/-/g, " ")}</Badge>
                      </div>
                      <CardDescription className="italic">{s.scientificName}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-muted-foreground">
                  <p>{s.dietSummary}</p>
                  {s.spawn ? (
                    <div className="space-y-1">
                      <p className="text-xs">Spawn</p>
                      <MonthGrid active={s.spawn.months} compact />
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
