import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CardPhoto } from "@/components/insect-photo";
import { MonthGrid } from "@/components/month-grid";
import { species } from "@/data";
import { getSpeciesPhotos } from "@/lib/photos";

export const metadata: Metadata = {
  title: "Fish",
  description: "How brown trout, brook trout, lake trout, splake, steelhead, and the salmon feed in Michigan rivers, and when they run and spawn.",
};

/** Photos that hold up in a wide crop, where the first on file does not. */
const CARD_PHOTO: Record<string, { photoId?: number; position?: string }> = {
  chinook: { photoId: 432626885 },
  "pink-salmon": { position: "50% 18%" },
};

export default function SpeciesIndexPage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 lg:px-8 py-8 sm:py-12">
      <div className="page-head page-head-teal space-y-2">
        <h1 className="display display-page">Fish</h1>
        <p className="max-w-2xl text-muted-foreground">
          Ten species, four feeding models. One fish matches the hatch, one hunts sculpins, one keys on eggs, and one is only angry. Which one you are after decides the fly box more than the calendar does.
        </p>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {species.map((s) => {
          const { adults } = getSpeciesPhotos(s.id);
          const pick = CARD_PHOTO[s.id];
          const hero = adults.find((p) => p.photoId === pick?.photoId) ?? adults[0];
          return (
            <Link key={s.id} href={`/species/${s.id}`} className="group card-link-wrap">
              <Card className="h-full pt-0 transition-colors group-hover:bg-muted/40">
                <CardPhoto photo={hero} position={pick?.position} alt="" sizes="(min-width: 1280px) 600px, (min-width: 768px) 50vw, 100vw" />
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="display display-sm">{s.name}</CardTitle>
                    <Badge variant="secondary">{s.feedingModel.replace(/-/g, " ")}</Badge>
                  </div>
                  <CardDescription className="italic">{s.scientificName}</CardDescription>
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
