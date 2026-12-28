import type { Metadata } from "next";
import Link from "next/link";
import { Map as MapIcon } from "lucide-react";
import { LakeOutlinePlate } from "@/components/lake-outline";
import { MasterAnglerBadges } from "@/components/master-angler-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { REGION_LABELS, Region, lakes, type Lake } from "@/data";
import lakeMaps from "@/data/lake-maps.json";
import { lakeGroups, troutPlants } from "@/lib/lakes";
import { lakeMasterCatches } from "@/lib/master-angler";

export const metadata: Metadata = {
  title: "Lakes",
  description: "Michigan inland lakes: size, depth, the trout and salmon the DNR planted, boat launches, and the current rules.",
};

const fmt = new Intl.NumberFormat("en-US");

export default function LakesPage() {
  const byHand = lakes.filter((l) => l.basis === "researched").length;
  return (
    <div className="mx-auto w-full max-w-7xl space-y-10 px-4 lg:px-8 py-8 sm:py-12">
      <div className="page-head space-y-2">
        <h1 className="display display-page">Lakes</h1>
        <p className="max-w-2xl text-muted-foreground">
          {lakes.length} lakes. We wrote up {byHand} by hand. The rest come from state records: what was planted, how deep they are, where to launch, and the rules.
          Every one has had trout or salmon put in it by the state, nearly all of them since {lakeMaps.recentFrom}. Plenty of others got fish once and none lately. Those aren&apos;t here.
        </p>
        <p className="max-w-2xl text-muted-foreground">We are river people. The fly finder and the hatch calendar don&apos;t cover lakes, and we won&apos;t pretend they do.</p>
        <Link href="/lakes/map" className="atlas-action mt-2">
          <MapIcon className="mr-2 size-4" aria-hidden="true" />
          See them all on the lake map
        </Link>
        <nav aria-label="Lakes by region" className="flex flex-wrap gap-2 pt-2">
          {Region.options.map((region) => {
            const n = lakes.filter((l) => l.region === region).length;
            return n ? (
              <Button key={region} asChild variant="outline" size="sm">
                <a href={`#${region}`}>
                  {REGION_LABELS[region]} ({n})
                </a>
              </Button>
            ) : null;
          })}
        </nav>
      </div>
      {Region.options.map((region) => {
        const list = lakes.filter((l) => l.region === region);
        if (!list.length) return null;
        const groups = lakeGroups(list);
        return (
          <section key={region} id={region} className="scroll-mt-20 space-y-3">
            <h2 className="display display-sm">{REGION_LABELS[region]}</h2>
            {groups.map((g) => (
              <div key={g.id} className="space-y-3">
                {g.name || groups.length > 1 ? (
                  <h3 className="pt-3 text-sm font-medium text-muted-foreground">
                    {g.name ?? "Other lakes"} ({g.lakes.length})
                  </h3>
                ) : null}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {g.lakes.map((l) => (
                    <LakeCard key={l.id} lake={l} />
                  ))}
                </div>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}

function LakeCard({ lake }: { lake: Lake }) {
  const plants = troutPlants(lake);
  return (
    <Link href={`/lakes/${lake.id}`} className="group card-link-wrap">
      <Card className="h-full pt-0 transition-colors group-hover:bg-muted/40">
        <LakeOutlinePlate lake={lake} className="h-44 border-b border-ink/15" />
        <CardHeader>
          <CardTitle className="text-base">{lake.name}</CardTitle>
          <CardDescription>
            {[
              lake.locale,
              lake.acres ? `${fmt.format(lake.acres)} acres` : null,
              lake.maxDepthFt ? `${lake.depthIsFloor ? "at least " : ""}${lake.maxDepthFt} ft deep` : null,
              lake.basis === "researched" ? "written up by hand" : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="space-y-1.5">
            <p className="text-muted-foreground">{plants.length ? "Trout and salmon, last planted" : "No trout or salmon plants found"}</p>
            {plants.length ? (
              <div className="flex flex-wrap gap-1">
                {plants.map((p) => (
                  <Badge key={p.species} variant="secondary" className="text-[0.75rem]">
                    {p.species} {p.last}
                  </Badge>
                ))}
              </div>
            ) : null}
          </div>
          <MasterAnglerBadges catches={lakeMasterCatches(lake.id)} />
        </CardContent>
      </Card>
    </Link>
  );
}
