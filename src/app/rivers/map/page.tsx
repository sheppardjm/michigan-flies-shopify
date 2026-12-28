import type { Metadata } from "next";
import Link from "next/link";
import { RiverAtlas } from "@/components/river-atlas";
import { RiverAtlasKey } from "@/components/river-atlas-key";
import { STOCKED_STREAMS_META, rivers } from "@/data";
import { buildAtlasData, formatIsoDate } from "@/lib/river-atlas-data";

export const metadata: Metadata = {
  title: "River map",
  description: "Every Michigan river and stream on the site on one map. Tap a river for its fish by month and its gear rules.",
};

export default function RiverMapPage() {
  const data = buildAtlasData(STOCKED_STREAMS_META.regulationLayerEdited ? formatIsoDate(STOCKED_STREAMS_META.regulationLayerEdited) : null);
  return (
    <div className="wall">
      <div className="relative z-[2] mx-auto w-full max-w-7xl space-y-4 px-4 lg:px-8 pt-6 pb-16 sm:pt-8">
        <RiverAtlas
          data={data}
          intro={
            <div className="space-y-2">
              <h1 className="display display-lg">River map</h1>
              <p className="max-w-2xl text-sm text-muted-foreground">
                Every river and stream on the site, {rivers.length} in all. Tap or click a river for its fish by month and its gear rules, or pick a fish
                and a month to see where it runs.
              </p>
            </div>
          }
        />

        <RiverAtlasKey>
          <Link href="/rivers" className="font-medium text-ink underline underline-offset-4">
            All {rivers.length} rivers as a list
          </Link>
          .{" "}
          <Link href="/lakes/map" className="font-medium text-ink underline underline-offset-4">
            The lake map
          </Link>
          .
        </RiverAtlasKey>
      </div>
    </div>
  );
}
