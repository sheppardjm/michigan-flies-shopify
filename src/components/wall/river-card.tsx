import Link from "next/link";
import type { Region } from "@/data";
import { cn } from "@/lib/utils";
import { MICHIGAN_OUTLINE, project } from "./michigan-map";

export const REGION_SHORT: Record<Region, string> = {
  "upper-peninsula": "Upper Peninsula",
  "northwest-lp": "Northwest Lower",
  "northeast-lp": "Northeast Lower",
  "southwest-lp": "Southwest Lower",
  "southeast-lp": "Southeast Lower",
};

/**
 * The river's place on a small engraved Michigan plate: both peninsulas in
 * teal ink, the river as a dot in its region's color with a ring.
 */
function PlaceMark({ lat, lon, region }: { lat: number; lon: number; region: Region }) {
  const p = project(lat, lon);
  return (
    <svg viewBox="-6 -6 112 112" className="river-card-mark" aria-hidden="true" focusable="false">
      <use href="#mi-outline" fill="currentColor" stroke="currentColor" />
      <circle cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r="12" fill="var(--paper)" stroke="currentColor" strokeWidth="2.4" />
      <circle cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r="7" className={`map-dot map-dot-${region}`} style={{ strokeWidth: 1.4 }} />
    </svg>
  );
}

/** Render once per page (the shelf does) so every card's plate reuses one copy of the outline. */
export function MichiganOutlineDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <defs>
        <g id="mi-outline" fillOpacity="0.14" strokeWidth="2.2" strokeLinejoin="round">
          <path d={MICHIGAN_OUTLINE.up} />
          <path d={MICHIGAN_OUTLINE.lp} />
        </g>
      </defs>
    </svg>
  );
}

/** A river in a shelf of rivers: its place on the small plate, its name, and a short line beneath. */
export function RiverCard({
  name,
  region,
  href,
  sub,
  className,
  active = false,
  lat,
  lon,
}: {
  name: string;
  region: Region;
  href?: string;
  sub?: string;
  className?: string;
  active?: boolean;
  lat: number;
  lon: number;
}) {
  const body = (
    <>
      <PlaceMark lat={lat} lon={lon} region={region} />
      <span className="river-card-text">
        <span className="river-card-name">{name}</span>
        {sub ? <span className="river-card-sub">{sub}</span> : null}
      </span>
    </>
  );
  const cls = cn("river-card", active && "river-card-active", className);
  if (href) {
    return (
      <Link href={href} className={cls}>
        {body}
      </Link>
    );
  }
  return <span className={cls}>{body}</span>;
}
