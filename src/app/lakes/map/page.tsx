import type { Metadata } from "next";
import Link from "next/link";
import { RiverAtlas } from "@/components/river-atlas";
import { lakes } from "@/data";
import { buildLakeAtlasData } from "@/lib/river-atlas-data";

export const metadata: Metadata = {
  title: "Lake map",
  description: "Michigan lakes planted with trout and salmon on one map. Pick a fish to see which lakes got it lately, or tap a lake for what went in.",
};

export default function LakeMapPage() {
  const data = buildLakeAtlasData();
  const link = "font-medium text-ink underline underline-offset-4";
  return (
    <div className="wall">
      <div className="relative z-[2] mx-auto w-full max-w-7xl space-y-4 px-4 lg:px-8 pt-6 pb-16 sm:pt-8">
        <RiverAtlas
          data={data}
          intro={
            <div className="space-y-2">
              <h1 className="display display-lg">Lake map</h1>
              <p className="max-w-2xl text-sm text-muted-foreground">
                Every lake on the site, {lakes.length} in all. Tap or click one for its size and what went in, or pick a fish to see which lakes the state has
                put it in since {data.recentFrom}.
              </p>
            </div>
          }
        />
        <div className="flex flex-col gap-4 pt-1 text-xs text-muted-foreground lg:flex-row lg:items-start lg:justify-between">
          <p className="max-w-md text-pretty">
            Dots are colored by region. The bigger ones are the {lakes.filter((l) => l.basis === "researched").length} lakes we wrote up by hand. Zoom in and the
            shorelines show.
          </p>
          <p className="max-w-md text-pretty">
            Lakes and plants from the Michigan DNR; Michigan and the neighboring states from the US Census Bureau, Ontario and Quebec from Natural Earth; towns
            are the 2020 census places, and county lines are the Census Bureau&apos;s.{" "}
            <Link href="/lakes" className={link}>
              All {lakes.length} lakes as a list
            </Link>
            .{" "}
            <Link href="/rivers/map" className={link}>
              The river map
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
