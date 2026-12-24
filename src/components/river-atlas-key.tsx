import { rivers } from "@/data";

/** The river map's key and its sources, under the plate wherever the map is drawn. `children` follows the sources. */
export function RiverAtlasKey({ children }: { children?: React.ReactNode }) {
  const profiled = rivers.filter((r) => r.basis === "researched").length;
  const planted = rivers.length - profiled;
  return (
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
        from Natural Earth; towns are the 2020 census places, and county lines are the Census Bureau&apos;s. All public domain.{" "}
        {children}
      </p>
    </div>
  );
}

/** A short stretch of river in the map's own line weights. */
function KeyLine({ heavy = false, selected = false }: { heavy?: boolean; selected?: boolean }) {
  const [halo, line, color] = selected ? [7, 3.6, "var(--ink)"] : heavy ? [5, 2.4, "var(--marine)"] : [0, 1.3, "var(--marine)"];
  const d = "M2 8 C 9 2, 15 12, 26 4";
  return (
    <svg viewBox="0 0 28 12" className="h-3 w-7 shrink-0" aria-hidden="true" focusable="false">
      {halo ? <path d={d} fill="none" stroke="var(--card)" strokeWidth={halo} strokeLinecap="round" /> : null}
      <path d={d} fill="none" stroke={color} strokeWidth={line} strokeLinecap="round" opacity={heavy || selected ? 1 : 0.8} />
    </svg>
  );
}
