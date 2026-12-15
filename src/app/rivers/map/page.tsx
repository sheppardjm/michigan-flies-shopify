import type { Metadata } from "next";
import Link from "next/link";
import { RiverAtlas } from "@/components/river-atlas";
import { STOCKED_STREAMS_META, rivers } from "@/data";
import { buildAtlasData } from "@/lib/river-atlas-data";

export const metadata: Metadata = {
  title: "River map",
  description: "Every Michigan river and stream on the site on one map. Tap a river for its fish by month and its gear rules.",
};

export default function RiverMapPage() {
  const data = buildAtlasData(STOCKED_STREAMS_META.regulationLayerEdited ? formatIsoDate(STOCKED_STREAMS_META.regulationLayerEdited) : null);
  const profiled = rivers.filter((r) => r.basis === "researched").length;
  const planted = rivers.length - profiled;
  return (
    <div className="wall">
      <div className="relative z-[2] mx-auto w-full max-w-6xl space-y-4 px-4 pt-6 pb-16 sm:pt-8">
        <RiverAtlas
          data={data}
          intro={
            <div className="space-y-2">
              <h1 className="woodtype text-3xl sm:text-4xl">River map</h1>
              <p className="max-w-2xl text-sm text-muted-foreground">
                Every river and stream on the site, {rivers.length} in all. Tap or click a river for its fish by month and its gear rules, or pick a fish
                and a month to see where it runs.
              </p>
            </div>
          }
        />

        <div className="flex flex-col gap-4 pt-1 text-xs text-muted-foreground lg:flex-row lg:items-start lg:justify-between">
          <ul className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Map key">
            <li className="flex items-center gap-2">
              <KeyLine heavy />
              Reaches we profiled by hand ({profiled})
            </li>
            <li className="flex items-center gap-2">
              <KeyLine />
              Streams the DNR plants with trout ({planted})
            </li>
            <li className="flex items-center gap-2">
              <svg viewBox="0 0 12 12" className="size-3 shrink-0" aria-hidden="true" focusable="false">
                <circle cx="6" cy="6" r="4.4" className="map-dot" style={{ strokeWidth: 1.1 }} />
              </svg>
              The reach each river page covers, colored by region
            </li>
            <li className="flex items-center gap-2">
              <KeyLine selected />
              The river you picked
            </li>
          </ul>
          <p className="max-w-md text-pretty">
            River lines from USGS NHDPlus and Michigan DNR Reference Hydro; Michigan and the neighboring states from the US Census Bureau, Ontario and Quebec
            from Natural Earth; towns are 2020 census places of 800 people or more. All public domain.{" "}
            <Link href="/rivers" className="font-medium text-ink underline underline-offset-4">
              All {rivers.length} rivers as a list
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

/** A short stretch of river in the map's own line weights. */
function KeyLine({ heavy = false, selected = false }: { heavy?: boolean; selected?: boolean }) {
  const [halo, line, color] = selected ? [7, 3.6, "var(--trout-band)"] : heavy ? [5, 2.4, "var(--trout-steel)"] : [0, 1.3, "var(--trout-steel)"];
  const d = "M2 8 C 9 2, 15 12, 26 4";
  return (
    <svg viewBox="0 0 28 12" className="h-3 w-7 shrink-0" aria-hidden="true" focusable="false">
      {halo ? <path d={d} fill="none" stroke="var(--card)" strokeWidth={halo} strokeLinecap="round" /> : null}
      <path d={d} fill="none" stroke={color} strokeWidth={line} strokeLinecap="round" opacity={heavy || selected ? 1 : 0.8} />
    </svg>
  );
}

function formatIsoDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}
