import type { Lake } from "@/data";
import { cn } from "@/lib/utils";

/** A lake's shoreline from the DNR's lake polygons, north up. Each is drawn to fill its plate, so sizes do not compare between plates. */
export function LakeOutlinePlate({ lake, className }: { lake: Lake; className?: string }) {
  if (!lake.outline) return null;
  const { d, width, height } = lake.outline;
  return (
    <div className={cn("flex items-center justify-center bg-wash p-5", className)}>
      <svg viewBox={`-2 -2 ${width + 4} ${height + 4}`} role="img" aria-label={`Outline of ${lake.name}, north up`} className="h-full w-full">
        <path d={d} fillRule="evenodd" className="fill-marine stroke-marine" strokeWidth={1} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}
