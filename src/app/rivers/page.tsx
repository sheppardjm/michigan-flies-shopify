import type { Metadata } from "next";
import Link from "next/link";
import { Map as MapIcon } from "lucide-react";
import { MasterAnglerBadges } from "@/components/master-angler-badges";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RiverAtlasInline } from "@/components/river-atlas-inline";
import { RiverAtlasKey } from "@/components/river-atlas-key";
import { RiverMap, RiverMapDefs } from "@/components/river-map";
import { REGION_LABELS, Region, STOCKED_STREAMS_META, rivers, speciesById, type River } from "@/data";
import { riverMasterCatches } from "@/lib/master-angler";

export const metadata: Metadata = {
  title: "Rivers",
  description: "Michigan trout, steelhead, and salmon rivers, and every stream the DNR plants with trout, with hatch timing, species by month, gauges, and gear rules.",
};

const ORDER: Region[] = ["southeast-lp", "southwest-lp", "northeast-lp", "northwest-lp", "upper-peninsula"];

export default function RiversPage() {
  const profiled = rivers.filter((r) => r.basis === "researched").length;
  const planted = rivers.length - profiled;
  return (
    <div className="mx-auto w-full max-w-7xl space-y-10 px-4 lg:px-8 py-8 sm:py-12">
      <RiverMapDefs />
      <div className="page-head space-y-2">
        <h1 className="display display-page">Rivers</h1>
        <p className="max-w-2xl text-muted-foreground">
          {rivers.length} rivers and streams, grouped by the region that sets their hatch offset. We profiled {profiled} of them by hand: fish by month, signature
          hatches, live gauges, and the gear rules from the 2026 digest. The other {planted} are every other stream the Michigan DNR has planted with brown,
          rainbow or brook trout since {STOCKED_STREAMS_META.recentFromYear}. Those are built from the DNR&apos;s own stocking, regulation and river-class records, and each page says so.
        </p>
        <Link href="/rivers/map" className="atlas-action mt-2 lg:hidden">
          <MapIcon className="mr-2 size-4" aria-hidden="true" />
          See them all on the river map
        </Link>
      </div>
      <section aria-label="River map" className="hidden space-y-4 lg:block">
        <RiverAtlasInline
          intro={
            <div>
              <h2 className="display display-sm">River map</h2>
              <p className="text-sm text-muted-foreground">Click a river for its fish and its gear rules. The list is below the map.</p>
            </div>
          }
        />
        <RiverAtlasKey />
      </section>
      {ORDER.map((region) => {
        const list = rivers.filter((r) => r.region === region);
        if (!list.length) return null;
        const byHand = list.filter((r) => r.basis === "researched");
        const fromRecords = list.filter((r) => r.basis === "dnr-records");
        return (
          <section key={region} id={region} className="scroll-mt-20 space-y-3">
            <h2 className="display display-sm">{REGION_LABELS[region]}</h2>
            <RiverGrid rivers={byHand} first={region === ORDER[0]} />
            {fromRecords.length ? (
              <>
                <h3 className="pt-3 text-sm font-medium text-muted-foreground">
                  {byHand.length ? "Also planted with trout by the DNR" : "Planted with trout by the DNR"} ({fromRecords.length})
                </h3>
                <RiverGrid rivers={fromRecords} />
              </>
            ) : null}
          </section>
        );
      })}
      <section id="lakes" className="scroll-mt-20 space-y-2">
        <h2 className="display display-sm">Lakes</h2>
        <p className="max-w-2xl text-muted-foreground">
          Lakes have{" "}
          <Link href="/lakes" className="font-medium text-ink underline underline-offset-4">
            a page of their own
          </Link>
          .
        </p>
      </section>
    </div>
  );
}

function RiverGrid({ rivers: list, first = false }: { rivers: River[]; first?: boolean }) {
  if (!list.length) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((r, i) => (
        <Link key={r.id} href={`/rivers/${r.id}`} className="group card-link-wrap">
          <Card className="h-full pt-0 transition-colors group-hover:bg-muted/40">
            <RiverMap riverId={r.id} region={r.region} first={first && i === 0} className="border-b border-ink/15" />
            <CardHeader>
              <CardTitle className="text-base">{r.name}</CardTitle>
              <CardDescription>
                {[r.locale, r.basis === "dnr-records" ? r.dnrRiverType?.toLowerCase() : r.thermalClass, r.offsetDays === 0 ? "baseline" : `${r.offsetDays > 0 ? "+" : ""}${r.offsetDays} d`]
                  .filter(Boolean)
                  .join(" · ")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-1">
                {r.species.map((s) => (
                  <Badge key={s.speciesId} variant="secondary" className="text-[0.75rem]">
                    {speciesById.get(s.speciesId)?.name ?? s.speciesId}
                  </Badge>
                ))}
              </div>
              <MasterAnglerBadges catches={riverMasterCatches(r.id)} />
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
